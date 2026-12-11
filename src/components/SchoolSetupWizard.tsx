import React, { useState } from 'react';
import {
  BookOpenCheck,
  Building2,
  CheckCircle2,
  Globe2,
  GraduationCap,
  X,
} from 'lucide-react';
import { CURRICULUM_CONFIGS } from '../lib/curriculum';
import { SchoolProfile, SchoolType } from '../types/school';

interface SchoolSetupWizardProps {
  mode: 'create' | 'edit';
  initialSchool?: SchoolProfile | null;
  defaultCampus: string;
  onSave: (input: {
    name: string;
    schoolType: SchoolType;
    curriculumStandard: string;
    campusName: string;
    termLabel: string;
  }) => Promise<void>;
  onCancel?: () => void;
}

export const SchoolSetupWizard: React.FC<SchoolSetupWizardProps> = ({
  mode,
  initialSchool,
  defaultCampus,
  onSave,
  onCancel,
}) => {
  const [schoolType, setSchoolType] = useState<SchoolType>(
    initialSchool?.schoolType || 'cbc_private'
  );
  const initialConfig = CURRICULUM_CONFIGS[schoolType];

  const [name, setName] = useState(initialSchool?.name || '');
  const [curriculumStandard, setCurriculumStandard] = useState(
    initialSchool?.curriculumStandard || initialConfig.defaultStandard
  );
  const [campusName, setCampusName] = useState(initialSchool?.campusName || defaultCampus);
  const [termLabel, setTermLabel] = useState(
    initialSchool?.termLabel || initialConfig.defaultTerm
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const activeConfig = CURRICULUM_CONFIGS[schoolType];

  const handleSelectType = (nextType: SchoolType) => {
    setSchoolType(nextType);
    const nextCfg = CURRICULUM_CONFIGS[nextType];
    setCurriculumStandard(nextCfg.defaultStandard);
    setTermLabel(nextCfg.defaultTerm);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await onSave({
        name,
        schoolType,
        curriculumStandard,
        campusName,
        termLabel,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save school setup.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className={
        mode === 'edit'
          ? 'fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4'
          : 'min-h-screen bg-[#F6F8FC] flex items-center justify-center p-4 sm:p-6'
      }
      role={mode === 'edit' ? 'dialog' : undefined}
      aria-modal={mode === 'edit' ? true : undefined}
    >
      <div className="w-full max-w-2xl rounded-3xl bg-white border border-slate-200 shadow-2xl overflow-hidden max-h-[92vh] overflow-y-auto">
        <div className="bg-gradient-to-br from-slate-950 via-blue-900 to-blue-700 text-white p-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
              <Building2 className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs font-medium text-blue-200">
                {mode === 'create' ? 'Step 1 · Institution Setup' : 'School Configuration'}
              </p>
              <h1 className="font-display text-xl font-bold tracking-tight">
                {mode === 'create' ? 'Create Your School' : 'Edit School & Curriculum'}
              </h1>
            </div>
          </div>

          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="min-h-[40px] min-w-[40px] rounded-xl text-blue-100 hover:bg-white/10 flex items-center justify-center"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* School Name */}
          <div>
            <label htmlFor="school-name" className="block text-xs font-semibold text-slate-700 mb-1.5">
              School Name
            </label>
            <input
              id="school-name"
              type="text"
              required
              maxLength={100}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={
                schoolType === 'international'
                  ? 'e.g., Brookside International School'
                  : 'e.g., Acacia Ridge Junior & Primary School'
              }
              className="w-full min-h-[46px] rounded-xl border border-slate-200 px-4 text-sm font-medium focus:border-blue-600 focus:outline-none"
            />
          </div>

          {/* School Type Selector: Kenya CBC Private vs International Standard */}
          <div>
            <p className="text-xs font-semibold text-slate-700 mb-2">
              Choose School Type &amp; Curriculum Standard
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => handleSelectType('cbc_private')}
                className={`p-4 rounded-2xl border text-left transition-all flex flex-col justify-between gap-2 ${
                  schoolType === 'cbc_private'
                    ? 'border-blue-700 bg-blue-50/80 ring-2 ring-blue-100'
                    : 'border-slate-200 hover:border-slate-300 bg-white'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                    <BookOpenCheck className="w-5 h-5" />
                  </div>
                  {schoolType === 'cbc_private' && (
                    <CheckCircle2 className="w-5 h-5 text-blue-700 shrink-0" />
                  )}
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-900">
                    Private / Normal School (Kenya CBC)
                  </p>
                  <p className="mt-1 text-xs text-slate-600 leading-snug">
                    Kenya Ministry of Education CBC (PP1–Grade 12), Learning Areas, NEMIS IDs &amp; EE / ME / AE / BE rubrics.
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleSelectType('international')}
                className={`p-4 rounded-2xl border text-left transition-all flex flex-col justify-between gap-2 ${
                  schoolType === 'international'
                    ? 'border-blue-700 bg-blue-50/80 ring-2 ring-blue-100'
                    : 'border-slate-200 hover:border-slate-300 bg-white'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="w-9 h-9 rounded-xl bg-blue-700 text-white flex items-center justify-center shrink-0">
                    <Globe2 className="w-5 h-5" />
                  </div>
                  {schoolType === 'international' && (
                    <CheckCircle2 className="w-5 h-5 text-blue-700 shrink-0" />
                  )}
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-900">
                    International School Standard
                  </p>
                  <p className="mt-1 text-xs text-slate-600 leading-snug">
                    Cambridge IGCSE / A-Level &amp; IB Continuum (Years 1–13), Key Stages &amp; A*–C / IB 1–7 grading.
                  </p>
                </div>
              </button>
            </div>
          </div>

          {/* Standard & Term Details */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="curriculum-std" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Curriculum Framework
              </label>
              <select
                id="curriculum-std"
                value={curriculumStandard}
                onChange={(e) => setCurriculumStandard(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm font-medium focus:border-blue-600 focus:bg-white focus:outline-none"
              >
                {activeConfig.standards.map((std) => (
                  <option key={std} value={std}>
                    {std}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="term-label" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Current Academic Term
              </label>
              <input
                id="term-label"
                type="text"
                required
                maxLength={40}
                value={termLabel}
                onChange={(e) => setTermLabel(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-slate-200 px-3.5 text-sm font-medium focus:border-blue-600 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="school-campus" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Main Campus / Branch Name
            </label>
            <input
              id="school-campus"
              type="text"
              required
              maxLength={60}
              value={campusName}
              onChange={(e) => setCampusName(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-slate-200 px-3.5 text-sm font-medium focus:border-blue-600 focus:outline-none"
            />
          </div>

          {/* Standard Preview Note */}
          <div className="rounded-2xl bg-slate-50 border border-slate-200 p-3.5 flex items-start gap-3">
            <GraduationCap className="w-5 h-5 text-blue-700 shrink-0 mt-0.5" />
            <div className="text-xs text-slate-600 leading-relaxed">
              <p className="font-semibold text-slate-900">{activeConfig.shortBadge}</p>
              <p className="mt-0.5">{activeConfig.rubricLegend}</p>
            </div>
          </div>

          {error && <p className="text-xs font-semibold text-rose-600">{error}</p>}

          <div className="flex items-center justify-end gap-3 pt-1">
            {onCancel && (
              <button
                type="button"
                onClick={onCancel}
                className="min-h-[44px] px-4 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100"
              >
                Cancel
              </button>
            )}
            <button
              type="submit"
              disabled={busy}
              className="w-full sm:w-auto min-h-[48px] px-6 rounded-2xl bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-sm font-bold shadow-sm"
            >
              {busy
                ? 'Saving School...'
                : mode === 'create'
                  ? 'Create School Workspace'
                  : 'Save School Settings'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
