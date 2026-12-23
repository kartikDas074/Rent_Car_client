"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Search, ShieldAlert, UserRound } from "lucide-react";
import DashboardLayout from "@/Component/DashboardLayout";
import { EmptyState, Section } from "@/Component/DashboardParts";
import { authClient, useSession } from "@/lib/auth-client";
import {
  blockAdminUser,
  getAdminUsers,
  unblockAdminUser,
  updateAdminUserRole,
} from "@/lib/admin-users";

const navItems = [
  { label: "Overview", href: "/dashboard/admin", icon: "LayoutDashboard" },
  { label: "Manage Users", href: "/dashboard/admin/users", icon: "Users" },
  { label: "Manage Vehicles", href: "/dashboard/admin/vehicles", icon: "Car" },
  { label: "Manage Bookings", href: "/dashboard/admin/bookings", icon: "CalendarDays" },
  { label: "Payments", href: "/dashboard/admin/payments", icon: "CreditCard" },
];

const normalRoles = ["customer", "owner", "admin"];
const roleFilters = [
  ["", "All roles"],
  ["customer", "Customers"],
  ["owner", "Owners"],
  ["admin", "Admins"],
  ["blocked", "Blocked"],
];
const roleLabels = {
  customer: "Customer",
  owner: "Owner",
  admin: "Admin",
  blocked: "Blocked",
};

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : new Intl.DateTimeFormat("en-BD", {
        day: "numeric",
        month: "short",
        year: "numeric",
      }).format(date);
}

function getInitials(name, email) {
  const value = String(name || email || "?").trim();
  return value
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

function UserAvatar({ user }) {
  const safeImage =
    typeof user.image === "string" && /^https?:\/\//i.test(user.image);
  if (safeImage) {
    return (
      <Image
        className="admin-user-avatar"
        src={user.image}
        alt=""
        width={40}
        height={40}
        unoptimized
      />
    );
  }
  return (
    <span className="admin-user-avatar admin-user-avatar-fallback" aria-hidden="true">
      {getInitials(user.name, user.email)}
    </span>
  );
}

function UserSkeleton() {
  return (
    <tr aria-hidden="true">
      <td><span className="admin-user-skeleton" /></td>
      <td><span className="admin-user-skeleton short" /></td>
      <td><span className="admin-user-skeleton tiny" /></td>
      <td><span className="admin-user-skeleton tiny" /></td>
      <td><span className="admin-user-skeleton short" /></td>
      <td><span className="admin-user-skeleton short" /></td>
    </tr>
  );
}

function ConfirmActionDialog({
  action,
  selectedRole,
  setSelectedRole,
  reason,
  setReason,
  busy,
  error,
  onCancel,
  onConfirm,
}) {
  const isRole = action?.type === "role";
  const isBlock = action?.type === "block";
  const isUnblock = action?.type === "unblock";
  if (!action) return null;

  const user = action.user;
  const currentRole = user.role === "blocked" ? user.previousRole : user.role;
  const title =
    isRole
      ? user.role === "blocked"
        ? "Set restore role"
        : "Change user role"
      : isBlock
        ? "Block this user?"
        : "Unblock this user?";
  const confirmLabel = isRole
    ? "Confirm role change"
    : isBlock
      ? "Block user"
      : "Unblock user";

  return (
    <div
      className="admin-user-modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !busy) onCancel();
      }}
    >
      <section
        className="admin-user-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="admin-user-modal-title"
      >
        <div className={`admin-user-modal-icon ${isBlock ? "warning" : ""}`}>
          {isBlock ? <ShieldAlert size={22} /> : <UserRound size={22} />}
        </div>
        <h2 id="admin-user-modal-title">{title}</h2>
        <p className="admin-user-modal-subtitle">
          {user.name || user.email || "This user"}
        </p>

        {isRole && (
          <>
            <p>
              {user.role === "blocked"
                ? `This account remains blocked. Changing the restore role changes which role will be granted when it is unblocked. Current restore role: ${roleLabels[currentRole] || "Not set"}.`
                : `The user's current role is ${roleLabels[currentRole] || currentRole}. Role changes affect the permissions available to this account.`}
            </p>
            <label className="admin-user-modal-field">
              <span>{user.role === "blocked" ? "Role to restore" : "New role"}</span>
              <select
                value={selectedRole}
                onChange={(event) => setSelectedRole(event.target.value)}
              >
                <option value="" disabled>Select role</option>
                {normalRoles.map((role) => (
                  <option key={role} value={role}>{roleLabels[role]}</option>
                ))}
              </select>
            </label>
            {selectedRole && (
              <p className="admin-user-confirmation">
                {user.role === "blocked"
                  ? `Restore role will be set to ${roleLabels[selectedRole]}.`
                  : `Change role from ${roleLabels[currentRole]} to ${roleLabels[selectedRole]}?`}
              </p>
            )}
          </>
        )}

        {isBlock && (
          <>
            <p>
              Blocking prevents this user from accessing protected RideNest
              features. Their current role will be saved and restored when
              unblocked.
            </p>
            <label className="admin-user-modal-field">
              <span>Reason (optional)</span>
              <textarea
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                maxLength={500}
                placeholder="Briefly explain why this account is being blocked"
              />
            </label>
          </>
        )}

        {isUnblock && (
          <p>
            This will restore this account to its saved role:{" "}
            <strong>{roleLabels[user.previousRole] || "No valid role saved"}</strong>.
          </p>
        )}

        {error && <p className="admin-user-modal-error" role="alert">{error}</p>}
        <div className="admin-user-modal-actions">
          <button type="button" className="admin-user-cancel" onClick={onCancel} disabled={busy}>
            Cancel
          </button>
          <button
            type="button"
            className={isBlock ? "admin-user-confirm danger" : "admin-user-confirm"}
            onClick={onConfirm}
            disabled={
              busy ||
              (isRole && (!selectedRole || selectedRole === currentRole)) ||
              (isUnblock && !normalRoles.includes(user.previousRole))
            }
          >
            {busy ? "Working..." : confirmLabel}
          </button>
        </div>
      </section>
    </div>
  );
}

