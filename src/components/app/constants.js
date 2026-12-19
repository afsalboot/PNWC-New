/**
 * Primary navigation. `bottomNav: false` keeps an item out of the phone tab bar
 * (which has room for four tabs plus the central "Lend" button).
 * Add `roles: ["super_admin", ...]` to restrict an item.
 */
export const views = [
  { label: "Home", href: "/dashboard", icon: "dashboard" },
  { label: "Transactions", href: "/transactions", icon: "transactions" },
  { label: "Returns", href: "/returns", icon: "returns", bottomNav: false },
  { label: "Borrowers", href: "/borrowers", icon: "borrowers" },
  { label: "Equipment", href: "/equipment", icon: "equipment" },
];

export const categories = [
  "Wheelchair",
  "Hospital Bed",
  "Walker",
  "Crutches",
  "Oxygen Concentrator",
  "Nebulizer",
  "Air Mattress",
  "Suction Machine",
  "Monitor",
  "Other",
];

export const conditions = ["Excellent", "Good", "Fair", "Repair Needed"];

export const emptyBorrower = {
  name: "",
  code: "",
  phone: "",
  addressLine1: "",
  addressLine2: "",
  city: "",
  state: "",
  pincode: "",
  notes: "",
};

export const emptyEquipment = {
  name: "",
  code: "",
  category: "Wheelchair",
  totalStock: 1,
  availableStock: 1,
  condition: "Good",
  status: "Available",
  description: "",
  image: "",
};

export const emptyTransaction = {
  borrowerId: "",
  equipmentId: "",
  quantity: 1,
  issuedBy: "",
  notes: "",
};

/**
 * A small square version of a Cloudinary photo (size in CSS px, doubled for
 * sharp screens), so lists don't download full-size uploads. Other URLs are
 * returned as they are.
 */
export function thumbnailUrl(url, size = 48) {
  if (!url || !url.includes("res.cloudinary.com") || !url.includes("/upload/")) return url;
  const px = size * 2;
  return url.replace("/upload/", `/upload/c_fill,w_${px},h_${px},f_auto,q_auto/`);
}

export function formatRole(role) {
  return String(role || "volunteer")
    .trim()
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export const offlineMessage = "You're offline. Check your internet connection and try again.";
export const unreachableMessage = "Can't reach the PNWC server. Try again in a moment.";

/**
 * fetch() that turns a network failure (offline, server unreachable) into an
 * Error with a readable message and `network: true`, instead of the browser's
 * "Failed to fetch" TypeError. HTTP errors still resolve as usual.
 */
export const slowMessage = "The server is taking too long to respond. Please try again.";
export const signedOutEvent = "pnwc:signed-out";

/**
 * Gives up after `timeout` ms (default 20 s; pass a `signal` to manage it
 * yourself) so a stalled connection can't leave a page loading forever.
 */
export async function request(input, { timeout = 20_000, ...init } = {}) {
  try {
    return await fetch(input, { signal: AbortSignal.timeout(timeout), ...init });
  } catch (cause) {
    if (cause?.name === "AbortError") throw cause;
    const offline = typeof navigator !== "undefined" && navigator.onLine === false;
    const message = offline ? offlineMessage : cause?.name === "TimeoutError" ? slowMessage : unreachableMessage;
    const error = new Error(message, { cause });
    error.network = true;
    throw error;
  }
}

export async function api(path, options) {
  const response = await request(path, {
    headers: { "Content-Type": "application/json" },
    cache: "no-store",
    ...options,
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    // The session ended (expired, signed out elsewhere, role changed):
    // AuthContext sends the person back to the login page.
    if (response.status === 401) window.dispatchEvent(new Event(signedOutEvent));
    throw new Error(data.message || "Request failed");
  }
  return data;
}

export async function uploadImage(file, folder) {
  const formData = new FormData();
  formData.append("image", file);
  formData.append("folder", folder);
  const response = await request("/api/upload", {
    method: "POST",
    body: formData,
    timeout: 90_000, // photos on a slow connection
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.message || "Upload failed");
  }
  return data.url;
}

export function filterRows(rows, term, keys) {
  const value = term.trim().toLowerCase();
  if (!value) return rows;
  return rows.filter((row) => keys.some((key) => String(row[key] || "").toLowerCase().includes(value)));
}

export function formatDate(value) {
  if (!value) return "";
  return new Intl.DateTimeFormat("en-IN", { dateStyle: "medium" }).format(new Date(value));
}
