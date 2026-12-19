package com.pnwc.equipment;

import android.view.View;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Tells the web splash (AnimatedSplash.jsx) where the native splash's logo
 * mark is, so the web one can start in the same place. The native splash
 * centres the mark on the whole screen, but the WebView sits between the
 * system bars, so its own centre is lower.
 */
@CapacitorPlugin(name = "PnwcSplash")
public class SplashInfoPlugin extends Plugin {

    @PluginMethod
    public void markCenter(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            View screen = getActivity().getWindow().getDecorView();
            View webView = getBridge().getWebView();
            int[] screenAt = new int[2];
            int[] webViewAt = new int[2];
            screen.getLocationOnScreen(screenAt);
            webView.getLocationOnScreen(webViewAt);
            // CSS pixels in the WebView are density-independent pixels.
            float density = getContext().getResources().getDisplayMetrics().density;

            JSObject center = new JSObject();
            center.put("x", (screenAt[0] + screen.getWidth() / 2f - webViewAt[0]) / density);
            center.put("y", (screenAt[1] + screen.getHeight() / 2f - webViewAt[1]) / density);
            call.resolve(center);
        });
    }
}
