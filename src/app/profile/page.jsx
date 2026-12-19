"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AtSign, Camera, ChevronRight, ImagePlus, Mail, Pencil, Phone, Save, Settings, ShieldCheck, Trash2, UserRound, X } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { api, formatRole, uploadImage } from "@/components/app/constants";
import { getInitials } from "@/components/app/navigation";
import { AppLayout, AsyncForm, Field, FormAlert, LoadingButton, SectionHeader } from "@/components/app/ui";

export default function ProfilePage() {
  const { user, loading: authLoading, refreshUser } = useAuth();
  const [message, setMessage] = useState("");

  return (
    <AppLayout activeView="Profile" title="Your profile" loading={authLoading} message={message}>
      <ProfileDetails key={user?.id || "profile"} user={user} refreshUser={refreshUser} setMessage={setMessage} />
    </AppLayout>
  );
}

function ProfileDetails({ user, refreshUser, setMessage }) {
  const [uploading, setUploading] = useState(false);
  const [editing, setEditing] = useState(false);
  const [photoMenuOpen, setPhotoMenuOpen] = useState(false);
  const [photoError, setPhotoError] = useState("");
  const photoMenuRef = useRef(null);
  const photoInputRef = useRef(null);
  const [form, setForm] = useState(() => profileForm(user));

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

  function startEditing() {
    setPhotoMenuOpen(false);
    setEditing(true);
  }

  function cancelEditing() {
    setForm(profileForm(user));
    setPhotoMenuOpen(false);
    setEditing(false);
    setPhotoError("");
  }

  const details = [
    { label: "Full name", value: user?.name, icon: UserRound },
    { label: "Username", value: user?.username && `@${user.username}`, icon: AtSign },
    { label: "Email", value: user?.email, icon: Mail },
    { label: "Phone", value: user?.phone, icon: Phone },
  ];

  return (
    <div className="grid w-full max-w-4xl gap-4 sm:gap-5">
      <section className="card">
        <div className="h-24 rounded-t-card bg-linear-to-r from-brand-900 via-brand-700 to-accent-500 sm:h-32" aria-hidden="true" />
        <div className="px-4 pb-5 sm:px-6 sm:pb-6">
          <div className="-mt-10 flex items-end justify-between gap-3 sm:-mt-12">
            <div className="relative shrink-0" ref={photoMenuRef}>
              <button
                type="button"
                className="group relative grid size-20 place-items-center overflow-hidden rounded-2xl bg-brand-100 p-0 text-brand-900 ring-4 ring-surface sm:size-24"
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
              <span className="pointer-events-none absolute -right-1.5 -bottom-1.5 grid size-7 place-items-center rounded-full bg-brand-900 text-white ring-2 ring-surface" aria-hidden="true"><Camera className="size-3.5" /></span>
              <input ref={photoInputRef} className="sr-only" type="file" accept="image/*" tabIndex={-1} onChange={(event) => uploadProfileImage(event.target.files?.[0])} />
              {photoMenuOpen && (
                <div className="absolute top-[calc(100%+8px)] left-0 z-30 grid w-52 gap-0.5 rounded-2xl border border-line bg-surface p-1.5 shadow-raised animate-pop-in" role="menu" aria-label="Profile photo">
                  <button type="button" className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-left text-sm font-medium text-ink hover:bg-subtle" role="menuitem" onClick={() => { setPhotoMenuOpen(false); photoInputRef.current?.click(); }} disabled={uploading}><ImagePlus className="size-4.5 text-muted" /><span>Upload new photo</span></button>
                  {form.profileImage && <button type="button" className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-left text-sm font-medium text-rose-700 hover:bg-rose-50" role="menuitem" onClick={removeProfileImage}><Trash2 className="size-4.5" /><span>Remove photo</span></button>}
                </div>
              )}
            </div>
            {!editing && (
              <button type="button" className="btn btn-secondary btn-sm" onClick={startEditing}>
                <Pencil /><span>Edit profile</span>
              </button>
            )}
          </div>

          <h2 className="mt-4 mb-0 truncate font-display text-xl font-bold tracking-tight text-ink sm:text-2xl">{user?.name || "PNWC user"}</h2>
          <p className="mt-0.5 mb-0 truncate text-sm text-muted">@{editing ? form.username : user?.username}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <span className="badge bg-brand-50 text-brand-700 ring-1 ring-brand-200 ring-inset">{formatRole(user?.role)}</span>
            <span className="badge bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200 ring-inset before:hidden"><ShieldCheck className="size-3.5" />Active account</span>
          </div>
          {photoError && <FormAlert className="mt-4">{photoError}</FormAlert>}
        </div>
      </section>

      <section className="card p-4 sm:p-6">
        <SectionHeader icon={UserRound} title="Personal details" subtitle="How you appear to your team." />

        {editing ? (
          <AsyncForm className="mt-5 grid grid-cols-1 gap-4 border-t border-line pt-5 sm:grid-cols-2" onSubmit={saveProfile}>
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
          <dl className="mt-5 mb-0 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {details.map(({ label, value, icon: Icon }) => (
              <div className="flex min-w-0 items-center gap-3 rounded-2xl bg-subtle px-3.5 py-3" key={label}>
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-surface text-muted ring-1 ring-line"><Icon className="size-4" aria-hidden="true" /></span>
                <div className="min-w-0">
                  <dt className="text-xs font-medium text-muted">{label}</dt>
                  <dd className="m-0 truncate text-sm font-semibold text-ink">{value || <span className="font-normal text-faint">Not added</span>}</dd>
                </div>
              </div>
            ))}
          </dl>
        )}
      </section>

      <Link href="/settings" className="card flex items-center gap-3 p-4 text-ink no-underline transition-colors hover:border-brand-200 hover:bg-subtle sm:p-5">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-subtle text-muted"><Settings className="size-4.5" aria-hidden="true" /></span>
        <span className="min-w-0 flex-1">
          <span className="block text-base font-semibold">Settings</span>
          <span className="block text-sm text-muted">{user?.role === "super_admin" ? "Fingerprint sign-in, team access and your account." : "Fingerprint sign-in and your account."}</span>
        </span>
        <ChevronRight className="size-5 shrink-0 text-faint" aria-hidden="true" />
      </Link>
    </div>
  );
}

function profileForm(user) {
  return {
    name: user?.name || "",
    username: user?.username || "",
    email: user?.email || "",
    phone: user?.phone || "",
    profileImage: user?.profileImage || "",
  };
}
