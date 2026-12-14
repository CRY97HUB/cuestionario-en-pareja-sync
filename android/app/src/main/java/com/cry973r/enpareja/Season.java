package com.cry973r.enpareja;

import java.util.Calendar;
import java.util.TimeZone;

/** Apariencia temporal de temporada según fecha/hora de Cuba
 *  (UTC-4 fijo, igual que el servidor y la página):
 *  Navidad 14–25 dic 2026, Fin de año 26–31 dic hasta 23:59:49,
 *  Año Nuevo 31 dic 23:59:50 – 2 ene 2027. Fuera de plazo, normal.
 *  Solo tiñe fondo/acento y saludo; la apariencia original manda. */
public final class Season {

    public static final int NONE = 0;
    public static final int NAVIDAD = 1;
    public static final int FIN = 2;
    public static final int NUEVO = 3;

    private Season() {}

    public static int current() {
        Calendar cuba = Calendar.getInstance(TimeZone.getTimeZone("GMT-4"));
        return at(cuba.getTimeInMillis());
    }

    /** Instante en ms epoch -> temporada (probable fuera del teléfono). */
    public static int at(long epochMs) {
        long navidad = epochCuba(2026, 12, 14, 0, 0, 0);
        long fin = epochCuba(2026, 12, 26, 0, 0, 0);
        long nuevo = epochCuba(2026, 12, 31, 23, 59, 50);
        long vuelta = epochCuba(2027, 1, 3, 0, 0, 0);
        if (epochMs >= navidad && epochMs < fin) return NAVIDAD;
        if (epochMs >= fin && epochMs < nuevo) return FIN;
        if (epochMs >= nuevo && epochMs < vuelta) return NUEVO;
        return NONE;
    }

    private static long epochCuba(int year, int month, int day,
                                  int hour, int minute, int second) {
        Calendar c = Calendar.getInstance(TimeZone.getTimeZone("GMT-4"));
        c.set(year, month - 1, day, hour, minute, second);
        c.set(Calendar.MILLISECOND, 0);
        return c.getTimeInMillis();
    }

    public static String greeting(int season) {
        switch (season) {
            case NAVIDAD: return "¡Feliz Navidad, en pareja!";
            case FIN: return "Fin de año, en pareja";
            case NUEVO: return "¡Feliz Año Nuevo, en pareja!";
            default: return null;
        }
    }

    /** Fondo de la pantalla de carga según temporada. */
    public static String background(int season) {
        switch (season) {
            case NAVIDAD: return "#0d1a14";
            case FIN: return "#171208";
            case NUEVO: return "#0a1226";
            default: return "#120e1f";
        }
    }

    /** Acento (texto/barra) según temporada; rosa/lavanda originales
     *  se respetan fuera de Navidad, como en la página. */
    public static String accent(int season) {
        switch (season) {
            case NAVIDAD: return "#e5484d";
            case FIN: return "#e8b64c";
            case NUEVO: return "#ffd166";
            default: return "#cdbffa";
        }
    }
}
