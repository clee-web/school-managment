import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import { getCurriculumConfig } from './curriculum';
import {
  assertValidDate,
  assertValidId,
  sanitizeText,
  validateFeeInput,
  validatePortalAccountInput,
  validateSchoolItemInput,
  validateSchoolProfileInput,
  validateStudentInput,
  validateTransportLogInput,
} from './validation';
import {
  AttendanceRecord,
  AttendanceStatus,
  CategoryCode,
  FeeItem,
  LoginPortalChoice,
  PortalAccount,
  PortalRole,
  SchoolItem,
  SchoolItemKind,
  SchoolProfile,
  SchoolType,
  Student,
  TransportCheckpoint,
  UserProfile,
  UserRole,
} from '../types/school';

async function findPortalInvite(emailLower: string, preferredRole?: PortalRole): Promise<PortalAccount | null> {
  if (!emailLower) return null;
  try {
    const snap = await getDocs(
      query(collection(db, 'portalAccounts'), where('email', '==', emailLower), limit(10))
    );
    const matches: PortalAccount[] = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        adminUid: data.adminUid,
        email: data.email,
        displayName: data.displayName,
        role: data.role,
        assignedClass: data.assignedClass || '',
        studentIds: Array.isArray(data.studentIds) ? data.studentIds : [],
        status: data.status,
        uid: data.uid || '',
      };
    });
    if (preferredRole) {
      return (
        matches.find((m) => m.role === preferredRole && m.status === 'active') ||
        matches.find((m) => m.role === preferredRole) ||
        null
      );
    }
    return matches.find((m) => m.status === 'active') || matches[0] || null;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'portalAccounts');
  }
}

