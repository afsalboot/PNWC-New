"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, ImagePlus, LogOut, Pencil, Save, ShieldAlert, ShieldCheck, Trash2, X } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { api, formatRole, uploadImage } from "@/components/app/constants";
import { getInitials } from "@/components/app/navigation";
import { AppLayout, AsyncForm, ConfirmationDialog, Field, FormAlert, LoadingButton } from "@/components/app/ui";
import { TeamManagement } from "@/components/app/TeamManagement";
import { FingerprintSetting } from "@/components/app/FingerprintLogin";

export default function ProfilePage() {
  const { user, loading: authLoading, logout, refreshUser } = useAuth();
  const [message, setMessage] = useState("");

  return (
    <AppLayout activeView="Profile" title="Your profile" loading={authLoading} message={message}>
      <ProfileForm key={user?.id || "profile"} user={user} logout={logout} refreshUser={refreshUser} setMessage={setMessage} />
      {user?.role === "super_admin" && <TeamManagement currentUser={user} />}
    </AppLayout>
  );
}

function ProfileForm({ user, logout, refreshUser, setMessage }) {
  const [uploading, setUploading] = useState(false);
  const [editing, setEditing] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [photoMenuOpen, setPhotoMenuOpen] = useState(false);
  const [photoError, setPhotoError] = useState("");
  const [loggingOut, setLoggingOut] = useState(false);
  const photoMenuRef = useRef(null);
  const photoInputRef = useRef(null);
  const [form, setForm] = useState({
    name: user?.name || "",
    username: user?.username || "",
    email: user?.email || "",
    phone: user?.phone || "",
    profileImage: user?.profileImage || "",
  });

  useEffect(() => {
    if (!photoMenuOpen) return;
    function closePhotoMenu(event) {
      if (!photoMenuRef.current?.contains(event.target)) setPhotoMenuOpen(false);
    }
    function closeFromKeyboard(event) {
      if (event.key === "Escape") setPhotoMenuOpen(false);
    }
    document.addEventListener("pointerdown", closePhotoMenu);
    document.addEventListener("keydown", closeFromKeyboard);
    return () => {
      document.removeEventListener("pointerdown", closePhotoMenu);
      document.removeEventListener("keydown", closeFromKeyboard);
    };
  }, [photoMenuOpen]);

  function updateProfile(key, value) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function uploadProfileImage(file) {
    if (!file) return;
    setPhotoError("");
    setUploading(true);
    try {
      const image = await uploadImage(file, "profiles");
      updateProfile("profileImage", image);
      setEditing(true);
      setMessage("New profile photo selected. Save changes to keep it.");
    } catch (error) {
      setPhotoError(error.message || "Unable to upload this photo.");
    } finally {
      setUploading(false);
      if (photoInputRef.current) photoInputRef.current.value = "";
    }
  }

  function removeProfileImage() {
    updateProfile("profileImage", "");
    setEditing(true);
    setPhotoMenuOpen(false);
    setPhotoError("");
    setMessage("Profile photo removed. Save changes to confirm.");
  }

  async function saveProfile(event) {
    event.preventDefault();
    await api("/api/profile", {
      method: "PATCH",
      body: JSON.stringify(form),
    });
    await refreshUser();
    setPhotoMenuOpen(false);
    setEditing(false);
    setMessage("Profile updated.");
  }

  function cancelEditing() {
    setForm({
      name: user?.name || "",
      username: user?.username || "",
      email: user?.email || "",
      phone: user?.phone || "",
      profileImage: user?.profileImage || "",
    });
    setPhotoMenuOpen(false);
    setEditing(false);
    setPhotoError("");
  }

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await logout();
    } catch (error) {
      setMessage(error.message || "Could not sign out. Please try again.");
    } finally {
      setLoggingOut(false);
    }
  }

  async function deleteOwnAccount() {
    await api("/api/profile", { method: "DELETE" });
    setDeletingAccount(false);
    await logout();
  }

  return (
    <>
      <section className="card w-full max-w-4xl p-4 sm:p-6">
        <div className="flex min-w-0 items-start gap-4">
          <div className="relative shrink-0" ref={photoMenuRef}>
            <button
              type="button"
              className="group relative grid size-20 place-items-center overflow-hidden rounded-2xl bg-brand-100 p-0 text-brand-900 sm:size-24"
              onClick={() => { setEditing(true); setPhotoMenuOpen((open) => !open); }}
              aria-label="Change profile photo"
              aria-expanded={photoMenuOpen}
              aria-haspopup="menu"
              disabled={uploading}
            >
              {form.profileImage ? <img src={form.profileImage} alt="" className="size-full object-cover" /> : <span className="text-2xl font-bold">{getInitials(user?.name || user?.username)}</span>}
              <span className="absolute inset-0 grid place-items-center bg-black/45 text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                {uploading ? <span className="size-5 animate-spin rounded-full border-2 border-current border-r-transparent" /> : <Camera className="size-5" />}
              </span>
            </button>
            <span className="pointer-events-none absolute -right-1 -bottom-1 grid size-7 place-items-center rounded-full bg-brand-900 text-white ring-2 ring-surface" aria-hidden="true"><Camera className="size-3.5" /></span>
            <input ref={photoInputRef} className="sr-only" type="file" accept="image/*" tabIndex={-1} onChange={(event) => uploadProfileImage(event.target.files?.[0])} />
            {photoMenuOpen && (
              <div className="absolute top-[calc(100%+8px)] left-0 z-30 grid w-52 gap-0.5 rounded-2xl border border-line bg-surface p-1.5 shadow-raised animate-pop-in" role="menu" aria-label="Profile photo">
                <button type="button" className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-left text-sm font-medium text-ink hover:bg-subtle" role="menuitem" onClick={() => { setPhotoMenuOpen(false); photoInputRef.current?.click(); }} disabled={uploading}><ImagePlus className="size-[18px] text-muted" /><span>Upload new photo</span></button>
                {form.profileImage && <button type="button" className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-left text-sm font-medium text-rose-700 hover:bg-rose-50" role="menuitem" onClick={removeProfileImage}><Trash2 className="size-[18px]" /><span>Remove photo</span></button>}
              </div>
            )}
          </div>
          <div className="min-w-0 flex-1 pt-1">
            <h2 className="m-0 truncate font-display text-xl font-bold tracking-tight text-ink sm:text-2xl">{user?.name || "PNWC user"}</h2>
            <p className="mt-0.5 mb-0 truncate text-sm text-muted">@{editing ? form.username : user?.username}</p>
            <div className="mt-2.5 flex flex-wrap gap-2">
              <span className="badge bg-brand-50 text-brand-700 ring-1 ring-brand-200 ring-inset">{formatRole(user?.role)}</span>
              <span className="badge bg-subtle text-muted ring-1 ring-line ring-inset before:hidden"><ShieldCheck className="size-3.5" />Active account</span>
            </div>
          </div>
          {!editing && (
            <button type="button" className="btn btn-secondary btn-sm shrink-0" onClick={() => { setPhotoMenuOpen(false); setEditing(true); }}>
              <Pencil /><span className="hidden sm:inline">Edit profile</span>
            </button>
          )}
        </div>

        {photoError && <FormAlert className="mt-4">{photoError}</FormAlert>}

        {editing ? (
          <AsyncForm className="mt-6 grid grid-cols-1 gap-4 border-t border-line pt-5 sm:grid-cols-2" onSubmit={saveProfile}>
            <Field label="Full name" value={form.name} onChange={(value) => updateProfile("name", value)} required autoComplete="name" />
            <Field label="Username" value={form.username} onChange={(value) => updateProfile("username", value.toLowerCase())} required autoComplete="username" autoCapitalize="none" />
            <Field label="Email" type="email" value={form.email} onChange={(value) => updateProfile("email", value)} autoComplete="email" />
            <Field label="Phone" type="tel" value={form.phone} onChange={(value) => updateProfile("phone", value)} autoComplete="tel" />
            <div className="col-span-full flex gap-2 *:flex-1 sm:justify-end sm:*:flex-none">
              <button type="button" className="btn btn-secondary" onClick={cancelEditing} disabled={uploading}><X /><span>Cancel</span></button>
              <LoadingButton disabled={uploading}><Save /><span>{uploading ? "Uploading photo…" : "Save changes"}</span></LoadingButton>
            </div>
          </AsyncForm>
        ) : (
          <dl className="mt-6 grid grid-cols-1 gap-x-6 border-t border-line sm:grid-cols-2">
            {[["Full name", user?.name], ["Username", user?.username && `@${user.username}`], ["Email", user?.email], ["Phone", user?.phone]].map(([label, value]) => (
              <div className="grid gap-1 border-b border-line py-3 last:border-b-0 sm:[&:nth-last-child(2)]:border-b-0" key={label}>
                <dt className="text-xs font-medium text-muted">{label}</dt>
                <dd className="m-0 truncate text-sm font-semibold text-ink">{value || <span className="font-normal text-faint">Not added</span>}</dd>
              </div>
            ))}
          </dl>
        )}
      </section>

      <FingerprintSetting user={user} />

      <section className="card flex w-full max-w-4xl flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="flex min-w-0 items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-subtle text-muted"><LogOut className="size-[18px]" /></span>
          <div><h2 className="m-0 text-base font-semibold text-ink">Sign out</h2><p className="mt-0.5 mb-0 text-sm text-muted">End your session on this device.</p></div>
        </div>
        <LoadingButton type="button" variant="secondary" loading={loggingOut} onClick={handleLogout}><LogOut /><span>Sign out</span></LoadingButton>
      </section>

      <section className="flex w-full max-w-4xl flex-col gap-4 rounded-card border border-rose-200 bg-rose-50/60 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="flex min-w-0 items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-rose-100 text-rose-700"><ShieldAlert className="size-5" /></span>
          <div><h2 className="m-0 text-base font-semibold text-rose-950">Delete account</h2><p className="mt-0.5 mb-0 text-sm text-rose-900/75">Your login is removed permanently. Transaction history is kept.</p></div>
        </div>
        <button type="button" className="btn btn-danger-outline shrink-0" onClick={() => setDeletingAccount(true)}><Trash2 /><span>Delete account</span></button>
      </section>

      {deletingAccount && (
        <ConfirmationDialog
          title="Delete your account?"
          message="This permanently removes your PNWC login. Transaction records connected to your name will remain in history."
          details={`@${user?.username}`}
          confirmLabel="Delete my account"
          onCancel={() => setDeletingAccount(false)}
          onConfirm={deleteOwnAccount}
        />
      )}
    </>
  );
}
