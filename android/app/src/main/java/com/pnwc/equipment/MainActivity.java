package com.pnwc.equipment;

import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.webkit.WebView;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.JSObject;
import com.getcapacitor.Logger;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginHandle;
import com.getcapacitor.WebViewListener;

/**
 * The logo splash stays up (launchAutoHide: false) until the live site's
 * animated splash takes over and calls SplashScreen.hide(). This activity
 * hides it in the two cases the site can't: the offline page (Capacitor's JS
 * bridge isn't available there) and, as a backstop, a site that never loads.
 */
public class MainActivity extends BridgeActivity {

    private static final long SPLASH_TIMEOUT_MS = 10000;

    private final Handler handler = new Handler(Looper.getMainLooper());
    private boolean splashHidden = false;

    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(SplashInfoPlugin.class);
        registerPlugin(FingerprintPlugin.class);
        super.onCreate(savedInstanceState);

        bridge.addWebViewListener(
            new WebViewListener() {
                @Override
                public void onPageLoaded(WebView webView) {
                    String url = webView.getUrl();
                    if (url != null && url.equals(bridge.getErrorUrl())) hideSplash();
                }
            }
        );
        handler.postDelayed(this::hideSplash, SPLASH_TIMEOUT_MS);
    }

    @Override
    public void onDestroy() {
        handler.removeCallbacksAndMessages(null);
        super.onDestroy();
    }

    private void hideSplash() {
        if (splashHidden) return;
        splashHidden = true;
        handler.removeCallbacksAndMessages(null);

        PluginHandle splash = bridge.getPlugin("SplashScreen");
        if (splash == null) return;
        try {
            JSObject options = new JSObject();
            options.put("fadeOutDuration", 200);
            splash.invoke("hide", new NativeCall("hide", options));
        } catch (Exception e) {
            Logger.error("Couldn't hide the splash screen", e);
        }
    }

    /** A plugin call made from Java: there is no JavaScript caller to answer. */
    private static class NativeCall extends PluginCall {

        NativeCall(String method, JSObject data) {
            super(null, "SplashScreen", PluginCall.CALLBACK_ID_DANGLING, method, data);
        }

        @Override
        public void resolve() {}

        @Override
        public void resolve(JSObject data) {}

        @Override
        public void reject(String msg, String code, Exception ex, JSObject data) {}
    }
}
