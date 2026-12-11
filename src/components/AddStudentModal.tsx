import React, { useState } from 'react';
import { X } from 'lucide-react';
import { getCurriculumConfig } from '../lib/curriculum';
import { CategoryCode, SchoolType } from '../types/school';

interface AddStudentModalProps {
  activeCategory: CategoryCode;
  activeCampus: string;
  schoolType?: SchoolType;
  onClose: () => void;
  onCreate: (input: {
    name: string;
    rollNo: string;
    className: string;
    category: CategoryCode;
    campus: string;
    guardianName: string;
    avatarColor: string;
  }) => Promise<void>;
}

const AVATAR_COLORS = [
  'bg-blue-600',
  'bg-emerald-600',
  'bg-amber-600',
  'bg-indigo-600',
  'bg-rose-600',
  'bg-teal-600',
];

export const AddStudentModal: React.FC<AddStudentModalProps> = ({
  activeCategory,
  activeCampus,
  schoolType = 'cbc_private',
  onClose,
  onCreate,
}) => {
  const config = getCurriculumConfig(schoolType);
  const [name, setName] = useState('');
  const [rollNo, setRollNo] = useState('');
  const [className, setClassName] = useState(config.defaultClass);
  const [guardianName, setGuardianName] = useState('');
  const [avatarColor, setAvatarColor] = useState(AVATAR_COLORS[0]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await onCreate({
        name,
        rollNo,
        className,
        category: activeCategory,
        campus: activeCampus,
        guardianName,
        avatarColor,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add student.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-xl border border-slate-200 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">Enroll New Student</h2>
            <p className="text-xs text-slate-500">
              {config.shortBadge} · {activeCampus}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] rounded-xl text-slate-400 hover:bg-slate-100 flex items-center justify-center"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label htmlFor="student-name" className="block text-xs font-semibold text-slate-700 mb-1">
              Full Name
            </label>
            <input
              id="student-name"
              type="text"
              required
              maxLength={80}
              placeholder={
                schoolType === 'international' ? 'e.g., Liam Patel' : 'e.g., Amani Ochieng'
              }
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-slate-200 px-3.5 text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="student-roll" className="block text-xs font-semibold text-slate-700 mb-1">
                {config.rollLabel}
              </label>
              <input
                id="student-roll"
                type="text"
                required
                maxLength={20}
                placeholder={schoolType === 'international' ? 'INT-201' : 'NEM-101'}
                value={rollNo}
                onChange={(e) => setRollNo(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-slate-200 px-3.5 text-sm font-mono focus:border-blue-600 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="student-class" className="block text-xs font-semibold text-slate-700 mb-1">
                {schoolType === 'international' ? 'Year / Form' : 'Grade / Class'}
              </label>
              <input
                id="student-class"
                type="text"
                required
                maxLength={30}
                value={className}
                onChange={(e) => setClassName(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-slate-200 px-3.5 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {config.classSuggestions.map((cls) => (
              <button
                key={cls}
                type="button"
                onClick={() => setClassName(cls)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors ${
                  className === cls
                    ? 'bg-blue-700 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {cls}
              </button>
            ))}
          </div>

          <div>
            <label htmlFor="student-guardian" className="block text-xs font-semibold text-slate-700 mb-1">
              Guardian Name (Optional)
            </label>
            <input
              id="student-guardian"
              type="text"
              maxLength={80}
              placeholder="Parent or guardian name"
              value={guardianName}
              onChange={(e) => setGuardianName(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-slate-200 px-3.5 text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div>
            <p className="text-xs font-semibold text-slate-700 mb-2">Badge Color</p>
            <div className="flex items-center gap-2.5">
              {AVATAR_COLORS.map((color) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => setAvatarColor(color)}
                  className={`w-9 h-9 rounded-full ${color} ${
                    avatarColor === color ? 'ring-2 ring-offset-2 ring-slate-900' : ''
                  }`}
                  aria-label={`Select ${color}`}
                />
              ))}
            </div>
          </div>

          {error && <p className="text-xs font-medium text-rose-600">{error}</p>}

          <button
            type="submit"
            disabled={busy}
            className="w-full min-h-[48px] rounded-2xl bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-sm font-bold"
          >
            {busy ? 'Enrolling...' : 'Enroll Student'}
          </button>
        </form>
      </div>
    </div>
  );
};
