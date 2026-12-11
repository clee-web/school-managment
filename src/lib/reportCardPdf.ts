import { jsPDF } from 'jspdf';
import { getCurriculumConfig } from './curriculum';
import { formatKES } from './validation';
import { AttendanceRecord, FeeItem, SchoolItem, SchoolProfile, Student } from '../types/school';

interface ReportCardPayload {
  student: Student;
  school: SchoolProfile | null | undefined;
  attendance: AttendanceRecord[];
  fees: FeeItem[];
  schoolItems: SchoolItem[];
}

function parseScorePercentage(statusText: string): number | null {
  const pctMatch = statusText.match(/(\d{1,3})\s*%/);
  if (pctMatch) {
    const num = Number(pctMatch[1]);
    if (Number.isFinite(num) && num >= 0 && num <= 100) return num;
  }
  const ibMatch = statusText.match(/IB\s*([1-7])\s*\/\s*7/i);
  if (ibMatch) {
    return Math.round((Number(ibMatch[1]) / 7) * 100);
  }
  const upper = statusText.toUpperCase();
  if (upper.startsWith('EE')) return 88;
  if (upper.startsWith('ME')) return 72;
  if (upper.startsWith('AE')) return 54;
  if (upper.startsWith('BE')) return 35;
  if (upper.startsWith('A*')) return 93;
  if (upper.startsWith('A')) return 84;
  if (upper.startsWith('B')) return 74;
  if (upper.startsWith('C')) return 64;
  return null;
}

function inferCbcStrandRemark(statusText: string, subject: string): string {
  const upper = statusText.toUpperCase();
  if (upper.startsWith('EE') || (parseScorePercentage(statusText) ?? 0) >= 80) {
    return `Demonstrates consistent mastery and creative application across ${subject} strands.`;
  }
  if (upper.startsWith('ME') || (parseScorePercentage(statusText) ?? 0) >= 60) {
    return `Meets core Kenya CBC competency benchmarks and participates reliably in ${subject}.`;
  }
  if (upper.startsWith('AE') || (parseScorePercentage(statusText) ?? 0) >= 40) {
    return `Approaching expected competency; guided practice and strand reinforcement advised.`;
  }
  return `Requires structured facilitator intervention and parental support in foundational ${subject}.`;
}

function inferInternationalRemark(statusText: string, subject: string): string {
  const pct = parseScorePercentage(statusText) ?? 75;
  if (pct >= 88) return `Distinction standing in ${subject}; strong analytical depth and exam technique.`;
  if (pct >= 75) return `Solid merit attainment in ${subject}; continue refining extended-response synthesis.`;
  if (pct >= 60) return `Satisfactory progress; focus on past-paper mark-scheme precision in ${subject}.`;
  return `Targeted revision clinic recommended ahead of upcoming Cambridge / IB checkpoints.`;
}

