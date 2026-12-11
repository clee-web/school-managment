import React, { useMemo, useState } from 'react';
import {
  Award,
  Bell,
  BookOpen,
  Bus,
  Calendar,
  CheckCircle2,
  Clock,
  FileDown,
  QrCode,
  ScanLine,
  Sparkles,
  UserCheck,
  Wallet,
  X,
} from 'lucide-react';
import { generateStudentReportCardPdf } from '../lib/reportCardPdf';
import { formatKES } from '../lib/validation';
import {
  AppView,
  AttendanceRecord,
  FeeItem,
  PortalAccount,
  SchoolItem,
  SchoolProfile,
  Student,
  UserProfile,
} from '../types/school';
import { StudentQRModal } from './StudentQRModal';

interface TeacherPortalViewProps {
  profile: UserProfile;
  school?: SchoolProfile | null;
  portalAccount: PortalAccount | null;
  students: Student[];
  attendance: AttendanceRecord[];
  fees: FeeItem[];
  schoolItems: SchoolItem[];
  onNavigate: (view: AppView) => void;
}

export const TeacherPortalView: React.FC<TeacherPortalViewProps> = ({
  profile,
  school,
  portalAccount,
  students,
  attendance,
  fees,
  schoolItems,
  onNavigate,
}) => {
  const [showQRCards, setShowQRCards] = useState(false);

  const assignedClass = portalAccount?.assignedClass?.trim() || '';
  const classStudents = useMemo(() => {
    if (!assignedClass) return students;
    const filtered = students.filter(
      (s) => s.className.toLowerCase() === assignedClass.toLowerCase()
    );
    return filtered.length > 0 ? filtered : students;
  }, [students, assignedClass]);

  const classStudentIds = useMemo(
    () => new Set(classStudents.map((s) => s.id)),
    [classStudents]
  );

  const today = new Date().toISOString().slice(0, 10);
  const todayRecords = useMemo(
    () => attendance.filter((r) => r.date === today && classStudentIds.has(r.studentId)),
    [attendance, today, classStudentIds]
  );

  const presentCount = todayRecords.filter((r) => r.status === 'present').length;
  const lateCount = todayRecords.filter((r) => r.status === 'late').length;
  const absentCount = todayRecords.filter((r) => r.status === 'absent').length;
  const attendanceRate =
    classStudents.length > 0 && todayRecords.length > 0
      ? Math.round(((presentCount + lateCount) / classStudents.length) * 100)
      : 0;

  const classDueTotal = useMemo(
    () =>
      fees
        .filter((f) => f.status === 'due' && classStudentIds.has(f.studentId))
        .reduce((sum, f) => sum + f.amount, 0),
    [fees, classStudentIds]
  );

  const homeworkItems = useMemo(
    () => schoolItems.filter((item) => item.kind === 'homework'),
    [schoolItems]
  );
  const examItems = useMemo(
    () => schoolItems.filter((item) => item.kind === 'exam'),
    [schoolItems]
  );
  const noticeItems = useMemo(
    () => schoolItems.filter((item) => item.kind === 'notice'),
    [schoolItems]
  );

  const teacherModules: {
    id: AppView;
    label: string;
    subtitle: string;
    icon: React.ReactNode;
    tileBg: string;
  }[] = [
    {
      id: 'attendance',
      label: 'Mark Attendance',
      subtitle: `${todayRecords.length}/${classStudents.length} today`,
      icon: <ScanLine className="w-6 h-6 text-white" />,
      tileBg: 'bg-emerald-500',
    },
    {
      id: 'homework',
      label: 'Homework',
      subtitle: `${homeworkItems.length} posted`,
      icon: <BookOpen className="w-6 h-6 text-white" />,
      tileBg: 'bg-indigo-600',
    },
    {
      id: 'timetable',
      label: 'Time Table',
      subtitle: 'Daily schedule',
      icon: <Calendar className="w-6 h-6 text-white" />,
      tileBg: 'bg-sky-500',
    },
    {
      id: 'exam',
      label: 'Exam Results',
      subtitle: `${examItems.length} published`,
      icon: <Award className="w-6 h-6 text-white" />,
      tileBg: 'bg-rose-500',
    },
    {
      id: 'notice',
      label: 'Notice Board',
      subtitle: `${noticeItems.length} notices`,
      icon: <Bell className="w-6 h-6 text-white" />,
      tileBg: 'bg-teal-500',
    },
    {
      id: 'transport',
      label: 'Bus & Gate QR',
      subtitle: 'Check-in pass',
      icon: <Bus className="w-6 h-6 text-white" />,
      tileBg: 'bg-sky-600',
    },
    {
      id: 'insights',
      label: 'Insights & AI',
      subtitle: 'Lesson & risk',
      icon: <Sparkles className="w-6 h-6 text-white" />,
      tileBg: 'bg-blue-700',
    },
    {
      id: 'fees',
      label: 'Fee Status',
      subtitle: `${formatKES(classDueTotal, 0)} due`,
      icon: <Wallet className="w-6 h-6 text-white" />,
      tileBg: 'bg-amber-500',
    },
  ];

  const statusByStudent = useMemo(() => {
    const map = new Map<string, AttendanceRecord['status']>();
    todayRecords.forEach((r) => map.set(r.studentId, r.status));
    return map;
  }, [todayRecords]);

  return (
    <div className="space-y-6">
      {/* Cobalt Teachers Portal Hero */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-blue-900 to-blue-700 text-white p-5 sm:p-7 shadow-[0_14px_34px_-12px_rgba(29,78,216,0.45)]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-14 -top-14 w-56 h-56 rounded-full border border-white/10"
        />

        <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center font-display text-xl font-bold shrink-0">
              {profile.displayName.slice(0, 2).toUpperCase()}
            </div>
            <div>
              <p className="text-xs font-medium text-blue-200">
                {school?.name ? `${school.name} · ` : ''}Teachers Portal · {assignedClass || 'All Classes'}
              </p>
              <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight">
                {profile.displayName}
              </h1>
              <p className="mt-0.5 text-xs text-blue-200">
                {school?.curriculumStandard || 'Standard Curriculum'} · Category {profile.activeCategory}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => onNavigate('attendance')}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-white text-blue-800 hover:bg-blue-50 text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 shadow-sm"
            >
              <ScanLine className="w-4 h-4" />
              QR Attendance
            </button>
            <button
              type="button"
              disabled={classStudents.length === 0}
              onClick={() => setShowQRCards(true)}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-white/15 hover:bg-white/25 disabled:opacity-50 text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <QrCode className="w-4 h-4" />
              Student QR Cards
            </button>
          </div>
        </div>

        {/* Today's Class Summary Metrics */}
        <div className="relative mt-6 grid grid-cols-2 sm:grid-cols-4 gap-4 pt-5 border-t border-white/15">
          <div>
            <p className="text-xs text-blue-200">Class Roster</p>
            <p className="mt-0.5 text-xl sm:text-2xl font-bold font-mono tabular-nums">
              {classStudents.length}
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
                strokeDashoffset={87.96 - (87.96 * attendanceRate) / 100}
              />
            </svg>
            <div>
              <p className="text-xs text-blue-200">Present Today</p>
              <p className="mt-0.5 text-xl sm:text-2xl font-bold font-mono tabular-nums">
                {attendanceRate}%
              </p>
            </div>
          </div>
          <div>
            <p className="text-xs text-blue-200">Absent / Late</p>
            <p className="mt-0.5 text-xl sm:text-2xl font-bold font-mono tabular-nums">
              {absentCount} · {lateCount}
            </p>
          </div>
          <div>
            <p className="text-xs text-blue-200">Class Fee Due</p>
            <p className="mt-0.5 text-lg sm:text-xl font-bold font-mono tabular-nums">
              {formatKES(classDueTotal, 0)}
            </p>
          </div>
        </div>
      </section>

      {/* Main Responsive Split: Teacher Modules + Class Roll Today */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-6 surface-card rounded-3xl p-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-slate-900">Classroom Tools</h2>
            <span className="text-xs text-slate-500">1-tap actions</span>
          </div>

          <div className="grid grid-cols-3 gap-3 sm:gap-4">
            {teacherModules.map((tile) => (
              <button
                key={tile.id}
                type="button"
                onClick={() => onNavigate(tile.id)}
                className="group min-h-[112px] rounded-2xl border border-slate-100 bg-slate-50/70 hover:bg-white hover:border-blue-200 hover:-translate-y-0.5 hover:shadow-md p-3 flex flex-col items-center justify-center text-center transition-all active:scale-[0.98]"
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

        <section className="lg:col-span-6 surface-card rounded-3xl p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3 mb-4">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                <UserCheck className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900">Today&apos;s Class Roll</h2>
                <p className="text-xs text-slate-500 font-mono tabular-nums">{today}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('attendance')}
              className="min-h-[40px] px-3 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold whitespace-nowrap"
            >
              Open Roll Call
            </button>
          </div>

          {classStudents.length === 0 ? (
            <p className="text-sm text-slate-500 py-8 text-center">
              No students enrolled in this class yet. Ask your school Admin to enroll students.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {classStudents.map((s) => {
                const st = statusByStudent.get(s.id);
                return (
                  <div key={s.id} className="py-3 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-9 h-9 rounded-xl ${s.avatarColor || 'bg-blue-600'} text-white text-xs font-bold flex items-center justify-center shrink-0`}
                      >
                        {s.name
                          .split(' ')
                          .map((n) => n[0])
                          .join('')
                          .slice(0, 2)
                          .toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 truncate">{s.name}</p>
                        <p className="text-xs text-slate-500 tabular-nums">
                          Roll {s.rollNo} · {s.className}
                        </p>
                      </div>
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
                        className="min-h-[36px] px-2.5 py-1 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center gap-1 whitespace-nowrap"
                        title="Download PDF Report Card"
                      >
                        <FileDown className="w-3.5 h-3.5 text-blue-700" />
                        <span>PDF</span>
                      </button>

                      {st ? (
                        <span
                          className={`inline-flex items-center gap-1 text-xs font-bold capitalize shrink-0 ${
                            st === 'present'
                              ? 'text-emerald-700'
                              : st === 'late'
                                ? 'text-amber-600'
                                : 'text-rose-600'
                          }`}
                        >
                          {st === 'present' ? (
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          ) : st === 'late' ? (
                            <Clock className="w-3.5 h-3.5" />
                          ) : (
                            <X className="w-3.5 h-3.5" />
                          )}
                          {st}
                        </span>
                      ) : (
                        <span className="text-xs font-medium text-slate-400 shrink-0">Unmarked</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {showQRCards && (
        <StudentQRModal students={classStudents} onClose={() => setShowQRCards(false)} />
      )}
    </div>
  );
};
