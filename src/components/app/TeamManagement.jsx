"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ClipboardList, PackageOpen, Plus, RotateCcw, Search, UsersRound } from "lucide-react";
import { api, formatDate, formatRole } from "./constants";
import { Avatar } from "./navigation";
import { AsyncForm, ConfirmationDialog, Dropdown, EmptyState, FieldShell, FormAlert, LoadingButton, Modal, ModalFooter, Pill, RecordActions, StatTile } from "./ui";
import { SettingsCard } from "./SettingsSections";

const roleOptions = [
  { value: "super_admin", label: "Super Admin" },
  { value: "manager", label: "Manager" },
  { value: "volunteer", label: "Volunteer" },
];
const emptyVolunteer = { name: "", username: "", email: "", phone: "", password: "" };

const roleOrder = { super_admin: 0, manager: 1, volunteer: 2 };
const roleSummary = [
  { role: "super_admin", label: "Super admins" },
  { role: "manager", label: "Managers" },
  { role: "volunteer", label: "Volunteers" },
];
// Show the search box once the list gets long.
const searchFrom = 6;

/** Settings page (super admins): team accounts, their roles and activity. */
export function TeamManagement({ currentUser }) {
  const [users, setUsers] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState(null); // { text, tone }
  const [query, setQuery] = useState("");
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
      setNotice({ text: error.message, tone: "danger" });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(loadUsers, 0);
    return () => window.clearTimeout(timer);
  }, [loadUsers]);

  const isSelf = (row) => row.id === currentUser?.id || row.username === currentUser?.username;
  const sortedUsers = [...users].sort((a, b) => (
    Number(isSelf(b)) - Number(isSelf(a))
    || (roleOrder[a.role] ?? 3) - (roleOrder[b.role] ?? 3)
    || String(a.name || a.username).localeCompare(String(b.name || b.username))
  ));
  const normalizedQuery = query.trim().toLowerCase();
  const visibleUsers = normalizedQuery
    ? sortedUsers.filter((row) => [row.name, row.username, row.email, row.phone].some((value) => String(value || "").toLowerCase().includes(normalizedQuery)))
    : sortedUsers;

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
      setNotice({ text: "Volunteer account created.", tone: "success" });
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
      setNotice({ text: `${targetUser.name || targetUser.username}'s access updated.`, tone: "success" });
      await loadUsers();
    } catch (error) {
      setNotice({ text: error.message, tone: "danger" });
    } finally {
      setSavingUserId("");
    }
  }

  async function deleteTeamUser() {
    if (!deletingUser) return;
    await api("/api/users", { method: "DELETE", body: JSON.stringify({ id: deletingUser.id }) });
    setNotice({ text: `${deletingUser.name || deletingUser.username}'s account was deleted. Transaction history was preserved.`, tone: "success" });
    setDeletingUser(null);
    await loadUsers();
  }

  const selectedActivity = activityUser ? getStaffTransactions(transactions, activityUser) : [];

  return (
    <SettingsCard
      id="team-access"
      icon={UsersRound}
      title="Team access"
      subtitle="Who can sign in to PNWC and what they can do."
      action={<button type="button" className="btn btn-primary btn-sm" onClick={openCreateVolunteer}><Plus /><span>Add<span className="hidden sm:inline"> volunteer</span></span></button>}
    >
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        {roleSummary.map(({ role, label }) => (
          <div className="rounded-2xl bg-subtle px-3 py-2.5 sm:px-4 sm:py-3" key={role}>
            <span className="block truncate text-xs font-medium text-muted">{label}</span>
            {loading
              ? <span className="skeleton mt-1.5 block h-6 w-8 rounded-md" />
              : <b className="block font-display text-xl font-bold text-ink tabular-nums">{users.filter((row) => (row.role || "volunteer") === role).length}</b>}
          </div>
        ))}
      </div>
      <p className="m-0 text-xs leading-5 text-muted">
        Volunteers lend and receive equipment. Managers also manage borrowers and stock. Super admins also manage the team.
      </p>

      {notice && <FormAlert tone={notice.tone}>{notice.text}</FormAlert>}

      {users.length >= searchFrom && (
        <label className="relative block">
          <span className="sr-only">Search the team</span>
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4.5 -translate-y-1/2 text-faint" aria-hidden="true" />
          <input className="input pl-10" type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search by name, username or contact" />
        </label>
      )}

      {loading ? (
        <div className="grid gap-2">{Array.from({ length: 3 }).map((_, index) => <div className="skeleton h-18 rounded-2xl" key={index} />)}</div>
      ) : visibleUsers.length ? (
        <ul className="m-0 grid list-none divide-y divide-line overflow-hidden rounded-2xl border border-line p-0">
          {visibleUsers.map((teamUser) => {
            const self = isSelf(teamUser);
            const name = teamUser.name || teamUser.username;
            return (
              <li className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 gap-y-3 p-3.5 md:grid-cols-[minmax(0,1fr)_11rem_2.5rem]" key={teamUser.id || teamUser.username}>
                <div className="flex min-w-0 items-center gap-3">
                  <Avatar user={teamUser} className="size-11 rounded-xl text-sm" />
                  <div className="min-w-0">
                    <span className="flex min-w-0 items-center gap-2">
                      <b className="truncate text-sm font-semibold text-ink">{name}</b>
                      {self && <span className="badge shrink-0 bg-brand-50 text-brand-700 before:hidden">You<span className="md:hidden"> · {formatRole(teamUser.role)}</span></span>}
                    </span>
                    <span className="block truncate text-xs text-muted">@{teamUser.username}{teamUser.email || teamUser.phone ? ` · ${teamUser.email || teamUser.phone}` : ""}</span>
                  </div>
                </div>

                <div className={`order-last col-span-2 md:order-none md:col-span-1 ${self ? "max-md:hidden" : ""}`}>
                  {self ? (
                    <span className="flex min-h-11 items-center text-sm font-medium text-muted">{formatRole(teamUser.role)}</span>
                  ) : (
                    <>
                      <Dropdown value={teamUser.role || "volunteer"} options={roleOptions} onChange={(role) => updateRole(teamUser, role)} disabled={savingUserId === teamUser.id} ariaLabel={`Role for ${name}`} />
                      {savingUserId === teamUser.id && <span className="mt-1 block text-xs text-brand-700" role="status">Saving…</span>}
                    </>
                  )}
                </div>

                <div className="justify-self-end">
                  {!self && (
                    <RecordActions
                      actions={[{ label: "View activity", icon: ClipboardList, onSelect: () => setActivityUser(teamUser) }]}
                      onDelete={["manager", "volunteer"].includes(teamUser.role) ? () => setDeletingUser(teamUser) : undefined}
                      label={`Actions for ${name}`}
                    />
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      ) : normalizedQuery ? (
        <EmptyState icon={Search} title="No one matches" message="Try a different name, username or contact." compact />
      ) : (
        <EmptyState icon={UsersRound} title="No team accounts yet" message="Add a volunteer to give them access." compact />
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
    </SettingsCard>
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
