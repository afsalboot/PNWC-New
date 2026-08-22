"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, ImagePlus, Pencil, Save, ShieldAlert, Trash2, User, X } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { api, formatRole, uploadImage } from "@/components/app/constants";
import { AppLayout, AsyncForm, ConfirmationDialog, Field, FormAlert, LoadingButton, Title } from "@/components/app/ui";
import { TeamManagement } from "@/components/app/TeamManagement";

export default function ProfilePage() {
  const { user, loading: authLoading, logout, refreshUser } = useAuth();
  const [search, setSearch] = useState("");
  const [message, setMessage] = useState("");

  return (
    <AppLayout activeView="Profile" search={search} onSearch={setSearch} loading={authLoading} message={message}>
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

  async function deleteOwnAccount() {
    await api("/api/profile", { method: "DELETE" });
    setDeletingAccount(false);
    await logout();
  }

  const profilePhoto = form.profileImage
    ? <img src={form.profileImage} alt="" className="h-full w-full object-cover" />
    : <User className="h-7 w-7" />;

  return (
    <>
      <section className="glass panel profilePanel !grid !w-full !max-w-4xl !gap-5 !rounded-[20px] !p-3.5 sm:!p-5">
        <div className="flex items-center justify-between gap-3">
          <Title eyebrow="Profile" title="My Account" />
          {!editing && (
            <button type="button" className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-[#cbd6ce] bg-white text-[#176453] transition hover:border-[#8fb5a5] hover:bg-[#edf6f1]" onClick={() => { setPhotoMenuOpen(false); setEditing(true); }} aria-label="Edit account details" title="Edit account details">
              <Pencil className="h-[18px] w-[18px]" />
            </button>
          )}
        </div>

        <div className={`profileSummary !relative !m-0 !block !min-w-0 !overflow-visible rounded-[18px] border border-[#dce4de] bg-[#fafbf9] p-3.5 sm:p-4 ${photoMenuOpen ? "!z-40" : "!z-1"}`}>
          <div className="flex min-w-0 items-center gap-3">
            <div className="relative shrink-0" ref={photoMenuRef}>
              {editing ? (
                <button type="button" className="group relative grid h-[76px] w-[76px] place-items-center overflow-hidden rounded-[22px] border-0 bg-[#087f78] p-0 text-2xl text-white" onClick={() => setPhotoMenuOpen((open) => !open)} aria-label="Edit profile photo" aria-expanded={photoMenuOpen} aria-haspopup="menu" title="Edit profile photo">
                  {profilePhoto}
                  <span className="absolute inset-0 grid place-items-center bg-black/45 text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"><Camera className="h-5 w-5" /></span>
                </button>
              ) : (
                <div className="grid h-[76px] w-[76px] place-items-center overflow-hidden rounded-[22px] bg-[#087f78] text-2xl text-white">
                  {profilePhoto}
                </div>
              )}
              <input ref={photoInputRef} className="sr-only" type="file" accept="image/*" onChange={(event) => uploadProfileImage(event.target.files?.[0])} />
              {editing && photoMenuOpen && (
                <div className="absolute top-[calc(100%+8px)] left-0 z-30 grid w-[210px] gap-1 rounded-[14px] border border-[#dce4de] bg-white p-1.5 shadow-[0_18px_44px_rgba(18,45,38,0.2)]" role="menu" aria-label="Profile photo actions">
                  <button type="button" className="flex min-h-11 w-full items-center gap-2.5 rounded-[10px] border-0 bg-transparent px-3 text-left text-sm font-bold text-[#273833] hover:bg-[#edf6f1]" role="menuitem" onClick={() => { setPhotoMenuOpen(false); photoInputRef.current?.click(); }} disabled={uploading}><ImagePlus className="h-[18px] w-[18px] shrink-0 text-[#217a67]" /><span>Library</span></button>
                  {form.profileImage && <button type="button" className="flex min-h-11 w-full items-center gap-2.5 rounded-[10px] border-0 bg-transparent px-3 text-left text-sm font-bold text-[#b5423c] hover:bg-[#fff0ed]" role="menuitem" onClick={removeProfileImage}><Trash2 className="h-[18px] w-[18px] shrink-0" /><span>Remove photo</span></button>}
                </div>
              )}
            </div>
            <div className="min-w-0">
              <strong className="block truncate text-lg text-[#1a2825]">{user?.name || "PNWC User"}</strong>
              <p className="mt-1 mb-0 truncate text-sm text-[#66746f]">{formatRole(user?.role)} · @{editing ? form.username : user?.username}</p>
              <span className="mt-2 inline-flex rounded-full bg-[#e1f1e8] px-2.5 py-1 text-[0.67rem] font-extrabold text-[#176453]">Active account</span>
            </div>
          </div>
        </div>

        {photoError && <FormAlert>{photoError}</FormAlert>}

        {editing && (
          <AsyncForm className="formGrid !grid !grid-cols-1 !gap-3 sm:!grid-cols-2" onSubmit={saveProfile}>
            <Field label="Name" value={form.name} onChange={(value) => updateProfile("name", value)} required />
            <Field label="Username" value={form.username} onChange={(value) => updateProfile("username", value.toLowerCase())} required />
            <Field label="Email" type="email" value={form.email} onChange={(value) => updateProfile("email", value)} />
            <Field label="Phone" value={form.phone} onChange={(value) => updateProfile("phone", value)} />
            <div className="field sm:col-span-2"><span>Role</span><div className="readonlyField">{formatRole(user?.role)}</div></div>
            <button type="button" className="secondaryButton iconTextButton" onClick={cancelEditing} disabled={uploading}><X /><span>Cancel</span></button>
            <LoadingButton className="primaryButton iconTextButton" disabled={uploading}><Save /><span>{uploading ? "Uploading Photo" : "Save Changes"}</span></LoadingButton>
          </AsyncForm>
        )}

      </section>

      <section className="grid w-full max-w-4xl gap-3 rounded-[20px] border border-[#edc9c4] bg-[#fff8f6] p-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:p-5">
        <div className="flex min-w-0 items-start gap-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-[14px] bg-[#ffe8e3] text-[#b5423c]"><ShieldAlert className="h-5 w-5" /></span>
          <div><span className="text-[0.68rem] font-extrabold tracking-[0.08em] text-[#b5423c] uppercase">Danger area</span><h2 className="mt-1 mb-0 text-base font-bold text-[#442a27]">Delete this account</h2><p className="mt-1 mb-0 text-sm leading-5 text-[#795d58]">Your login will be removed permanently. Existing transaction history will be preserved.</p></div>
        </div>
        <button type="button" className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-[#d99389] bg-white px-4 text-sm font-extrabold text-[#a33d34] hover:bg-[#fff0ed] sm:w-auto" onClick={() => setDeletingAccount(true)}><Trash2 className="h-4 w-4" /><span>Delete account</span></button>
      </section>

      {deletingAccount && (
        <ConfirmationDialog
          title="Delete your account?"
          message="This permanently removes your PNWC login. Transaction records connected to your name will remain in history."
          details={`@${user?.username}`}
          confirmLabel="Delete My Account"
          onCancel={() => setDeletingAccount(false)}
          onConfirm={deleteOwnAccount}
        />
      )}
    </>
  );
}
