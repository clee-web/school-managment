import React, { useState } from 'react';
import {
  Backpack,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ClipboardList,
  GraduationCap,
  Shield,
  ShieldCheck,
  UserCheck,
  Users,
} from 'lucide-react';
import { getCurriculumConfig } from '../lib/curriculum';
import { CATEGORY_DETAILS, CategoryCode, LoginPortalChoice, SchoolType } from '../types/school';
import { PWAInstallButton } from './PWAInstallButton';

interface CampusGateProps {
  mode: 'auth' | 'switcher';
  initialCategory?: CategoryCode;
  initialCampus?: string;
  initialLoginRole?: LoginPortalChoice;
  schoolType?: SchoolType;
  onConfirm: (
    category: CategoryCode,
    campus: string,
    loginRole: LoginPortalChoice
  ) => Promise<void> | void;
  onCancel?: () => void;
  errorMessage?: string | null;
  busy?: boolean;
}

const PORTAL_OPTIONS: {
  id: LoginPortalChoice;
  label: string;
  hint: string;
  icon: React.ReactNode;
}[] = [
  {
    id: 'admin',
    label: 'Admin',
    hint: 'Manage school workspace & create Teacher/Parent portals',
    icon: <Shield className="w-4 h-4" />,
  },
  {
    id: 'teacher',
    label: 'Teachers',
    hint: 'Mark QR attendance, assign homework & post exam results',
    icon: <UserCheck className="w-4 h-4" />,
  },
  {
    id: 'parent',
    label: 'Parent',
    hint: 'Track KSh fee balance, child performance & attendance alerts',
    icon: <Users className="w-4 h-4" />,
  },
];

