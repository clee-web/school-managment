import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  MessageCircle,
  Plus,
  QrCode,
  ScanLine,
  Users,
  X,
} from 'lucide-react';
import { AttendanceRecord, AttendanceStatus, Student } from '../types/school';
import { ParentAlertModal } from './ParentAlertModal';
import { QRScannerModal } from './QRScannerModal';
import { StudentQRModal } from './StudentQRModal';

interface AttendanceViewProps {
  students: Student[];
  attendance: AttendanceRecord[];
  schoolName?: string;
  onSaveBatch: (date: string, statuses: Record<string, AttendanceStatus>) => Promise<number>;
  onScanMark: (
    date: string,
    student: Student,
    status: AttendanceStatus
  ) => Promise<'created' | 'updated' | 'unchanged'>;
  onOpenAddStudent: () => void;
}

function formatDateISO(d: Date): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getWeekDays(anchorDateStr: string): { iso: string; dow: string; dayNum: number }[] {
  const [y, m, d] = anchorDateStr.split('-').map(Number);
  const anchor = new Date(y, m - 1, d);
  const dayOfWeek = anchor.getDay();
  const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  const monday = new Date(anchor);
  monday.setDate(anchor.getDate() + mondayOffset);

  const labels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
  return labels.map((dow, i) => {
    const dt = new Date(monday);
    dt.setDate(monday.getDate() + i);
    return {
      iso: formatDateISO(dt),
      dow,
      dayNum: dt.getDate(),
    };
  });
}

