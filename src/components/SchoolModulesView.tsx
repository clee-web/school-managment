import React, { useState } from 'react';
import { Award, Bell, BookOpen, Calendar, FileDown, Plus, Trash2, X } from 'lucide-react';
import { getCurriculumConfig } from '../lib/curriculum';
import { generateStudentReportCardPdf } from '../lib/reportCardPdf';
import {
  AttendanceRecord,
  FeeItem,
  SchoolItem,
  SchoolItemKind,
  SchoolProfile,
  Student,
  UserProfile,
} from '../types/school';
import { PWAInstallButton } from './PWAInstallButton';

interface SchoolModulesViewProps {
  kind: SchoolItemKind;
  items: SchoolItem[];
  school?: SchoolProfile | null;
  onCreateItem: (
    kind: SchoolItemKind,
    input: { title: string; subtitle: string; className: string; dateLabel: string; status: string }
  ) => Promise<void>;
  onDeleteItem: (itemId: string) => Promise<void>;
  readOnly?: boolean;
}

const KIND_META: Record<
  SchoolItemKind,
  { heading: string; emptyLabel: string; addLabel: string; placeholder: string; icon: React.ReactNode; bg: string }
> = {
  homework: {
    heading: 'Homework & Assignments',
    emptyLabel: 'No homework assignments posted yet.',
    addLabel: 'Assign Homework',
    placeholder: 'e.g., Algebra Worksheet Ch. 4',
    icon: <BookOpen className="w-5 h-5 text-indigo-600" />,
    bg: 'bg-indigo-50',
  },
  timetable: {
    heading: 'Class Time Table',
    emptyLabel: 'No timetable slots added yet.',
    addLabel: 'Add Period',
    placeholder: 'e.g., Mathematics · Room 204',
    icon: <Calendar className="w-5 h-5 text-sky-600" />,
    bg: 'bg-sky-50',
  },
  exam: {
    heading: 'Exam Results',
    emptyLabel: 'No exam results published yet.',
    addLabel: 'Publish Result',
    placeholder: 'e.g., Mid-Term Science Assessment',
    icon: <Award className="w-5 h-5 text-rose-600" />,
    bg: 'bg-rose-50',
  },
  notice: {
    heading: 'Notice Board & Events',
    emptyLabel: 'No campus notices published yet.',
    addLabel: 'Post Notice',
    placeholder: 'e.g., Science Exhibition',
    icon: <Bell className="w-5 h-5 text-teal-600" />,
    bg: 'bg-teal-50',
  },
};

