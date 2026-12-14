package com.cry973r.enpareja;

import android.app.Activity;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageInstaller;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import android.widget.Toast;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;

/**
 * Actualizaciones desde dentro de la app, con descarga diferencial:
 * consulta update.json en la última Release de GitHub; si hay versión
 * nueva y existe parche desde la versión instalada, descarga solo el
 * parche y reconstruye el APK nuevo desde el instalado (verificado
 * por SHA-256). Si algo falla, cae a la descarga completa.
 */
public final class Updater {

    private static final String UPDATE_JSON =
            "https://github.com/CRY97HUB/cuestionario-en-pareja-sync/releases/latest/download/update.json";

    private Updater() {}

    /** Automática: solo en la primera apertura de cada día. */
    public static void checkOnLaunch(Activity activity) {
        String today = new java.text.SimpleDateFormat("yyyy-MM-dd", java.util.Locale.US)
                .format(new java.util.Date());
        String lastDay = activity.getSharedPreferences("updater", Context.MODE_PRIVATE)
                .getString("lastCheckDay", "");
        if (today.equals(lastDay)) return;
        activity.getSharedPreferences("updater", Context.MODE_PRIVATE)
                .edit().putString("lastCheckDay", today).apply();
        new Thread(new Runnable() {
            @Override public void run() { check(activity, false); }
        }).start();
    }

    /** Comprobación manual desde el botón: siempre al momento. */
    public static void checkManually(final Activity activity) {
        toast(activity, "Buscando actualizaciones…");
        new Thread(new Runnable() {
            @Override public void run() { check(activity, true); }
        }).start();
    }

    public static String installedVersionName(Activity activity) {
        try {
            return activity.getPackageManager()
                    .getPackageInfo(activity.getPackageName(), 0).versionName;
        } catch (Exception e) {
            return "";
        }
    }

    private static void check(Activity activity, boolean manual) {
        try {
            JSONObject info = new JSONObject(new String(download(UPDATE_JSON), StandardCharsets.UTF_8));
            int installed = installedVersionCode(activity);
            int latest = info.getInt("versionCode");
            if (latest <= installed) {
                if (manual) toast(activity, "Ya tienes la última versión.");
                return;
            }
            final JSONObject delta = selectDelta(info, installed);
            long bytes = delta != null ? delta.optLong("size", 0)
                    : info.optLong("apkSize", 0);
            StringBuilder msg = new StringBuilder();
            msg.append("Versión ").append(info.optString("versionName", ""))
                    .append(" disponible.\n");
            String notes = info.optString("notes", "").trim();
            if (!notes.isEmpty()) msg.append("\nNovedades:\n").append(notes).append("\n");
            msg.append("\n").append(delta != null ? "Descarga diferencial: " : "Descarga: ")
                    .append(Math.max(1, bytes / 1024)).append(" KB.");
            final JSONObject infoFinal = info;
            final String msgFinal = msg.toString();
            activity.runOnUiThread(new Runnable() {
                @Override public void run() {
                    AppStyle.showDialog(activity, "Actualización de En pareja", msgFinal,
                            "Actualizar", new AppStyle.Action() {
                                @Override public void run() {
                                    new Thread(new Runnable() {
                                        @Override public void run() {
                                            downloadAndInstall(activity, infoFinal, delta);
                                        }
                                    }).start();
                                }
                            }, "Ahora no", null);
                }
            });
        } catch (Exception e) {
            if (manual) toast(activity, "No se pudo comprobar si hay actualización.");
        }
    }

    /** Parche cuyo origen coincide con la instalada: primero la
     *  lista «deltas» (varios orígenes, como Aural); si no, los
     *  campos clásicos deltaFromVersionCode/deltaUrl. Null si no
     *  hay parche para esta versión (descarga completa). */
    public static JSONObject selectDelta(JSONObject info, int installed) {
        JSONArray deltas = info.optJSONArray("deltas");
        if (deltas != null) {
            for (int i = 0; i < deltas.length(); i++) {
                JSONObject d = deltas.optJSONObject(i);
                if (d != null && d.optInt("fromVersionCode", -1) == installed
                        && d.has("url")) {
                    return d;
                }
            }
        }
        if (info.optInt("deltaFromVersionCode", -1) == installed && info.has("deltaUrl")) {
            JSONObject d = new JSONObject();
            try {
                d.put("fromVersionCode", installed);
                d.put("url", info.getString("deltaUrl"));
                d.put("sha256", info.optString("deltaSha256"));
                d.put("size", info.optLong("deltaSize", 0));
            } catch (Exception ignored) {}
            return d;
        }
        return null;
    }

