import React, { useMemo, useState } from 'react';
import {
  Bus,
  CheckCircle2,
  DoorClosed,
  DoorOpen,
  MessageCircle,
  Plus,
  QrCode,
  ScanLine,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import {
  SchoolProfile,
  Student,
  TransportCheckpoint,
  TransportLog,
} from '../types/school';
import { ParentAlertModal } from './ParentAlertModal';
import { QRScannerModal } from './QRScannerModal';
import { StudentQRModal } from './StudentQRModal';

interface BusGateTrackerViewProps {
  school: SchoolProfile | null;
  students: Student[];
  transportLogs: TransportLog[];
  onLogCheckpoint: (
    student: Student,
    input: {
      checkpoint: TransportCheckpoint;
      routeOrGate: string;
      date: string;
      timeLabel: string;
    }
  ) => Promise<string>;
  onDeleteLog?: (logId: string) => Promise<void>;
  onOpenAddStudent?: () => void;
  canDelete?: boolean;
}

export const CHECKPOINT_META: Record<
  TransportCheckpoint,
  {
    label: string;
    shortLabel: string;
    parentAlertText: string;
    colorClass: string;
  }
> = {
  school_gate_in: {
    label: 'Gate Check-In (Arrived Safely)',
    shortLabel: 'Gate In',
    parentAlertText: 'arrived safely at the school gate',
    colorClass: 'text-emerald-700',
  },
  school_gate_out: {
    label: 'Gate Sign-Out (Departed Campus)',
    shortLabel: 'Gate Out',
    parentAlertText: 'checked out safely from the school gate',
    colorClass: 'text-blue-700',
  },
  bus_board: {
    label: 'School Bus Boarded',
    shortLabel: 'Bus Boarded',
    parentAlertText: 'boarded the school bus safely',
    colorClass: 'text-amber-700',
  },
  bus_drop: {
    label: 'School Bus Dropped Off',
    shortLabel: 'Bus Drop-Off',
    parentAlertText: 'was dropped off safely at their bus stop',
    colorClass: 'text-indigo-700',
  },
};

const ROUTE_PRESETS = [
  'Main Campus Gate',
  'North Wing Gate',
  'Bus Route A · Westlands',
  'Bus Route B · Kilimani',
  'Bus Route C · Karen',
];

export const BusGateTrackerView: React.FC<BusGateTrackerViewProps> = ({
  school,
  students,
  transportLogs,
  onLogCheckpoint,
  onDeleteLog,
  onOpenAddStudent,
  canDelete = false,
}) => {
  const [checkpoint, setCheckpoint] = useState<TransportCheckpoint>('school_gate_in');
  const [routeOrGate, setRouteOrGate] = useState<string>('Main Campus Gate');
  const [showScanner, setShowScanner] = useState(false);
  const [showQRCards, setShowQRCards] = useState(false);
  const [busyStudentId, setBusyStudentId] = useState<string | null>(null);
  const [banner, setBanner] = useState<string | null>(null);
  const [alertTarget, setAlertTarget] = useState<{
    student: Student;
    title: string;
    message: string;
  } | null>(null);

  const today = new Date().toISOString().slice(0, 10);

  const sortedLogs = useMemo(
    () =>
      [...transportLogs].sort((a, b) =>
        `${b.date} ${b.timeLabel}`.localeCompare(`${a.date} ${a.timeLabel}`)
      ),
    [transportLogs]
  );

  const todayLogs = useMemo(
    () => sortedLogs.filter((l) => l.date === today),
    [sortedLogs, today]
  );

  const gateInCount = todayLogs.filter((l) => l.checkpoint === 'school_gate_in').length;
  const busBoardCount = todayLogs.filter((l) => l.checkpoint === 'bus_board').length;

  const recordForStudent = async (student: Student) => {
    const nowTime = new Date().toTimeString().slice(0, 5);
    setBusyStudentId(student.id);
    try {
      await onLogCheckpoint(student, {
        checkpoint,
        routeOrGate,
        date: today,
        timeLabel: nowTime,
      });
      const meta = CHECKPOINT_META[checkpoint];
      setBanner(`${student.name}: ${meta.shortLabel} logged at ${nowTime} (${routeOrGate}).`);
      return 'created' as const;
    } finally {
      setBusyStudentId(null);
    }
  };

  const openParentAlertForLog = (log: TransportLog) => {
    const matchedStudent = students.find((s) => s.id === log.studentId) || {
      id: log.studentId,
      ownerId: log.ownerId,
      name: log.studentName,
      rollNo: '-',
      className: log.className,
      category: 'B',
      campus: school?.campusName || 'Main Campus',
      guardianName: 'Parent',
      avatarColor: 'bg-blue-600',
    };
    const meta = CHECKPOINT_META[log.checkpoint];
    const schoolLabel = school?.name || 'EduPulse School';
    setAlertTarget({
      student: matchedStudent,
      title: `Send ${meta.shortLabel} Alert`,
      message: `Hello ${matchedStudent.guardianName || 'Parent'}, ${log.studentName} (${log.className}) ${meta.parentAlertText} via ${log.routeOrGate} at ${log.timeLabel} on ${log.date}. — ${schoolLabel}`,
    });
  };

  return (
    <div className="space-y-6 pb-20 lg:pb-8">
      {/* Header Control Card */}
      <section className="rounded-3xl bg-gradient-to-br from-slate-950 via-blue-900 to-blue-700 text-white p-5 sm:p-7 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs font-medium text-blue-200">
                {school?.name || 'EduPulse School'} · QR Security Pass
              </p>
              <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight">
                Bus &amp; Gate Security Tracker
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={students.length === 0}
              onClick={() => setShowScanner(true)}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-white text-blue-800 hover:bg-blue-50 disabled:opacity-50 text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <ScanLine className="w-4 h-4" />
              Scan Gate / Bus QR
            </button>
            <button
              type="button"
              disabled={students.length === 0}
              onClick={() => setShowQRCards(true)}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-white/15 hover:bg-white/25 disabled:opacity-50 text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <QrCode className="w-4 h-4" />
              Student QR Badges
            </button>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-3 gap-4 pt-5 border-t border-white/15">
          <div>
            <p className="text-xs text-blue-200">Gate Arrivals Today</p>
            <p className="mt-0.5 text-xl sm:text-2xl font-bold font-mono tabular-nums">
              {gateInCount}
            </p>
          </div>
          <div>
            <p className="text-xs text-blue-200">Bus Boardings</p>
            <p className="mt-0.5 text-xl sm:text-2xl font-bold font-mono tabular-nums">
              {busBoardCount}
            </p>
          </div>
          <div>
            <p className="text-xs text-blue-200">Total Logs Today</p>
            <p className="mt-0.5 text-xl sm:text-2xl font-bold font-mono tabular-nums">
              {todayLogs.length}
            </p>
          </div>
        </div>
      </section>

      {banner && (
        <div
          role="status"
          className="rounded-2xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-xs sm:text-sm font-semibold text-emerald-800 flex items-center gap-2"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
          <span>{banner}</span>
        </div>
      )}

      {/* Checkpoint & Route Selector */}
      <section className="surface-card rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900">Active Checkpoint Mode</h2>
            <p className="text-xs text-slate-500">
              Choose the gate or bus stop before scanning student QR badges or tapping a name below.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
          {(
            [
              { id: 'school_gate_in', label: 'Gate Check-In', icon: <DoorOpen className="w-4 h-4" /> },
              { id: 'school_gate_out', label: 'Gate Sign-Out', icon: <DoorClosed className="w-4 h-4" /> },
              { id: 'bus_board', label: 'Bus Boarded', icon: <Bus className="w-4 h-4" /> },
              { id: 'bus_drop', label: 'Bus Drop-Off', icon: <Bus className="w-4 h-4" /> },
            ] as { id: TransportCheckpoint; label: string; icon: React.ReactNode }[]
          ).map((cp) => (
            <button
              key={cp.id}
              type="button"
              onClick={() => setCheckpoint(cp.id)}
              className={`min-h-[48px] px-3.5 rounded-2xl border text-xs font-bold flex items-center justify-center gap-2 transition-colors ${
                checkpoint === cp.id
                  ? 'border-blue-700 bg-blue-700 text-white shadow-sm'
                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-white'
              }`}
            >
              {cp.icon}
              <span>{cp.label}</span>
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center pt-1">
          <div className="md:col-span-5">
            <label htmlFor="route-gate-input" className="block text-xs font-semibold text-slate-600 mb-1">
              Gate / Bus Route Label
            </label>
            <input
              id="route-gate-input"
              type="text"
              maxLength={60}
              value={routeOrGate}
              onChange={(e) => setRouteOrGate(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-slate-200 px-3.5 text-sm font-medium focus:border-blue-600 focus:outline-none"
            />
          </div>
          <div className="md:col-span-7 flex flex-wrap gap-1.5 md:pt-5">
            {ROUTE_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setRouteOrGate(preset)}
                className={`min-h-[36px] px-3 rounded-xl text-xs font-semibold transition-colors ${
                  routeOrGate === preset
                    ? 'bg-blue-50 text-blue-800 border border-blue-200'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {preset}
              </button>
            ))}
          </div>
        </div>
      </section>

      {students.length === 0 ? (
        <section className="surface-card rounded-3xl p-8 text-center">
          <p className="text-sm font-semibold text-slate-700">No students enrolled yet.</p>
          {onOpenAddStudent && (
            <button
              type="button"
              onClick={onOpenAddStudent}
              className="mt-4 min-h-[44px] px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              Add Student
            </button>
          )}
        </section>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Quick Student Tap Check-In */}
          <section className="lg:col-span-5 surface-card rounded-3xl p-5 sm:p-6">
            <h2 className="text-base font-bold text-slate-900">1-Tap Quick Log</h2>
            <p className="text-xs text-slate-500 mb-3">
              Tap a learner to record <span className="font-semibold text-slate-700">{CHECKPOINT_META[checkpoint].shortLabel}</span> at <span className="font-semibold text-slate-700">{routeOrGate}</span>.
            </p>
            <div className="divide-y divide-slate-100">
              {students.map((student) => (
                <div key={student.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 truncate">{student.name}</p>
                    <p className="text-xs text-slate-500 tabular-nums">
                      Roll {student.rollNo} · {student.className}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={busyStudentId === student.id}
                    onClick={() => recordForStudent(student)}
                    className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 disabled:opacity-60 text-blue-800 text-xs font-bold whitespace-nowrap shrink-0"
                  >
                    {busyStudentId === student.id ? 'Logging...' : CHECKPOINT_META[checkpoint].shortLabel}
                  </button>
                </div>
              ))}
            </div>
          </section>

          {/* Live Security & Transport Feed */}
          <section className="lg:col-span-7 surface-card rounded-3xl p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3 mb-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">Security &amp; Bus Timeline</h2>
                <p className="text-xs text-slate-500 tabular-nums">
                  {sortedLogs.length} checkpoint scan{sortedLogs.length === 1 ? '' : 's'} synced to Parent Portals
                </p>
              </div>
            </div>

            {sortedLogs.length === 0 ? (
              <p className="text-sm text-slate-500 py-8 text-center">
                No gate or bus checkpoints recorded yet. Scan a student QR badge or tap a learner on the left.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {sortedLogs.slice(0, 20).map((log) => {
                  const meta = CHECKPOINT_META[log.checkpoint];
                  return (
                    <div key={log.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                          <span className="truncate">{log.studentName}</span>
                          <span aria-hidden="true" className="text-slate-300">·</span>
                          <span className={`text-xs font-bold ${meta.colorClass}`}>{meta.shortLabel}</span>
                        </div>
                        <p className="text-xs text-slate-500 tabular-nums">
                          {log.routeOrGate} · {log.date} at {log.timeLabel} · By {log.recordedByName}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => openParentAlertForLog(log)}
                          className="min-h-[40px] px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          Alert Parent
                        </button>
                        {canDelete && onDeleteLog && (
                          <button
                            type="button"
                            onClick={() => onDeleteLog(log.id)}
                            className="min-h-[40px] min-w-[40px] rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 flex items-center justify-center"
                            aria-label={`Remove log for ${log.studentName}`}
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
        </div>
      )}

      {showScanner && (
        <QRScannerModal
          date={today}
          students={students}
          title={`Scan ${CHECKPOINT_META[checkpoint].shortLabel}`}
          subtitle={`${routeOrGate} · Instant parent portal update`}
          primaryStatusLabel={CHECKPOINT_META[checkpoint].shortLabel}
          hideStatusToggle
          onScanStudent={async (student) => recordForStudent(student)}
          onClose={() => setShowScanner(false)}
        />
      )}

      {showQRCards && (
        <StudentQRModal students={students} onClose={() => setShowQRCards(false)} />
      )}

      {alertTarget && (
        <ParentAlertModal
          student={alertTarget.student}
          schoolName={school?.name}
          initialTitle={alertTarget.title}
          initialMessage={alertTarget.message}
          onClose={() => setAlertTarget(null)}
        />
      )}
    </div>
  );
};