export const SchoolModulesView: React.FC<SchoolModulesViewProps> = ({
  kind,
  items,
  school,
  onCreateItem,
  onDeleteItem,
  readOnly = false,
}) => {
  const config = getCurriculumConfig(school?.schoolType);
  const meta = KIND_META[kind];
  const filtered = items.filter((item) => item.kind === kind);
  const [showModal, setShowModal] = useState(false);
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [className, setClassName] = useState(config.defaultClass);
  const [dateLabel, setDateLabel] = useState(config.defaultTerm);
  const [status, setStatus] = useState(
    kind === 'exam' ? config.gradeOptions[0].code : 'Active'
  );
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await onCreateItem(kind, { title, subtitle, className, dateLabel, status });
      setTitle('');
      setSubtitle('');
      setShowModal(false);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5 pb-20 lg:pb-8">
      <section className="surface-card rounded-3xl p-5 sm:p-6">
        <div className="flex items-center justify-between gap-4 mb-4">
          <div className="flex items-center gap-3">
            <div className={`w-11 h-11 rounded-2xl ${meta.bg} flex items-center justify-center shrink-0`}>
              {meta.icon}
            </div>
            <div>
              <h1 className="text-lg font-bold text-slate-900">
                {kind === 'exam' && school?.schoolType === 'cbc_private'
                  ? 'CBC Assessment Rubrics'
                  : meta.heading}
              </h1>
              <p className="text-xs text-slate-500 tabular-nums">
                {school?.curriculumStandard || config.defaultStandard} · {filtered.length} entries
              </p>
            </div>
          </div>
          {!readOnly && (
            <button
              type="button"
              onClick={() => {
                setClassName(config.defaultClass);
                setDateLabel(config.defaultTerm);
                setStatus(kind === 'exam' ? config.gradeOptions[0].code : 'Active');
                setShowModal(true);
              }}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              {meta.addLabel}
            </button>
          )}
        </div>

        {(kind === 'exam' || kind === 'homework') && (
          <p className="mb-4 text-xs font-medium text-slate-600 bg-slate-50 border border-slate-200/80 rounded-2xl px-3.5 py-2.5">
            {config.rubricLegend}
          </p>
        )}

        {filtered.length === 0 ? (
          <div className="py-10 text-center text-sm text-slate-500">{meta.emptyLabel}</div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filtered.map((item) => (
              <div key={item.id} className="py-3.5 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 truncate">{item.title}</p>
                  <p className="text-xs text-slate-500 truncate">
                    {item.className} · {item.dateLabel}
                    {item.subtitle ? ` · ${item.subtitle}` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-xs font-semibold text-blue-700">{item.status}</span>
                  {!readOnly && (
                    <button
                      type="button"
                      onClick={() => onDeleteItem(item.id)}
                      className="min-h-[40px] min-w-[40px] rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 flex items-center justify-center"
                      aria-label={`Delete ${item.title}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {showModal && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-xl border border-slate-200">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-slate-900">{meta.addLabel}</h2>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="min-h-[40px] min-w-[40px] rounded-xl text-slate-400 hover:bg-slate-100 flex items-center justify-center"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {kind === 'exam' || kind === 'homework'
                    ? school?.schoolType === 'cbc_private'
                      ? 'CBC Learning Area / Title'
                      : 'Subject / Assessment Title'
                    : 'Title'}
                </label>
                <input
                  type="text"
                  required
                  maxLength={100}
                  placeholder={meta.placeholder}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 px-3.5 text-sm focus:border-blue-600 focus:outline-none"
                />
                {(kind === 'exam' || kind === 'homework') && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {config.subjects.slice(0, 5).map((subj) => (
                      <button
                        key={subj}
                        type="button"
                        onClick={() => setTitle(subj)}
                        className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-[11px] font-semibold text-slate-700"
                      >
                        {subj}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {school?.schoolType === 'cbc_private' && kind === 'exam'
                    ? 'Strand / Sub-strand Details'
                    : 'Details'}
                </label>
                <input
                  type="text"
                  maxLength={160}
                  placeholder="Optional description or strand/paper details"
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 px-3.5 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Class</label>
                  <input
                    type="text"
                    required
                    maxLength={30}
                    value={className}
                    onChange={(e) => setClassName(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl border border-slate-200 px-3 text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Term / Date</label>
                  <input
                    type="text"
                    required
                    maxLength={40}
                    value={dateLabel}
                    onChange={(e) => setDateLabel(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl border border-slate-200 px-3 text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {kind === 'exam'
                    ? school?.schoolType === 'cbc_private'
                      ? 'CBC Performance Rubric (EE / ME / AE / BE)'
                      : 'International Grade / Score'
                    : 'Status'}
                </label>
                <input
                  type="text"
                  required
                  maxLength={30}
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 px-3 text-sm focus:border-blue-600 focus:outline-none"
                />
                {kind === 'exam' && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {config.gradeOptions.map((g) => (
                      <button
                        key={g.code}
                        type="button"
                        onClick={() => setStatus(g.code)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors ${
                          status === g.code
                            ? 'bg-blue-700 text-white'
                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                        }`}
                      >
                        {g.code}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <button
                type="submit"
                disabled={busy}
                className="w-full min-h-[48px] rounded-2xl bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-sm font-bold"
              >
                {busy ? 'Saving...' : 'Save Entry'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

interface ProfileViewProps {
  profile: UserProfile;
  school?: SchoolProfile | null;
  students: Student[];
  attendance?: AttendanceRecord[];
  fees?: FeeItem[];
  schoolItems?: SchoolItem[];
  onOpenCampusSwitcher: () => void;
  onOpenSchoolSetup?: () => void;
  onRemoveStudent: (id: string) => Promise<void>;
  onSignOut: () => Promise<void>;
  canManageRoster?: boolean;
}

const ROLE_LABELS: Record<UserProfile['role'], string> = {
  admin: 'Administrator',
  staff: 'School Admin',
  teacher: 'Teachers Portal',
  parent: 'Parent Portal',
};

export const ProfileView: React.FC<ProfileViewProps> = ({
  profile,
  school,
  students,
  attendance = [],
  fees = [],
  schoolItems = [],
  onOpenCampusSwitcher,
  onOpenSchoolSetup,
  onRemoveStudent,
  onSignOut,
  canManageRoster = true,
}) => {
  return (
    <div className="space-y-5 pb-20 lg:pb-8">
      <section className="surface-card rounded-3xl p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-blue-700 text-white flex items-center justify-center text-lg font-bold shrink-0">
              {profile.displayName.slice(0, 2).toUpperCase()}
            </div>
            <div>
              <h1 className="text-lg font-bold text-slate-900">{profile.displayName}</h1>
              <p className="text-xs text-slate-500">
                {profile.email} · {ROLE_LABELS[profile.role]}
              </p>
              <p className="mt-1 text-xs font-medium text-blue-700">
                {school?.name ? `${school.name} · ` : ''}
                {school?.curriculumStandard ? `${school.curriculumStandard} · ` : ''}
                Category {profile.activeCategory} · {profile.activeCampus}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <PWAInstallButton />
            {canManageRoster && onOpenSchoolSetup && (
              <button
                type="button"
                onClick={onOpenSchoolSetup}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-800 text-xs font-semibold"
              >
                Edit School &amp; Standard
              </button>
            )}
            <button
              type="button"
              onClick={onOpenCampusSwitcher}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-800 text-xs font-semibold"
            >
              Switch Campus
            </button>
            <button
              type="button"
              onClick={onSignOut}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold"
            >
              Sign Out
            </button>
          </div>
        </div>
      </section>

      <section className="surface-card rounded-3xl p-5 sm:p-6">
        <h2 className="text-base font-bold text-slate-900 mb-3">
          {profile.role === 'parent' ? 'Linked Students' : 'Enrolled Students'} ({students.length})
        </h2>
        {students.length === 0 ? (
          <p className="text-sm text-slate-500 py-4">No students linked yet.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {students.map((s) => (
              <div key={s.id} className="py-3 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 truncate">{s.name}</p>
                  <p className="text-xs text-slate-500 tabular-nums">
                    Roll {s.rollNo} · {s.className}
                    {s.guardianName ? ` · Guardian: ${s.guardianName}` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      generateStudentReportCardPdf({
                        student: s,
                        school,
                        attendance,
                        fees,
                        schoolItems,
                      })
                    }
                    className="min-h-[38px] px-3 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-800 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <FileDown className="w-3.5 h-3.5" />
                    <span>{school?.schoolType === 'cbc_private' ? 'CBC PDF' : 'Transcript PDF'}</span>
                  </button>
                  {canManageRoster && (
                    <button
                      type="button"
                      onClick={() => onRemoveStudent(s.id)}
                      className="min-h-[40px] min-w-[40px] rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 flex items-center justify-center"
                      aria-label={`Remove ${s.name}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
