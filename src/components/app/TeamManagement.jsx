"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ChevronDown, ClipboardList, PackageOpen, Plus, RotateCcw, User } from "lucide-react";
import { api, formatDate } from "./constants";
import { AsyncForm, ConfirmationDialog, Dropdown, LoadingButton, Modal, Pill, RecordActions } from "./ui";

const roleOptions = [
  { value: "super_admin", label: "Super Admin" },
  { value: "manager", label: "Manager" },
  { value: "volunteer", label: "Volunteer" },
];
const emptyVolunteer = { name: "", username: "", email: "", phone: "", password: "" };

export function TeamManagement({ currentUser }) {
  const [expanded, setExpanded] = useState(false);
  const [users, setUsers] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [savingUserId, setSavingUserId] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [activityUser, setActivityUser] = useState(null);
  const [deletingUser, setDeletingUser] = useState(null);
  const [volunteerForm, setVolunteerForm] = useState(emptyVolunteer);
  const [volunteerErrors, setVolunteerErrors] = useState({});

  const loadUsers = useCallback(async function loadUsers() {
    setLoading(true);
    try {
      const [userRows, transactionRows] = await Promise.all([
        api("/api/users"),
        api("/api/transactions"),
      ]);
      setUsers(userRows);
      setTransactions(transactionRows);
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
    setVolunteerErrors((current) => {
      const next = { ...current };
      delete next[key];
      if (key === "username" && users.some((row) => String(row.username || "").toLowerCase() === String(value || "").toLowerCase())) {
        next.username = "Username is already taken.";
      }
      return next;
    });
  }

  function validateVolunteerField(key) {
    const error = getVolunteerFieldError(key, volunteerForm, users);
    setVolunteerErrors((current) => ({ ...current, [key]: error }));
  }

  function openCreateVolunteer() {
    setVolunteerErrors({});
    setCreateOpen(true);
  }

  function closeCreateVolunteer() {
    setVolunteerErrors({});
    setCreateOpen(false);
  }

  async function createVolunteer(event) {
    event.preventDefault();
    const errors = validateVolunteerForm(volunteerForm, users);
    setVolunteerErrors(errors);
    if (Object.keys(errors).length) return;

    try {
      await api("/api/users", { method: "POST", body: JSON.stringify(volunteerForm) });
      setVolunteerForm(emptyVolunteer);
      setVolunteerErrors({});
      setCreateOpen(false);
      setMessage("Volunteer account created.");
      await loadUsers();
    } catch (error) {
      if (/username.*(registered|taken|exists)/i.test(error.message || "")) {
        setVolunteerErrors((current) => ({ ...current, username: "Username is already taken." }));
        return;
      }
      throw error;
    }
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

  async function deleteTeamUser() {
    if (!deletingUser) return;
    await api("/api/users", { method: "DELETE", body: JSON.stringify({ id: deletingUser.id }) });
    setMessage(`${deletingUser.name || deletingUser.username}'s account was deleted. Transaction history was preserved.`);
    setDeletingUser(null);
    await loadUsers();
  }

  const selectedActivity = activityUser ? getStaffTransactions(transactions, activityUser) : [];

  return (
    <section id="team-access" className="grid w-full max-w-4xl gap-4 rounded-[20px] border border-[#dce4de] bg-white p-4 shadow-[0_8px_24px_rgba(24,48,41,0.07)] sm:p-5">
      <div className="flex min-w-0 items-center justify-between gap-3">
        <button type="button" className="min-w-0 flex-1 border-0 bg-transparent p-0 text-left" onClick={() => setExpanded((value) => !value)} aria-expanded={expanded} aria-controls="team-access-content">
          <span className="text-[0.68rem] font-extrabold tracking-[0.1em] text-[#217a67] uppercase">Super admin</span>
          <h2 className="m-0 mt-1 text-xl font-bold tracking-[-0.025em] text-[#1a2825]">Team access</h2>
          <p className="mt-1 mb-0 text-sm text-[#66746f]">{expanded ? "Create volunteer accounts and control workspace roles." : "Expand to manage team accounts."}</p>
        </button>
        <div className="flex shrink-0 items-center gap-2">
          {expanded && <button className="primaryButton !hidden !items-center !justify-center !gap-2 sm:!inline-flex" onClick={openCreateVolunteer}><Plus /><span>Add Volunteer</span></button>}
          <button type="button" className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-[#cbd6ce] bg-[#f8faf8] text-[#176453] hover:border-[#8fb5a5] hover:bg-[#edf6f1]" onClick={() => setExpanded((value) => !value)} aria-label={expanded ? "Collapse team access" : "Expand team access"} aria-expanded={expanded} aria-controls="team-access-content">
            <ChevronDown className={`h-5 w-5 transition-transform ${expanded ? "rotate-180" : ""}`} />
          </button>
        </div>
      </div>

      {expanded && (
        <div id="team-access-content" className="grid gap-4">
          <button className="primaryButton !inline-flex !w-full !items-center !justify-center !gap-2 sm:!hidden" onClick={openCreateVolunteer}><Plus /><span>Add Volunteer</span></button>

          {message && <div className="rounded-xl border border-[#cfe3d8] bg-[#edf7f1] px-3.5 py-3 text-sm font-semibold text-[#176453]">{message}</div>}

          {loading ? (
            <div className="grid gap-2 sm:grid-cols-2">{Array.from({ length: 4 }).map((_, index) => <div className="h-32 animate-pulse rounded-2xl bg-[#edf2ed]" key={index} />)}</div>
          ) : otherUsers.length ? (
            <div className="grid gap-3 sm:grid-cols-2">
              {otherUsers.map((teamUser) => (
                <article className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-2xl border border-[#dce4de] bg-[#fafbf9] p-3.5" key={teamUser.id || teamUser.username}>
                  {teamUser.profileImage ? <img className="h-12 w-12 rounded-[14px] object-cover" src={teamUser.profileImage} alt="" /> : <span className="grid h-12 w-12 place-items-center rounded-[14px] bg-[#d9eee4] text-[#143e34]"><User /></span>}
                  <div className="min-w-0"><b className="block truncate text-sm text-[#1a2825]">{teamUser.name || teamUser.username}</b><span className="block truncate text-xs text-[#66746f]">@{teamUser.username}</span><small className="block truncate text-[0.7rem] text-[#84918d]">{teamUser.email || teamUser.phone || "No contact details"}</small></div>
                  <RecordActions
                    actions={[{ label: "View transactions", icon: ClipboardList, onSelect: () => setActivityUser(teamUser) }]}
                    onDelete={["manager", "volunteer"].includes(teamUser.role) ? () => setDeletingUser(teamUser) : undefined}
                    label={`Actions for ${teamUser.name || teamUser.username}`}
                  />
                  <div className="col-span-full grid gap-1.5"><span className="text-[0.65rem] font-extrabold tracking-[0.06em] text-[#66746f] uppercase">Access role</span><Dropdown value={teamUser.role || "volunteer"} options={roleOptions} onChange={(role) => updateRole(teamUser, role)} disabled={savingUserId === teamUser.id} ariaLabel={`Access role for ${teamUser.name || teamUser.username}`} /></div>
                  {savingUserId === teamUser.id && <span className="col-span-full text-xs font-semibold text-[#217a67]">Saving access...</span>}
                </article>
              ))}
            </div>
          ) : <p className="m-0 rounded-2xl border border-dashed border-[#cbd6ce] p-6 text-center text-sm text-[#66746f]">No other team accounts yet.</p>}
        </div>
      )}

      {createOpen && (
        <Modal title="Create Volunteer Account" onClose={closeCreateVolunteer}>
          <AsyncForm className="grid max-h-[calc(100dvh-8.5rem)] min-h-0 grid-cols-1 gap-3 overflow-y-auto overscroll-contain pr-1 pb-1 sm:max-h-[calc(90dvh-9rem)] sm:grid-cols-2" onSubmit={createVolunteer} noValidate>
            <VolunteerField label="Full Name" value={volunteerForm.name} onChange={(value) => updateVolunteer("name", value)} onBlur={() => validateVolunteerField("name")} error={volunteerErrors.name} autoComplete="name" required />
            <VolunteerField label="Username" value={volunteerForm.username} onChange={(value) => updateVolunteer("username", value.toLowerCase().replace(/\s/g, ""))} onBlur={() => validateVolunteerField("username")} error={volunteerErrors.username} autoComplete="username" required />
            <VolunteerField label="Email" type="email" value={volunteerForm.email} onChange={(value) => updateVolunteer("email", value)} onBlur={() => validateVolunteerField("email")} error={volunteerErrors.email} autoComplete="email" />
            <VolunteerField label="Phone" type="tel" value={volunteerForm.phone} onChange={(value) => updateVolunteer("phone", value)} onBlur={() => validateVolunteerField("phone")} error={volunteerErrors.phone} autoComplete="tel" />
            <VolunteerField label="Temporary Password" type="password" value={volunteerForm.password} onChange={(value) => updateVolunteer("password", value)} onBlur={() => validateVolunteerField("password")} error={volunteerErrors.password} autoComplete="new-password" required />
            <div className="grid gap-1 rounded-xl border border-[#cfe3d8] bg-[#edf7f1] p-3 sm:col-span-2"><strong className="text-sm">Volunteer access</strong><span className="text-xs leading-relaxed text-[#66746f]">The account starts as Volunteer. Change its role here after creation when needed.</span></div>
            <LoadingButton className="primaryButton sm:col-span-2">Create Volunteer</LoadingButton>
          </AsyncForm>
        </Modal>
      )}

      {activityUser && (
        <Modal title={`${activityUser.name || activityUser.username}'s Transactions`} className="!max-w-[880px]" onClose={() => setActivityUser(null)}>
          <div className="grid gap-4">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              <ActivityStat label="Total activity" value={selectedActivity.length} />
              <ActivityStat label="Issued" value={selectedActivity.filter((row) => didIssue(row, activityUser)).length} />
              <ActivityStat label="Received" value={selectedActivity.filter((row) => didReceive(row, activityUser)).length} className="col-span-2 sm:col-span-1" />
            </div>
            {selectedActivity.length ? (
              <div className="grid max-h-[55dvh] gap-2.5 overflow-y-auto pr-1 sm:grid-cols-2">
                {selectedActivity.map((transaction) => (
                  <article className="grid min-w-0 gap-3 rounded-2xl border border-[#dce4de] bg-[#fafbf9] p-3.5" key={transaction.id}>
                    <div className="flex min-w-0 items-start justify-between gap-2">
                      <div className="min-w-0"><b className="block truncate text-sm text-[#1a2825]">{transaction.transactionId}</b><span className="mt-0.5 block truncate text-xs text-[#74817c]">{transaction.borrowerName || "Borrower"}</span></div>
                      <Pill>{transaction.status}</Pill>
                    </div>
                    <div className="rounded-xl border border-[#e2e9e3] bg-white px-3 py-2.5"><b className="block truncate text-sm text-[#273833]">{transaction.equipmentName}</b><span className="mt-0.5 block text-xs text-[#74817c]">Quantity {transaction.quantity || 1}</span></div>
                    <div className="flex flex-wrap gap-2">
                      {didIssue(transaction, activityUser) && <span className="inline-flex items-center gap-1.5 rounded-full bg-[#e8f0fb] px-2.5 py-1 text-[0.68rem] font-extrabold text-[#275b9e]"><PackageOpen className="h-3.5 w-3.5" />Issued {formatDate(transaction.transactionDate)}</span>}
                      {didReceive(transaction, activityUser) && <span className="inline-flex items-center gap-1.5 rounded-full bg-[#e4f2eb] px-2.5 py-1 text-[0.68rem] font-extrabold text-[#176453]"><RotateCcw className="h-3.5 w-3.5" />Received {formatDate(transaction.returnDate)}</span>}
                    </div>
                    <Link className="text-xs font-extrabold text-[#176453] no-underline hover:text-[#143e34]" href={`/transactions/${transaction.id}`}>View transaction</Link>
                  </article>
                ))}
              </div>
            ) : <p className="m-0 rounded-2xl border border-dashed border-[#cbd6ce] bg-[#f8faf8] p-8 text-center text-sm text-[#66746f]">No lending or return activity is connected to this account yet.</p>}
          </div>
        </Modal>
      )}

      {deletingUser && (
        <ConfirmationDialog
          title={`Delete ${deletingUser.name || deletingUser.username}?`}
          message="This removes their login account. Their lending and return history will remain available for accountability."
          details={`${deletingUser.role === "manager" ? "Manager" : "Volunteer"} · @${deletingUser.username}`}
          confirmLabel="Delete Account"
          onCancel={() => setDeletingUser(null)}
          onConfirm={deleteTeamUser}
        />
      )}
    </section>
  );
}

function ActivityStat({ label, value, className = "" }) {
  return <div className={`grid gap-1 rounded-[14px] border border-[#dce4de] bg-[#f8faf8] p-3 ${className}`.trim()}><span className="text-[0.65rem] font-extrabold tracking-[0.06em] text-[#74817c] uppercase">{label}</span><b className="text-xl text-[#1a2825]">{value}</b></div>;
}

function VolunteerField({ label, value, onChange, onBlur, error, type = "text", required = false, autoComplete }) {
  const inputId = `volunteer-${label.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
  const errorId = `${inputId}-error`;

  return (
    <label className="grid min-w-0 gap-1.5" htmlFor={inputId}>
      <span className="text-[0.68rem] font-extrabold tracking-[0.05em] text-[#5c6c67] uppercase">{label}{required ? " *" : ""}</span>
      <input
        id={inputId}
        className={`min-h-11 w-full rounded-xl border bg-[#f9faf8] !px-3 text-sm outline-none focus:bg-white focus:ring-3 ${error ? "border-[#d86155] focus:border-[#c74438] focus:ring-[#d8615520]" : "border-[#cbd6ce] focus:border-[#217a67] focus:ring-[#217a6720]"}`}
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onBlur={onBlur}
        autoComplete={autoComplete}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        required={required}
      />
      {error && <span id={errorId} className="text-xs font-semibold leading-4 text-[#b5423c]" role="alert">{error}</span>}
    </label>
  );
}

function validateVolunteerForm(form, users) {
  return ["name", "username", "email", "phone", "password"].reduce((errors, key) => {
    const error = getVolunteerFieldError(key, form, users);
    if (error) errors[key] = error;
    return errors;
  }, {});
}

function getVolunteerFieldError(key, form, users) {
  const value = String(form[key] || "");

  if (key === "name") {
    if (!value.trim()) return "Full name is required.";
    if (value.trim().length < 2) return "Enter at least 2 characters.";
  }

  if (key === "username") {
    if (!value.trim()) return "Username is required.";
    if (!/^[a-z0-9][a-z0-9._-]{2,23}$/.test(value)) return "Use 3–24 lowercase letters, numbers, dots, dashes, or underscores.";
    if (users.some((row) => String(row.username || "").toLowerCase() === value.toLowerCase())) return "Username is already taken.";
  }

  if (key === "email" && value.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())) {
    return "Enter a valid email address.";
  }

  if (key === "phone" && value.trim()) {
    const digits = value.replace(/\D/g, "");
    if (!/^[0-9+().\s-]+$/.test(value) || digits.length < 7 || digits.length > 15) return "Enter a valid phone number.";
  }

  if (key === "password") {
    if (!value) return "Temporary password is required.";
    if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}/.test(value)) return "Use 8+ characters with uppercase, lowercase, and a number.";
  }

  return "";
}

function getStaffTransactions(transactions, user) {
  return transactions.filter((transaction) => didIssue(transaction, user) || didReceive(transaction, user));
}

function didIssue(transaction, user) {
  return transaction.issuedByUserId === user.id || matchesStaffName(transaction.issuedBy, user);
}

function didReceive(transaction, user) {
  return transaction.receivedByUserId === user.id
    || matchesStaffName(transaction.receivedBy, user)
    || transaction.returnEvents?.some((event) => event.receivedByUserId === user.id || matchesStaffName(event.receivedBy, user));
}

function matchesStaffName(value, user) {
  const normalized = String(value || "").trim().toLowerCase();
  return Boolean(normalized && [user.name, user.username].some((candidate) => String(candidate || "").trim().toLowerCase() === normalized));
}
