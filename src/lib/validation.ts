import { PortalRole } from '../types/school';

const ID_PATTERN = /^[a-zA-Z0-9_\-]+$/;
const DATE_PATTERN = /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function sanitizeText(value: string, maxLength: number): string {
  return value.trim().slice(0, maxLength);
}

export function assertValidId(value: string, label: string): string {
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 128 || !ID_PATTERN.test(trimmed)) {
    throw new Error(`${label} must be 1–128 alphanumeric, underscore, or hyphen characters.`);
  }
  return trimmed;
}

export function assertValidDate(value: string): string {
  const trimmed = value.trim();
  if (!DATE_PATTERN.test(trimmed)) {
    throw new Error('Date must use YYYY-MM-DD format.');
  }
  return trimmed;
}

export function validateStudentInput(input: {
  name: string;
  rollNo: string;
  className: string;
  guardianName: string;
  campus: string;
}) {
  const name = sanitizeText(input.name, 80);
  const rollNo = sanitizeText(input.rollNo, 20);
  const className = sanitizeText(input.className, 30);
  const guardianName = sanitizeText(input.guardianName, 80);
  const campus = sanitizeText(input.campus, 60);

  if (!name) throw new Error('Student name is required.');
  if (!rollNo) throw new Error('Roll number is required.');
  if (!className) throw new Error('Class name is required.');
  if (!campus) throw new Error('Campus name is required.');

  return { name, rollNo, className, guardianName, campus };
}

export function formatKES(amount: number, decimals = 2): string {
  return `KSh ${amount.toLocaleString('en-KE', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}`;
}

export function validateFeeInput(input: {
  title: string;
  amount: number;
  dueDate: string;
}) {
  const title = sanitizeText(input.title, 80);
  const dueDate = assertValidDate(input.dueDate);
  const amount = Number(input.amount);

  if (!title) throw new Error('Fee title is required.');
  if (!Number.isFinite(amount) || amount <= 0 || amount > 10000000) {
    throw new Error('Fee amount must be between KSh 1 and KSh 10,000,000.');
  }

  return { title, amount: Math.round(amount * 100) / 100, dueDate };
}

export function validateSchoolItemInput(input: {
  title: string;
  subtitle: string;
  className: string;
  dateLabel: string;
  status: string;
}) {
  const title = sanitizeText(input.title, 100);
  const subtitle = sanitizeText(input.subtitle, 160);
  const className = sanitizeText(input.className, 30) || 'Class 8 - A';
  const dateLabel = sanitizeText(input.dateLabel, 40) || 'Today';
  const status = sanitizeText(input.status, 30) || 'Active';

  if (!title) throw new Error('Title is required.');

  return { title, subtitle, className, dateLabel, status };
}

export function validatePortalAccountInput(input: {
  email: string;
  displayName: string;
  role: PortalRole;
  assignedClass: string;
  studentIds: string[];
}) {
  const email = sanitizeText(input.email, 150).toLowerCase();
  const displayName = sanitizeText(input.displayName, 100);
  const assignedClass = sanitizeText(input.assignedClass, 30);
  const studentIds = Array.from(
    new Set(input.studentIds.map((id) => id.trim()).filter(Boolean))
  ).slice(0, 10);

  if (!email || !EMAIL_PATTERN.test(email)) {
    throw new Error('Enter a valid Google account email address.');
  }
  if (!displayName) {
    throw new Error('Full name is required.');
  }
  if (input.role === 'teacher' && !assignedClass) {
    throw new Error('Assigned class is required for a Teacher Portal account.');
  }
  if (input.role === 'parent' && studentIds.length === 0) {
    throw new Error('Link at least one student to this Parent Portal account.');
  }
  for (const id of studentIds) {
    assertValidId(id, 'Linked student ID');
  }

  return {
    email,
    displayName,
    role: input.role,
    assignedClass: input.role === 'teacher' ? assignedClass : '',
    studentIds: input.role === 'parent' ? studentIds : [],
  };
}

export function validateSchoolProfileInput(input: {
  name: string;
  schoolType: 'international' | 'cbc_private';
  curriculumStandard: string;
  campusName: string;
  termLabel: string;
}) {
  const name = sanitizeText(input.name, 100);
  const curriculumStandard = sanitizeText(input.curriculumStandard, 80);
  const campusName = sanitizeText(input.campusName, 60) || 'Main Heritage Campus';
  const termLabel = sanitizeText(input.termLabel, 40) || 'Term 1 · 2026';

  if (!name) {
    throw new Error('School name is required.');
  }
  if (!curriculumStandard) {
    throw new Error('Curriculum standard is required.');
  }

  return {
    name,
    schoolType: input.schoolType,
    curriculumStandard,
    campusName,
    termLabel,
  };
}

export function validateTransportLogInput(input: {
  checkpoint: 'school_gate_in' | 'school_gate_out' | 'bus_board' | 'bus_drop';
  routeOrGate: string;
  date: string;
  timeLabel: string;
}) {
  const validCheckpoints = ['school_gate_in', 'school_gate_out', 'bus_board', 'bus_drop'] as const;
  if (!validCheckpoints.includes(input.checkpoint)) {
    throw new Error('Select a valid gate or bus checkpoint.');
  }
  const routeOrGate = sanitizeText(input.routeOrGate, 60) || 'Main Campus Gate';
  const date = assertValidDate(input.date);
  const timeLabel = sanitizeText(input.timeLabel, 16) || new Date().toTimeString().slice(0, 5);

  return {
    checkpoint: input.checkpoint,
    routeOrGate,
    date,
    timeLabel,
  };
}

export function normalizePhoneForWhatsApp(rawPhone: string): string {
  const digits = rawPhone.replace(/[^0-9]/g, '');
  if (!digits) return '';
  if (digits.startsWith('0') && digits.length === 10) {
    return `254${digits.slice(1)}`;
  }
  if (digits.startsWith('7') && digits.length === 9) {
    return `254${digits}`;
  }
  if (digits.startsWith('1') && digits.length === 9) {
    return `254${digits}`;
  }
  return digits;
}

