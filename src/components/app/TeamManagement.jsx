"use client";

import { useCallback, useEffect, useState } from "react";
import { Plus, User, WandSparkles } from "lucide-react";
import { api } from "./constants";
import { AsyncForm, Dropdown, Field, LoadingButton, Modal } from "./ui";

const roleOptions = [
  { value: "super_admin", label: "Super Admin" },
  { value: "manager", label: "Manager" },
  { value: "volunteer", label: "Volunteer" },
];
const emptyVolunteer = { name: "", username: "", email: "", phone: "", password: "" };

export function TeamManagement({ currentUser }) {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [savingUserId, setSavingUserId] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [volunteerForm, setVolunteerForm] = useState(emptyVolunteer);

  const loadUsers = useCallback(async function loadUsers() {
    setLoading(true);
    try {
      setUsers(await api("/api/users"));
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(loadUsers, 0);
    return () => window.clearTimeout(timer);
  }, [loadUsers]);

  const otherUsers = users.filter((row) => row.id !== currentUser?.id && row.username !== currentUser?.username);

  function updateVolunteer(key, value) {
    setVolunteerForm((current) => ({ ...current, [key]: value }));
  }

  function suggestUsername() {
    const base = volunteerForm.name.trim().toLowerCase().replace(/[^a-z0-9]+/g, ".").replace(/^\.|\.$/g, "") || "pnwc.volunteer";
    updateVolunteer("username", `${base.slice(0, 18)}${Math.floor(10 + Math.random() * 90)}`);
  }

  async function createVolunteer(event) {
    event.preventDefault();
    await api("/api/users", { method: "POST", body: JSON.stringify(volunteerForm) });
    setVolunteerForm(emptyVolunteer);
    setCreateOpen(false);
    setMessage("Volunteer account created.");
    await loadUsers();
  }

  async function updateRole(targetUser, role) {
    setSavingUserId(targetUser.id);
    try {
      await api("/api/users", { method: "PATCH", body: JSON.stringify({ id: targetUser.id, role }) });
      setMessage(`${targetUser.name || targetUser.username}'s access updated.`);
      await loadUsers();
    } catch (error) {
      setMessage(error.message);
    } finally {
      setSavingUserId("");
    }
  }

  return (
    <section id="team-access" className="grid gap-4 rounded-[20px] border border-[#dce4de] bg-white p-4 shadow-[0_8px_24px_rgba(24,48,41,0.07)] sm:p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div><span className="text-[0.68rem] font-extrabold tracking-[0.1em] text-[#217a67] uppercase">Super admin</span><h2 className="m-0 mt-1 text-xl font-bold tracking-[-0.025em] text-[#1a2825]">Team access</h2><p className="mt-1 mb-0 text-sm text-[#66746f]">Create volunteer accounts and control workspace roles.</p></div>
        <button className="primaryButton !inline-flex !items-center !justify-center !gap-2" onClick={() => setCreateOpen(true)}><Plus /><span>Add Volunteer</span></button>
      </div>

      {message && <div className="rounded-xl border border-[#cfe3d8] bg-[#edf7f1] px-3.5 py-3 text-sm font-semibold text-[#176453]">{message}</div>}

      {loading ? (
        <div className="grid gap-2 sm:grid-cols-2">{Array.from({ length: 4 }).map((_, index) => <div className="h-32 animate-pulse rounded-2xl bg-[#edf2ed]" key={index} />)}</div>
      ) : otherUsers.length ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {otherUsers.map((teamUser) => (
            <article className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 rounded-2xl border border-[#dce4de] bg-[#fafbf9] p-3.5" key={teamUser.id || teamUser.username}>
              {teamUser.profileImage ? <img className="h-12 w-12 rounded-[14px] object-cover" src={teamUser.profileImage} alt="" /> : <span className="grid h-12 w-12 place-items-center rounded-[14px] bg-[#d9eee4] text-[#143e34]"><User /></span>}
              <div className="min-w-0"><b className="block truncate text-sm text-[#1a2825]">{teamUser.name || teamUser.username}</b><span className="block truncate text-xs text-[#66746f]">@{teamUser.username}</span><small className="block truncate text-[0.7rem] text-[#84918d]">{teamUser.email || teamUser.phone || "No contact details"}</small></div>
              <div className="col-span-full grid gap-1.5"><span className="text-[0.65rem] font-extrabold tracking-[0.06em] text-[#66746f] uppercase">Access role</span><Dropdown value={teamUser.role || "volunteer"} options={roleOptions} onChange={(role) => updateRole(teamUser, role)} disabled={savingUserId === teamUser.id} ariaLabel={`Access role for ${teamUser.name || teamUser.username}`} /></div>
              {savingUserId === teamUser.id && <span className="col-span-full text-xs font-semibold text-[#217a67]">Saving access...</span>}
            </article>
          ))}
        </div>
      ) : <p className="m-0 rounded-2xl border border-dashed border-[#cbd6ce] p-6 text-center text-sm text-[#66746f]">No other team accounts yet.</p>}

      {createOpen && (
        <Modal title="Create Volunteer Account" onClose={() => setCreateOpen(false)}>
          <AsyncForm className="grid grid-cols-1 gap-3 sm:grid-cols-2" onSubmit={createVolunteer}>
            <Field label="Full Name" value={volunteerForm.name} onChange={(value) => updateVolunteer("name", value)} required />
            <label className="grid gap-1.5"><span className="text-[0.68rem] font-extrabold tracking-[0.05em] text-[#5c6c67] uppercase">Username</span><div className="relative"><input className="min-h-11 w-full rounded-xl border border-[#cbd6ce] bg-[#f9faf8] px-3 pr-12 text-sm outline-none focus:border-[#217a67] focus:bg-white focus:ring-3 focus:ring-[#217a6720]" value={volunteerForm.username} onChange={(event) => updateVolunteer("username", event.target.value.toLowerCase().replace(/\s/g, ""))} minLength="3" maxLength="24" required /><button type="button" className="absolute top-1/2 right-1.5 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-lg border-0 bg-[#d9eee4] text-[#143e34]" onClick={suggestUsername} aria-label="Suggest username"><WandSparkles /></button></div></label>
            <Field label="Email" type="email" value={volunteerForm.email} onChange={(value) => updateVolunteer("email", value)} />
            <Field label="Phone" value={volunteerForm.phone} onChange={(value) => updateVolunteer("phone", value)} />
            <Field label="Temporary Password" type="password" value={volunteerForm.password} onChange={(value) => updateVolunteer("password", value)} required />
            <div className="grid gap-1 rounded-xl border border-[#cfe3d8] bg-[#edf7f1] p-3 sm:col-span-2"><strong className="text-sm">Volunteer access</strong><span className="text-xs leading-relaxed text-[#66746f]">The account starts as Volunteer. Change its role here after creation when needed.</span></div>
            <LoadingButton className="primaryButton sm:col-span-2">Create Volunteer</LoadingButton>
          </AsyncForm>
        </Modal>
      )}
    </section>
  );
}
