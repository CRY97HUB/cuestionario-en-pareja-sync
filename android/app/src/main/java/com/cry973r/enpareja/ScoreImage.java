package com.cry973r.enpareja;

import android.app.Activity;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Paint;
import android.graphics.RectF;

import org.json.JSONObject;

import java.io.ByteArrayOutputStream;

/** Imagen de resultados dibujada por la propia app, sin conexión:
 *  mismo resultado visual que la imagen web (drawScoreImage en
 *  public/app.js): 1080x1350, logo fundido con el fondo oscuro,
 *  tema, total grande, desglose y frase final de temporada. */
public final class ScoreImage {

    private ScoreImage() {}

    /** datos: {themeName, score, perfect, partial, none} en JSON. */
    public static byte[] drawPng(Activity activity, String json) throws Exception {
        JSONObject d = new JSONObject(json);
        String theme = d.optString("themeName", "");
        int score = d.optInt("score", 0);
        int perfect = d.optInt("perfect", 0);
        int partial = d.optInt("partial", 0);
        int none = d.optInt("none", 0);

        Bitmap bitmap = Bitmap.createBitmap(1080, 1350, Bitmap.Config.ARGB_8888);
        Canvas x = new Canvas(bitmap);
        Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
        p.setTextAlign(Paint.Align.CENTER);

        p.setColor(Color.parseColor("#120e1f"));
        x.drawRect(0, 0, 1080, 1350, p);

        // Logo propio de la app, fundido con el fondo.
        Bitmap logo = BitmapFactory.decodeResource(activity.getResources(),
                R.drawable.ic_launcher_foreground);
        if (logo != null) {
            x.drawBitmap(logo, null, new RectF(390, 40, 690, 340), p);
        }

        text(x, p, activity, true, 800, 64, "#f3effc",
                "Cuestionario en pareja", 360);
        text(x, p, activity, false, 600, 48, "#b6aad6",
                "«" + theme + "»", 450);
        text(x, p, activity, true, 800, 220, "#f3effc",
                score + " de 10", 730);
        text(x, p, activity, false, 700, 52, "#7be0b8",
                perfect + (perfect == 1 ? " perfecta" : " perfectas"), 860);
        text(x, p, activity, false, 700, 52, "#ffc46b",
                partial + (partial == 1 ? " parcial" : " parciales"), 950);
        text(x, p, activity, false, 700, 52, "#ff8f8f",
                none + " sin coincidencia", 1040);
        String greeting = Season.greeting(Season.current());
        text(x, p, activity, false, 600, 40, "#8d81b3",
                greeting != null ? greeting : "Un cuestionario nuevo cada día", 1220);

        ByteArrayOutputStream out = new ByteArrayOutputStream();
        bitmap.compress(Bitmap.CompressFormat.PNG, 100, out);
        return out.toByteArray();
    }

    private static void text(Canvas x, Paint p, Activity activity, boolean display,
                             int weight, float size, String color, String value, float y) {
        p.setTypeface(AppStyle.font(activity, display, weight));
        p.setTextSize(size);
        p.setColor(Color.parseColor(color));
        x.drawText(value, 540, y, p);
    }
}