    private static void downloadAndInstall(Activity activity, JSONObject info, JSONObject delta) {
        try {
            toast(activity, "Descargando actualización…");
            byte[] apk = null;
            if (delta != null) {
                try {
                    byte[] patch = download(delta.getString("url"));
                    if (DeltaApplier.sha256Hex(patch).equals(delta.optString("sha256"))) {
                        byte[] oldApk = readFile(new File(
                                activity.getApplicationInfo().sourceDir));
                        byte[] rebuilt = DeltaApplier.apply(oldApk,
                                new ByteArrayInputStream(patch));
                        if (DeltaApplier.sha256Hex(rebuilt).equals(info.optString("apkSha256"))) {
                            apk = rebuilt;
                        }
                    }
                } catch (Exception ignored) {
                    apk = null; // cae a la descarga completa
                }
            }
            if (apk == null) {
                apk = download(info.getString("apkUrl"));
                if (!DeltaApplier.sha256Hex(apk).equals(info.optString("apkSha256"))) {
                    toast(activity, "La descarga no verificó. Inténtalo de nuevo.");
                    return;
                }
            }
            install(activity, apk);
        } catch (Exception e) {
            toast(activity, "No se pudo descargar la actualización.");
        }
    }

    /** Al volver de Ajustes tras dar el permiso, si quedó una
     *  actualización descargada pendiente, se lanza el instalador. */
    public static void resumePendingInstall(final Activity activity) {
        final File pending = new File(activity.getCacheDir(), "pending-update.apk");
        if (!pending.exists()) return;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
                && !activity.getPackageManager().canRequestPackageInstalls()) return;
        new Thread(new Runnable() {
            @Override public void run() {
                try {
                    byte[] apk = readFile(pending);
                    pending.delete();
                    install(activity, apk);
                } catch (Exception e) {
                    toast(activity, "No se pudo lanzar el instalador. Toca Buscar actualizaciones de nuevo.");
                }
            }
        }).start();
    }

    private static void install(Activity activity, byte[] apk) throws Exception {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
                && !activity.getPackageManager().canRequestPackageInstalls()) {
            // Guardar el APK ya descargado: al volver con el permiso
            // dado, onResume lo instala sin descargar otra vez.
            try (OutputStream out = new java.io.FileOutputStream(
                    new File(activity.getCacheDir(), "pending-update.apk"))) {
                out.write(apk);
            }
            activity.runOnUiThread(new Runnable() {
                @Override public void run() {
                    AppStyle.showDialog(activity, "Permiso para instalar",
                            "Para actualizarse sola, la app necesita permiso "
                                    + "para instalar aplicaciones. Actívalo y vuelve a intentarlo.",
                            "Abrir ajustes", new AppStyle.Action() {
                                @Override public void run() {
                                    activity.startActivity(new Intent(
                                            Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                                            Uri.parse("package:" + activity.getPackageName())));
                                }
                            }, "Ahora no", null);
                }
            });
            return;
        }
        PackageInstaller installer = activity.getPackageManager().getPackageInstaller();
        PackageInstaller.SessionParams params = new PackageInstaller.SessionParams(
                PackageInstaller.SessionParams.MODE_FULL_INSTALL);
        params.setAppPackageName(activity.getPackageName());
        int sessionId = installer.createSession(params);
        try (PackageInstaller.Session session = installer.openSession(sessionId)) {
            try (OutputStream out = session.openWrite("en-pareja.apk", 0, apk.length)) {
                out.write(apk);
                session.fsync(out);
            }
            Intent intent = new Intent(activity, MainActivity.class)
                    .setAction("com.cry973r.enpareja.INSTALL_RESULT");
            PendingIntent pending = PendingIntent.getActivity(activity, sessionId, intent,
                    PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_MUTABLE);
            session.commit(pending.getIntentSender());
        }
    }

    private static int installedVersionCode(Activity activity) throws Exception {
        PackageInfo info = activity.getPackageManager()
                .getPackageInfo(activity.getPackageName(), 0);
        return (int) (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P
                ? info.getLongVersionCode() : info.versionCode);
    }

    private static byte[] download(String url) throws Exception {
        HttpURLConnection conn = (HttpURLConnection) new URL(url).openConnection();
        conn.setInstanceFollowRedirects(true);
        conn.setConnectTimeout(15000);
        conn.setReadTimeout(60000);
        try (InputStream in = conn.getInputStream();
             ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            byte[] buf = new byte[8192];
            int n;
            while ((n = in.read(buf)) > 0) out.write(buf, 0, n);
            return out.toByteArray();
        } finally {
            conn.disconnect();
        }
    }

    private static byte[] readFile(File file) throws Exception {
        try (InputStream in = new FileInputStream(file);
             ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            byte[] buf = new byte[8192];
            int n;
            while ((n = in.read(buf)) > 0) out.write(buf, 0, n);
            return out.toByteArray();
        }
    }

    private static void toast(final Activity activity, final String text) {
        activity.runOnUiThread(new Runnable() {
            @Override public void run() {
                Toast.makeText(activity, text, Toast.LENGTH_LONG).show();
            }
        });
    }
}
