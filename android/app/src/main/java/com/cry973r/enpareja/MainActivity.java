package com.cry973r.enpareja;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.view.View;
import android.view.ViewGroup;
import android.widget.Button;
import android.widget.LinearLayout;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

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

        webView.setWebChromeClient(new WebChromeClient());
        webView.setWebViewClient(new WebViewClient() {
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

        // Barra inferior con la versión y el botón de buscar
        // actualizaciones a mano, sin esperar a la automática.
        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setBackgroundColor(Color.parseColor("#120e1f"));
        webView.setLayoutParams(new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, 0, 1f));
        root.addView(webView);
        Button updateBtn = new Button(this);
        updateBtn.setText("En pareja " + Updater.installedVersionName(this)
                + " · Buscar actualizaciones");
        updateBtn.setTextColor(Color.parseColor("#cdbffa"));
        updateBtn.setBackgroundColor(Color.parseColor("#1d1733"));
        updateBtn.setAllCaps(false);
        final Activity self = this;
        updateBtn.setOnClickListener(new View.OnClickListener() {
            @Override public void onClick(View v) {
                Updater.checkManually(self);
            }
        });
        root.addView(updateBtn, new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.WRAP_CONTENT));
        setContentView(root);

        if (savedInstanceState != null) {
            webView.restoreState(savedInstanceState);
        } else {
            webView.loadUrl(SERVICE_URL);
        }

        Updater.checkOnLaunch(this);
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        if (intent != null && "com.cry973r.enpareja.INSTALL_RESULT".equals(intent.getAction())) {
            int status = intent.getIntExtra(
                    android.content.pm.PackageInstaller.EXTRA_STATUS, -1);
            if (status == android.content.pm.PackageInstaller.STATUS_PENDING_USER_ACTION) {
                Intent confirm = intent.getParcelableExtra(Intent.EXTRA_INTENT);
                if (confirm != null) startActivity(confirm);
            }
        }
    }

    /** El servicio se queda dentro; WhatsApp y demás enlaces salen a su app. */
    private boolean handleUrl(Uri uri) {
        String host = uri.getHost();
        if (SERVICE_HOST.equals(host)) return false;
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, uri));
        } catch (Exception ignored) {
            // Sin app para ese enlace: no hacer nada.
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
