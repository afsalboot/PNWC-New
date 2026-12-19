"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ChevronDown, ClipboardList, PackageOpen, Plus, RotateCcw, UsersRound } from "lucide-react";
import { api, formatDate } from "./constants";
import { Avatar } from "./navigation";
import { AsyncForm, ConfirmationDialog, Dropdown, EmptyState, FieldShell, FormAlert, LoadingButton, Modal, ModalFooter, Pill, RecordActions, StatTile } from "./ui";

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
    <section id="team-access" className="card grid w-full max-w-4xl gap-4 p-4 sm:p-6">
      <div className="flex min-w-0 items-center justify-between gap-3">
        <button type="button" className="flex min-w-0 flex-1 items-center gap-3 text-left" onClick={() => setExpanded((value) => !value)} aria-expanded={expanded} aria-controls="team-access-content">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700"><UsersRound className="size-[18px]" aria-hidden="true" /></span>
          <span className="min-w-0">
            <span className="flex items-center gap-2">
              <h2 className="m-0 text-base font-semibold text-ink sm:text-[1.0625rem]">Team access</h2>
              {!loading && <span className="badge bg-subtle text-muted before:hidden">{otherUsers.length}</span>}
            </span>
            <span className="block truncate text-sm text-muted">Create volunteer accounts and manage roles.</span>
          </span>
          <ChevronDown className={`ml-auto size-5 shrink-0 text-muted transition-transform ${expanded ? "rotate-180" : ""}`} aria-hidden="true" />
        </button>
      </div>

      {expanded && (
        <div id="team-access-content" className="grid gap-4 border-t border-line pt-4">
          <div className="flex justify-end">
            <button type="button" className="btn btn-primary w-full sm:w-auto" onClick={openCreateVolunteer}><Plus /><span>Add volunteer</span></button>
          </div>

          {message && <FormAlert tone="success">{message}</FormAlert>}

          {loading ? (
            <div className="grid gap-3 sm:grid-cols-2">{Array.from({ length: 4 }).map((_, index) => <div className="skeleton h-32 rounded-2xl" key={index} />)}</div>
          ) : otherUsers.length ? (
            <ul className="m-0 grid list-none gap-3 p-0 sm:grid-cols-2">
              {otherUsers.map((teamUser) => (
                <li className="grid gap-3 rounded-2xl border border-line p-3.5" key={teamUser.id || teamUser.username}>
                  <div className="flex min-w-0 items-center gap-3">
                    <Avatar user={teamUser} className="size-11 rounded-xl text-sm" />
                    <div className="min-w-0 flex-1">
                      <b className="block truncate text-sm font-semibold text-ink">{teamUser.name || teamUser.username}</b>
                      <span className="block truncate text-xs text-muted">@{teamUser.username}{teamUser.email || teamUser.phone ? ` · ${teamUser.email || teamUser.phone}` : ""}</span>
                    </div>
                    <RecordActions
                      actions={[{ label: "View activity", icon: ClipboardList, onSelect: () => setActivityUser(teamUser) }]}
                      onDelete={["manager", "volunteer"].includes(teamUser.role) ? () => setDeletingUser(teamUser) : undefined}
                      label={`Actions for ${teamUser.name || teamUser.username}`}
                    />
                  </div>
                  <div className="grid gap-1.5">
                    <span className="label flex items-center justify-between">Role {savingUserId === teamUser.id && <span className="text-xs font-normal text-brand-700">Saving…</span>}</span>
                    <Dropdown value={teamUser.role || "volunteer"} options={roleOptions} onChange={(role) => updateRole(teamUser, role)} disabled={savingUserId === teamUser.id} ariaLabel={`Role for ${teamUser.name || teamUser.username}`} />
                  </div>
                </li>
              ))}
            </ul>
          ) : <EmptyState icon={UsersRound} title="No other team accounts" message="Add a volunteer to give them access." compact />}
        </div>
      )}

      {createOpen && (
        <Modal title="Add volunteer" subtitle="They can sign in straight away with the temporary password." size="md" onClose={closeCreateVolunteer}>
          <AsyncForm className="grid grid-cols-1 gap-4 sm:grid-cols-2" onSubmit={createVolunteer} noValidate>
            <VolunteerField label="Full name" value={volunteerForm.name} onChange={(value) => updateVolunteer("name", value)} onBlur={() => validateVolunteerField("name")} error={volunteerErrors.name} autoComplete="off" required />
            <VolunteerField label="Username" value={volunteerForm.username} onChange={(value) => updateVolunteer("username", value.toLowerCase().replace(/\s/g, ""))} onBlur={() => validateVolunteerField("username")} error={volunteerErrors.username} autoComplete="off" required hint="3–24 lowercase letters, numbers, . _ -" />
            <VolunteerField label="Email" type="email" value={volunteerForm.email} onChange={(value) => updateVolunteer("email", value)} onBlur={() => validateVolunteerField("email")} error={volunteerErrors.email} autoComplete="off" />
            <VolunteerField label="Phone" type="tel" value={volunteerForm.phone} onChange={(value) => updateVolunteer("phone", value)} onBlur={() => validateVolunteerField("phone")} error={volunteerErrors.phone} autoComplete="off" />
            <VolunteerField label="Temporary password" type="password" value={volunteerForm.password} onChange={(value) => updateVolunteer("password", value)} onBlur={() => validateVolunteerField("password")} error={volunteerErrors.password} autoComplete="new-password" required hint="8+ characters with upper, lower case and a number" className="col-span-full" />
            <FormAlert tone="success">New accounts start with the Volunteer role. You can change it from the team list.</FormAlert>
            <ModalFooter>
              <button type="button" className="btn btn-secondary" onClick={closeCreateVolunteer}>Cancel</button>
              <LoadingButton>Create account</LoadingButton>
            </ModalFooter>
          </AsyncForm>
        </Modal>
      )}

      {activityUser && (
        <Modal title={`${activityUser.name || activityUser.username}'s activity`} subtitle="Loans issued and returns received by this account." onClose={() => setActivityUser(null)}>
          <div className="grid gap-4">
            <div className="grid grid-cols-3 gap-2 sm:gap-3">
              <StatTile label="Total" value={selectedActivity.length} />
              <StatTile label="Issued" value={selectedActivity.filter((row) => didIssue(row, activityUser)).length} />
              <StatTile label="Received" value={selectedActivity.filter((row) => didReceive(row, activityUser)).length} />
            </div>
            {selectedActivity.length ? (
              <ul className="m-0 grid list-none gap-2.5 p-0 sm:grid-cols-2">
                {selectedActivity.map((transaction) => (
                  <li key={transaction.id}>
                    <Link href={`/transactions/${transaction.id}`} className="grid min-w-0 gap-2.5 rounded-xl border border-line p-3.5 no-underline transition-colors hover:border-brand-200 hover:bg-subtle">
                      <div className="flex min-w-0 items-start justify-between gap-2">
                        <div className="min-w-0"><b className="block truncate font-mono text-sm font-semibold text-ink">{transaction.transactionId}</b><span className="block truncate text-xs text-muted">{transaction.borrowerName || "Borrower"} · {transaction.equipmentName}</span></div>
                        <Pill>{transaction.status}</Pill>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {didIssue(transaction, activityUser) && <span className="badge bg-sky-50 text-sky-700 before:hidden"><PackageOpen className="size-3.5" />Issued {formatDate(transaction.transactionDate)}</span>}
                        {didReceive(transaction, activityUser) && <span className="badge bg-brand-50 text-brand-700 before:hidden"><RotateCcw className="size-3.5" />Received {formatDate(transaction.returnDate)}</span>}
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : <EmptyState icon={ClipboardList} title="No activity yet" message="No lending or return activity is linked to this account." compact />}
          </div>
        </Modal>
      )}

      {deletingUser && (
        <ConfirmationDialog
          title={`Delete ${deletingUser.name || deletingUser.username}?`}
          message="This removes their login. Their lending and return history stays available."
          details={`${deletingUser.role === "manager" ? "Manager" : "Volunteer"} · @${deletingUser.username}`}
          confirmLabel="Delete account"
          onCancel={() => setDeletingUser(null)}
          onConfirm={deleteTeamUser}
        />
      )}
    </section>
  );
}

function VolunteerField({ label, value, onChange, onBlur, error, type = "text", required = false, autoComplete, hint, className = "" }) {
  const inputId = `volunteer-${label.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
  const messageId = `${inputId}-message`;

  return (
    <FieldShell label={label} htmlFor={inputId} required={required} error={error} hint={hint} messageId={messageId} className={className}>
      <input
        id={inputId}
        className="input"
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onBlur={onBlur}
        autoComplete={autoComplete}
        autoCapitalize={type === "text" && label === "Username" ? "none" : undefined}
        aria-invalid={Boolean(error)}
        aria-describedby={error || hint ? messageId : undefined}
        required={required}
      />
    </FieldShell>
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
