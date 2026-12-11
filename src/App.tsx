import React, { useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { collection, doc, limit, onSnapshot, query, where } from 'firebase/firestore';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import {
  ArrowLeft,
  Bell,
  BookOpen,
  Bus,
  CheckSquare,
  GraduationCap,
  Home,
  ShieldCheck,
  TrendingUp,
  UserCircle2,
  Wallet,
} from 'lucide-react';
import { AddStudentModal } from './components/AddStudentModal';
import { AttendanceView } from './components/AttendanceView';
import { BusGateTrackerView } from './components/BusGateTrackerView';
import { CampusGate } from './components/CampusGate';
import { DashboardView } from './components/DashboardView';
import { FeeManagementView } from './components/FeeManagementView';
import { InsightsCopilotView } from './components/InsightsCopilotView';
import { OfflineIndicator } from './components/OfflineIndicator';
import { ParentDashboardView } from './components/ParentDashboardView';
import { PortalAccountsView } from './components/PortalAccountsView';
import { PWAInstallButton } from './components/PWAInstallButton';
import { ProfileView, SchoolModulesView } from './components/SchoolModulesView';
import { SchoolSetupWizard } from './components/SchoolSetupWizard';
import { TeacherPortalView } from './components/TeacherPortalView';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from './lib/firebase';
import {
  createFeeItem,
  createPortalAccount,
  createSchoolItem,
  createStudent,
  deletePortalAccount,
  ensureUserProfile,
  fetchParentLinkedStudents,
  logTransportCheckpoint,
  markFeePaid,
  payAllDueFeesForStudent,
  removeSchoolItem,
  removeStudent,
  removeTransportLog,
  saveAttendanceBatch,
  saveSingleAttendanceRecord,
  seedSampleAcademicItems,
  seedSampleSchoolData,
  updatePortalAccount,
  updateUserCampus,
  upsertSchoolProfile,
} from './lib/schoolService';
import {
  AppView,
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
  TransportLog,
  UserProfile,
  UserRole,
} from './types/school';

const VIEW_TITLES: Record<AppView, string> = {
  dashboard: 'Admin Dashboard',
  teacher: 'Teachers Portal',
  parent: 'Parent Portal',
  portals: 'Portal Accounts',
  attendance: 'Attendance',
  fees: 'Fee Details',
  transport: 'Bus & Gate QR',
  insights: 'Insights & Copilot',
  homework: 'Homework',
  timetable: 'Time Table',
  exam: 'Exam Results',
  notice: 'Notice Board',
  profile: 'Profile & Roster',
};

function getHomeViewForRole(role: UserRole): AppView {
  if (role === 'teacher') return 'teacher';
  if (role === 'parent') return 'parent';
  return 'dashboard';
}

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const authConfirmInProgressRef = useRef(false);

  const [view, setView] = useState<AppView>('dashboard');
  const [showCampusSwitcher, setShowCampusSwitcher] = useState(false);
  const [showSchoolSetup, setShowSchoolSetup] = useState(false);
  const [showAddStudent, setShowAddStudent] = useState(false);
  const [seeding, setSeeding] = useState(false);

  const [school, setSchool] = useState<SchoolProfile | null>(null);
  const [schoolLoaded, setSchoolLoaded] = useState(false);
  const [students, setStudents] = useState<Student[]>([]);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [fees, setFees] = useState<FeeItem[]>([]);
  const [schoolItems, setSchoolItems] = useState<SchoolItem[]>([]);
  const [transportLogs, setTransportLogs] = useState<TransportLog[]>([]);
  const [portalAccounts, setPortalAccounts] = useState<PortalAccount[]>([]);
  const [activePortalAccount, setActivePortalAccount] = useState<PortalAccount | null>(null);
  const [parentSelectedStudentId, setParentSelectedStudentId] = useState<string>('');

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      if (authConfirmInProgressRef.current) {
        return;
      }
      setUser(nextUser);
      if (nextUser) {
        try {
          const loaded = await ensureUserProfile(nextUser);
          setProfile(loaded);
          setView(getHomeViewForRole(loaded.role));
        } catch (err) {
          setAuthError(err instanceof Error ? err.message : 'Unable to load profile.');
          setProfile(null);
        }
      } else {
        setProfile(null);
        setSchool(null);
        setSchoolLoaded(false);
        setStudents([]);
        setAttendance([]);
        setFees([]);
        setSchoolItems([]);
        setTransportLogs([]);
        setPortalAccounts([]);
        setActivePortalAccount(null);
        setParentSelectedStudentId('');
      }
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  // Subscription 1: Own PortalAccount doc (for Teacher/Parent) or Admin PortalAccounts list
  useEffect(() => {
    if (!authReady || !user?.uid || !profile) return;

    if (profile.role === 'teacher' || profile.role === 'parent') {
      if (!profile.portalAccountId) {
        setActivePortalAccount(null);
        return;
      }
      const unsubOwnPortal = onSnapshot(
        doc(db, 'portalAccounts', profile.portalAccountId),
        (snap) => {
          if (!snap.exists()) {
            setActivePortalAccount(null);
            return;
          }
          const data = snap.data();
          setActivePortalAccount({
            id: snap.id,
            adminUid: data.adminUid,
            email: data.email,
            displayName: data.displayName,
            role: data.role,
            assignedClass: data.assignedClass || '',
            studentIds: Array.isArray(data.studentIds) ? data.studentIds : [],
            status: data.status,
            uid: data.uid || '',
          });
        },
        (error) =>
          handleFirestoreError(error, OperationType.GET, `portalAccounts/${profile.portalAccountId}`)
      );
      setPortalAccounts([]);
      return () => unsubOwnPortal();
    }

    setActivePortalAccount(null);
    const portalsQuery = query(
      collection(db, 'portalAccounts'),
      where('adminUid', '==', user.uid),
      limit(100)
    );
    const unsubPortals = onSnapshot(
      portalsQuery,
      (snap) => {
        const list: PortalAccount[] = snap.docs.map((d) => {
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
        setPortalAccounts(list);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'portalAccounts')
    );

    return () => unsubPortals();
  }, [authReady, user?.uid, profile?.role, profile?.portalAccountId]);

  // Subscription 2: School Profile + SchoolItems + Admin/Teacher Workspace Collections
  useEffect(() => {
    if (!authReady || !user?.uid || !profile) return;
    const ownerId = profile.schoolOwnerId;
    if (!ownerId) return;

    const unsubSchool = onSnapshot(
      doc(db, 'schools', ownerId),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data();
          setSchool({
            id: snap.id,
            ownerId: data.ownerId,
            name: data.name,
            schoolType: data.schoolType,
            curriculumStandard: data.curriculumStandard,
            campusName: data.campusName,
            termLabel: data.termLabel,
          });
        } else {
          setSchool(null);
        }
        setSchoolLoaded(true);
      },
      (error) => handleFirestoreError(error, OperationType.GET, `schools/${ownerId}`)
    );

    const itemsQuery = query(
      collection(db, 'schoolItems'),
      where('ownerId', '==', ownerId),
      limit(100)
    );
    const unsubItems = onSnapshot(
      itemsQuery,
      (snap) => {
        const list: SchoolItem[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            ownerId: data.ownerId,
            kind: data.kind,
            title: data.title,
            subtitle: data.subtitle || '',
            className: data.className,
            dateLabel: data.dateLabel,
            status: data.status,
          };
        });
        setSchoolItems(list);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'schoolItems')
    );

    if (profile.role === 'parent') {
      return () => {
        unsubSchool();
        unsubItems();
      };
    }

    const studentsQuery = query(
      collection(db, 'students'),
      where('ownerId', '==', ownerId),
      limit(100)
    );
    const unsubStudents = onSnapshot(
      studentsQuery,
      (snap) => {
        const list: Student[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            ownerId: data.ownerId,
            name: data.name,
            rollNo: data.rollNo,
            className: data.className,
            category: data.category,
            campus: data.campus,
            guardianName: data.guardianName || '',
            avatarColor: data.avatarColor || 'bg-blue-600',
          };
        });
        list.sort((a, b) => Number(a.rollNo) - Number(b.rollNo) || a.name.localeCompare(b.name));
        setStudents(list);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'students')
    );

    const attendanceQuery = query(
      collection(db, 'attendance'),
      where('ownerId', '==', ownerId),
      limit(250)
    );
    const unsubAttendance = onSnapshot(
      attendanceQuery,
      (snap) => {
        const list: AttendanceRecord[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            ownerId: data.ownerId,
            studentId: data.studentId,
            studentName: data.studentName,
            className: data.className,
            date: data.date,
            status: data.status,
            note: data.note || '',
          };
        });
        setAttendance(list);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'attendance')
    );

    const feesQuery = query(
      collection(db, 'fees'),
      where('ownerId', '==', ownerId),
      limit(200)
    );
    const unsubFees = onSnapshot(
      feesQuery,
      (snap) => {
        const list: FeeItem[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            ownerId: data.ownerId,
            studentId: data.studentId,
            studentName: data.studentName,
            title: data.title,
            amount: Number(data.amount),
            status: data.status,
            dueDate: data.dueDate,
            paidAt: data.paidAt || '',
            paymentMethod: data.paymentMethod || '',
          };
        });
        setFees(list);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'fees')
    );

    const transportQuery = query(
      collection(db, 'transportLogs'),
      where('ownerId', '==', ownerId),
      limit(150)
    );
    const unsubTransport = onSnapshot(
      transportQuery,
      (snap) => {
        const list: TransportLog[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            ownerId: data.ownerId,
            studentId: data.studentId,
            studentName: data.studentName,
            className: data.className,
            checkpoint: data.checkpoint,
            routeOrGate: data.routeOrGate,
            date: data.date,
            timeLabel: data.timeLabel,
            recordedByUid: data.recordedByUid,
            recordedByName: data.recordedByName,
          };
        });
        setTransportLogs(list);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'transportLogs')
    );

    return () => {
      unsubSchool();
      unsubItems();
      unsubStudents();
      unsubAttendance();
      unsubFees();
      unsubTransport();
    };
  }, [authReady, user?.uid, profile?.role, profile?.schoolOwnerId]);

  // Subscription 3: Parent Linked Children (individual getDoc per child ID)
  const linkedStudentKey = activePortalAccount?.studentIds.join(',') || '';
  useEffect(() => {
    if (!authReady || !user?.uid || profile?.role !== 'parent') return;
    const ids = activePortalAccount?.studentIds || [];
    if (ids.length === 0) {
      setStudents([]);
      setParentSelectedStudentId('');
      return;
    }

    let active = true;
    fetchParentLinkedStudents(ids).then((linked) => {
      if (!active) return;
      setStudents(linked);
      if (linked.length > 0) {
        setParentSelectedStudentId((prev) =>
          linked.some((s) => s.id === prev) ? prev : linked[0].id
        );
      } else {
        setParentSelectedStudentId('');
      }
    });

    return () => {
      active = false;
    };
  }, [authReady, user?.uid, profile?.role, linkedStudentKey]);

  // Subscription 4: Parent Scoped Attendance & Fees for Active Child
  useEffect(() => {
    if (!authReady || !user?.uid || profile?.role !== 'parent') return;
    const ownerId = profile.schoolOwnerId;
    const allowedIds = activePortalAccount?.studentIds || [];
    if (!ownerId || !parentSelectedStudentId || !allowedIds.includes(parentSelectedStudentId)) {
      setAttendance([]);
      setFees([]);
      setTransportLogs([]);
      return;
    }

    const attQuery = query(
      collection(db, 'attendance'),
      where('ownerId', '==', ownerId),
      where('studentId', '==', parentSelectedStudentId),
      limit(120)
    );
    const unsubAtt = onSnapshot(
      attQuery,
      (snap) => {
        const list: AttendanceRecord[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            ownerId: data.ownerId,
            studentId: data.studentId,
            studentName: data.studentName,
            className: data.className,
            date: data.date,
            status: data.status,
            note: data.note || '',
          };
        });
        setAttendance(list);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'attendance')
    );

    const feesQuery = query(
      collection(db, 'fees'),
      where('ownerId', '==', ownerId),
      where('studentId', '==', parentSelectedStudentId),
      limit(100)
    );
    const unsubFees = onSnapshot(
      feesQuery,
      (snap) => {
        const list: FeeItem[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            ownerId: data.ownerId,
            studentId: data.studentId,
            studentName: data.studentName,
            title: data.title,
            amount: Number(data.amount),
            status: data.status,
            dueDate: data.dueDate,
            paidAt: data.paidAt || '',
            paymentMethod: data.paymentMethod || '',
          };
        });
        setFees(list);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'fees')
    );

    const parentTransportQuery = query(
      collection(db, 'transportLogs'),
      where('ownerId', '==', ownerId),
      where('studentId', '==', parentSelectedStudentId),
      limit(60)
    );
    const unsubParentTransport = onSnapshot(
      parentTransportQuery,
      (snap) => {
        const list: TransportLog[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            ownerId: data.ownerId,
            studentId: data.studentId,
            studentName: data.studentName,
            className: data.className,
            checkpoint: data.checkpoint,
            routeOrGate: data.routeOrGate,
            date: data.date,
            timeLabel: data.timeLabel,
            recordedByUid: data.recordedByUid,
            recordedByName: data.recordedByName,
          };
        });
        setTransportLogs(list);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'transportLogs')
    );

    return () => {
      unsubAtt();
      unsubFees();
      unsubParentTransport();
    };
  }, [
    authReady,
    user?.uid,
    profile?.role,
    profile?.schoolOwnerId,
    parentSelectedStudentId,
    linkedStudentKey,
  ]);

  const handleAuthConfirm = async (
    category: CategoryCode,
    campus: string,
    loginRole: LoginPortalChoice
  ) => {
    setAuthBusy(true);
    setAuthError(null);
    authConfirmInProgressRef.current = true;
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const loaded = await ensureUserProfile(cred.user, loginRole);
      await updateUserCampus(cred.user.uid, category, campus);
      const nextProfile: UserProfile = {
        ...loaded,
        activeCategory: category,
        activeCampus: campus,
      };
      setUser(cred.user);
      setProfile(nextProfile);
      setView(getHomeViewForRole(nextProfile.role));
    } catch (err) {
      if (auth.currentUser) {
        await signOut(auth).catch(() => {});
      }
      setUser(null);
      setProfile(null);
      setAuthError(err instanceof Error ? err.message : 'Google sign-in failed.');
    } finally {
      authConfirmInProgressRef.current = false;
      setAuthBusy(false);
    }
  };

  const handleCampusSwitch = async (category: CategoryCode, campus: string) => {
    if (!user || !profile) return;
    setAuthBusy(true);
    try {
      await updateUserCampus(user.uid, category, campus);
      setProfile({ ...profile, activeCategory: category, activeCampus: campus });
      setShowCampusSwitcher(false);
    } finally {
      setAuthBusy(false);
    }
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6">
        <div className="w-12 h-12 rounded-2xl bg-blue-700 text-white flex items-center justify-center animate-pulse">
          <GraduationCap className="w-6 h-6" />
        </div>
        <p className="mt-4 text-sm font-semibold text-slate-700">Loading EduPulse School...</p>
      </div>
    );
  }

  if (!user || !profile) {
    return (
      <>
        <CampusGate
          mode="auth"
          onConfirm={handleAuthConfirm}
          busy={authBusy}
          errorMessage={authError}
        />
        <OfflineIndicator />
      </>
    );
  }

  if (showCampusSwitcher) {
    return (
      <>
        <CampusGate
          mode="switcher"
          initialCategory={profile.activeCategory}
          initialCampus={profile.activeCampus}
          schoolType={school?.schoolType}
          onConfirm={(cat, camp) => handleCampusSwitch(cat, camp)}
          onCancel={() => setShowCampusSwitcher(false)}
          busy={authBusy}
        />
        <OfflineIndicator />
      </>
    );
  }

  const isAdminWorkspace = profile.role === 'admin' || profile.role === 'staff';
  const isTeacherRole = profile.role === 'teacher';
  const isParentRole = profile.role === 'parent';
  const homeView = getHomeViewForRole(profile.role);
  const schoolOwnerId = profile.schoolOwnerId || user.uid;

  const handleSaveSchool = async (input: {
    name: string;
    schoolType: SchoolType;
    curriculumStandard: string;
    campusName: string;
    termLabel: string;
  }) => {
    const saved = await upsertSchoolProfile(schoolOwnerId, input);
    await updateUserCampus(user.uid, profile.activeCategory, input.campusName);
    setSchool(saved);
    setProfile({ ...profile, activeCampus: input.campusName });
    setShowSchoolSetup(false);
  };

  if (isAdminWorkspace && schoolLoaded && !school) {
    return (
      <>
        <SchoolSetupWizard
          mode="create"
          defaultCampus={profile.activeCampus}
          onSave={handleSaveSchool}
        />
        <OfflineIndicator />
      </>
    );
  }

  const handleSeed = async () => {
    setSeeding(true);
    try {
      await seedSampleSchoolData(
        schoolOwnerId,
        profile.activeCategory,
        profile.activeCampus,
        school?.schoolType || 'cbc_private'
      );
    } finally {
      setSeeding(false);
    }
  };

  const handleSaveAttendance = async (
    date: string,
    statuses: Record<string, AttendanceStatus>
  ) => {
    return saveAttendanceBatch(schoolOwnerId, date, students, statuses, attendance);
  };

  const handleScanAttendance = async (
    date: string,
    student: Student,
    status: AttendanceStatus
  ) => {
    return saveSingleAttendanceRecord(schoolOwnerId, date, student, status, attendance);
  };

  const handleCreateStudent = async (input: {
    name: string;
    rollNo: string;
    className: string;
    category: CategoryCode;
    campus: string;
    guardianName: string;
    avatarColor: string;
  }) => {
    await createStudent(schoolOwnerId, input);
  };

  const handleCreateFee = async (
    student: Student,
    input: { title: string; amount: number; dueDate: string }
  ) => {
    await createFeeItem(schoolOwnerId, student, input);
  };

  const handleCreateSchoolItem = async (
    kind: SchoolItemKind,
    input: { title: string; subtitle: string; className: string; dateLabel: string; status: string }
  ) => {
    await createSchoolItem(schoolOwnerId, kind, input);
  };

  const handleCreatePortal = async (input: {
    email: string;
    displayName: string;
    role: PortalRole;
    assignedClass: string;
    studentIds: string[];
  }) => {
    return createPortalAccount(user.uid, input);
  };

  const handleLogTransport = async (
    student: Student,
    input: {
      checkpoint: TransportCheckpoint;
      routeOrGate: string;
      date: string;
      timeLabel: string;
    }
  ) => {
    return logTransportCheckpoint(
      schoolOwnerId,
      student,
      { uid: user.uid, displayName: profile.displayName },
      input
    );
  };

  const navItems: { id: AppView; label: string }[] = isParentRole
    ? [
        { id: 'parent', label: 'Parent Portal' },
        { id: 'notice', label: 'Notices' },
        { id: 'homework', label: 'Homework' },
        { id: 'profile', label: 'Profile' },
      ]
    : isTeacherRole
      ? [
          { id: 'teacher', label: 'Teachers Portal' },
          { id: 'attendance', label: 'Attendance' },
          { id: 'transport', label: 'Bus & Gate' },
          { id: 'insights', label: 'Insights & AI' },
          { id: 'profile', label: 'Profile' },
        ]
      : [
          { id: 'dashboard', label: 'Dashboard' },
          { id: 'portals', label: 'Portals' },
          { id: 'transport', label: 'Bus & Gate' },
          { id: 'insights', label: 'Insights & AI' },
          { id: 'fees', label: 'Fees' },
          { id: 'profile', label: 'Roster' },
        ];

  const mobileTabs: { id: AppView; label: string; icon: React.ReactNode }[] = isParentRole
    ? [
        { id: 'parent', label: 'Home', icon: <Home className="w-5 h-5" /> },
        { id: 'notice', label: 'Notices', icon: <Bell className="w-5 h-5" /> },
        { id: 'homework', label: 'Tasks', icon: <BookOpen className="w-5 h-5" /> },
        { id: 'profile', label: 'Profile', icon: <UserCircle2 className="w-5 h-5" /> },
      ]
    : isTeacherRole
      ? [
          { id: 'teacher', label: 'Home', icon: <Home className="w-5 h-5" /> },
          { id: 'attendance', label: 'Attend', icon: <CheckSquare className="w-5 h-5" /> },
          { id: 'transport', label: 'Bus/Gate', icon: <Bus className="w-5 h-5" /> },
          { id: 'insights', label: 'Insights', icon: <TrendingUp className="w-5 h-5" /> },
          { id: 'profile', label: 'Profile', icon: <UserCircle2 className="w-5 h-5" /> },
        ]
      : [
          { id: 'dashboard', label: 'Home', icon: <Home className="w-5 h-5" /> },
          { id: 'portals', label: 'Portals', icon: <ShieldCheck className="w-5 h-5" /> },
          { id: 'attendance', label: 'Attend', icon: <CheckSquare className="w-5 h-5" /> },
          { id: 'transport', label: 'Bus/Gate', icon: <Bus className="w-5 h-5" /> },
          { id: 'insights', label: 'Insights', icon: <TrendingUp className="w-5 h-5" /> },
        ];

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-[#F6F8FC] text-slate-900">
        {/* Desktop Top Navigation Bar (Strict 3-Zone Contract) */}
        <header className="hidden lg:block sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-200/80">
          <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
            <button
              type="button"
              onClick={() => setView(homeView)}
              className="font-display text-xl font-extrabold tracking-tight text-slate-900 whitespace-nowrap shrink-0 flex items-center gap-2.5"
            >
              <span className="w-8 h-8 rounded-xl bg-gradient-to-br from-blue-700 to-sky-500 text-white flex items-center justify-center">
                <GraduationCap className="w-4 h-4" />
              </span>
              <span className="truncate max-w-[220px]">{school?.name || 'EduPulse School'}</span>
            </button>

            <nav className="flex items-center gap-6" aria-label="Primary navigation">
              {navItems.map((item) => {
                const active = view === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setView(item.id)}
                    className={`text-sm font-semibold whitespace-nowrap shrink-0 transition-colors pb-1 border-b-2 ${
                      active
                        ? 'text-blue-700 border-blue-700'
                        : 'text-slate-600 border-transparent hover:text-slate-900'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </nav>

            <div className="flex items-center gap-3 shrink-0">
              <PWAInstallButton />
            </div>
          </div>
        </header>

        {/* Mobile Top App Bar (48px height, compliant with 15% mobile sticky cap) */}
        <header className="lg:hidden sticky top-0 z-30 h-12 bg-blue-700 text-white px-3 flex items-center justify-between gap-2 shadow-sm">
          <div className="w-11 flex items-center justify-start">
            {view !== homeView ? (
              <button
                type="button"
                onClick={() => setView(homeView)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl hover:bg-white/10"
                aria-label="Back to Home"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
            ) : (
              <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center">
                <GraduationCap className="w-5 h-5" />
              </div>
            )}
          </div>

          <h1 className="text-sm font-bold tracking-tight truncate">
            {view === homeView && school?.name ? school.name : VIEW_TITLES[view]}
          </h1>

          <div className="min-w-[44px] flex items-center justify-end">
            <PWAInstallButton compact />
          </div>
        </header>

        {/* Main Content Container */}
        <main className="max-w-7xl mx-auto px-4 sm:px-6 py-5 sm:py-7 pb-20 lg:pb-10">
          <AnimatePresence mode="wait">
            <motion.div
              key={view}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            >
              {view === 'dashboard' && isAdminWorkspace && (
                <DashboardView
                  profile={profile}
                  school={school}
                  students={students}
                  attendance={attendance}
                  fees={fees}
                  schoolItems={schoolItems}
                  transportLogs={transportLogs}
                  portalAccounts={portalAccounts}
                  onNavigate={setView}
                  onOpenCampusSwitcher={() => setShowCampusSwitcher(true)}
                  onOpenSchoolSetup={() => setShowSchoolSetup(true)}
                  onSeedSampleData={handleSeed}
                  onOpenAddStudent={() => setShowAddStudent(true)}
                  seeding={seeding}
                />
              )}

              {view === 'portals' && isAdminWorkspace && (
                <PortalAccountsView
                  portalAccounts={portalAccounts}
                  students={students}
                  schoolType={school?.schoolType}
                  onCreatePortalAccount={handleCreatePortal}
                  onUpdatePortalAccount={updatePortalAccount}
                  onDeletePortalAccount={deletePortalAccount}
                  onOpenAddStudent={() => setShowAddStudent(true)}
                />
              )}

              {view === 'teacher' && (isAdminWorkspace || isTeacherRole) && (
                <TeacherPortalView
                  profile={profile}
                  school={school}
                  portalAccount={activePortalAccount}
                  students={students}
                  attendance={attendance}
                  fees={fees}
                  schoolItems={schoolItems}
                  onNavigate={setView}
                />
              )}

              {view === 'parent' && (
                <ParentDashboardView
                  students={students}
                  attendance={attendance}
                  fees={fees}
                  schoolItems={schoolItems}
                  transportLogs={transportLogs}
                  school={school}
                  onPayAllForStudent={payAllDueFeesForStudent}
                  onSeedAcademicItems={() =>
                    seedSampleAcademicItems(schoolOwnerId, school?.schoolType || 'cbc_private')
                  }
                  onOpenAddStudent={() => setShowAddStudent(true)}
                  selectedStudentId={isParentRole ? parentSelectedStudentId : undefined}
                  onSelectStudentId={isParentRole ? setParentSelectedStudentId : undefined}
                  isParentRole={isParentRole}
                />
              )}

              {view === 'attendance' && (isAdminWorkspace || isTeacherRole) && (
                <AttendanceView
                  students={students}
                  attendance={attendance}
                  schoolName={school?.name}
                  onSaveBatch={handleSaveAttendance}
                  onScanMark={handleScanAttendance}
                  onOpenAddStudent={() => setShowAddStudent(true)}
                />
              )}

              {view === 'fees' && (isAdminWorkspace || isTeacherRole) && (
                <FeeManagementView
                  students={students}
                  fees={fees}
                  schoolName={school?.name}
                  onCreateFee={handleCreateFee}
                  onMarkPaid={markFeePaid}
                  onPayAllForStudent={payAllDueFeesForStudent}
                  onOpenAddStudent={() => setShowAddStudent(true)}
                  readOnly={isTeacherRole}
                />
              )}

              {view === 'transport' && (isAdminWorkspace || isTeacherRole) && (
                <BusGateTrackerView
                  school={school}
                  students={students}
                  transportLogs={transportLogs}
                  onLogCheckpoint={handleLogTransport}
                  onDeleteLog={removeTransportLog}
                  onOpenAddStudent={isAdminWorkspace ? () => setShowAddStudent(true) : undefined}
                  canDelete={isAdminWorkspace}
                />
              )}

              {view === 'insights' && (isAdminWorkspace || isTeacherRole) && (
                <InsightsCopilotView
                  school={school}
                  students={students}
                  attendance={attendance}
                  fees={fees}
                  schoolItems={schoolItems}
                />
              )}

              {(view === 'homework' ||
                view === 'timetable' ||
                view === 'exam' ||
                view === 'notice') && (
                <SchoolModulesView
                  kind={view}
                  items={schoolItems}
                  school={school}
                  onCreateItem={handleCreateSchoolItem}
                  onDeleteItem={removeSchoolItem}
                  readOnly={isParentRole}
                />
              )}

              {view === 'profile' && (
                <ProfileView
                  profile={profile}
                  school={school}
                  students={students}
                  attendance={attendance}
                  fees={fees}
                  schoolItems={schoolItems}
                  onOpenCampusSwitcher={() => setShowCampusSwitcher(true)}
                  onOpenSchoolSetup={() => setShowSchoolSetup(true)}
                  onRemoveStudent={removeStudent}
                  onSignOut={() => signOut(auth)}
                  canManageRoster={isAdminWorkspace}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </main>

        {/* Mobile Fixed Bottom Thumb-Zone Navigation Bar (56px height) */}
        <nav
          className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 pb-safe"
          aria-label="Mobile bottom navigation"
        >
          <div
            className={`grid h-14 items-center ${
              mobileTabs.length === 4 ? 'grid-cols-4' : 'grid-cols-5'
            }`}
          >
            {mobileTabs.map((tabItem) => {
              const active = view === tabItem.id;
              return (
                <button
                  key={tabItem.id}
                  type="button"
                  onClick={() => setView(tabItem.id)}
                  className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 transition-colors ${
                    active ? 'text-blue-700' : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  {tabItem.icon}
                  <span className="text-[11px] font-semibold tracking-tight whitespace-nowrap">
                    {tabItem.label}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>

        {showAddStudent && isAdminWorkspace && (
          <AddStudentModal
            activeCategory={profile.activeCategory}
            activeCampus={profile.activeCampus}
            schoolType={school?.schoolType}
            onClose={() => setShowAddStudent(false)}
            onCreate={handleCreateStudent}
          />
        )}

        {showSchoolSetup && isAdminWorkspace && (
          <SchoolSetupWizard
            mode="edit"
            initialSchool={school}
            defaultCampus={profile.activeCampus}
            onSave={handleSaveSchool}
            onCancel={() => setShowSchoolSetup(false)}
          />
        )}

        <OfflineIndicator />
      </div>
    </MotionConfig>
  );
}
