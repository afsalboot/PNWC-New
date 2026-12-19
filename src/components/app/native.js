"use client";

import { Capacitor } from "@capacitor/core";
import { Directory, Filesystem } from "@capacitor/filesystem";
import { Haptics, ImpactStyle, NotificationType } from "@capacitor/haptics";
import { Share } from "@capacitor/share";

/** True inside the Android/iOS shell, false in a browser. */
export function isNativeApp() {
  return Capacitor.isNativePlatform();
}

/** Short vibration for a finished action. Does nothing in a browser. */
export async function hapticSuccess() {
  if (!isNativeApp()) return;
  try {
    await Haptics.notification({ type: NotificationType.Success });
  } catch {
    // Haptics are optional feedback; ignore devices without a vibrator.
  }
}

/** Light tap, for presses such as the Lend button. */
export async function hapticTap() {
  if (!isNativeApp()) return;
  try {
    await Haptics.impact({ style: ImpactStyle.Light });
  } catch {
    // Optional feedback.
  }
}

/**
 * Saves a file and lets the user send it on. In the app it is written to
 * Documents/PNWC and the share sheet opens; in a browser it downloads.
 * Returns a message for the UI.
 */
export async function saveAndShareFile(blob, fileName) {
  if (!isNativeApp()) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    return `${fileName} downloaded.`;
  }

  let uri;
  try {
    const result = await Filesystem.writeFile({
      path: `PNWC/${fileName}`,
      data: await blobToBase64(blob),
      directory: Directory.Documents,
      recursive: true,
    });
    uri = result.uri;
  } catch {
    return `Could not save ${fileName}. Please try again.`;
  }

  try {
    const { value: canShare } = await Share.canShare();
    if (canShare) await Share.share({ title: fileName, files: [uri], dialogTitle: `Share ${fileName}` });
  } catch {
    // Closing the share sheet rejects; the file is already saved.
  }

  return `Saved ${fileName} in Documents/PNWC.`;
}

async function blobToBase64(blob) {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  const chunkSize = 0x8000;
  let binary = "";

  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + chunkSize));
  }

  return btoa(binary);
}
