"use client";

import { useState } from "react";
import { Camera, LogOut, Save, User } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { api, formatRole, uploadImage } from "@/components/app/constants";
import { AppLayout, AsyncForm, Field, LoadingButton, Title } from "@/components/app/ui";
import { TeamManagement } from "@/components/app/TeamManagement";

export default function ProfilePage() {
  const { user, loading: authLoading, logout, refreshUser } = useAuth();
  const [search, setSearch] = useState("");
  const [message, setMessage] = useState("Manage your account details.");

  return (
    <AppLayout activeView="Profile" search={search} onSearch={setSearch} loading={authLoading} message={message}>
      <ProfileForm key={user?.id || "profile"} user={user} logout={logout} refreshUser={refreshUser} setMessage={setMessage} />
      {user?.role === "super_admin" && <TeamManagement currentUser={user} />}
    </AppLayout>
  );
}

function ProfileForm({ user, logout, refreshUser, setMessage }) {
  const [uploading, setUploading] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [form, setForm] = useState({
    name: user?.name || "",
    email: user?.email || "",
    phone: user?.phone || "",
    profileImage: user?.profileImage || "",
  });

  function updateProfile(key, value) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function uploadProfileImage(file) {
    if (!file) return;
    setUploading(true);
    try {
      const image = await uploadImage(file, "profiles");
      updateProfile("profileImage", image);
      setMessage("Profile photo uploaded.");
    } finally {
      setUploading(false);
    }
  }

  async function saveProfile(event) {
    event.preventDefault();
    await api("/api/profile", {
      method: "PATCH",
      body: JSON.stringify(form),
    });
    await refreshUser();
    setMessage("Profile updated.");
  }

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await logout();
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <section className="glass panel profilePanel !w-full !max-w-4xl !rounded-[18px] !p-3.5 sm:!p-5">
      <Title eyebrow="Profile" title="My Account" />
      <div className="profileSummary !flex !min-w-0 !items-center !gap-3">
        <label className="group relative grid h-[82px] w-[82px] shrink-0 cursor-pointer place-items-center overflow-hidden rounded-[24px]" title="Change profile photo">
          {form.profileImage ? <img src={form.profileImage} alt="" className="h-full w-full object-cover" /> : <span className="grid h-full w-full place-items-center bg-[#087f78] text-2xl text-white"><User /></span>}
          <span className="absolute inset-0 grid place-items-center bg-black/45 text-lg text-white opacity-0 transition-opacity group-hover:opacity-100"><Camera /></span>
          <input className="sr-only" type="file" accept="image/*" onChange={(event) => uploadProfileImage(event.target.files?.[0])} disabled={uploading} />
        </label>
        <div className="min-w-0">
          <strong className="truncate">{user?.name || "PNWC User"}</strong>
          <p className="truncate">{formatRole(user?.role)} - {user?.username}</p>
        </div>
      </div>
      <AsyncForm className="formGrid !grid !grid-cols-1 !gap-3 sm:!grid-cols-2" onSubmit={saveProfile}>
        <Field label="Name" value={form.name} onChange={(value) => updateProfile("name", value)} required />
        <Field label="Email" type="email" value={form.email} onChange={(value) => updateProfile("email", value)} />
        <Field label="Phone" value={form.phone} onChange={(value) => updateProfile("phone", value)} />
        <div className="field">
          <span>Role</span>
          <div className="readonlyField">{formatRole(user?.role)}</div>
        </div>
        <LoadingButton className="primaryButton iconTextButton" disabled={uploading} loading={uploading ? true : undefined}>
          <Save />
          <span>Save Profile</span>
        </LoadingButton>
        <LoadingButton type="button" className="secondaryButton iconTextButton" onClick={handleLogout} loading={loggingOut} disabled={uploading}>
          <LogOut />
          <span>Logout</span>
        </LoadingButton>
      </AsyncForm>
    </section>
  );
}
