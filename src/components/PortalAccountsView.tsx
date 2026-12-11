import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Edit3,
  Mail,
  Plus,
  ShieldCheck,
  Trash2,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { getCurriculumConfig } from '../lib/curriculum';
import { PortalAccount, PortalRole, SchoolType, Student } from '../types/school';

interface PortalAccountsViewProps {
  portalAccounts: PortalAccount[];
  students: Student[];
  schoolType?: SchoolType;
  onCreatePortalAccount: (input: {
    email: string;
    displayName: string;
    role: PortalRole;
    assignedClass: string;
    studentIds: string[];
  }) => Promise<string>;
  onUpdatePortalAccount: (
    accountId: string,
    input: {
      email: string;
      displayName: string;
      role: PortalRole;
      assignedClass: string;
      studentIds: string[];
    }
  ) => Promise<void>;
  onDeletePortalAccount: (accountId: string) => Promise<void>;
  onOpenAddStudent: () => void;
}

type RoleFilter = 'all' | PortalRole;

export const PortalAccountsView: React.FC<PortalAccountsViewProps> = ({
  portalAccounts,
  students,
  schoolType = 'cbc_private',
  onCreatePortalAccount,
  onUpdatePortalAccount,
  onDeletePortalAccount,
  onOpenAddStudent,
}) => {
  const defaultClass = getCurriculumConfig(schoolType).defaultClass;
  const [filter, setFilter] = useState<RoleFilter>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<PortalAccount | null>(null);

  const [role, setRole] = useState<PortalRole>('teacher');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [assignedClass, setAssignedClass] = useState(defaultClass);
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const teacherCount = useMemo(
    () => portalAccounts.filter((a) => a.role === 'teacher').length,
    [portalAccounts]
  );
  const parentCount = useMemo(
    () => portalAccounts.filter((a) => a.role === 'parent').length,
    [portalAccounts]
  );
  const activeCount = useMemo(
    () => portalAccounts.filter((a) => a.status === 'active').length,
    [portalAccounts]
  );

  const studentNameMap = useMemo(() => {
    const map = new Map<string, Student>();
    students.forEach((s) => map.set(s.id, s));
    return map;
  }, [students]);

  const filteredAccounts = useMemo(() => {
    const list =
      filter === 'all' ? portalAccounts : portalAccounts.filter((a) => a.role === filter);
    return [...list].sort((a, b) => a.displayName.localeCompare(b.displayName));
  }, [portalAccounts, filter]);

  const openCreateModal = (defaultRole: PortalRole) => {
    setEditingAccount(null);
    setRole(defaultRole);
    setDisplayName('');
    setEmail('');
    setAssignedClass(defaultClass);
    setSelectedStudentIds(defaultRole === 'parent' && students[0] ? [students[0].id] : []);
    setErrorMsg(null);
    setModalOpen(true);
  };

  const openEditModal = (account: PortalAccount) => {
    setEditingAccount(account);
    setRole(account.role);
    setDisplayName(account.displayName);
    setEmail(account.email);
    setAssignedClass(account.assignedClass || defaultClass);
    setSelectedStudentIds(account.studentIds);
    setErrorMsg(null);
    setModalOpen(true);
  };

  const toggleStudentSelection = (studentId: string) => {
    setSelectedStudentIds((prev) => {
      if (prev.includes(studentId)) {
        return prev.filter((id) => id !== studentId);
      }
      if (prev.length >= 10) return prev;
      return [...prev, studentId];
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const payload = {
        email,
        displayName,
        role,
        assignedClass,
        studentIds: selectedStudentIds,
      };
      if (editingAccount) {
        await onUpdatePortalAccount(editingAccount.id, payload);
        setStatusMsg(`Updated ${role === 'teacher' ? 'Teacher' : 'Parent'} Portal for ${displayName}.`);
      } else {
        await onCreatePortalAccount(payload);
        setStatusMsg(
          `Created ${role === 'teacher' ? 'Teacher' : 'Parent'} Portal for ${email.trim().toLowerCase()}. They can now sign in via role-based login.`
        );
      }
      setModalOpen(false);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save portal account.');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (account: PortalAccount) => {
    setBusy(true);
    setStatusMsg(null);
    try {
      await onDeletePortalAccount(account.id);
      setConfirmDeleteId(null);
      setStatusMsg(`Removed portal access for ${account.email}.`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Admin Portal Provisioning Header */}
      <section className="rounded-3xl bg-gradient-to-br from-slate-950 via-blue-900 to-blue-700 text-white p-5 sm:p-7 shadow-[0_14px_34px_-12px_rgba(29,78,216,0.45)]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs font-medium text-blue-200">Admin Access Control</p>
              <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight">
                Parent &amp; Teachers Portals
              </h1>
              <p className="mt-0.5 text-xs text-blue-100">
                Assign Google emails to Teacher or Parent roles with class &amp; child scoping
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => openCreateModal('teacher')}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-white text-blue-800 hover:bg-blue-50 text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 shadow-sm"
            >
              <Plus className="w-4 h-4" />
              Create Teacher Portal
            </button>
            <button
              type="button"
              onClick={() => openCreateModal('parent')}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 shadow-sm"
            >
              <Plus className="w-4 h-4" />
              Create Parent Portal
            </button>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-3 gap-4 pt-5 border-t border-white/15">
          <div>
            <p className="text-xs text-blue-200">Teachers Portals</p>
            <p className="mt-0.5 text-xl sm:text-2xl font-bold font-mono tabular-nums">
              {teacherCount}
            </p>
          </div>
          <div>
            <p className="text-xs text-blue-200">Parent Portals</p>
            <p className="mt-0.5 text-xl sm:text-2xl font-bold font-mono tabular-nums">
              {parentCount}
            </p>
          </div>
          <div>
            <p className="text-xs text-blue-200">Active Logins</p>
            <p className="mt-0.5 text-xl sm:text-2xl font-bold font-mono tabular-nums">
              {activeCount}
            </p>
          </div>
        </div>
      </section>

      {statusMsg && (
        <div
          role="status"
          className="rounded-2xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-xs sm:text-sm font-semibold text-emerald-800 flex items-center gap-2"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
          <span>{statusMsg}</span>
        </div>
      )}

      {/* Portal Accounts Directory */}
      <section className="surface-card rounded-3xl p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
          <div>
            <h2 className="text-base font-bold text-slate-900">Provisioned Portal Accounts</h2>
            <p className="text-xs text-slate-500">
              Invited users sign in via the Teachers or Parent tab using their linked Google email.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-2xl w-full sm:w-72">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'teacher', label: 'Teachers' },
                { id: 'parent', label: 'Parents' },
              ] as { id: RoleFilter; label: string }[]
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`min-h-[38px] rounded-xl text-xs font-semibold transition-colors ${
                  filter === tab.id
                    ? 'bg-white text-blue-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {filteredAccounts.length === 0 ? (
          <div className="py-10 text-center">
            <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-700 flex items-center justify-center mx-auto">
              <Users className="w-6 h-6" />
            </div>
            <h3 className="mt-3 text-sm font-bold text-slate-900">
              No portal accounts created yet
            </h3>
            <p className="mt-1 text-xs text-slate-500 max-w-md mx-auto">
              Create a Teacher Portal for classroom staff or a Parent Portal linked to enrolled students.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredAccounts.map((acc) => {
              const linkedNames = acc.studentIds
                .map((id) => studentNameMap.get(id)?.name)
                .filter(Boolean)
                .join(', ');

              return (
                <div
                  key={acc.id}
                  className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <div
                      className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${
                        acc.role === 'teacher'
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-blue-50 text-blue-700'
                      }`}
                    >
                      {acc.role === 'teacher' ? (
                        <UserCheck className="w-5 h-5" />
                      ) : (
                        <Users className="w-5 h-5" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900 truncate">{acc.displayName}</p>
                      <p className="text-xs text-slate-600 flex items-center gap-1.5 truncate mt-0.5">
                        <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="truncate">{acc.email}</span>
                      </p>
                      <p className="text-xs text-slate-500 mt-1">
                        {acc.role === 'teacher'
                          ? `Teachers Portal · ${acc.assignedClass || 'All Classes'}`
                          : `Parent Portal · ${linkedNames || `${acc.studentIds.length} linked student(s)`}`}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                    <span
                      className={`inline-flex items-center gap-1 text-xs font-semibold ${
                        acc.status === 'active' ? 'text-emerald-700' : 'text-amber-600'
                      }`}
                    >
                      {acc.status === 'active' ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Active</span>
                        </>
                      ) : (
                        <>
                          <Clock className="w-3.5 h-3.5" />
                          <span>Invited</span>
                        </>
                      )}
                    </span>

                    <button
                      type="button"
                      onClick={() => openEditModal(acc)}
                      className="min-h-[40px] px-3 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center gap-1.5"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      Edit
                    </button>

                    {confirmDeleteId === acc.id ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleDelete(acc)}
                          className="min-h-[40px] px-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold"
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="min-h-[40px] px-2.5 rounded-xl text-xs font-semibold text-slate-500 hover:bg-slate-100"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(acc.id)}
                        className="min-h-[40px] min-w-[40px] rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 flex items-center justify-center"
                        aria-label={`Remove ${acc.displayName}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Create / Edit Portal Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSubmit}
            className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-xl border border-slate-200 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-display text-lg font-bold text-slate-900">
                  {editingAccount ? 'Edit Portal Account' : 'Create Portal Account'}
                </h3>
                <p className="text-xs text-slate-500">
                  Configure role access and student or class scope
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="min-h-[40px] min-w-[40px] rounded-xl text-slate-400 hover:bg-slate-100 flex items-center justify-center"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Portal Role Switcher */}
            <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-2xl mb-4">
              {(
                [
                  { id: 'teacher', label: 'Teachers Portal' },
                  { id: 'parent', label: 'Parent Portal' },
                ] as { id: PortalRole; label: string }[]
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setRole(opt.id);
                    if (
                      opt.id === 'parent' &&
                      selectedStudentIds.length === 0 &&
                      students[0]
                    ) {
                      setSelectedStudentIds([students[0].id]);
                    }
                  }}
                  className={`min-h-[42px] rounded-xl text-xs font-bold transition-colors ${
                    role === opt.id
                      ? 'bg-blue-700 text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  maxLength={100}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder={role === 'teacher' ? 'e.g. Grace Wanjiku' : 'e.g. Sarah Johnson'}
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 px-3.5 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Google Account Email
                </label>
                <input
                  type="email"
                  required
                  disabled={Boolean(editingAccount)}
                  maxLength={150}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@gmail.com"
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 px-3.5 text-sm disabled:bg-slate-100 disabled:text-slate-500 focus:border-blue-600 focus:outline-none"
                />
                {editingAccount && (
                  <p className="mt-1 text-[11px] text-slate-400">
                    Email is locked after creation; remove and re-add to use a different email.
                  </p>
                )}
              </div>

              {role === 'teacher' ? (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Assigned Class
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={30}
                    value={assignedClass}
                    onChange={(e) => setAssignedClass(e.target.value)}
                    placeholder="Class 8 - A"
                    className="w-full min-h-[44px] rounded-xl border border-slate-200 px-3.5 text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>
              ) : (
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-xs font-semibold text-slate-700">
                      Link Enrolled Students ({selectedStudentIds.length}/10)
                    </label>
                    {students.length === 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setModalOpen(false);
                          onOpenAddStudent();
                        }}
                        className="text-xs font-semibold text-blue-700 hover:underline"
                      >
                        + Add Student First
                      </button>
                    )}
                  </div>

                  {students.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-slate-200 p-4 text-center text-xs text-slate-500">
                      Enroll at least one student on your roster before linking a Parent Portal.
                    </div>
                  ) : (
                    <div className="max-h-48 overflow-y-auto rounded-2xl border border-slate-200 divide-y divide-slate-100">
                      {students.map((s) => {
                        const checked = selectedStudentIds.includes(s.id);
                        return (
                          <label
                            key={s.id}
                            className="flex items-center justify-between px-3.5 py-2.5 cursor-pointer hover:bg-slate-50"
                          >
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-slate-900 truncate">
                                {s.name}
                              </p>
                              <p className="text-xs text-slate-500">
                                {s.className} · Roll No. {s.rollNo}
                              </p>
                            </div>
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleStudentSelection(s.id)}
                              className="w-4 h-4 rounded text-blue-700 focus:ring-blue-600"
                            />
                          </label>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>

            {errorMsg && (
              <p className="mt-4 text-xs font-semibold text-rose-600">{errorMsg}</p>
            )}

            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="min-h-[44px] px-4 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy}
                className="min-h-[44px] px-5 rounded-xl bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-xs font-bold"
              >
                {busy
                  ? 'Saving...'
                  : editingAccount
                    ? 'Save Changes'
                    : `Create ${role === 'teacher' ? 'Teacher' : 'Parent'} Portal`}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
