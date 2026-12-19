package com.pnwc.equipment;

import android.content.Context;
import android.content.SharedPreferences;
import android.os.Build;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyPermanentlyInvalidatedException;
import android.security.keystore.KeyProperties;
import android.util.Base64;
import androidx.biometric.BiometricManager;
import androidx.biometric.BiometricPrompt;
import androidx.core.content.ContextCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.nio.charset.StandardCharsets;
import java.security.KeyStore;
import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;

/**
 * Fingerprint sign-in (used by src/components/app/fingerprint.js).
 *
 * The server gives the phone a device key. It is stored encrypted with an
 * Android Keystore key that can only be used right after a fingerprint check,
 * and that Android deletes if the phone's fingerprints change. One account per
 * phone: turning it on for another account replaces the saved one.
 */
@CapacitorPlugin(name = "PnwcFingerprint")
public class FingerprintPlugin extends Plugin {

    private static final String KEY_ALIAS = "pnwc_fingerprint_login";
    private static final String KEYSTORE = "AndroidKeyStore";
    private static final String TRANSFORMATION = "AES/GCM/NoPadding";
    private static final int AUTHENTICATORS = BiometricManager.Authenticators.BIOMETRIC_STRONG;

    private interface OnUnlocked {
        void run(Cipher cipher) throws Exception;
    }

    /** { available, saved, keyId, name, username } */
    @PluginMethod
    public void status(PluginCall call) {
        SharedPreferences saved = prefs();
        JSObject result = new JSObject();
        result.put("available", BiometricManager.from(getContext()).canAuthenticate(AUTHENTICATORS) == BiometricManager.BIOMETRIC_SUCCESS);
        result.put("saved", saved.contains("data"));
        result.put("keyId", saved.getString("keyId", null));
        result.put("name", saved.getString("name", null));
        result.put("username", saved.getString("username", null));
        call.resolve(result);
    }

    /** Asks for the fingerprint, then saves { token, keyId, name, username }. */
    @PluginMethod
    public void enable(PluginCall call) {
        String token = call.getString("token");
        if (token == null || token.isEmpty()) {
            call.reject("A device key is required", "invalid");
            return;
        }

        Cipher cipher;
        try {
            cipher = Cipher.getInstance(TRANSFORMATION);
            cipher.init(Cipher.ENCRYPT_MODE, createKey());
        } catch (Exception e) {
            call.reject("Fingerprint sign-in isn't available on this phone", "unavailable", e);
            return;
        }

        authenticate(call, cipher, "Turn on fingerprint sign-in", "Touch the sensor to confirm", "Cancel", (unlocked) -> {
            byte[] encrypted = unlocked.doFinal(token.getBytes(StandardCharsets.UTF_8));
            prefs()
                .edit()
                .putString("data", Base64.encodeToString(encrypted, Base64.NO_WRAP))
                .putString("iv", Base64.encodeToString(unlocked.getIV(), Base64.NO_WRAP))
                .putString("keyId", call.getString("keyId"))
                .putString("name", call.getString("name"))
                .putString("username", call.getString("username"))
                .apply();
            call.resolve();
        });
    }

    /** Asks for the fingerprint and returns { token }. */
    @PluginMethod
    public void unlock(PluginCall call) {
        SharedPreferences saved = prefs();
        String data = saved.getString("data", null);
        String iv = saved.getString("iv", null);
        if (data == null || iv == null) {
            call.reject("Fingerprint sign-in isn't set up", "not_set_up");
            return;
        }

        Cipher cipher;
        try {
            KeyStore keyStore = KeyStore.getInstance(KEYSTORE);
            keyStore.load(null);
            SecretKey key = (SecretKey) keyStore.getKey(KEY_ALIAS, null);
            if (key == null) throw new KeyPermanentlyInvalidatedException();
            cipher = Cipher.getInstance(TRANSFORMATION);
            cipher.init(Cipher.DECRYPT_MODE, key, new GCMParameterSpec(128, Base64.decode(iv, Base64.NO_WRAP)));
        } catch (KeyPermanentlyInvalidatedException e) {
            // The phone's fingerprints changed, so the saved key can't be opened.
            clear();
            call.reject("Fingerprints on this phone have changed. Sign in with your password to turn it on again.", "invalidated");
            return;
        } catch (Exception e) {
            call.reject("Fingerprint sign-in isn't available on this phone", "unavailable", e);
            return;
        }

        authenticate(call, cipher, "Sign in to PNWC", "Touch the sensor to sign in", "Use password", (unlocked) -> {
            byte[] token = unlocked.doFinal(Base64.decode(data, Base64.NO_WRAP));
            JSObject result = new JSObject();
            result.put("token", new String(token, StandardCharsets.UTF_8));
            call.resolve(result);
        });
    }

