import { AttendanceRecord, FeeItem, SchoolItem, Student } from '../types/school';

export type RiskLevel = 'high' | 'watch' | 'on_track';

export interface StudentInsight {
  student: Student;
  attendanceRate: number;
  totalSessions: number;
  absences: number;
  lates: number;
  dueBalance: number;
  riskLevel: RiskLevel;
  reasons: string[];
}

export function analyzeStudentInsights(
  students: Student[],
  attendance: AttendanceRecord[],
  fees: FeeItem[],
  schoolItems: SchoolItem[]
): StudentInsight[] {
  const lowAcademicSignals = schoolItems
    .filter((item) => item.kind === 'exam')
    .filter((item) => {
      const upper = item.status.toUpperCase();
      return upper.startsWith('AE') || upper.startsWith('BE') || upper.startsWith('D');
    });

  const insights: StudentInsight[] = students.map((student) => {
    const logs = attendance.filter((r) => r.studentId === student.id);
    const present = logs.filter((r) => r.status === 'present').length;
    const absences = logs.filter((r) => r.status === 'absent').length;
    const lates = logs.filter((r) => r.status === 'late').length;
    const totalSessions = logs.length;
    const attendanceRate =
      totalSessions > 0 ? Math.round(((present + lates) / totalSessions) * 100) : 100;

    const dueBalance = fees
      .filter((f) => f.studentId === student.id && f.status === 'due')
      .reduce((sum, f) => sum + f.amount, 0);

    const classLowResults = lowAcademicSignals.filter(
      (ex) => ex.className.toLowerCase() === student.className.toLowerCase()
    );

    const reasons: string[] = [];
    let score = 0;

    if (totalSessions > 0 && attendanceRate < 80) {
      score += 3;
      reasons.push(`Attendance dropped to ${attendanceRate}% (${absences} absent)`);
    } else if (absences >= 2 || lates >= 3) {
      score += 2;
      reasons.push(`${absences} absence${absences === 1 ? '' : 's'} · ${lates} late arrival${lates === 1 ? '' : 's'}`);
    }

    if (dueBalance > 0) {
      score += dueBalance >= 20000 ? 2 : 1;
      reasons.push(`Outstanding fee balance KSh ${dueBalance.toLocaleString('en-KE')}`);
    }

    if (classLowResults.length > 0) {
      score += 1;
      reasons.push(
        `Class rubric watch: ${classLowResults[0].title} (${classLowResults[0].status})`
      );
    }

    const riskLevel: RiskLevel = score >= 3 ? 'high' : score >= 1 ? 'watch' : 'on_track';

    return {
      student,
      attendanceRate,
      totalSessions,
      absences,
      lates,
      dueBalance,
      riskLevel,
      reasons,
    };
  });

  const order: Record<RiskLevel, number> = { high: 0, watch: 1, on_track: 2 };
  return insights.sort((a, b) => {
    const diff = order[a.riskLevel] - order[b.riskLevel];
    if (diff !== 0) return diff;
    return a.attendanceRate - b.attendanceRate || b.dueBalance - a.dueBalance;
  });
}
