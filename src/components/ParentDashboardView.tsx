import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  Bell,
  BookOpen,
  Bus,
  CheckCircle2,
  Clock,
  CreditCard,
  Download,
  FileDown,
  Plus,
  Sparkles,
  UserCheck,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { getCurriculumConfig } from '../lib/curriculum';
import { generateStudentReportCardPdf } from '../lib/reportCardPdf';
import { formatKES } from '../lib/validation';
import {
  AttendanceRecord,
  FeeItem,
  SchoolItem,
  SchoolProfile,
  Student,
  TransportLog,
} from '../types/school';
import { CHECKPOINT_META } from './BusGateTrackerView';

interface ParentDashboardViewProps {
  students: Student[];
  attendance: AttendanceRecord[];
  fees: FeeItem[];
  schoolItems: SchoolItem[];
  transportLogs?: TransportLog[];
  school?: SchoolProfile | null;
  onPayAllForStudent: (fees: FeeItem[], method: string) => Promise<number>;
  onSeedAcademicItems: () => Promise<boolean>;
  onOpenAddStudent: () => void;
  selectedStudentId?: string;
  onSelectStudentId?: (studentId: string) => void;
  isParentRole?: boolean;
}

type NotificationFilter = 'all' | 'fees' | 'attendance' | 'safety' | 'notices';

