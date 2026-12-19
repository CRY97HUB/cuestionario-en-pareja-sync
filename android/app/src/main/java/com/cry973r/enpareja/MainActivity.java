package com.cry973r.enpareja;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.view.View;
import android.view.ViewGroup;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.ProgressBar;
import android.widget.TextView;
import android.view.Gravity;
import android.widget.LinearLayout;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.webkit.JavascriptInterface;
import android.content.ContentValues;
import android.provider.MediaStore;
import android.util.Base64;
import android.widget.Toast;
import java.io.OutputStream;

/**
 * App envoltorio del cuestionario en pareja: abre el servicio
 * sincronizado en un WebView a pantalla completa, con el mismo
 * almacenamiento local que el navegador (la sala guardada, la
 * racha y el historial viven en el teléfono). Los enlaces de
 * WhatsApp se abren en la app de WhatsApp.
 */
public class MainActivity extends Activity {

    private static final String SERVICE_URL =
            "https://cuestionario-en-pareja-sync.onrender.com";
    private static final String SERVICE_HOST =
            "cuestionario-en-pareja-sync.onrender.com";

    private WebView webView;
    private LinearLayout loadingView;
    private ProgressBar loadingBar;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        webView = new WebView(this);
        webView.setLayoutParams(new ViewGroup.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT));
        webView.setBackgroundColor(Color.parseColor("#120e1f"));

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);      // localStorage de la sala
        settings.setDatabaseEnabled(true);
        settings.setLoadWithOverviewMode(true);
        settings.setUseWideViewPort(true);
        settings.setSupportZoom(false);
        settings.setMediaPlaybackRequiresUserGesture(false);

        webView.addJavascriptInterface(new ImageBridge(), "EnPareja");
        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onProgressChanged(WebView view, int newProgress) {
                if (loadingBar != null) loadingBar.setProgress(newProgress);
                // No ocultar al 100%: la página negra de despertar
                // de Render también llega al 100%. Se oculta solo
                // cuando la página real de la app ya está en pantalla.
            }
        });
        webView.setWebViewClient(new WebViewClient() {
            @Override
            public void onPageFinished(WebView view, String url) {
                // La pantalla de carga cubre todo el despertar de
                // Render: solo se retira si la página cargada es la
                // app (tiene la barra de pestañas), no la negra.
                view.evaluateJavascript(
                    "(function(){return !!document.querySelector('.tab-bar');})()",
                    new android.webkit.ValueCallback<String>() {
                        @Override public void onReceiveValue(String v) {
                            if ("true".equals(v)) hideLoading();
                        }
                    });
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return handleUrl(request.getUrl());
            }

            @Override
            @SuppressWarnings("deprecation")
            public boolean shouldOverrideUrlLoading(WebView view, String url) {
                return handleUrl(Uri.parse(url));
            }
        });

        // Sin barra inferior: buscar actualizaciones vive en
        // Configuración, vía puente EnPareja.checkUpdates().
        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setBackgroundColor(Color.parseColor("#120e1f"));
        FrameLayout frame = new FrameLayout(this);
        frame.setLayoutParams(new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, 0, 1f));
        webView.setLayoutParams(new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT));
        frame.addView(webView);
        frame.addView(buildLoadingView());
        root.addView(frame);
        setContentView(root);

        if (savedInstanceState != null) {
            webView.restoreState(savedInstanceState);
        } else {
            webView.loadUrl(SERVICE_URL);
        }

        Updater.checkOnLaunch(this);
        handleInstallIntent(getIntent());
    }

    @Override
    protected void onResume() {
        super.onResume();
        Updater.resumePendingInstall(this);
    }

    private void handleInstallIntent(Intent intent) {
        if (intent != null && "com.cry973r.enpareja.INSTALL_RESULT".equals(intent.getAction())) {
            int status = intent.getIntExtra(
                    android.content.pm.PackageInstaller.EXTRA_STATUS, -1);
            if (status == android.content.pm.PackageInstaller.STATUS_PENDING_USER_ACTION) {
                Intent confirm = intent.getParcelableExtra(Intent.EXTRA_INTENT);
                if (confirm != null) startActivity(confirm);
            }
        }
    }

    /** Botón de información estático, fijo en la esquina superior
     *  derecha (no se desplaza con la página), con una «i» dentro
     *  del círculo: versión, novedades y notas de seguridad. */
    private View buildInfoButton() {
        Button info = new Button(this);
        info.setText("i");
        info.setTypeface(android.graphics.Typeface.create(
                "sans-serif", android.graphics.Typeface.BOLD));
        info.setAllCaps(false);
        info.setElevation(AppStyle.dp(this, 24));
        info.setTextSize(22);
        info.setTextColor(Color.parseColor("#bcabf5"));
        android.graphics.drawable.GradientDrawable bg =
                new android.graphics.drawable.GradientDrawable();
        bg.setShape(android.graphics.drawable.GradientDrawable.OVAL);
        bg.setColor(Color.parseColor("#1e1832"));
        bg.setStroke(AppStyle.dp(this, 2), Color.parseColor("#f0568f"));
        info.setBackground(bg);
        info.setPadding(0, 0, 0, 0);
        int size = AppStyle.dp(this, 44);
        FrameLayout.LayoutParams params = new FrameLayout.LayoutParams(size, size);
        params.gravity = Gravity.TOP | Gravity.END;
        params.topMargin = AppStyle.dp(this, 10);
        params.rightMargin = AppStyle.dp(this, 10);
        info.setLayoutParams(params);
        final Activity self = this;
        info.setOnClickListener(new View.OnClickListener() {
            @Override public void onClick(View v) { showInfoDialog(); }
        });
        return info;
    }

    /** Diálogo de información, acorde al estilo de la app. */
    public void showInfoDialog() {
        final Activity self = this;
        runOnUiThread(new Runnable() {
            @Override public void run() {
                AppStyle.showDialog(self,
                        "En pareja " + Updater.installedVersionName(self),
                        "Novedades de esta version:\n"
                        + "1.4.3: Dinamicas con caja de gratitud y cupones semanales cifrados, Inicio en tarjetas con racha viva, Configuracion por menus y apariencias elegibles.\n\n"
                        + "Seguridad:\n"
                        + "· Respuestas y nombres cifrados de extremo a extremo "
                        + "con ChaCha20-Poly1305: el servidor no puede leerlos.\n"
                        + "· Sala automática derivada del secreto vinculado.\n"
                        + "· Sin cuentas: nada de registro ni contraseñas.",
                        "Cerrar", null, null, null);
            }
        });
    }

    /** Pantalla de carga propia: tapa la página negra de Render
     *  mientras el servicio despierta. */
    private View buildLoadingView() {
        loadingView = new LinearLayout(this);
        loadingView.setOrientation(LinearLayout.VERTICAL);
        loadingView.setGravity(Gravity.CENTER);
        // Pantalla de carga original, sin tono de temporada.
        loadingView.setBackgroundColor(Color.parseColor("#120e1f"));
        loadingView.setLayoutParams(new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT));
        // Logo propio de la app, fundido con el fondo oscuro.
        ImageView logo = new ImageView(this);
        logo.setImageResource(R.drawable.ic_launcher_foreground);
        LinearLayout.LayoutParams logoParams = new LinearLayout.LayoutParams(420, 420);
        logoParams.gravity = Gravity.CENTER_HORIZONTAL;
        loadingView.addView(logo, logoParams);
        TextView label = new TextView(this);
        label.setText("Cargando");
        label.setTextSize(22);
        label.setTextColor(Color.parseColor("#f0568f"));
        label.setGravity(Gravity.CENTER);
        label.setPadding(0, 24, 0, 24);
        loadingView.addView(label);
        loadingBar = new ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal);
        loadingBar.setMax(100);
        loadingBar.setProgress(5);
        LinearLayout.LayoutParams barParams = new LinearLayout.LayoutParams(480,
                ViewGroup.LayoutParams.WRAP_CONTENT);
        barParams.gravity = Gravity.CENTER_HORIZONTAL;
        loadingView.addView(loadingBar, barParams);
        return loadingView;
    }

    private void hideLoading() {
        if (loadingView != null) loadingView.setVisibility(View.GONE);
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        handleInstallIntent(intent);
    }

    /** Puente para la imagen de resultados: el WebView no sabe
     *  compartir ni descargar archivos, así que la página pasa la
     *  imagen en base64 y la app la guarda o la comparte. */
    public class ImageBridge {
        @JavascriptInterface
        public void showInfo() { showInfoDialog(); }

        /** Buscar actualizaciones desde Configuración. */
        @JavascriptInterface
        public void checkUpdates() {
            runOnUiThread(new Runnable() {
                @Override public void run() {
                    Updater.checkManually(MainActivity.this);
                }
            });
        }

        /** Notificación local a medianoche de Cuba cuando el
         *  nuevo cuestionario esté disponible. Pide el permiso
         *  de notificaciones (Android 13+) y programa la alarma. */
        @JavascriptInterface
        public void cancelDailyNotification() {
            DailyNotification.cancel(MainActivity.this);
        }

        @JavascriptInterface
        public void scheduleDailyNotification() {
            runOnUiThread(new Runnable() {
                @Override public void run() {
                    if (android.os.Build.VERSION.SDK_INT >= 33
                            && checkSelfPermission(
                                android.Manifest.permission.POST_NOTIFICATIONS)
                                != android.content.pm.PackageManager.PERMISSION_GRANTED) {
                        requestPermissions(new String[]{
                            android.Manifest.permission.POST_NOTIFICATIONS}, 1401);
                    }
                    DailyNotification.schedule(MainActivity.this);
                }
            });
        }

        @JavascriptInterface
        public void scheduleWeeklyNotification() {
            DailyNotification.scheduleWeekly(MainActivity.this);
        }

        @JavascriptInterface
        public void scheduleSpecialNotification(String title, String body, String whenMillis) {
            try {
                DailyNotification.scheduleSpecial(MainActivity.this, title, body,
                        Long.parseLong(whenMillis));
            } catch (Exception ignored) {}
        }

        /** Imagen nativa sin conexión: la página pasa los datos y
         *  la app dibuja el PNG (mismo resultado visual). */
        @JavascriptInterface
        public void saveScoreImage(String json) {
            try {
                Uri uri = savePngToGallery(ScoreImage.drawPng(MainActivity.this, json));
                toast(uri != null ? "Imagen guardada en la galería."
                        : "No se pudo guardar la imagen.");
            } catch (Exception e) {
                toast("No se pudo guardar la imagen.");
            }
        }

        @JavascriptInterface
        public void shareScoreImage(String json) {
            try {
                final Uri uri = savePngToGallery(ScoreImage.drawPng(MainActivity.this, json));
                if (uri == null) {
                    toast("No se pudo preparar la imagen.");
                    return;
                }
                runOnUiThread(new Runnable() {
                    @Override public void run() {
                        Intent share = new Intent(Intent.ACTION_SEND);
                        share.setType("image/png");
                        share.putExtra(Intent.EXTRA_STREAM, uri);
                        share.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                        startActivity(Intent.createChooser(share, "Compartir resultados"));
                    }
                });
            } catch (Exception e) {
                toast("No se pudo preparar la imagen.");
            }
        }

        @JavascriptInterface
        public void saveImage(String dataUrl) {
            Uri uri = saveToGallery(dataUrl);
            toast(uri != null ? "Imagen guardada en la galería."
                    : "No se pudo guardar la imagen.");
        }

        @JavascriptInterface
        public void shareImage(String dataUrl) {
            final Uri uri = saveToGallery(dataUrl);
            if (uri == null) {
                toast("No se pudo preparar la imagen.");
                return;
            }
            runOnUiThread(new Runnable() {
                @Override public void run() {
                    Intent share = new Intent(Intent.ACTION_SEND);
                    share.setType("image/png");
                    share.putExtra(Intent.EXTRA_STREAM, uri);
                    share.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                    startActivity(Intent.createChooser(share, "Compartir resultados"));
                }
            });
        }

        private Uri saveToGallery(String dataUrl) {
            try {
                String base64 = dataUrl.substring(dataUrl.indexOf(',') + 1);
                return savePngToGallery(Base64.decode(base64, Base64.DEFAULT));
            } catch (Exception e) {
                return null;
            }
        }

        private Uri savePngToGallery(byte[] png) {
            try {
                ContentValues values = new ContentValues();
                values.put(MediaStore.Images.Media.DISPLAY_NAME,
                        "resultados-en-pareja-" + System.currentTimeMillis() + ".png");
                values.put(MediaStore.Images.Media.MIME_TYPE, "image/png");
                if (android.os.Build.VERSION.SDK_INT >= 29) {
                    values.put(MediaStore.Images.Media.RELATIVE_PATH, "Pictures/En pareja");
                }
                Uri uri = getContentResolver().insert(
                        MediaStore.Images.Media.EXTERNAL_CONTENT_URI, values);
                if (uri == null) return null;
                try (OutputStream out = getContentResolver().openOutputStream(uri)) {
                    out.write(png);
                }
                return uri;
            } catch (Exception e) {
                return null;
            }
        }

        private void toast(final String text) {
            runOnUiThread(new Runnable() {
                @Override public void run() {
                    Toast.makeText(MainActivity.this, text, Toast.LENGTH_LONG).show();
                }
            });
        }
    }

    /** El servicio se queda dentro. Solo WhatsApp sale a su app;
     *  ningún otro enlace redirige al navegador. */
    private boolean handleUrl(Uri uri) {
        String host = uri.getHost();
        if (SERVICE_HOST.equals(host)) return false;
        if ("wa.me".equals(host) || "api.whatsapp.com".equals(host)
                || "whatsapp".equals(uri.getScheme())) {
            try {
                startActivity(new Intent(Intent.ACTION_VIEW, uri));
            } catch (Exception ignored) {
                // Sin WhatsApp: no hacer nada, nunca al navegador.
            }
        }
        return true;
    }

    @Override
    protected void onSaveInstanceState(Bundle outState) {
        super.onSaveInstanceState(outState);
        webView.saveState(outState);
    }

    @Override
    public void onBackPressed() {
        if (webView.canGoBack()) {
            webView.goBack();
        } else {
            super.onBackPressed();
        }
    }

    @Override
    protected void onDestroy() {
        if (webView != null) {
            webView.destroy();
        }
        super.onDestroy();
    }
}
