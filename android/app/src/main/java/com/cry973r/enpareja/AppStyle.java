package com.cry973r.enpareja;

import android.app.Activity;
import android.app.AlertDialog;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.os.Build;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;

/** Diálogos acordes al estilo de la app (fondo oscuro #1e1832,
 *  rosa #f0568f, lavanda #bcabf5, esquinas redondeadas), en vez
 *  del diálogo genérico de Android. */
public final class AppStyle {

    public static final int CARD = Color.parseColor("#1e1832");
    public static final int PINK = Color.parseColor("#f0568f");
    public static final int LAV = Color.parseColor("#bcabf5");
    public static final int INK = Color.parseColor("#f3effc");
    public static final int MUTED = Color.parseColor("#b6aad6");

    private AppStyle() {}

    public interface Action { void run(); }

    /** Muestra un diálogo del estilo de la app. positive/negative
     *  pueden ser null; las acciones corren al pulsar. */
    public static void showDialog(Activity activity, String title, String message,
                                  String positiveText, final Action positive,
                                  String negativeText, final Action negative) {
        final AlertDialog dialog = new AlertDialog.Builder(activity).create();

        LinearLayout box = new LinearLayout(activity);
        box.setOrientation(LinearLayout.VERTICAL);
        int pad = dp(activity, 22);
        box.setPadding(pad, pad, pad, pad);
        GradientDrawable bg = new GradientDrawable();
        bg.setColor(CARD);
        bg.setCornerRadius(dp(activity, 22));
        bg.setStroke(dp(activity, 1), Color.parseColor("#372d57"));
        box.setBackground(bg);

        TextView titleView = new TextView(activity);
        titleView.setText(title);
        titleView.setTextColor(INK);
        titleView.setTextSize(20);
        titleView.setTypeface(font(activity, true, 800));
        box.addView(titleView);

        ScrollView scroll = new ScrollView(activity);
        TextView messageView = new TextView(activity);
        messageView.setText(message);
        messageView.setTextColor(MUTED);
        messageView.setTextSize(16);
        messageView.setTypeface(font(activity, false, 600));
        messageView.setPadding(0, dp(activity, 12), 0, dp(activity, 6));
        scroll.addView(messageView);
        LinearLayout.LayoutParams scrollParams = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        scrollParams.weight = 1f;
        box.addView(scroll, scrollParams);

        LinearLayout buttons = new LinearLayout(activity);
        buttons.setOrientation(LinearLayout.HORIZONTAL);
        buttons.setGravity(Gravity.END);
        buttons.setPadding(0, dp(activity, 14), 0, 0);
        if (negativeText != null) {
            Button neg = button(activity, negativeText, false);
            neg.setOnClickListener(new View.OnClickListener() {
                @Override public void onClick(View v) {
                    dialog.dismiss();
                    if (negative != null) negative.run();
                }
            });
            buttons.addView(neg);
        }
        if (positiveText != null) {
            Button pos = button(activity, positiveText, true);
            LinearLayout.LayoutParams posParams = new LinearLayout.LayoutParams(
                    ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
            posParams.leftMargin = dp(activity, 10);
            pos.setOnClickListener(new View.OnClickListener() {
                @Override public void onClick(View v) {
                    dialog.dismiss();
                    if (positive != null) positive.run();
                }
            });
            buttons.addView(pos, posParams);
        }
        box.addView(buttons);

        dialog.setView(box);
        dialog.show();
        if (dialog.getWindow() != null) {
            dialog.getWindow().setBackgroundDrawable(
                    new android.graphics.drawable.ColorDrawable(Color.TRANSPARENT));
        }
    }

    private static Button button(Activity activity, String text, boolean primary) {
        Button b = new Button(activity);
        b.setText(text);
        b.setAllCaps(false);
        b.setTextSize(16);
        b.setTypeface(font(activity, true, 700));
        GradientDrawable bg = new GradientDrawable();
        bg.setCornerRadius(dp(activity, 999));
        if (primary) {
            bg.setColor(PINK);
            b.setTextColor(Color.WHITE);
        } else {
            bg.setColor(Color.TRANSPARENT);
            bg.setStroke(dp(activity, 1), LAV);
            b.setTextColor(LAV);
        }
        b.setBackground(bg);
        b.setPadding(dp(activity, 20), dp(activity, 8), dp(activity, 20), dp(activity, 8));
        return b;
    }

    /** Baloo 2 para títulos, Nunito para texto; peso variable en
     *  Android 9+, negrita del sistema como respaldo. */
    public static Typeface font(Activity activity, boolean display, int weight) {
        try {
            Typeface base = activity.getResources().getFont(
                    display ? R.font.baloo2 : R.font.nunito);
            if (Build.VERSION.SDK_INT >= 28) {
                return Typeface.create(base, weight, false);
            }
            return Typeface.create(base, weight >= 700 ? Typeface.BOLD : Typeface.NORMAL);
        } catch (Exception e) {
            return Typeface.create(Typeface.DEFAULT,
                    weight >= 700 ? Typeface.BOLD : Typeface.NORMAL);
        }
    }

    public static int dp(Activity activity, int value) {
        return Math.round(value * activity.getResources().getDisplayMetrics().density);
    }
}