export const ParentDashboardView: React.FC<ParentDashboardViewProps> = ({
  students,
  attendance,
  fees,
  schoolItems,
  transportLogs = [],
  school,
  onPayAllForStudent,
  onSeedAcademicItems,
  onOpenAddStudent,
  selectedStudentId: controlledStudentId,
  onSelectStudentId,
  isParentRole = false,
}) => {
  const curriculum = getCurriculumConfig(school?.schoolType);
  const [internalStudentId, setInternalStudentId] = useState<string>('');
  const selectedStudentId = controlledStudentId ?? internalStudentId;
  const setSelectedStudentId = (id: string) => {
    setInternalStudentId(id);
    onSelectStudentId?.(id);
  };
  const [notifFilter, setNotifFilter] = useState<NotificationFilter>('all');
  const [showPaySheet, setShowPaySheet] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('M-Pesa');
  const [busy, setBusy] = useState(false);
  const [seedingAcademics, setSeedingAcademics] = useState(false);
  const [paymentBanner, setPaymentBanner] = useState<string | null>(null);

  useEffect(() => {
    if (students.length > 0 && !students.some((s) => s.id === selectedStudentId)) {
      const nextId = students[0].id;
      setInternalStudentId(nextId);
      onSelectStudentId?.(nextId);
    }
  }, [students, selectedStudentId, onSelectStudentId]);

  const student = useMemo(
    () => students.find((s) => s.id === selectedStudentId) || null,
    [students, selectedStudentId]
  );

  const childFees = useMemo(
    () => fees.filter((f) => f.studentId === selectedStudentId),
    [fees, selectedStudentId]
  );

  const feeBalance = useMemo(
    () => childFees.filter((f) => f.status === 'due').reduce((sum, f) => sum + f.amount, 0),
    [childFees]
  );

  const feePaidTotal = useMemo(
    () => childFees.filter((f) => f.status === 'paid').reduce((sum, f) => sum + f.amount, 0),
    [childFees]
  );

  const childAttendance = useMemo(() => {
    return attendance
      .filter((r) => r.studentId === selectedStudentId)
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [attendance, selectedStudentId]);

  const attendanceStats = useMemo(() => {
    const present = childAttendance.filter((r) => r.status === 'present').length;
    const absent = childAttendance.filter((r) => r.status === 'absent').length;
    const late = childAttendance.filter((r) => r.status === 'late').length;
    const total = childAttendance.length;
    const rate = total > 0 ? Math.round(((present + late) / total) * 100) : 100;
    return { present, absent, late, total, rate };
  }, [childAttendance]);

  const examResults = useMemo(
    () => schoolItems.filter((item) => item.kind === 'exam'),
    [schoolItems]
  );

  const homeworkItems = useMemo(
    () => schoolItems.filter((item) => item.kind === 'homework'),
    [schoolItems]
  );

  const schoolNotices = useMemo(
    () => schoolItems.filter((item) => item.kind === 'notice'),
    [schoolItems]
  );

  const childTransportLogs = useMemo(() => {
    return transportLogs
      .filter((t) => t.studentId === selectedStudentId)
      .sort((a, b) => `${b.date} ${b.timeLabel}`.localeCompare(`${a.date} ${a.timeLabel}`));
  }, [transportLogs, selectedStudentId]);

  const notifications = useMemo(() => {
    const list: {
      id: string;
      category: 'fees' | 'attendance' | 'safety' | 'notices';
      title: string;
      detail: string;
      dateLabel: string;
      urgent: boolean;
    }[] = [];

    childTransportLogs.slice(0, 5).forEach((t) => {
      const meta = CHECKPOINT_META[t.checkpoint];
      list.push({
        id: `tr-${t.id}`,
        category: 'safety',
        title: `${meta.shortLabel} · ${t.routeOrGate}`,
        detail: `${t.studentName} ${meta.parentAlertText} at ${t.timeLabel}`,
        dateLabel: `${t.date} · ${t.timeLabel}`,
        urgent: false,
      });
    });

    childFees
      .filter((f) => f.status === 'due')
      .forEach((f) => {
        list.push({
          id: `fee-${f.id}`,
          category: 'fees',
          title: `${f.title} Payment Due`,
          detail: `${formatKES(f.amount)} outstanding for ${f.studentName}`,
          dateLabel: `Due ${f.dueDate}`,
          urgent: true,
        });
      });

    childAttendance.slice(0, 5).forEach((a) => {
      if (a.status === 'absent' || a.status === 'late') {
        list.push({
          id: `att-${a.id}`,
          category: 'attendance',
          title: a.status === 'absent' ? 'Absence Recorded' : 'Late Arrival Recorded',
          detail: `${a.studentName} was marked ${a.status} (${a.className})`,
          dateLabel: a.date,
          urgent: a.status === 'absent',
        });
      }
    });

    schoolNotices.forEach((n) => {
      list.push({
        id: `notice-${n.id}`,
        category: 'notices',
        title: n.title,
        detail: n.subtitle || `${n.className} · ${n.status}`,
        dateLabel: n.dateLabel,
        urgent: n.status.toLowerCase() === 'important',
      });
    });

    return list;
  }, [childTransportLogs, childFees, childAttendance, schoolNotices]);

  const filteredNotifications = useMemo(() => {
    if (notifFilter === 'all') return notifications;
    return notifications.filter((n) => n.category === notifFilter);
  }, [notifications, notifFilter]);

  const handlePayBalance = async () => {
    if (!student) return;
    setBusy(true);
    setPaymentBanner(null);
    try {
      const count = await onPayAllForStudent(childFees, paymentMethod);
      setShowPaySheet(false);
      if (count > 0) {
        setPaymentBanner(
          `Payment of ${formatKES(feeBalance)} confirmed via ${paymentMethod} for ${student.name}.`
        );
      }
    } finally {
      setBusy(false);
    }
  };

  const handleSeedAcademics = async () => {
    setSeedingAcademics(true);
    try {
      await onSeedAcademicItems();
    } finally {
      setSeedingAcademics(false);
    }
  };

  if (students.length === 0) {
    return (
      <section className="bg-white rounded-3xl border border-slate-200 p-8 text-center">
        <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-700 flex items-center justify-center mx-auto">
          <Users className="w-6 h-6" />
        </div>
        <h2 className="mt-4 text-base font-bold text-slate-900">No linked student profile yet</h2>
        <p className="mt-1 text-sm text-slate-500">
          {isParentRole
            ? 'Ask your school Admin to link your child in Portal Accounts to view fee balances, performance, and attendance.'
            : 'Add a student or load the sample class from the Dashboard to inspect fee balance, performance, attendance, and notifications.'}
        </p>
        {!isParentRole && (
          <button
            type="button"
            onClick={onOpenAddStudent}
            className="mt-5 min-h-[44px] px-5 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold inline-flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            Add Student
          </button>
        )}
      </section>
    );
  }

  return (
    <div className="space-y-6 pb-20 lg:pb-8">
      {/* Parent Hero Banner + Child Selector */}
      <section className="rounded-3xl bg-gradient-to-br from-slate-900 via-blue-900 to-blue-700 text-white p-5 sm:p-7 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <div
              className={`w-14 h-14 rounded-2xl ${student?.avatarColor || 'bg-blue-600'} border border-white/25 flex items-center justify-center text-lg font-bold shrink-0`}
            >
              {student?.name
                .split(' ')
                .map((n) => n[0])
                .join('')
                .slice(0, 2)
                .toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium text-blue-200">
                {school?.name ? `${school.name} · ` : ''}Parent Portal
                {student?.guardianName ? ` · ${student.guardianName}` : ''}
              </p>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight truncate">
                {student?.name}
              </h1>
              <p className="mt-0.5 text-xs text-blue-100 tabular-nums">
                {student?.className} · {curriculum.rollLabel} {student?.rollNo} · {school?.curriculumStandard || curriculum.shortBadge}
              </p>
            </div>
          </div>

          <div className="w-full sm:w-auto flex flex-col sm:flex-row sm:items-end gap-2.5 shrink-0">
            <div className="w-full sm:w-56">
              <label htmlFor="parent-child-select" className="block text-[11px] font-medium text-blue-200 mb-1">
                Viewing Student
              </label>
              <select
                id="parent-child-select"
                value={selectedStudentId}
                onChange={(e) => setSelectedStudentId(e.target.value)}
                className="w-full min-h-[44px] rounded-xl bg-white/15 border border-white/25 px-3.5 text-sm font-semibold text-white focus:bg-blue-950 focus:outline-none"
              >
                {students.map((s) => (
                  <option key={s.id} value={s.id} className="text-slate-900 bg-white">
                    {s.name} ({s.className})
                  </option>
                ))}
              </select>
            </div>
            {student && (
              <button
                type="button"
                onClick={() =>
                  generateStudentReportCardPdf({
                    student,
                    school,
                    attendance: childAttendance,
                    fees: childFees,
                    schoolItems,
                  })
                }
                className="min-h-[44px] px-4 py-2 rounded-xl bg-white text-blue-800 hover:bg-blue-50 text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 shadow-sm"
              >
                <FileDown className="w-4 h-4" />
                {school?.schoolType === 'cbc_private' ? 'CBC Portfolio PDF' : 'Transcript PDF'}
              </button>
            )}
          </div>
        </div>

        {/* 4 Summary Metrics */}
        <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-4 pt-5 border-t border-white/15">
          <div>
            <p className="text-xs text-blue-200">Fee Balance</p>
            <p className="mt-0.5 text-lg sm:text-xl font-bold font-mono tabular-nums">
              {formatKES(feeBalance, 0)}
            </p>
          </div>
          <div>
            <p className="text-xs text-blue-200">Attendance</p>
            <p className="mt-0.5 text-lg sm:text-xl font-bold font-mono tabular-nums">
              {attendanceStats.rate}%
            </p>
          </div>
          <div>
            <p className="text-xs text-blue-200">Exam Records</p>
            <p className="mt-0.5 text-lg sm:text-xl font-bold font-mono tabular-nums">
              {examResults.length}
            </p>
          </div>
          <div>
            <p className="text-xs text-blue-200">Notifications</p>
            <p className="mt-0.5 text-lg sm:text-xl font-bold font-mono tabular-nums">
              {notifications.length}
            </p>
          </div>
        </div>
      </section>

      {paymentBanner && (
        <div
          role="status"
          className="rounded-2xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-xs sm:text-sm font-semibold text-emerald-800 flex items-center gap-2"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
          <span>{paymentBanner}</span>
        </div>
      )}

      {/* Main 2-Column Responsive Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Fee Balance + Attendance */}
        <div className="lg:col-span-6 space-y-6">
          {/* Fee Balance Card */}
          <section className="surface-card rounded-3xl p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3 mb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                  <Wallet className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900">Fee Balance</h2>
                  <p className="text-xs text-slate-500 tabular-nums">
                    Paid: {formatKES(feePaidTotal)}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {student && (
                  <button
                    type="button"
                    onClick={() => {
                      const lines = [
                        'EDUPULSE SCHOOL — PARENT STATEMENT',
                        `Student: ${student.name} (${student.className}, Roll ${student.rollNo})`,
                        `Campus: ${student.campus}`,
                        `Attendance Rate: ${attendanceStats.rate}% (${attendanceStats.present} Present, ${attendanceStats.late} Late, ${attendanceStats.absent} Absent)`,
                        `Fee Balance Due: ${formatKES(feeBalance)}`,
                        `Total Paid: ${formatKES(feePaidTotal)}`,
                        '',
                        'FEE BREAKDOWN:',
                        ...childFees.map(
                          (f) => `- ${f.title}: ${formatKES(f.amount)} [${f.status.toUpperCase()}]`
                        ),
                      ].join('\n');
                      const blob = new Blob([lines], { type: 'text/plain;charset=utf-8' });
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement('a');
                      a.href = url;
                      a.download = `${student.name.toLowerCase().replace(/\s+/g, '-')}-statement.txt`;
                      a.click();
                      URL.revokeObjectURL(url);
                    }}
                    className="min-h-[40px] px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Statement
                  </button>
                )}
                {feeBalance > 0 && (
                  <button
                    type="button"
                    onClick={() => setShowPaySheet(true)}
                    className="min-h-[40px] px-3.5 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0"
                  >
                    <CreditCard className="w-3.5 h-3.5" />
                    Pay {formatKES(feeBalance, 0)}
                  </button>
                )}
              </div>
            </div>

            {feePaidTotal + feeBalance > 0 && (
              <div className="mb-4">
                <div className="flex items-center justify-between text-[11px] text-slate-500 mb-1.5 tabular-nums">
                  <span>Term Fee Clearance</span>
                  <span className="font-mono font-semibold text-slate-800">
                    {Math.round((feePaidTotal / (feePaidTotal + feeBalance)) * 100)}%
                  </span>
                </div>
                <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-emerald-500 transition-all"
                    style={{
                      width: `${Math.round((feePaidTotal / (feePaidTotal + feeBalance)) * 100)}%`,
                    }}
                  />
                </div>
              </div>
            )}

            {childFees.length === 0 ? (
              <p className="text-sm text-slate-500 py-4">No fee invoices billed for {student?.name} yet.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {childFees.map((fee) => (
                  <div key={fee.id} className="py-3 flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 truncate">{fee.title}</p>
                      <p className="text-xs text-slate-500 tabular-nums">
                        {fee.status === 'paid'
                          ? `Paid ${fee.paidAt}${fee.paymentMethod ? ` · ${fee.paymentMethod}` : ''}`
                          : `Due ${fee.dueDate}`}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-sm font-bold font-mono tabular-nums text-slate-900">
                        {formatKES(fee.amount)}
                      </p>
                      <span
                        className={`inline-flex items-center gap-1 text-xs font-semibold ${
                          fee.status === 'paid' ? 'text-emerald-700' : 'text-rose-600'
                        }`}
                      >
                        {fee.status === 'paid' ? (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Paid</span>
                          </>
                        ) : (
                          <>
                            <Clock className="w-3.5 h-3.5" />
                            <span>Due</span>
                          </>
                        )}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Student Attendance Card */}
          <section className="surface-card rounded-3xl p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3 mb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                  <UserCheck className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900">Attendance Record</h2>
                  <p className="text-xs text-slate-500 tabular-nums">
                    {attendanceStats.present} Present · {attendanceStats.late} Late · {attendanceStats.absent} Absent
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <svg className="w-9 h-9 -rotate-90" viewBox="0 0 36 36" aria-hidden="true">
                  <circle cx="18" cy="18" r="14" fill="none" stroke="#E2E8F0" strokeWidth="4" />
                  <circle
                    cx="18"
                    cy="18"
                    r="14"
                    fill="none"
                    stroke="#059669"
                    strokeWidth="4"
                    strokeLinecap="round"
                    strokeDasharray="87.96"
                    strokeDashoffset={87.96 - (87.96 * attendanceStats.rate) / 100}
                  />
                </svg>
                <span className="text-sm font-extrabold font-mono tabular-nums text-emerald-700">
                  {attendanceStats.rate}%
                </span>
              </div>
            </div>

            {childAttendance.length === 0 ? (
              <p className="text-sm text-slate-500 py-4">
                No attendance sessions logged for {student?.name} yet.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {childAttendance.slice(0, 7).map((rec) => (
                  <div key={rec.id} className="py-3 flex items-center justify-between gap-4">
                    <div>
                      <p className="text-sm font-semibold text-slate-900 font-mono tabular-nums">
                        {rec.date}
                      </p>
                      <p className="text-xs text-slate-500">
                        {rec.className}
                        {rec.note ? ` · ${rec.note}` : ''}
                      </p>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 text-xs font-bold capitalize ${
                        rec.status === 'present'
                          ? 'text-emerald-700'
                          : rec.status === 'late'
                            ? 'text-amber-600'
                            : 'text-rose-600'
                      }`}
                    >
                      {rec.status === 'present' ? (
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      ) : rec.status === 'late' ? (
                        <Clock className="w-3.5 h-3.5" />
                      ) : (
                        <X className="w-3.5 h-3.5" />
                      )}
                      {rec.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
          {/* Bus & Gate Safety Card */}
          <section className="surface-card rounded-3xl p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3 mb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-sky-50 text-sky-600 flex items-center justify-center shrink-0">
                  <Bus className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900">Gate &amp; School Bus Security</h2>
                  <p className="text-xs text-slate-500">
                    Real-time QR badge arrival &amp; boarding checkpoints
                  </p>
                </div>
              </div>
            </div>

            {childTransportLogs.length === 0 ? (
              <p className="text-sm text-slate-500 py-3">
                No gate or school bus scans recorded for {student?.name} yet.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {childTransportLogs.slice(0, 5).map((log) => {
                  const meta = CHECKPOINT_META[log.checkpoint];
                  return (
                    <div key={log.id} className="py-3 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className={`text-sm font-semibold ${meta.colorClass}`}>{meta.label}</p>
                        <p className="text-xs text-slate-500 truncate">{log.routeOrGate}</p>
                      </div>
                      <span className="text-xs font-mono tabular-nums text-slate-600 shrink-0">
                        {log.date} · {log.timeLabel}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        {/* Right Column: Student Performance + Parent Notifications */}
        <div className="lg:col-span-6 space-y-6">
          {/* Student Performance Card */}
          <section className="surface-card rounded-3xl p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3 mb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
                  <Award className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    {school?.schoolType === 'cbc_private'
                      ? 'Student CBC Performance'
                      : 'Student Performance'}
                  </h2>
                  <p className="text-xs text-slate-500">
                    {examResults.length} assessment{examResults.length === 1 ? '' : 's'} · {homeworkItems.length} assignment{homeworkItems.length === 1 ? '' : 's'}
                  </p>
                </div>
              </div>
              {student && (
                <button
                  type="button"
                  onClick={() =>
                    generateStudentReportCardPdf({
                      student,
                      school,
                      attendance: childAttendance,
                      fees: childFees,
                      schoolItems,
                    })
                  }
                  className="min-h-[40px] px-3 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-800 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  <FileDown className="w-3.5 h-3.5" />
                  Download PDF
                </button>
              )}
            </div>

            <p className="mb-3 text-[11px] font-medium text-slate-600 bg-slate-50 border border-slate-200/70 rounded-xl px-3 py-2">
              {curriculum.rubricLegend}
            </p>

            {examResults.length === 0 && homeworkItems.length === 0 ? (
              <div className="py-6 text-center">
                <p className="text-sm text-slate-500">No term exam results or assignments published yet.</p>
                {!isParentRole && (
                  <button
                    type="button"
                    disabled={seedingAcademics}
                    onClick={handleSeedAcademics}
                    className="mt-4 min-h-[44px] px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center gap-2"
                  >
                    <Sparkles className="w-4 h-4" />
                    {seedingAcademics ? 'Loading Results...' : 'Load Sample Results & Notices'}
                  </button>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                {examResults.length > 0 && (
                  <div className="divide-y divide-slate-100">
                    {examResults.map((exam) => (
                      <div key={exam.id} className="py-3 flex items-center justify-between gap-4">
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-900 truncate">{exam.title}</p>
                          <p className="text-xs text-slate-500 truncate">
                            {exam.dateLabel}
                            {exam.subtitle ? ` · ${exam.subtitle}` : ''}
                          </p>
                        </div>
                        <span className="text-sm font-bold font-mono tabular-nums text-blue-700 shrink-0">
                          {exam.status}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                {homeworkItems.length > 0 && (
                  <div className="pt-3 border-t border-slate-100">
                    <p className="text-xs font-semibold text-slate-500 mb-2 flex items-center gap-1.5">
                      <BookOpen className="w-3.5 h-3.5 text-indigo-600" />
                      Active Homework
                    </p>
                    <div className="divide-y divide-slate-100">
                      {homeworkItems.map((hw) => (
                        <div key={hw.id} className="py-2.5 flex items-center justify-between gap-4">
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-slate-800 truncate">{hw.title}</p>
                            <p className="text-xs text-slate-500 truncate">{hw.dateLabel}</p>
                          </div>
                          <span className="text-xs font-semibold text-indigo-700 shrink-0">{hw.status}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </section>

          {/* Notifications Feed Card */}
          <section className="surface-card rounded-3xl p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3 mb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-teal-50 text-teal-600 flex items-center justify-center shrink-0">
                  <Bell className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900">Notifications</h2>
                  <p className="text-xs text-slate-500 tabular-nums">
                    {notifications.length} active alert{notifications.length === 1 ? '' : 's'}
                  </p>
                </div>
              </div>
            </div>

            {/* Interactive Filter Tabs */}
            <div className="grid grid-cols-5 gap-1 p-1 bg-slate-100 rounded-2xl mb-4">
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'safety', label: 'Bus/Gate' },
                  { id: 'fees', label: 'Fees' },
                  { id: 'attendance', label: 'Attend' },
                  { id: 'notices', label: 'Notices' },
                ] as { id: NotificationFilter; label: string }[]
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setNotifFilter(t.id)}
                  className={`min-h-[38px] rounded-xl text-[11px] sm:text-xs font-semibold transition-colors ${
                    notifFilter === t.id
                      ? 'bg-white text-blue-700 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {filteredNotifications.length === 0 ? (
              <p className="text-sm text-slate-500 py-6 text-center">
                No notifications in this category.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {filteredNotifications.map((item) => (
                  <div key={item.id} className="py-3 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900">{item.title}</p>
                      <p className="text-xs text-slate-600 mt-0.5">{item.detail}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="text-[11px] font-mono tabular-nums text-slate-500">
                        {item.dateLabel}
                      </span>
                      {item.urgent && (
                        <p className="text-[11px] font-semibold text-rose-600 mt-0.5">Action Needed</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>

      {/* M-Pesa Payment Confirmation Sheet */}
      {showPaySheet && student && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-xl border border-slate-200">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-base font-bold text-slate-900">Pay Student Fee Balance</h3>
                <p className="text-xs text-slate-500">
                  {student.name} · {formatKES(feeBalance)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowPaySheet(false)}
                className="min-h-[40px] min-w-[40px] rounded-xl text-slate-400 hover:bg-slate-100 flex items-center justify-center"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold text-slate-700">Select Payment Method</p>
              {['M-Pesa', 'Bank Card', 'Bank Transfer'].map((method) => (
                <button
                  key={method}
                  type="button"
                  onClick={() => setPaymentMethod(method)}
                  className={`w-full min-h-[44px] px-4 rounded-xl border text-left text-sm font-semibold flex items-center justify-between transition-colors ${
                    paymentMethod === method
                      ? 'border-blue-700 bg-blue-50 text-blue-800'
                      : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <span>{method}</span>
                  {paymentMethod === method && <CheckCircle2 className="w-4 h-4 text-blue-700" />}
                </button>
              ))}
            </div>

            <button
              type="button"
              disabled={busy}
              onClick={handlePayBalance}
              className="mt-5 w-full min-h-[48px] rounded-2xl bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-sm font-bold"
            >
              {busy ? 'Processing Payment...' : `Pay ${formatKES(feeBalance)}`}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