export const AttendanceView: React.FC<AttendanceViewProps> = ({
  students,
  attendance,
  schoolName,
  onSaveBatch,
  onScanMark,
  onOpenAddStudent,
}) => {
  const [selectedDate, setSelectedDate] = useState<string>(() => formatDateISO(new Date()));
  const [tab, setTab] = useState<'students' | 'overview'>('students');
  const [draftStatuses, setDraftStatuses] = useState<Record<string, AttendanceStatus>>({});
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [showQRScanner, setShowQRScanner] = useState(false);
  const [showQRCards, setShowQRCards] = useState(false);
  const [alertStudent, setAlertStudent] = useState<{ student: Student; status: 'absent' | 'late' } | null>(null);

  const weekDays = useMemo(() => getWeekDays(selectedDate), [selectedDate]);

  const monthLabel = useMemo(() => {
    const [y, m, d] = selectedDate.split('-').map(Number);
    return new Date(y, m - 1, d).toLocaleDateString('en-US', {
      month: 'long',
      year: 'numeric',
    });
  }, [selectedDate]);

  const savedForDate = useMemo(() => {
    const map: Record<string, AttendanceStatus> = {};
    attendance
      .filter((r) => r.date === selectedDate)
      .forEach((r) => {
        map[r.studentId] = r.status;
      });
    return map;
  }, [attendance, selectedDate]);

  useEffect(() => {
    const next: Record<string, AttendanceStatus> = {};
    students.forEach((s) => {
      next[s.id] = savedForDate[s.id] || 'present';
    });
    setDraftStatuses(next);
    setFeedback(null);
  }, [selectedDate, students, savedForDate]);

  const shiftWeek = (deltaDays: number) => {
    const [y, m, d] = selectedDate.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    dt.setDate(dt.getDate() + deltaDays);
    setSelectedDate(formatDateISO(dt));
  };

  const hasUnsavedChanges = useMemo(() => {
    return students.some((s) => savedForDate[s.id] !== draftStatuses[s.id]);
  }, [students, savedForDate, draftStatuses]);

  const counts = useMemo(() => {
    let present = 0;
    let absent = 0;
    let late = 0;
    students.forEach((s) => {
      const st = draftStatuses[s.id] || 'present';
      if (st === 'present') present++;
      else if (st === 'absent') absent++;
      else late++;
    });
    return { present, absent, late };
  }, [students, draftStatuses]);

  const handleSetAll = (status: AttendanceStatus) => {
    const next: Record<string, AttendanceStatus> = {};
    students.forEach((s) => {
      next[s.id] = status;
    });
    setDraftStatuses(next);
  };

  const handleSave = async () => {
    if (students.length === 0) return;
    setSaving(true);
    setFeedback(null);
    try {
      const count = await onSaveBatch(selectedDate, draftStatuses);
      setFeedback(
        count > 0
          ? `Saved attendance for ${count} student${count === 1 ? '' : 's'} on ${selectedDate}.`
          : `Attendance for ${selectedDate} is already up to date.`
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5 pb-24 lg:pb-8">
      {/* Date Navigation & Week Strip (Screenshot Layout A) */}
      <section className="surface-card rounded-3xl p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => shiftWeek(-7)}
            className="min-h-[44px] min-w-[44px] rounded-xl border border-slate-200 hover:bg-slate-50 flex items-center justify-center text-slate-700"
            aria-label="Previous week"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <div className="text-center">
            <h1 className="text-base sm:text-lg font-bold text-slate-900">{monthLabel}</h1>
            <p className="text-xs text-slate-500 font-mono tabular-nums">{selectedDate}</p>
          </div>
          <button
            type="button"
            onClick={() => shiftWeek(7)}
            className="min-h-[44px] min-w-[44px] rounded-xl border border-slate-200 hover:bg-slate-50 flex items-center justify-center text-slate-700"
            aria-label="Next week"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>

        {/* 5-Day Interactive Horizontal Scroller */}
        <div className="mt-4 grid grid-cols-5 gap-2">
          {weekDays.map((day) => {
            const active = day.iso === selectedDate;
            return (
              <button
                key={day.iso}
                type="button"
                onClick={() => setSelectedDate(day.iso)}
                className={`min-h-[60px] rounded-2xl py-2 px-1 flex flex-col items-center justify-center transition-colors ${
                  active
                    ? 'bg-blue-700 text-white shadow-sm'
                    : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <span className={`text-[11px] font-medium ${active ? 'text-blue-100' : 'text-slate-500'}`}>
                  {day.dow}
                </span>
                <span className="mt-0.5 text-base font-bold tabular-nums font-mono">{day.dayNum}</span>
              </button>
            );
          })}
        </div>

        {/* Segmented Control: Students | Overview */}
        <div className="mt-4 grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-2xl">
          <button
            type="button"
            onClick={() => setTab('students')}
            className={`min-h-[44px] rounded-xl text-sm font-semibold transition-colors ${
              tab === 'students' ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Students ({students.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('overview')}
            className={`min-h-[44px] rounded-xl text-sm font-semibold transition-colors ${
              tab === 'overview' ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Overview
          </button>
        </div>
      </section>

      {feedback && (
        <div
          role="status"
          className="rounded-2xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-xs sm:text-sm font-semibold text-emerald-800 flex items-center gap-2"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
          <span>{feedback}</span>
        </div>
      )}

      {students.length === 0 ? (
        <section className="surface-card rounded-3xl p-8 text-center">
          <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-700 flex items-center justify-center mx-auto">
            <Users className="w-6 h-6" />
          </div>
          <h2 className="mt-4 text-base font-bold text-slate-900">No students enrolled yet</h2>
          <p className="mt-1 text-sm text-slate-500">Add a student to begin marking daily attendance.</p>
          <button
            type="button"
            onClick={onOpenAddStudent}
            className="mt-5 min-h-[44px] px-5 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold inline-flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            Add Student
          </button>
        </section>
      ) : tab === 'students' ? (
        <section className="surface-card rounded-3xl p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div className="flex items-center gap-3 text-xs text-slate-600 tabular-nums">
              <span>{counts.present} Present</span>
              <span aria-hidden="true">·</span>
              <span>{counts.absent} Absent</span>
              <span aria-hidden="true">·</span>
              <span>{counts.late} Late</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowQRScanner(true)}
                className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 shadow-sm"
              >
                <ScanLine className="w-4 h-4" />
                Scan QR
              </button>
              <button
                type="button"
                onClick={() => setShowQRCards(true)}
                className="min-h-[40px] px-3 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <QrCode className="w-4 h-4" />
                QR Cards
              </button>
              <button
                type="button"
                onClick={() => handleSetAll('present')}
                className="min-h-[40px] px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold whitespace-nowrap shrink-0"
              >
                All Present
              </button>
              <button
                type="button"
                onClick={onOpenAddStudent}
                className="min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center gap-1 whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                Add
              </button>
            </div>
          </div>

          <div className="divide-y divide-slate-100">
            {students.map((student) => {
              const status = draftStatuses[student.id] || 'present';
              return (
                <div
                  key={student.id}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-full ${student.avatarColor || 'bg-blue-600'} text-white text-xs font-bold flex items-center justify-center shrink-0`}
                    >
                      {student.name
                        .split(' ')
                        .map((n) => n[0])
                        .join('')
                        .slice(0, 2)
                        .toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 truncate">{student.name}</p>
                      <p className="text-xs text-slate-500 tabular-nums">
                        Roll {student.rollNo} · {student.className}
                      </p>
                    </div>
                  </div>

                  {/* 3-State Tactile Status Buttons + Alert Action for Absent/Late */}
                  <div className="flex flex-wrap sm:flex-nowrap items-center gap-1.5 sm:w-auto w-full">
                    <div className="grid grid-cols-3 gap-1.5 flex-1 sm:w-auto">
                      <button
                        type="button"
                        onClick={() => setDraftStatuses((prev) => ({ ...prev, [student.id]: 'present' }))}
                        className={`min-h-[44px] px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1 transition-colors ${
                          status === 'present'
                            ? 'bg-emerald-600 text-white shadow-sm'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5 shrink-0" />
                        <span>Present</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setDraftStatuses((prev) => ({ ...prev, [student.id]: 'absent' }))}
                        className={`min-h-[44px] px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1 transition-colors ${
                          status === 'absent'
                            ? 'bg-rose-600 text-white shadow-sm'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        <X className="w-3.5 h-3.5 shrink-0" />
                        <span>Absent</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setDraftStatuses((prev) => ({ ...prev, [student.id]: 'late' }))}
                        className={`min-h-[44px] px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1 transition-colors ${
                          status === 'late'
                            ? 'bg-amber-500 text-white shadow-sm'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        <Clock className="w-3.5 h-3.5 shrink-0" />
                        <span>Late</span>
                      </button>
                    </div>
                    {(status === 'absent' || status === 'late') && (
                      <button
                        type="button"
                        onClick={() => setAlertStudent({ student, status })}
                        className="min-h-[44px] px-3 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-semibold flex items-center gap-1 whitespace-nowrap shrink-0"
                        title="Notify parent via WhatsApp or SMS"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>SMS/WA</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Primary Save CTA (Sticky on Mobile Thumb Zone, Inline on Desktop) */}
          <div className="mt-5 pt-4 border-t border-slate-100">
            <button
              type="button"
              disabled={saving}
              onClick={handleSave}
              className="w-full min-h-[48px] rounded-2xl bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-sm font-bold shadow-sm transition-all active:scale-[0.99]"
            >
              {saving
                ? 'Saving Attendance...'
                : hasUnsavedChanges
                  ? 'Mark Attendance · Save Changes'
                  : 'Mark Attendance'}
            </button>
          </div>
        </section>
      ) : (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-5 surface-card rounded-3xl p-5 space-y-4">
            <h2 className="text-base font-bold text-slate-900">Summary for {selectedDate}</h2>
            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-2xl bg-emerald-50 p-3.5">
                <p className="text-xs font-medium text-emerald-700">Present</p>
                <p className="mt-1 text-2xl font-bold text-emerald-900 tabular-nums font-mono">
                  {counts.present}
                </p>
              </div>
              <div className="rounded-2xl bg-rose-50 p-3.5">
                <p className="text-xs font-medium text-rose-700">Absent</p>
                <p className="mt-1 text-2xl font-bold text-rose-900 tabular-nums font-mono">
                  {counts.absent}
                </p>
              </div>
              <div className="rounded-2xl bg-amber-50 p-3.5">
                <p className="text-xs font-medium text-amber-700">Late</p>
                <p className="mt-1 text-2xl font-bold text-amber-900 tabular-nums font-mono">
                  {counts.late}
                </p>
              </div>
            </div>
            <p className="text-xs text-slate-500">
              Total saved attendance logs across all dates: <span className="font-mono font-semibold text-slate-700">{attendance.length}</span>
            </p>
          </div>

          <div className="lg:col-span-7 surface-card rounded-3xl p-5">
            <h2 className="text-base font-bold text-slate-900 mb-3">Student Attendance Rate</h2>
            <div className="divide-y divide-slate-100">
              {students.map((student) => {
                const studentLogs = attendance.filter((r) => r.studentId === student.id);
                const presentLogs = studentLogs.filter((r) => r.status === 'present').length;
                const rate = studentLogs.length > 0 ? Math.round((presentLogs / studentLogs.length) * 100) : 100;
                return (
                  <div key={student.id} className="py-3 flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 truncate">{student.name}</p>
                      <p className="text-xs text-slate-500 tabular-nums">
                        {studentLogs.length} session{studentLogs.length === 1 ? '' : 's'} logged
                      </p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <div className="w-24 h-2 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className="h-full bg-blue-600 rounded-full"
                          style={{ width: `${rate}%` }}
                        />
                      </div>
                      <span className="text-xs font-bold font-mono tabular-nums text-slate-800 w-10 text-right">
                        {rate}%
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {showQRScanner && (
        <QRScannerModal
          date={selectedDate}
          students={students}
          onScanStudent={async (student, status) => {
            setDraftStatuses((prev) => ({ ...prev, [student.id]: status }));
            return onScanMark(selectedDate, student, status);
          }}
          onClose={() => setShowQRScanner(false)}
        />
      )}

      {showQRCards && (
        <StudentQRModal
          students={students}
          onClose={() => setShowQRCards(false)}
        />
      )}

      {alertStudent && (
        <ParentAlertModal
          student={alertStudent.student}
          schoolName={schoolName}
          initialTitle={
            alertStudent.status === 'absent'
              ? 'Send Absence Alert to Parent'
              : 'Send Late Arrival Alert'
          }
          initialMessage={`Hello ${alertStudent.student.guardianName || 'Parent'}, ${alertStudent.student.name} (${alertStudent.student.className}) was marked ${alertStudent.status.toUpperCase()} on ${selectedDate}. Please contact the class office if needed. — ${schoolName || 'EduPulse School'}`}
          onClose={() => setAlertStudent(null)}
        />
      )}
    </div>
  );
};