export default function AdminUsers() {
  const { data: sessionData } = useSession();
  const currentUser = sessionData?.user || sessionData?.session?.user;
  const currentUserId = String(currentUser?.id || currentUser?._id || "");
  const [users, setUsers] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    totalPages: 1,
    total: 0,
  });
  const [page, setPage] = useState(1);
  const [role, setRole] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [retry, setRetry] = useState(0);
  const [action, setAction] = useState(null);
  const [selectedRole, setSelectedRole] = useState("");
  const [reason, setReason] = useState("");
  const [actionBusy, setActionBusy] = useState(false);
  const [actionError, setActionError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => {
      setLoading(true);
      setError(null);
      setSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const fetchUsers = useCallback(async () => {
    const { data, error: tokenError } = await authClient.token();
    if (tokenError || !data?.token) {
      const requestError = new Error("Please sign in again to manage users.");
      requestError.status = 401;
      throw requestError;
    }
    return getAdminUsers({ page, limit: 10, role, search }, data.token);
  }, [page, role, search]);

  useEffect(() => {
    let active = true;
    fetchUsers()
      .then((result) => {
        if (!active) return;
        if (!result?.success || !Array.isArray(result?.data?.users)) {
          throw new Error(result?.message || "User data was incomplete.");
        }
        setUsers(result.data.users);
        setPagination(result.data.pagination || { page: 1, totalPages: 1, total: 0 });
      })
      .catch((requestError) => {
        if (!active) return;
        setUsers([]);
        setPagination({ page: 1, totalPages: 1, total: 0 });
        setError({
          message: requestError.message || "Users could not be loaded.",
          status: requestError.status,
        });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [fetchUsers, retry]);

  const openAction = (type, user) => {
    setNotice("");
    setActionError("");
    setAction({ type, user });
    setSelectedRole(
      user.role === "blocked"
        ? normalRoles.includes(user.previousRole)
          ? user.previousRole
          : ""
        : user.role,
    );
    setReason("");
  };

  const applyActionResult = (result, message) => {
    if (!result?.success || !result?.data?._id) {
      throw new Error(result?.message || "The user update was not confirmed.");
    }
    setUsers((current) =>
      current.map((user) =>
        user._id === result.data._id ? result.data : user,
      ),
    );
    setNotice(message || result.message || "User updated successfully.");
    setAction(null);
    setRetry((value) => value + 1);
  };

  const confirmAction = async () => {
    if (!action) return;
    setActionBusy(true);
    setActionError("");
    try {
      const { data, error: tokenError } = await authClient.token();
      if (tokenError || !data?.token) {
        const requestError = new Error("Your session expired. Sign in again.");
        requestError.status = 401;
        throw requestError;
      }

      let result;
      let successMessage;
      if (action.type === "role") {
        result = await updateAdminUserRole(
          action.user._id,
          selectedRole,
          data.token,
        );
        successMessage =
          action.user.role === "blocked"
            ? "Restore role updated successfully."
            : "User role updated successfully.";
      } else if (action.type === "block") {
        result = await blockAdminUser(action.user._id, reason, data.token);
        successMessage = "User blocked successfully.";
      } else {
        result = await unblockAdminUser(action.user._id, data.token);
        successMessage = "User unblocked and previous role restored.";
      }
      applyActionResult(result, successMessage);
    } catch (requestError) {
      setActionError(requestError.message || "The action could not be completed.");
    } finally {
      setActionBusy(false);
    }
  };

  const closeAction = () => {
    if (actionBusy) return;
    setAction(null);
    setActionError("");
  };

  const changeFilter = (nextRole) => {
    setLoading(true);
    setError(null);
    setNotice("");
    setRole(nextRole);
    setPage(1);
  };

  return (
    <DashboardLayout
      role="admin"
      title="Manage Users"
      subtitle="View, manage, and control user access across the RideNest marketplace."
      navItems={navItems}
    >
      {notice && <div className="admin-user-toast" role="status">{notice}</div>}

      <Section
        title="User directory"
        description={
          loading
            ? "Loading users..."
            : error
              ? "User information is unavailable"
              : `${pagination.total} user${pagination.total === 1 ? "" : "s"}`
        }
      >
        <div className="admin-user-toolbar">
          <label className="admin-user-search">
            <Search size={17} aria-hidden="true" />
            <input
              type="search"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search name or email"
              aria-label="Search users by name or email"
            />
          </label>
          <label className="booking-filter admin-user-role-filter">
            <span>Filter by role</span>
            <select
              value={role}
              onChange={(event) => changeFilter(event.target.value)}
              aria-label="Filter users by role"
            >
              {roleFilters.map(([value, label]) => (
                <option key={value || "all"} value={value}>{label}</option>
              ))}
            </select>
          </label>
        </div>

        {error && (
          <div className="customer-booking-error" role="alert">
            <div>
              <strong>Users couldn’t be loaded</strong>
              <p>{error.message}</p>
              {error.status === 401 && (
                <Link href="/sign-in?next=%2Fdashboard%2Fadmin%2Fusers">
                  Sign in again
                </Link>
              )}
            </div>
            <button
              type="button"
              onClick={() => {
                setLoading(true);
                setError(null);
                setRetry((value) => value + 1);
              }}
            >
              Retry
            </button>
          </div>
        )}

        {loading ? (
          <div className="admin-user-table-wrap" aria-busy="true">
            <table className="admin-user-table">
              <thead>
                <tr>
                  <th>User</th><th>Email</th><th>Role</th>
                  <th>Account Status</th><th>Joined</th><th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {Array.from({ length: 5 }, (_, index) => <UserSkeleton key={index} />)}
              </tbody>
            </table>
          </div>
        ) : error ? null : users.length === 0 ? (
          <EmptyState
            title={search || role ? "No matching users" : "No users found"}
            description={
              search || role
                ? "Try a different search term or role filter."
                : "Registered RideNest users will appear here."
            }
          />
        ) : (
          <div className="admin-user-table-wrap">
            <table className="admin-user-table">
              <thead>
                <tr>
                  <th>User</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Account Status</th>
                  <th>Joined Date</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => {
                  const isSelf = String(user._id) === currentUserId;
                  const canUnblock = normalRoles.includes(user.previousRole);
                  return (
                    <tr key={user._id}>
                      <td>
                        <div className="admin-user-identity">
                          <UserAvatar user={user} />
                          <div>
                            <strong>{user.name || "Unnamed user"}</strong>
                            <small>ID · {String(user._id).slice(-8)}</small>
                          </div>
                        </div>
                      </td>
                      <td className="admin-user-email">{user.email || "—"}</td>
                      <td>
                        <span className={`admin-role-badge role-${user.role}`}>
                          {roleLabels[user.role] || user.role || "Unknown"}
                        </span>
                        {user.role === "blocked" && (
                          <small className="admin-user-previous-role">
                            Restore role: {roleLabels[user.previousRole] || "Not set"}
                          </small>
                        )}
                      </td>
                      <td>
                        <span className={`admin-account-badge ${user.accountStatus}`}>
                          {user.accountStatus === "blocked" ? "Blocked" : "Active"}
                        </span>
                        {user.blockedAt && (
                          <small className="admin-user-previous-role">
                            Since {formatDate(user.blockedAt)}
                          </small>
                        )}
                      </td>
                      <td>{formatDate(user.createdAt)}</td>
                      <td>
                        {isSelf ? (
                          <span className="admin-user-self">Your account</span>
                        ) : user.role === "blocked" ? (
                          <div className="admin-user-actions">
                            <button
                              type="button"
                              className="admin-user-action"
                              onClick={() => openAction("role", user)}
                            >
                              Set restore role
                            </button>
                            <button
                              type="button"
                              className="admin-user-action unblock"
                              disabled={!canUnblock}
                              title={!canUnblock ? "Set a valid restore role first" : undefined}
                              onClick={() => openAction("unblock", user)}
                            >
                              Unblock
                            </button>
                          </div>
                        ) : (
                          <div className="admin-user-actions">
                            <button
                              type="button"
                              className="admin-user-action"
                              onClick={() => openAction("role", user)}
                            >
                              Change role
                            </button>
                            <button
                              type="button"
                              className="admin-user-action block"
                              onClick={() => openAction("block", user)}
                            >
                              Block
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {!loading && !error && pagination.totalPages > 1 && (
          <div className="booking-pagination">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => {
                setLoading(true);
                setPage((value) => Math.max(1, value - 1));
              }}
            >
              Previous
            </button>
            <span>Page {page} of {pagination.totalPages}</span>
            <button
              type="button"
              disabled={page >= pagination.totalPages}
              onClick={() => {
                setLoading(true);
                setPage((value) => Math.min(pagination.totalPages, value + 1));
              }}
            >
              Next
            </button>
          </div>
        )}
      </Section>

      <ConfirmActionDialog
        action={action}
        selectedRole={selectedRole}
        setSelectedRole={setSelectedRole}
        reason={reason}
        setReason={setReason}
        busy={actionBusy}
        error={actionError}
        onCancel={closeAction}
        onConfirm={confirmAction}
      />
    </DashboardLayout>
  );
}