    /** Forgets the saved sign-in on this phone. */
    @PluginMethod
    public void disable(PluginCall call) {
        clear();
        call.resolve();
    }

    private void authenticate(PluginCall call, Cipher cipher, String title, String subtitle, String cancelLabel, OnUnlocked onUnlocked) {
        getActivity()
            .runOnUiThread(() -> {
                BiometricPrompt prompt = new BiometricPrompt(
                    getActivity(),
                    ContextCompat.getMainExecutor(getContext()),
                    new BiometricPrompt.AuthenticationCallback() {
                        @Override
                        public void onAuthenticationSucceeded(BiometricPrompt.AuthenticationResult result) {
                            BiometricPrompt.CryptoObject crypto = result.getCryptoObject();
                            try {
                                if (crypto == null || crypto.getCipher() == null) throw new IllegalStateException("No cipher");
                                onUnlocked.run(crypto.getCipher());
                            } catch (Exception e) {
                                call.reject("Couldn't read the saved sign-in. Sign in with your password.", "failed", e);
                            }
                        }

                        @Override
                        public void onAuthenticationError(int code, CharSequence message) {
                            call.reject(message.toString(), errorCode(code));
                        }
                    }
                );

                BiometricPrompt.PromptInfo info = new BiometricPrompt.PromptInfo.Builder()
                    .setTitle(title)
                    .setSubtitle(subtitle)
                    .setNegativeButtonText(cancelLabel)
                    .setAllowedAuthenticators(AUTHENTICATORS)
                    .build();
                prompt.authenticate(info, new BiometricPrompt.CryptoObject(cipher));
            });
    }

    private static String errorCode(int code) {
        switch (code) {
            case BiometricPrompt.ERROR_USER_CANCELED:
            case BiometricPrompt.ERROR_NEGATIVE_BUTTON:
            case BiometricPrompt.ERROR_CANCELED:
                return "cancelled";
            case BiometricPrompt.ERROR_LOCKOUT:
            case BiometricPrompt.ERROR_LOCKOUT_PERMANENT:
                return "locked_out";
            default:
                return "failed";
        }
    }

    private SecretKey createKey() throws Exception {
        KeyGenParameterSpec.Builder spec = new KeyGenParameterSpec.Builder(
            KEY_ALIAS,
            KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT
        )
            .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
            .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
            .setKeySize(256)
            .setUserAuthenticationRequired(true)
            .setInvalidatedByBiometricEnrollment(true);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            spec.setUserAuthenticationParameters(0, KeyProperties.AUTH_BIOMETRIC_STRONG);
        }
        KeyGenerator generator = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, KEYSTORE);
        generator.init(spec.build());
        return generator.generateKey();
    }

    private void clear() {
        prefs().edit().clear().apply();
        try {
            KeyStore keyStore = KeyStore.getInstance(KEYSTORE);
            keyStore.load(null);
            keyStore.deleteEntry(KEY_ALIAS);
        } catch (Exception ignored) {
            // Nothing saved to delete.
        }
    }

    private SharedPreferences prefs() {
        return getContext().getSharedPreferences("pnwc_fingerprint", Context.MODE_PRIVATE);
    }
}
