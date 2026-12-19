"use client";

import { registerPlugin } from "@capacitor/core";
import { request } from "./constants";
import { isNativeApp } from "./native";

/**
 * Fingerprint sign-in for the Android app (FingerprintPlugin.java). In a
 * browser, or an app build without the plugin, everything reports
 * "not available" and the password login is the only option.
 *
 * Turning it on asks the server for a device key (/api/auth/device-key) and
 * saves it on the phone behind the fingerprint. Signing in unlocks the key
 * with the fingerprint and trades it for a session (/api/auth/device-login).
 * Signing out keeps the key, so the fingerprint works again next time.
 */
const PnwcFingerprint = registerPlugin("PnwcFingerprint");

const declinedKey = "pnwc-fingerprint-declined";
const unavailable = { available: false, saved: false, keyId: null, name: null, username: null };

/** { available, saved, keyId, name, username } for this phone. */
export async function getFingerprintStatus() {
  if (!isNativeApp()) return unavailable;
  try {
    return { ...unavailable, ...(await PnwcFingerprint.status()) };
  } catch {
    return unavailable;
  }
}

/** True when the phone is set up for this user's fingerprint sign-in. */
export function isSavedFor(status, user) {
  return Boolean(status.saved && user && status.username === user.username);
}

/** Whether to offer turning it on after a password sign-in. */
export function shouldOfferFingerprint(status, user) {
  if (!status.available || isSavedFor(status, user)) return false;
  return localStorage.getItem(declinedKey) !== user.username;
}

export function declineFingerprint(user) {
  localStorage.setItem(declinedKey, user.username);
}

/**
 * Turns it on for the signed-in user (asks for the fingerprint). Resolves
 * false if the person cancelled the prompt.
 */
export async function enableFingerprint(user) {
  const previous = await getFingerprintStatus();
  const response = await request("/api/auth/device-key", { method: "POST" });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || "Couldn't turn on fingerprint sign-in. Please try again.");

  try {
    await PnwcFingerprint.enable({ token: data.token, keyId: data.keyId, name: user.name, username: user.username });
  } catch (error) {
    await deleteServerKey(data.keyId);
    if (error.code === "cancelled") return false;
    throw new Error(error.message || "Couldn't turn on fingerprint sign-in.");
  }

  // Turned on again for the same account: retire the key it replaced. (A
  // replaced key of another account can't be removed from here; it expires.)
  if (previous.keyId && previous.keyId !== data.keyId && previous.username === user.username) {
    await deleteServerKey(previous.keyId);
  }
  localStorage.removeItem(declinedKey);
  return true;
}

/** Turns it off on this phone. */
export async function disableFingerprint() {
  const status = await getFingerprintStatus();
  if (status.keyId) await deleteServerKey(status.keyId);
  await PnwcFingerprint.disable();
}

/**
 * Asks for the fingerprint and signs in. Resolves the user, or null if the
 * person cancelled. Throws with a readable message otherwise.
 */
export async function signInWithFingerprint() {
  let token;
  try {
    ({ token } = await PnwcFingerprint.unlock());
  } catch (error) {
    if (error.code === "cancelled") return null;
    if (error.code === "invalidated" || error.code === "not_set_up") {
      const turnedOff = new Error(error.message);
      turnedOff.turnedOff = true;
      throw turnedOff;
    }
    if (error.code === "locked_out") throw new Error("Too many attempts. Wait a moment, or sign in with your password.");
    throw new Error(error.message || "Fingerprint sign-in didn't work. Sign in with your password.");
  }

  const response = await request("/api/auth/device-login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ token }),
  });
  const data = await response.json().catch(() => ({}));
  if (response.ok) return data.user;

  if (data.code === "device_key_invalid") {
    await PnwcFingerprint.disable().catch(() => {});
    const error = new Error("Fingerprint sign-in has expired or was turned off. Sign in with your password.");
    error.turnedOff = true;
    throw error;
  }
  throw new Error(data.message || "Couldn't sign in. Please try again.");
}

async function deleteServerKey(keyId) {
  try {
    await request("/api/auth/device-key", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ keyId }),
    });
  } catch {
    // Offline: the unused key expires on its own.
  }
}
