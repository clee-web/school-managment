export type CategoryCode = 'A' | 'B' | 'C';

export type SchoolType = 'international' | 'cbc_private';

export type UserRole = 'admin' | 'staff' | 'teacher' | 'parent';

export type PortalRole = 'teacher' | 'parent';

export type LoginPortalChoice = 'admin' | 'teacher' | 'parent';

export type PortalAccountStatus = 'invited' | 'active';

export type AttendanceStatus = 'present' | 'absent' | 'late';

export type FeeStatus = 'due' | 'paid';

export type SchoolItemKind = 'homework' | 'timetable' | 'exam' | 'notice';

export type TransportCheckpoint =
  | 'school_gate_in'
  | 'school_gate_out'
  | 'bus_board'
  | 'bus_drop';

export type AppView =
  | 'dashboard'
  | 'teacher'
  | 'parent'
  | 'portals'
  | 'attendance'
  | 'fees'
  | 'transport'
  | 'insights'
  | 'homework'
  | 'timetable'
  | 'exam'
  | 'notice'
  | 'profile';

export interface SchoolProfile {
  id: string;
  ownerId: string;
  name: string;
  schoolType: SchoolType;
  curriculumStandard: string;
  campusName: string;
  termLabel: string;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  role: UserRole;
  schoolOwnerId: string;
  portalAccountId: string;
  activeCategory: CategoryCode;
  activeCampus: string;
}

export interface PortalAccount {
  id: string;
  adminUid: string;
  email: string;
  displayName: string;
  role: PortalRole;
  assignedClass: string;
  studentIds: string[];
  status: PortalAccountStatus;
  uid: string;
}

export interface Student {
  id: string;
  ownerId: string;
  name: string;
  rollNo: string;
  className: string;
  category: CategoryCode;
  campus: string;
  guardianName: string;
  avatarColor: string;
}

export interface AttendanceRecord {
  id: string;
  ownerId: string;
  studentId: string;
  studentName: string;
  className: string;
  date: string;
  status: AttendanceStatus;
  note: string;
}

export interface FeeItem {
  id: string;
  ownerId: string;
  studentId: string;
  studentName: string;
  title: string;
  amount: number;
  status: FeeStatus;
  dueDate: string;
  paidAt: string;
  paymentMethod: string;
}

export interface SchoolItem {
  id: string;
  ownerId: string;
  kind: SchoolItemKind;
  title: string;
  subtitle: string;
  className: string;
  dateLabel: string;
  status: string;
}

export interface TransportLog {
  id: string;
  ownerId: string;
  studentId: string;
  studentName: string;
  className: string;
  checkpoint: TransportCheckpoint;
  routeOrGate: string;
  date: string;
  timeLabel: string;
  recordedByUid: string;
  recordedByName: string;
}

export const CATEGORY_DETAILS: Record<
  CategoryCode,
  { label: string; wing: string; defaultCampus: string; campuses: string[] }
> = {
  A: {
    label: 'Category A',
    wing: 'Lower School / Early Years',
    defaultCampus: 'Main Heritage Campus',
    campuses: ['Main Heritage Campus', 'Early Years Wing'],
  },
  B: {
    label: 'Category B',
    wing: 'Upper Primary & Junior / Prep Wing',
    defaultCampus: 'Central Academic Campus',
    campuses: ['Central Academic Campus', 'North STEM Annex'],
  },
  C: {
    label: 'Category C',
    wing: 'Senior School / IGCSE & IB Wing',
    defaultCampus: 'Lakeside Senior Campus',
    campuses: ['Lakeside Senior Campus', 'Innovation Block'],
  },
};