async function activateInviteIfNeeded(invite: PortalAccount, uid: string): Promise<void> {
  if (invite.uid === uid && invite.status === 'active') return;
  try {
    await updateDoc(doc(db, 'portalAccounts', invite.id), {
      uid,
      status: 'active',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `portalAccounts/${invite.id}`);
  }
}

export async function ensureUserProfile(
  user: User,
  loginChoice?: LoginPortalChoice
): Promise<UserProfile> {
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  const emailLower = (user.email || '').trim().toLowerCase();
  const isBootstrappedAdmin = user.email === 'SOkwayo@gmail.com';

  let existingData: Record<string, unknown> | null = null;
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      existingData = snap.data();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  // Case 1: Explicit portal login choice from CampusGate
  if (loginChoice === 'teacher' || loginChoice === 'parent') {
    const invite = await findPortalInvite(emailLower, loginChoice);
    if (!invite) {
      const portalLabel = loginChoice === 'teacher' ? 'Teacher Portal' : 'Parent Portal';
      throw new Error(
        `No ${portalLabel} account found for ${user.email || 'this email'}. Ask your school Admin to create it under Portal Accounts.`
      );
    }

    await activateInviteIfNeeded(invite, user.uid);

    const profile: UserProfile = {
      uid: user.uid,
      displayName: sanitizeText(
        (existingData?.displayName as string) || invite.displayName || user.displayName || 'Portal User',
        100
      ),
      email: sanitizeText(user.email || invite.email, 150),
      role: loginChoice,
      schoolOwnerId: invite.adminUid,
      portalAccountId: invite.id,
      activeCategory: (existingData?.activeCategory as CategoryCode) || 'B',
      activeCampus: (existingData?.activeCampus as string) || 'Central Academic Campus',
    };

    try {
      if (!existingData) {
        await setDoc(ref, {
          ...profile,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else if (
        existingData.role !== profile.role ||
        existingData.schoolOwnerId !== profile.schoolOwnerId ||
        existingData.portalAccountId !== profile.portalAccountId
      ) {
        await updateDoc(ref, {
          role: profile.role,
          schoolOwnerId: profile.schoolOwnerId,
          portalAccountId: profile.portalAccountId,
          activeCategory: profile.activeCategory,
          activeCampus: profile.activeCampus,
          updatedAt: serverTimestamp(),
        });
      }
      return profile;
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  }

  // Case 2: Explicit Admin login choice from CampusGate
  if (loginChoice === 'admin') {
    const adminRole: UserRole = isBootstrappedAdmin ? 'admin' : 'staff';
    const profile: UserProfile = {
      uid: user.uid,
      displayName: sanitizeText(
        (existingData?.displayName as string) || user.displayName || user.email?.split('@')[0] || 'School Admin',
        100
      ),
      email: sanitizeText(user.email || 'admin@school.edu', 150),
      role: adminRole,
      schoolOwnerId: user.uid,
      portalAccountId: '',
      activeCategory: (existingData?.activeCategory as CategoryCode) || 'B',
      activeCampus: (existingData?.activeCampus as string) || 'Central Academic Campus',
    };

    try {
      if (!existingData) {
        await setDoc(ref, {
          ...profile,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else if (
        existingData.role !== profile.role ||
        existingData.schoolOwnerId !== profile.schoolOwnerId ||
        existingData.portalAccountId !== ''
      ) {
        await updateDoc(ref, {
          role: profile.role,
          schoolOwnerId: profile.schoolOwnerId,
          portalAccountId: '',
          activeCategory: profile.activeCategory,
          activeCampus: profile.activeCampus,
          updatedAt: serverTimestamp(),
        });
      }
      return profile;
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  }

  // Case 3: Automatic auth restore on refresh (loginChoice === undefined)
  if (existingData) {
    const hasModernFields =
      typeof existingData.schoolOwnerId === 'string' &&
      existingData.schoolOwnerId.length > 0 &&
      typeof existingData.portalAccountId === 'string' &&
      ['admin', 'staff', 'teacher', 'parent'].includes(String(existingData.role));

    if (hasModernFields) {
      const savedRole = existingData.role as UserRole;
      return {
        uid: String(existingData.uid || user.uid),
        displayName: String(existingData.displayName || 'Educator'),
        email: String(existingData.email || user.email || ''),
        role: savedRole,
        schoolOwnerId: String(existingData.schoolOwnerId),
        portalAccountId: String(existingData.portalAccountId),
        activeCategory: (existingData.activeCategory as CategoryCode) || 'B',
        activeCampus: String(existingData.activeCampus || 'Central Academic Campus'),
      };
    }

    // Legacy user document migration
    const migratedRole: UserRole = isBootstrappedAdmin ? 'admin' : 'staff';
    const migrated: UserProfile = {
      uid: user.uid,
      displayName: sanitizeText(String(existingData.displayName || user.displayName || 'School Admin'), 100),
      email: sanitizeText(String(existingData.email || user.email || 'user@school.edu'), 150),
      role: migratedRole,
      schoolOwnerId: user.uid,
      portalAccountId: '',
      activeCategory: (existingData.activeCategory as CategoryCode) || 'B',
      activeCampus: String(existingData.activeCampus || 'Central Academic Campus'),
    };
    try {
      await updateDoc(ref, {
        role: migrated.role,
        schoolOwnerId: migrated.schoolOwnerId,
        portalAccountId: '',
        activeCategory: migrated.activeCategory,
        activeCampus: migrated.activeCampus,
        updatedAt: serverTimestamp(),
      });
      return migrated;
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  }

  // New user auto-restore: check if they were invited to a portal first
  const invited = await findPortalInvite(emailLower);
  if (invited) {
    await activateInviteIfNeeded(invited, user.uid);
    const invitedProfile: UserProfile = {
      uid: user.uid,
      displayName: sanitizeText(invited.displayName || user.displayName || 'Portal User', 100),
      email: sanitizeText(user.email || invited.email, 150),
      role: invited.role,
      schoolOwnerId: invited.adminUid,
      portalAccountId: invited.id,
      activeCategory: 'B',
      activeCampus: 'Central Academic Campus',
    };
    try {
      await setDoc(ref, {
        ...invitedProfile,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return invitedProfile;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }

  const defaultRole: UserRole = isBootstrappedAdmin ? 'admin' : 'staff';
  const defaultProfile: UserProfile = {
    uid: user.uid,
    displayName: sanitizeText(user.displayName || user.email?.split('@')[0] || 'School Admin', 100),
    email: sanitizeText(user.email || 'user@school.edu', 150),
    role: defaultRole,
    schoolOwnerId: user.uid,
    portalAccountId: '',
    activeCategory: 'B',
    activeCampus: 'Central Academic Campus',
  };
  try {
    await setDoc(ref, {
      ...defaultProfile,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return defaultProfile;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateUserCampus(
  uid: string,
  activeCategory: CategoryCode,
  activeCampus: string
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      activeCategory,
      activeCampus: sanitizeText(activeCampus, 60) || 'Main Heritage Campus',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function upsertSchoolProfile(
  ownerId: string,
  input: {
    name: string;
    schoolType: SchoolType;
    curriculumStandard: string;
    campusName: string;
    termLabel: string;
  }
): Promise<SchoolProfile> {
  assertValidId(ownerId, 'School owner ID');
  const validated = validateSchoolProfileInput(input);
  const path = `schools/${ownerId}`;
  const ref = doc(db, 'schools', ownerId);

  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, {
        ...validated,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ownerId,
        ...validated,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return {
      id: ownerId,
      ownerId,
      ...validated,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function createPortalAccount(
  adminUid: string,
  input: {
    email: string;
    displayName: string;
    role: PortalRole;
    assignedClass: string;
    studentIds: string[];
  }
): Promise<string> {
  const validated = validatePortalAccountInput(input);
  const ref = doc(collection(db, 'portalAccounts'));
  try {
    await setDoc(ref, {
      adminUid,
      email: validated.email,
      displayName: validated.displayName,
      role: validated.role,
      assignedClass: validated.assignedClass,
      studentIds: validated.studentIds,
      status: 'invited',
      uid: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `portalAccounts/${ref.id}`);
  }
}

export async function updatePortalAccount(
  accountId: string,
  input: {
    email: string;
    displayName: string;
    role: PortalRole;
    assignedClass: string;
    studentIds: string[];
  }
): Promise<void> {
  assertValidId(accountId, 'Portal account ID');
  const validated = validatePortalAccountInput(input);
  try {
    await updateDoc(doc(db, 'portalAccounts', accountId), {
      displayName: validated.displayName,
      role: validated.role,
      assignedClass: validated.assignedClass,
      studentIds: validated.studentIds,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `portalAccounts/${accountId}`);
  }
}

export async function deletePortalAccount(accountId: string): Promise<void> {
  assertValidId(accountId, 'Portal account ID');
  try {
    await deleteDoc(doc(db, 'portalAccounts', accountId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `portalAccounts/${accountId}`);
  }
}

export async function fetchParentLinkedStudents(studentIds: string[]): Promise<Student[]> {
  const uniqueIds = Array.from(new Set(studentIds.filter(Boolean))).slice(0, 10);
  if (uniqueIds.length === 0) return [];
  try {
    const snaps = await Promise.all(uniqueIds.map((id) => getDoc(doc(db, 'students', id))));
    const list: Student[] = [];
    for (const snap of snaps) {
      if (!snap.exists()) continue;
      const data = snap.data();
      list.push({
        id: snap.id,
        ownerId: data.ownerId,
        name: data.name,
        rollNo: data.rollNo,
        className: data.className,
        category: data.category,
        campus: data.campus,
        guardianName: data.guardianName || '',
        avatarColor: data.avatarColor || 'bg-blue-600',
      });
    }
    list.sort((a, b) => Number(a.rollNo) - Number(b.rollNo) || a.name.localeCompare(b.name));
    return list;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, 'students');
  }
}

export async function createStudent(
  ownerId: string,
  input: {
    name: string;
    rollNo: string;
    className: string;
    category: CategoryCode;
    campus: string;
    guardianName: string;
    avatarColor: string;
  }
): Promise<string> {
  const validated = validateStudentInput(input);
  const ref = doc(collection(db, 'students'));
  try {
    await setDoc(ref, {
      ownerId,
      ...validated,
      category: input.category,
      avatarColor: sanitizeText(input.avatarColor, 24) || 'bg-blue-600',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `students/${ref.id}`);
  }
}

export async function removeStudent(studentId: string): Promise<void> {
  assertValidId(studentId, 'Student ID');
  try {
    await deleteDoc(doc(db, 'students', studentId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `students/${studentId}`);
  }
}

export async function saveAttendanceBatch(
  ownerId: string,
  date: string,
  students: Student[],
  draftStatuses: Record<string, AttendanceStatus>,
  existingRecords: AttendanceRecord[]
): Promise<number> {
  const validDate = assertValidDate(date);
  const existingByStudent = new Map(
    existingRecords.filter((r) => r.date === validDate).map((r) => [r.studentId, r])
  );

  const batch = writeBatch(db);
  let writeCount = 0;

  for (const student of students) {
    const status = draftStatuses[student.id];
    if (!status) continue;
    const prev = existingByStudent.get(student.id);
    if (prev && prev.status === status) continue;

    const recordId = `${ownerId}_${student.id}_${validDate}`.slice(0, 128);
    const ref = doc(db, 'attendance', recordId);

    if (prev) {
      batch.update(ref, {
        status,
        note: prev.note || '',
        studentName: sanitizeText(student.name, 80),
        className: sanitizeText(student.className, 30),
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.set(ref, {
        ownerId,
        studentId: student.id,
        studentName: sanitizeText(student.name, 80),
        className: sanitizeText(student.className, 30),
        date: validDate,
        status,
        note: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    writeCount++;
  }

  if (writeCount === 0) return 0;

  try {
    await batch.commit();
    return writeCount;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'attendance');
  }
}

export async function saveSingleAttendanceRecord(
  ownerId: string,
  date: string,
  student: Student,
  status: AttendanceStatus,
  existingRecords: AttendanceRecord[]
): Promise<'created' | 'updated' | 'unchanged'> {
  const validDate = assertValidDate(date);
  const prev = existingRecords.find(
    (r) => r.date === validDate && r.studentId === student.id
  );
  if (prev && prev.status === status) {
    return 'unchanged';
  }

  const recordId = `${ownerId}_${student.id}_${validDate}`.slice(0, 128);
  const ref = doc(db, 'attendance', recordId);

  try {
    if (prev) {
      await updateDoc(ref, {
        status,
        note: 'QR Scan',
        studentName: sanitizeText(student.name, 80),
        className: sanitizeText(student.className, 30),
        updatedAt: serverTimestamp(),
      });
      return 'updated';
    }

    await setDoc(ref, {
      ownerId,
      studentId: student.id,
      studentName: sanitizeText(student.name, 80),
      className: sanitizeText(student.className, 30),
      date: validDate,
      status,
      note: 'QR Scan',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return 'created';
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `attendance/${recordId}`);
  }
}

export async function createFeeItem(
  ownerId: string,
  student: Student,
  input: {
    title: string;
    amount: number;
    dueDate: string;
  }
): Promise<string> {
  const validated = validateFeeInput(input);
  const ref = doc(collection(db, 'fees'));
  try {
    await setDoc(ref, {
      ownerId,
      studentId: student.id,
      studentName: sanitizeText(student.name, 80),
      title: validated.title,
      amount: validated.amount,
      status: 'due',
      dueDate: validated.dueDate,
      paidAt: '',
      paymentMethod: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `fees/${ref.id}`);
  }
}

export async function markFeePaid(feeId: string, paymentMethod: string): Promise<void> {
  assertValidId(feeId, 'Fee ID');
  const paidAt = new Date().toISOString().slice(0, 10);
  try {
    await updateDoc(doc(db, 'fees', feeId), {
      status: 'paid',
      paidAt,
      paymentMethod: sanitizeText(paymentMethod, 40) || 'M-Pesa',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `fees/${feeId}`);
  }
}

export async function payAllDueFeesForStudent(
  fees: FeeItem[],
  paymentMethod: string
): Promise<number> {
  const dueFees = fees.filter((f) => f.status === 'due');
  if (dueFees.length === 0) return 0;

  const batch = writeBatch(db);
  const paidAt = new Date().toISOString().slice(0, 10);
  const method = sanitizeText(paymentMethod, 40) || 'M-Pesa';

  for (const fee of dueFees) {
    batch.update(doc(db, 'fees', fee.id), {
      status: 'paid',
      paidAt,
      paymentMethod: method,
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
    return dueFees.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, 'fees');
  }
}

export async function createSchoolItem(
  ownerId: string,
  kind: SchoolItemKind,
  input: {
    title: string;
    subtitle: string;
    className: string;
    dateLabel: string;
    status: string;
  }
): Promise<string> {
  const validated = validateSchoolItemInput(input);
  const ref = doc(collection(db, 'schoolItems'));
  try {
    await setDoc(ref, {
      ownerId,
      kind,
      ...validated,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `schoolItems/${ref.id}`);
  }
}

export async function removeSchoolItem(itemId: string): Promise<void> {
  assertValidId(itemId, 'Item ID');
  try {
    await deleteDoc(doc(db, 'schoolItems', itemId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `schoolItems/${itemId}`);
  }
}

export async function logTransportCheckpoint(
  ownerId: string,
  student: Student,
  recorder: { uid: string; displayName: string },
  input: {
    checkpoint: TransportCheckpoint;
    routeOrGate: string;
    date: string;
    timeLabel: string;
  }
): Promise<string> {
  assertValidId(ownerId, 'School owner ID');
  assertValidId(student.id, 'Student ID');
  assertValidId(recorder.uid, 'Recorder UID');
  const validated = validateTransportLogInput(input);
  const ref = doc(collection(db, 'transportLogs'));
  try {
    await setDoc(ref, {
      ownerId,
      studentId: student.id,
      studentName: sanitizeText(student.name, 80),
      className: sanitizeText(student.className, 30),
      checkpoint: validated.checkpoint,
      routeOrGate: validated.routeOrGate,
      date: validated.date,
      timeLabel: validated.timeLabel,
      recordedByUid: recorder.uid,
      recordedByName: sanitizeText(recorder.displayName || 'School Staff', 100),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `transportLogs/${ref.id}`);
  }
}

export async function removeTransportLog(logId: string): Promise<void> {
  assertValidId(logId, 'Transport log ID');
  try {
    await deleteDoc(doc(db, 'transportLogs', logId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `transportLogs/${logId}`);
  }
}

export async function seedSampleSchoolData(
  ownerId: string,
  category: CategoryCode,
  campus: string,
  schoolType: SchoolType = 'cbc_private'
): Promise<boolean> {
  try {
    const existing = await getDocs(
      query(collection(db, 'students'), where('ownerId', '==', ownerId), limit(1))
    );
    if (!existing.empty) {
      return false;
    }

    const config = getCurriculumConfig(schoolType);
    const batch = writeBatch(db);
    const today = new Date().toISOString().slice(0, 10);

    const firstStudentRef = doc(collection(db, 'students'));
    config.sampleStudents.forEach((s, idx) => {
      const ref = idx === 0 ? firstStudentRef : doc(collection(db, 'students'));
      batch.set(ref, {
        ownerId,
        name: s.name,
        rollNo: s.rollNo,
        className: config.defaultClass,
        category,
        campus: sanitizeText(campus, 60),
        guardianName: s.guardian,
        avatarColor: s.color,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });

    const firstStudentName = config.sampleStudents[0]?.name || 'Student';
    config.sampleFees.forEach((f) => {
      const feeRef = doc(collection(db, 'fees'));
      batch.set(feeRef, {
        ownerId,
        studentId: firstStudentRef.id,
        studentName: firstStudentName,
        title: f.title,
        amount: f.amount,
        status: f.status,
        dueDate: today,
        paidAt: f.status === 'paid' ? today : '',
        paymentMethod: f.status === 'paid' ? 'M-Pesa' : '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });

    await batch.commit();
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'students');
  }
}

export async function seedSampleAcademicItems(
  ownerId: string,
  schoolType: SchoolType = 'cbc_private',
  className?: string
): Promise<boolean> {
  try {
    const existing = await getDocs(
      query(collection(db, 'schoolItems'), where('ownerId', '==', ownerId), limit(1))
    );
    if (!existing.empty) {
      return false;
    }

    const config = getCurriculumConfig(schoolType);
    const batch = writeBatch(db);
    const targetClass = sanitizeText(className || config.defaultClass, 30);

    for (const item of config.sampleAcademics) {
      const ref = doc(collection(db, 'schoolItems'));
      batch.set(ref, {
        ownerId,
        kind: item.kind,
        title: item.title,
        subtitle: item.subtitle,
        className: targetClass,
        dateLabel: item.dateLabel,
        status: item.status,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'schoolItems');
  }
}