export function generateStudentReportCardPdf({
  student,
  school,
  attendance,
  fees,
  schoolItems,
}: ReportCardPayload): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const isCbc = school?.schoolType !== 'international';
  const curriculum = getCurriculumConfig(school?.schoolType);
  const schoolName = school?.name || 'EduPulse Academy';
  const termLabel = school?.termLabel || curriculum.defaultTerm;
  const standardLabel = school?.curriculumStandard || curriculum.defaultStandard;

  const studentAttendance = attendance.filter((r) => r.studentId === student.id);
  const presentCount = studentAttendance.filter((r) => r.status === 'present').length;
  const lateCount = studentAttendance.filter((r) => r.status === 'late').length;
  const absentCount = studentAttendance.filter((r) => r.status === 'absent').length;
  const totalSessions = studentAttendance.length;
  const attendancePct =
    totalSessions > 0 ? Math.round(((presentCount + lateCount) / totalSessions) * 100) : 100;

  const studentFees = fees.filter((f) => f.studentId === student.id);
  const totalDue = studentFees.filter((f) => f.status === 'due').reduce((s, f) => s + f.amount, 0);
  const totalPaid = studentFees.filter((f) => f.status === 'paid').reduce((s, f) => s + f.amount, 0);

  const exams = schoolItems.filter((item) => item.kind === 'exam');
  const rows =
    exams.length > 0
      ? exams.map((ex) => ({
          subject: ex.title,
          detail: ex.subtitle || ex.dateLabel,
          grade: ex.status,
          remark: isCbc
            ? inferCbcStrandRemark(ex.status, ex.title)
            : inferInternationalRemark(ex.status, ex.title),
        }))
      : curriculum.subjects.slice(0, 5).map((subj, idx) => {
          const fallbackGrade =
            curriculum.gradeOptions[idx % Math.min(2, curriculum.gradeOptions.length)].code;
          return {
            subject: subj,
            detail: termLabel,
            grade: fallbackGrade,
            remark: isCbc
              ? inferCbcStrandRemark(fallbackGrade, subj)
              : inferInternationalRemark(fallbackGrade, subj),
          };
        });

  const numericScores = rows
    .map((r) => parseScorePercentage(r.grade))
    .filter((v): v is number => v !== null);
  const avgPct =
    numericScores.length > 0
      ? Math.round(numericScores.reduce((a, b) => a + b, 0) / numericScores.length)
      : 78;
  const gpa4 = Math.min(4.0, Math.max(1.5, Number(((avgPct / 100) * 4).toFixed(2))));

  // Header Banner
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, 210, 40, 'F');
  doc.setFillColor(29, 78, 216);
  doc.rect(0, 36, 210, 4, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text(schoolName.toUpperCase(), 14, 16);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(
    isCbc
      ? 'OFFICIAL KENYA CBC LEARNER PORTFOLIO & COMPETENCY REPORT'
      : 'OFFICIAL INTERNATIONAL ACADEMIC TRANSCRIPT & REPORT CARD',
    14,
    24
  );
  doc.setFontSize(9);
  doc.setTextColor(191, 219, 254);
  doc.text(`${standardLabel}  ·  ${termLabel}  ·  ${student.campus}`, 14, 31);

  // Student Metadata Grid
  doc.setTextColor(15, 23, 42);
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(14, 46, 182, 28, 3, 3, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text(student.name, 19, 54);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  doc.text(`${curriculum.rollLabel}: ${student.rollNo}`, 19, 61);
  doc.text(`Class / Year: ${student.className}`, 19, 67);

  doc.text(`Guardian: ${student.guardianName || 'Registered Parent'}`, 105, 54);
  doc.text(`Attendance: ${attendancePct}% (${presentCount}P · ${lateCount}L · ${absentCount}A)`, 105, 61);
  doc.text(
    isCbc
      ? `Overall Competency Mean: ${avgPct}% (${avgPct >= 80 ? 'EE' : avgPct >= 60 ? 'ME' : avgPct >= 40 ? 'AE' : 'BE'})`
      : `Term Average: ${avgPct}%  ·  Estimated GPA: ${gpa4.toFixed(2)} / 4.00`,
    105,
    67
  );

  // Rubric Legend Bar
  doc.setFillColor(239, 246, 255);
  doc.roundedRect(14, 79, 182, 9, 2, 2, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(30, 64, 175);
  doc.text(curriculum.rubricLegend, 18, 85);

  // Table Header
  let y = 94;
  doc.setFillColor(30, 41, 59);
  doc.rect(14, y, 182, 9, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text(isCbc ? 'LEARNING AREA / STRAND' : 'SUBJECT / MODULE', 18, y + 6);
  doc.text(isCbc ? 'CBC RUBRIC' : 'GRADE / %', 88, y + 6);
  doc.text('FACILITATOR & ASSESSMENT REMARKS', 118, y + 6);
  y += 10;

  // Assessment Rows
  rows.forEach((row, index) => {
    const wrappedRemark = doc.splitTextToSize(row.remark, 72) as string[];
    const rowHeight = Math.max(12, wrappedRemark.length * 4.5 + 5);

    if (y + rowHeight > 245) {
      doc.addPage();
      y = 20;
    }

    if (index % 2 === 0) {
      doc.setFillColor(248, 250, 252);
      doc.rect(14, y, 182, rowHeight, 'F');
    }

    doc.setDrawColor(226, 232, 240);
    doc.line(14, y + rowHeight, 196, y + rowHeight);

    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    const subjLines = doc.splitTextToSize(row.subject, 66) as string[];
    doc.text(subjLines[0], 18, y + 5.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(row.detail.slice(0, 42), 18, y + 10);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(29, 78, 216);
    doc.text(row.grade.slice(0, 16), 88, y + 6.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(51, 65, 85);
    doc.text(wrappedRemark, 118, y + 5.5);

    y += rowHeight;
  });

  // Fee & General Remarks Footer Box
  y += 8;
  if (y > 235) {
    doc.addPage();
    y = 20;
  }

  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(14, y, 182, 34, 3, 3, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(15, 23, 42);
  doc.text('TERM SUMMARY & FACILITATOR COMMENT', 19, y + 7);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(51, 65, 85);
  const overallComment = isCbc
    ? `${student.name} has demonstrated steady competency growth during ${termLabel}. Maintain daily home reading and practical project engagement.`
    : `${student.name} achieved a ${avgPct}% term mean (GPA ${gpa4.toFixed(2)}) with ${attendancePct}% attendance. Recommended to sustain study momentum into next term.`;
  const wrappedSummary = doc.splitTextToSize(overallComment, 172) as string[];
  doc.text(wrappedSummary, 19, y + 13);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(15, 23, 42);
  doc.text(
    `Fee Statement: Paid ${formatKES(totalPaid)}  ·  Balance Due ${formatKES(totalDue)}`,
    19,
    y + 28
  );

  // Signatures
  const sigY = y + 48;
  doc.setDrawColor(148, 163, 184);
  doc.line(18, sigY, 82, sigY);
  doc.line(128, sigY, 192, sigY);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text(isCbc ? 'Class Facilitator Signature' : 'Form Tutor Signature', 18, sigY + 5);
  doc.text('Headteacher / Principal Stamp', 128, sigY + 5);

  doc.setFontSize(7.5);
  doc.text(`Generated by ${schoolName} · ${new Date().toISOString().slice(0, 10)}`, 14, 287);

  const safeFile = student.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  doc.save(`${safeFile}-${isCbc ? 'cbc-portfolio' : 'transcript'}.pdf`);
}