export const CampusGate: React.FC<CampusGateProps> = ({
  mode,
  initialCategory = 'B',
  initialCampus,
  initialLoginRole = 'admin',
  schoolType,
  onConfirm,
  onCancel,
  errorMessage,
  busy = false,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<CategoryCode>(initialCategory);
  const [selectedCampus, setSelectedCampus] = useState<string>(
    initialCampus || CATEGORY_DETAILS[initialCategory].defaultCampus
  );
  const [selectedRole, setSelectedRole] = useState<LoginPortalChoice>(initialLoginRole);

  const handleCategoryPick = (code: CategoryCode) => {
    setSelectedCategory(code);
    setSelectedCampus(CATEGORY_DETAILS[code].defaultCampus);
  };

  const categoryInfo = CATEGORY_DETAILS[selectedCategory];
  const wingLabel = schoolType
    ? getCurriculumConfig(schoolType).categories[selectedCategory].wing
    : categoryInfo.wing;
  const activePortal = PORTAL_OPTIONS.find((p) => p.id === selectedRole) || PORTAL_OPTIONS[0];

  return (
    <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4 sm:p-6 lg:p-10">
      <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        {/* Desktop Editorial Context Column */}
        <div className="hidden lg:flex lg:col-span-6 flex-col justify-between rounded-3xl bg-white border border-slate-200 p-8 shadow-sm">
          <div>
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-blue-700 text-white flex items-center justify-center">
                <GraduationCap className="w-6 h-6" />
              </div>
              <div>
                <p className="font-display text-lg font-bold tracking-tight text-slate-900">
                  EduPulse School
                </p>
                <p className="text-xs text-slate-500">Role-Based Android &amp; Campus Workspace</p>
              </div>
            </div>

            <h1 className="mt-8 font-display text-3xl font-extrabold tracking-tight text-slate-900 leading-tight [text-wrap:balance]">
              Dedicated portals for school admins, teachers, and parents.
            </h1>
            <p className="mt-4 text-sm text-slate-600 leading-relaxed max-w-md">
              Choose your portal role and campus wing to sign in. Admins provision Teacher and Parent accounts by Google email for instant role-scoped access.
            </p>

            <div className="mt-8 space-y-4">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-blue-700 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-slate-900">Admin Portal Builder</p>
                  <p className="text-xs text-slate-500">
                    Create Teacher &amp; Parent portals, assign classes, and link children to guardian emails.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-slate-900">Teachers &amp; QR Attendance</p>
                  <p className="text-xs text-slate-500">
                    Scan student QR badges in seconds, publish homework, and enter term grades.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <ShieldCheck className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-slate-900">Parent M-Pesa &amp; Progress</p>
                  <p className="text-xs text-slate-500">
                    Check KSh fee balances, attendance alerts, and exam results on Android PWA.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="pt-6 border-t border-slate-100 flex items-center justify-between gap-4">
            <span className="text-xs text-slate-500">
              {activePortal.label} Portal · Category {selectedCategory}
            </span>
            <PWAInstallButton />
          </div>
        </div>

        {/* Phone-Inspired Category & Campus Selector (from pic1_5f9ec3e2.png) */}
        <div className="lg:col-span-6 flex items-center justify-center">
          <div className="w-full max-w-md bg-white rounded-[2.25rem] border border-slate-200/90 shadow-[0_20px_50px_-15px_rgba(15,23,42,0.14)] overflow-hidden flex flex-col">
            {/* Curved Sky-Blue to Cobalt Header */}
            <div className="relative bg-gradient-to-b from-sky-400 via-blue-600 to-blue-800 pt-7 pb-12 px-6 text-center text-white rounded-b-[45%] shadow-sm overflow-hidden">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-16 -right-16 w-48 h-48 rounded-full border border-white/15"
              />
              <h2 className="font-display text-xl font-bold tracking-tight">School Management</h2>
              <p className="mt-1 text-xs text-blue-100">
                {mode === 'auth' ? 'Role-based portal login' : 'Switch active wing & campus'}
              </p>

              {/* 3-Icon Carousel Motif */}
              <div className="mt-5 flex items-center justify-center gap-4">
                <div className="w-16 h-16 rounded-full bg-gradient-to-br from-sky-300/90 to-blue-700 border-2 border-white/35 flex items-center justify-center opacity-90 shadow-sm">
                  <ClipboardList className="w-7 h-7 text-white" strokeWidth={1.75} />
                </div>

                <div className="w-24 h-24 rounded-full bg-gradient-to-br from-amber-400 to-orange-500 border-4 border-white/75 flex items-center justify-center shadow-lg">
                  <Backpack className="w-11 h-11 text-white" strokeWidth={1.75} />
                </div>

                <div className="w-16 h-16 rounded-full bg-gradient-to-br from-sky-300/90 to-blue-700 border-2 border-white/35 flex items-center justify-center opacity-90 shadow-sm">
                  <BookOpen className="w-7 h-7 text-white" strokeWidth={1.75} />
                </div>
              </div>

              <p className="mt-3 text-sm font-semibold text-white">
                {mode === 'auth' ? `${activePortal.label} Portal` : 'At work'}
              </p>
            </div>

            {/* Dotted Divider Arc Indicator */}
            <div className="px-6 pt-3 pb-7 flex flex-col items-center">
              <div className="w-full border-t-2 border-dotted border-sky-300 -mt-1 mb-3" />
              <div
                className="w-0 h-0 border-l-[6px] border-l-transparent border-r-[6px] border-r-transparent border-b-[8px] border-b-slate-700 mb-2"
                aria-hidden="true"
              />

              {/* Role-Based Portal Login Selector (auth mode only) */}
              {mode === 'auth' && (
                <div className="w-full max-w-xs mb-5">
                  <p className="text-center text-sm font-semibold text-slate-800">Sign in as</p>
                  <div
                    role="tablist"
                    aria-label="Select portal role"
                    className="mt-2 grid grid-cols-3 gap-1 p-1 rounded-2xl bg-slate-100 border border-slate-200/70"
                  >
                    {PORTAL_OPTIONS.map((option) => {
                      const active = selectedRole === option.id;
                      return (
                        <button
                          key={option.id}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          onClick={() => setSelectedRole(option.id)}
                          className={`min-h-[42px] px-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                            active
                              ? 'bg-blue-700 text-white shadow-sm'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {option.icon}
                          <span>{option.label}</span>
                        </button>
                      );
                    })}
                  </div>
                  <p className="mt-2 text-[11px] text-center text-slate-500 leading-snug">
                    {activePortal.hint}
                  </p>
                </div>
              )}

              <p className="text-sm font-semibold text-slate-800">Choose category</p>
              <p className="text-xs text-slate-500 mt-0.5 text-center">{wingLabel}</p>

              {/* Category A / B / C Circular Buttons */}
              <div className="mt-4 flex items-center justify-center gap-5">
                {(['A', 'B', 'C'] as CategoryCode[]).map((code) => {
                  const isActive = selectedCategory === code;
                  return (
                    <button
                      key={code}
                      type="button"
                      onClick={() => handleCategoryPick(code)}
                      aria-pressed={isActive}
                      className={`w-14 h-14 rounded-full text-lg font-bold flex items-center justify-center transition-all focus-visible:outline-2 focus-visible:outline-blue-600 ${
                        isActive
                          ? 'bg-gradient-to-b from-amber-400 to-orange-500 text-white shadow-md scale-110 ring-4 ring-amber-100'
                          : 'bg-gradient-to-b from-sky-400 to-blue-600 text-white opacity-85 hover:opacity-100'
                      }`}
                    >
                      {code}
                    </button>
                  );
                })}
              </div>

              {/* Campus Selector */}
              <div className="mt-5 w-full max-w-xs">
                <label
                  htmlFor="campus-select"
                  className="block text-center text-sm font-semibold text-slate-800 mb-2"
                >
                  Choose campus
                </label>
                <div className="relative">
                  <select
                    id="campus-select"
                    value={selectedCampus}
                    onChange={(e) => setSelectedCampus(e.target.value)}
                    className="w-full min-h-[44px] appearance-none rounded-xl border border-slate-200 bg-slate-50 px-4 pr-10 text-sm font-medium text-slate-800 focus:border-blue-600 focus:bg-white focus:outline-none"
                  >
                    {categoryInfo.campuses.map((campus) => (
                      <option key={campus} value={campus}>
                        {campus}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="w-4 h-4 text-slate-500 pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2" />
                </div>
              </div>

              {errorMessage && (
                <div className="mt-4 w-full max-w-xs rounded-2xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-medium text-rose-700 text-center">
                  {errorMessage}
                </div>
              )}

              {/* Amber "Check" Action Button */}
              <div className="mt-5 w-full max-w-xs flex flex-col gap-2.5">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => onConfirm(selectedCategory, selectedCampus, selectedRole)}
                  className="w-full min-h-[48px] rounded-full bg-gradient-to-r from-amber-400 to-orange-500 hover:from-amber-500 hover:to-orange-600 disabled:opacity-60 text-white text-sm font-bold shadow-md transition-all active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-amber-500"
                >
                  {busy
                    ? 'Connecting...'
                    : mode === 'auth'
                      ? `Check · ${activePortal.label} Sign In`
                      : 'Check · Apply Campus'}
                </button>

                {onCancel && (
                  <button
                    type="button"
                    onClick={onCancel}
                    className="w-full min-h-[44px] rounded-full text-xs font-semibold text-slate-600 hover:bg-slate-100 transition-colors"
                  >
                    Cancel
                  </button>
                )}

                <div className="lg:hidden flex justify-center pt-1">
                  <PWAInstallButton />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
