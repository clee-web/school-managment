import React from 'react';
import {
  ArrowRight,
  Award,
  Bell,
  BookOpen,
  Bus,
  Calendar,
  CheckSquare,
  FlaskConical,
  Plus,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Trophy,
  UserCheck,
  Users,
  Wallet,
} from 'lucide-react';
import { getCurriculumConfig } from '../lib/curriculum';
import { analyzeStudentInsights } from '../lib/studentInsights';
import { formatKES } from '../lib/validation';
import {
  AppView,
  AttendanceRecord,
  FeeItem,
  PortalAccount,
  SchoolItem,
  SchoolProfile,
  Student,
  TransportLog,
  UserProfile,
} from '../types/school';

interface DashboardViewProps {
  profile: UserProfile;
  school: SchoolProfile | null;
  students: Student[];
  attendance: AttendanceRecord[];
  fees: FeeItem[];
  schoolItems: SchoolItem[];
  transportLogs?: TransportLog[];
  portalAccounts: PortalAccount[];
  onNavigate: (view: AppView) => void;
  onOpenCampusSwitcher: () => void;
  onOpenSchoolSetup: () => void;
  onSeedSampleData: () => Promise<void>;
  onOpenAddStudent: () => void;
  seeding: boolean;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  profile,
  school,
  students,
  attendance,
  fees,
  schoolItems,
  transportLogs = [],
  portalAccounts,
  onNavigate,
  onOpenCampusSwitcher,
  onOpenSchoolSetup,
  onSeedSampleData,
  onOpenAddStudent,
  seeding,
}) => {
  const curriculum = getCurriculumConfig(school?.schoolType);
  const today = new Date().toISOString().slice(0, 10);
  const todayRecords = attendance.filter((r) => r.date === today);
  const presentToday = todayRecords.filter((r) => r.status === 'present').length;
  const attendancePct =
    students.length > 0 && todayRecords.length > 0
      ? Math.round((presentToday / students.length) * 100)
      : 0;

  const totalDue = fees
    .filter((f) => f.status === 'due')
    .reduce((acc, item) => acc + item.amount, 0);

  const notices = schoolItems.filter((item) => item.kind === 'notice');
  const teacherPortals = portalAccounts.filter((p) => p.role === 'teacher').length;
  const parentPortals = portalAccounts.filter((p) => p.role === 'parent').length;
  const todayTransportCount = transportLogs.filter((l) => l.date === today).length;
  const flaggedLearnersCount = analyzeStudentInsights(
    students,
    attendance,
    fees,
    schoolItems
  ).filter((i) => i.riskLevel !== 'on_track').length;

  const moduleTiles: {
    id: AppView;
    label: string;
    subtitle: string;
    icon: React.ReactNode;
    tileBg: string;
  }[] = [
    {
      id: 'attendance',
      label: 'Attendance',
      subtitle: `${todayRecords.length}/${students.length} marked`,
      icon: <CheckSquare className="w-6 h-6 text-white" />,
      tileBg: 'bg-emerald-500',
    },
    {
      id: 'homework',
      label: 'Homework',
      subtitle: `${schoolItems.filter((i) => i.kind === 'homework').length} active`,
      icon: <BookOpen className="w-6 h-6 text-white" />,
      tileBg: 'bg-indigo-600',
    },
    {
      id: 'fees',
      label: 'Fees',
      subtitle: `${formatKES(totalDue, 0)} due`,
      icon: <Wallet className="w-6 h-6 text-white" />,
      tileBg: 'bg-amber-500',
    },
    {
      id: 'timetable',
      label: 'Time Table',
      subtitle: 'Class schedule',
      icon: <Calendar className="w-6 h-6 text-white" />,
      tileBg: 'bg-sky-500',
    },
    {
      id: 'exam',
      label: school?.schoolType === 'cbc_private' ? 'CBC Rubrics' : 'Exam Results',
      subtitle: school?.schoolType === 'cbc_private' ? 'EE · ME · AE · BE' : 'A*–C · IB Scale',
      icon: <Award className="w-6 h-6 text-white" />,
      tileBg: 'bg-rose-500',
    },
    {
      id: 'notice',
      label: 'Notice Board',
      subtitle: `${notices.length} events`,
      icon: <Bell className="w-6 h-6 text-white" />,
      tileBg: 'bg-teal-500',
    },
    {
      id: 'transport',
      label: 'Bus & Gate QR',
      subtitle: `${todayTransportCount} scans today`,
      icon: <Bus className="w-6 h-6 text-white" />,
      tileBg: 'bg-sky-600',
    },
    {
      id: 'insights',
      label: 'Insights & AI',
      subtitle: flaggedLearnersCount > 0 ? `${flaggedLearnersCount} flagged` : 'Copilot ready',
      icon: <TrendingUp className="w-6 h-6 text-white" />,
      tileBg: 'bg-blue-700',
    },
    {
      id: 'profile',
      label: 'PDF Reports',
      subtitle: 'CBC & Transcripts',
      icon: <Sparkles className="w-6 h-6 text-white" />,
      tileBg: 'bg-slate-800',
    },
  ];

  const defaultUpcoming = [
    {
      id: 'preview-1',
      title: 'Science Exhibition',
      dateLabel: '25 May, 2026',
      icon: <FlaskConical className="w-5 h-5 text-blue-600" />,
      bg: 'bg-blue-50',
    },
    {
      id: 'preview-2',
      title: 'Parent Teacher Meeting',
      dateLabel: '28 May, 2026',
      icon: <Users className="w-5 h-5 text-emerald-600" />,
      bg: 'bg-emerald-50',
    },
    {
      id: 'preview-3',
      title: 'Annual Sports Day',
      dateLabel: '02 June, 2026',
      icon: <Trophy className="w-5 h-5 text-amber-600" />,
      bg: 'bg-amber-50',
    },
  ];

  const displayEvents =
    notices.length > 0
      ? notices.slice(0, 4).map((n) => ({
          id: n.id,
          title: n.title,
          dateLabel: n.dateLabel,
          icon: <Bell className="w-5 h-5 text-teal-600" />,
          bg: 'bg-teal-50',
        }))
      : defaultUpcoming;

  return (
    <div className="space-y-6">
      {/* Cobalt Hero Header Card (Inspired by Screenshot_2026-12-11_121400_5acf05ef.png) */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-blue-900 to-blue-700 text-white p-5 sm:p-7 shadow-[0_14px_34px_-12px_rgba(29,78,216,0.45)]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-14 -top-14 w-56 h-56 rounded-full border border-white/10"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-4 -top-4 w-36 h-36 rounded-full border border-white/10"
        />

        <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center font-display text-xl font-bold shrink-0">
              {(school?.name || profile.displayName).slice(0, 2).toUpperCase()}
            </div>
            <div>
              <p className="text-xs font-medium text-blue-200">
                {school?.curriculumStandard || curriculum.defaultStandard} · {school?.termLabel || curriculum.defaultTerm}
              </p>
              <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight">
                {school?.name || profile.displayName}
              </h1>
              <p className="mt-0.5 text-xs text-blue-200">
                {profile.displayName} · Category {profile.activeCategory} · {profile.activeCampus}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => onNavigate('portals')}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-white text-blue-800 hover:bg-blue-50 text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors shadow-sm"
            >
              <ShieldCheck className="w-4 h-4" />
              Create Portals
            </button>
            <button
              type="button"
              onClick={onOpenSchoolSetup}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-semibold whitespace-nowrap shrink-0 transition-colors"
            >
              School Standard
            </button>
            <button
              type="button"
              onClick={onOpenCampusSwitcher}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-semibold whitespace-nowrap shrink-0 transition-colors"
            >
              Switch Campus
            </button>
            <button
              type="button"
              onClick={onOpenAddStudent}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors shadow-sm"
            >
              <Plus className="w-4 h-4" />
              Add Student
            </button>
          </div>
        </div>

        {/* Live Tabular Metrics Strip with SVG Attendance Ring */}
        <div className="relative mt-6 grid grid-cols-3 gap-3 pt-5 border-t border-white/15">
          <div>
            <p className="text-xs text-blue-200">Enrolled</p>
            <p className="mt-0.5 text-xl sm:text-2xl font-bold tabular-nums font-mono">
              {students.length}
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <svg className="w-10 h-10 -rotate-90 shrink-0 hidden sm:block" viewBox="0 0 36 36" aria-hidden="true">
              <circle cx="18" cy="18" r="14" fill="none" stroke="rgba(255,255,255,0.18)" strokeWidth="3.5" />
              <circle
                cx="18"
                cy="18"
                r="14"
                fill="none"
                stroke="#34D399"
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeDasharray="87.96"
                strokeDashoffset={87.96 - (87.96 * attendancePct) / 100}
              />
            </svg>
            <div>
              <p className="text-xs text-blue-200">Present Today</p>
              <p className="mt-0.5 text-xl sm:text-2xl font-bold tabular-nums font-mono">
                {attendancePct}%
              </p>
            </div>
          </div>
          <div>
            <p className="text-xs text-blue-200">Fees Due</p>
            <p className="mt-0.5 text-lg sm:text-2xl font-bold tabular-nums font-mono">
              {formatKES(totalDue, 2)}
            </p>
          </div>
        </div>
      </section>

      {/* Admin Portal Builder & Role Preview Strip */}
      <section className="surface-card rounded-3xl p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">Role-Based Portals</h2>
            <p className="text-xs text-slate-500">
              {teacherPortals} Teacher{teacherPortals === 1 ? '' : 's'} · {parentPortals} Parent{parentPortals === 1 ? '' : 's'} provisioned for role login
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('portals')}
            className="min-h-[40px] px-3 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-800 text-xs font-bold flex items-center gap-1.5 whitespace-nowrap self-start sm:self-auto"
          >
            <span>Manage Portal Accounts</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <button
            type="button"
            onClick={() => onNavigate('portals')}
            className="min-h-[68px] p-4 rounded-2xl border border-slate-200 bg-slate-50/60 hover:bg-white hover:border-blue-300 text-left flex items-center gap-3.5 transition-all"
          >
            <div className="w-10 h-10 rounded-xl bg-blue-700 text-white flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold text-slate-900 truncate">Portal Builder</p>
              <p className="text-xs text-slate-500 truncate">Invite teachers &amp; parents</p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('teacher')}
            className="min-h-[68px] p-4 rounded-2xl border border-slate-200 bg-slate-50/60 hover:bg-white hover:border-emerald-300 text-left flex items-center gap-3.5 transition-all"
          >
            <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
              <UserCheck className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold text-slate-900 truncate">Teachers Portal</p>
              <p className="text-xs text-slate-500 truncate">QR roll call &amp; academics</p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('parent')}
            className="min-h-[68px] p-4 rounded-2xl border border-slate-200 bg-slate-50/60 hover:bg-white hover:border-amber-300 text-left flex items-center gap-3.5 transition-all"
          >
            <div className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0">
              <Users className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold text-slate-900 truncate">Parent Portal</p>
              <p className="text-xs text-slate-500 truncate">KSh balance &amp; alerts</p>
            </div>
          </button>
        </div>
      </section>

      {/* Starter Onboarding Banner when no students exist yet */}
      {students.length === 0 && (
        <section className="rounded-3xl bg-white border border-slate-200 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">Your class roster is empty</h2>
            <p className="mt-1 text-sm text-slate-600">
              Load 6 sample students and fee items to test attendance &amp; billing right away, or add your first student manually.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              disabled={seeding}
              onClick={onSeedSampleData}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-xs font-semibold flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors"
            >
              <Sparkles className="w-4 h-4" />
              {seeding ? 'Loading Class...' : 'Load Sample Class'}
            </button>
            <button
              type="button"
              onClick={onOpenAddStudent}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors"
            >
              Add Manually
            </button>
          </div>
        </section>
      )}

      {/* Main Responsive Split: 6-Module Grid + Upcoming Events */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* 6-Tile Module Launcher Grid */}
        <section className="lg:col-span-7 surface-card rounded-3xl p-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-slate-900">School Modules</h2>
            <span className="text-xs text-slate-500">Tap to open</span>
          </div>

          <div className="grid grid-cols-3 gap-3 sm:gap-4">
            {moduleTiles.map((tile) => (
              <button
                key={tile.id}
                type="button"
                onClick={() => onNavigate(tile.id)}
                className="group min-h-[112px] rounded-2xl border border-slate-100 bg-slate-50/70 hover:bg-white hover:border-blue-200 hover:-translate-y-0.5 hover:shadow-md p-3 flex flex-col items-center justify-center text-center transition-all active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-blue-600"
              >
                <div
                  className={`w-12 h-12 rounded-2xl ${tile.tileBg} flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform`}
                >
                  {tile.icon}
                </div>
                <span className="mt-2.5 text-xs sm:text-sm font-semibold text-slate-900 whitespace-nowrap">
                  {tile.label}
                </span>
                <span className="mt-0.5 text-[11px] text-slate-500 tabular-nums truncate max-w-full">
                  {tile.subtitle}
                </span>
              </button>
            ))}
          </div>
        </section>

        {/* Upcoming Events & Notices */}
        <section className="lg:col-span-5 surface-card rounded-3xl p-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-slate-900">Upcoming Events</h2>
            <button
              type="button"
              onClick={() => onNavigate('notice')}
              className="min-h-[40px] px-2 text-xs font-semibold text-blue-700 hover:text-blue-800 flex items-center gap-1 whitespace-nowrap shrink-0"
            >
              <span>View All</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="divide-y divide-slate-100">
            {displayEvents.map((ev) => (
              <button
                key={ev.id}
                type="button"
                onClick={() => onNavigate('notice')}
                className="w-full min-h-[60px] py-3 flex items-center gap-3.5 text-left hover:bg-slate-50 rounded-xl px-2 -mx-2 transition-colors"
              >
                <div className={`w-11 h-11 rounded-2xl ${ev.bg} flex items-center justify-center shrink-0`}>
                  {ev.icon}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-slate-900 truncate">{ev.title}</p>
                  <p className="text-xs text-slate-500 tabular-nums">{ev.dateLabel}</p>
                </div>
              </button>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
