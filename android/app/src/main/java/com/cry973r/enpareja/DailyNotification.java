package com.cry973r.enpareja.debug;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.os.Build;

import java.util.Calendar;
import java.util.TimeZone;

/**
 * Notificación local diaria: a medianoche de Cuba (UTC-4 fijo)
 * avisa de que el nuevo cuestionario está disponible y se
 * reprograma para el día siguiente. No es push de servidor:
 * la alarma vive en el teléfono y funciona con la app cerrada.
 * Si el teléfono se reinicia, la alarma se pierde hasta abrir
 * la app (la página la reprograma si estaba activada).
 */
public class DailyNotification extends BroadcastReceiver {

    private static final String CHANNEL = "cuestionario-diario";
    private static final int REQUEST = 1401;
    private static final int NOTIFICATION_ID = 1401;

    /** Próxima medianoche de Cuba (UTC-4) en ms epoch. */
    static long nextCubaMidnightMillis() {
        Calendar cuba = Calendar.getInstance(TimeZone.getTimeZone("GMT-4"));
        cuba.add(Calendar.DAY_OF_YEAR, 1);
        cuba.set(Calendar.HOUR_OF_DAY, 0);
        cuba.set(Calendar.MINUTE, 0);
        cuba.set(Calendar.SECOND, 5);
        cuba.set(Calendar.MILLISECOND, 0);
        return cuba.getTimeInMillis();
    }

    public static void cancel(Context context) {
        AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;
        Intent intent = new Intent(context, DailyNotification.class);
        PendingIntent pi = PendingIntent.getBroadcast(context, REQUEST, intent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        am.cancel(pi);
    }

    public static void schedule(Context context) {
        AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;
        Intent intent = new Intent(context, DailyNotification.class);
        PendingIntent pi = PendingIntent.getBroadcast(context, REQUEST, intent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        long when = nextCubaMidnightMillis();
        // Sin permiso de alarma exacta: ventana de 15 min basta
        // para un aviso de medianoche y no pide permisos extra.
        if (Build.VERSION.SDK_INT >= 23) {
            am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, when, pi);
        } else {
            am.set(AlarmManager.RTC_WAKEUP, when, pi);
        }
    }

    /** Aviso de fecha destacada/aniversario en su día (medianoche Cuba). */
    public static void scheduleSpecial(Context context, String title, String body, long whenMillis) {
        AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (am == null || whenMillis <= System.currentTimeMillis()) return;
        Intent intent = new Intent(context, DailyNotification.class);
        intent.putExtra("title", title); intent.putExtra("body", body);
        int req = 2000 + (int) (whenMillis / 86400000L % 1000);
        PendingIntent pi = PendingIntent.getBroadcast(context, req, intent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        if (Build.VERSION.SDK_INT >= 23) am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, whenMillis, pi);
        else am.set(AlarmManager.RTC_WAKEUP, whenMillis, pi);
    }

    /** Aviso semanal de gratitud y cupón: lunes a medianoche de Cuba. */
    public static void scheduleWeekly(Context context) {
        AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;
        Calendar cuba = Calendar.getInstance(TimeZone.getTimeZone("GMT-4"));
        cuba.set(Calendar.HOUR_OF_DAY, 0); cuba.set(Calendar.MINUTE, 0);
        cuba.set(Calendar.SECOND, 5); cuba.set(Calendar.MILLISECOND, 0);
        do { cuba.add(Calendar.DAY_OF_YEAR, 1); }
        while (cuba.get(Calendar.DAY_OF_WEEK) != Calendar.MONDAY);
        Intent intent = new Intent(context, DailyNotification.class);
        intent.putExtra("title", "Gratitud y cupón de la semana");
        intent.putExtra("body", "Ya están disponibles la caja de gratitud y el cupón de esta semana.");
        intent.putExtra("weekly", true);
        PendingIntent pi = PendingIntent.getBroadcast(context, 1403, intent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        if (Build.VERSION.SDK_INT >= 23) am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, cuba.getTimeInMillis(), pi);
        else am.set(AlarmManager.RTC_WAKEUP, cuba.getTimeInMillis(), pi);
    }

    @Override
    public void onReceive(Context context, Intent intent) {
        NotificationManager nm =
                (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm != null) {
            if (Build.VERSION.SDK_INT >= 26) {
                NotificationChannel ch = new NotificationChannel(CHANNEL,
                        "Cuestionario diario", NotificationManager.IMPORTANCE_DEFAULT);
                ch.setDescription("Aviso cuando el nuevo cuestionario está disponible");
                nm.createNotificationChannel(ch);
            }
            Intent open = new Intent(context, MainActivity.class);
            open.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
            PendingIntent pi = PendingIntent.getActivity(context, REQUEST, open,
                    PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
            Notification.Builder b = Build.VERSION.SDK_INT >= 26
                    ? new Notification.Builder(context, CHANNEL)
                    : new Notification.Builder(context);
            Notification n = b
                    .setSmallIcon(android.R.drawable.ic_dialog_info)
                    .setContentTitle(intent.getStringExtra("title") != null ? intent.getStringExtra("title") : "Nuevo cuestionario disponible")
                    .setContentText(intent.getStringExtra("body") != null ? intent.getStringExtra("body") : "Ya pueden responder el cuestionario de hoy en pareja.")
                    .setContentIntent(pi)
                    .setAutoCancel(true)
                    .build();
            try {
                nm.notify(intent.getStringExtra("title") != null ? NOTIFICATION_ID + 1 : NOTIFICATION_ID, n);
            } catch (SecurityException ignored) {
                // Sin permiso POST_NOTIFICATIONS no se muestra.
            }
        }
        if (intent.getBooleanExtra("weekly", false)) scheduleWeekly(context);
        else if (intent.getStringExtra("title") == null) schedule(context);
    }
}
