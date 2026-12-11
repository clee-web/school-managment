import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Loader2,
  MessageCircle,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { getCurriculumConfig } from '../lib/curriculum';
import { analyzeStudentInsights, StudentInsight } from '../lib/studentInsights';
import { formatKES } from '../lib/validation';
import {
  AttendanceRecord,
  FeeItem,
  SchoolItem,
  SchoolProfile,
  Student,
} from '../types/school';
import { ParentAlertModal } from './ParentAlertModal';

interface InsightsCopilotViewProps {
  school: SchoolProfile | null;
  students: Student[];
  attendance: AttendanceRecord[];
  fees: FeeItem[];
  schoolItems: SchoolItem[];
}

interface CopilotResponse {
  title: string;
  summary: string;
  objectives: string[];
  activities: string[];
  assessmentOrNextSteps: string[];
  parentMessage: string;
}

export const InsightsCopilotView: React.FC<InsightsCopilotViewProps> = ({
  school,
  students,
  attendance,
  fees,
  schoolItems,
}) => {
  const curriculum = getCurriculumConfig(school?.schoolType);
  const insights = useMemo(
    () => analyzeStudentInsights(students, attendance, fees, schoolItems),
    [students, attendance, fees, schoolItems]
  );

  const highRiskCount = insights.filter((i) => i.riskLevel === 'high').length;
  const watchCount = insights.filter((i) => i.riskLevel === 'watch').length;
  const onTrackCount = insights.filter((i) => i.riskLevel === 'on_track').length;

  const [subject, setSubject] = useState(curriculum.subjects[0] || 'Mathematics');
  const [className, setClassName] = useState(curriculum.defaultClass);
  const [topic, setTopic] = useState(
    school?.schoolType === 'international'
      ? 'Quadratic Equations & Problem Solving'
      : 'Integrated Science: Mixtures & Separation Techniques'
  );
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copilotResult, setCopilotResult] = useState<CopilotResponse | null>(null);
  const [activeStudentAlert, setActiveStudentAlert] = useState<{
    student: Student;
    title: string;
    message: string;
  } | null>(null);

  const runLessonCopilot = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);
    try {
      const resp = await fetch('/api/copilot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'lesson_plan',
          schoolType: school?.schoolType || 'cbc_private',
          curriculumStandard: school?.curriculumStandard || curriculum.defaultStandard,
          className,
          subject,
          topic,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.error || 'Failed to generate curriculum plan.');
      }
      setCopilotResult(data as CopilotResponse);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to reach Curriculum Copilot.');
    } finally {
      setLoading(false);
    }
  };

  const runInterventionCopilot = async (insight: StudentInsight) => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const resp = await fetch('/api/copilot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'intervention_plan',
          schoolType: school?.schoolType || 'cbc_private',
          curriculumStandard: school?.curriculumStandard || curriculum.defaultStandard,
          className: insight.student.className,
          studentName: insight.student.name,
          guardianName: insight.student.guardianName || 'Parent',
          attendanceRate: insight.attendanceRate,
          absences: insight.absences,
          lates: insight.lates,
          reasons: insight.reasons,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.error || 'Failed to draft intervention plan.');
      }
      setCopilotResult(data as CopilotResponse);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to draft intervention plan.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 pb-20 lg:pb-8">
      {/* Header Summary Banner */}
      <section className="rounded-3xl bg-gradient-to-br from-slate-950 via-blue-900 to-blue-700 text-white p-5 sm:p-7 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
              <TrendingUp className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs font-medium text-blue-200">
                {school?.curriculumStandard || curriculum.defaultStandard}
              </p>
              <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight">
                Early-Warning Insights &amp; Curriculum Copilot
              </h1>
            </div>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-3 gap-4 pt-5 border-t border-white/15">
          <div>
            <p className="text-xs text-blue-200">Priority Intervention</p>
            <p className="mt-0.5 text-xl sm:text-2xl font-bold font-mono tabular-nums text-rose-300">
              {highRiskCount}
            </p>
          </div>
          <div>
            <p className="text-xs text-blue-200">Early Watch</p>
            <p className="mt-0.5 text-xl sm:text-2xl font-bold font-mono tabular-nums text-amber-300">
              {watchCount}
            </p>
          </div>
          <div>
            <p className="text-xs text-blue-200">On Track</p>
            <p className="mt-0.5 text-xl sm:text-2xl font-bold font-mono tabular-nums text-emerald-300">
              {onTrackCount}
            </p>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Early-Warning Student Risk List */}
        <section className="lg:col-span-6 surface-card rounded-3xl p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">Early-Warning Student Insights</h2>
              <p className="text-xs text-slate-500">
                Flags attendance drops, frequent lates, overdue KSh fees, and rubric alerts
              </p>
            </div>
          </div>

          {insights.length === 0 ? (
            <p className="text-sm text-slate-500 py-8 text-center">
              Enroll students to activate early-warning attendance and academic monitoring.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {insights.map((item) => (
                <div key={item.student.id} className="py-3.5 space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-semibold text-slate-900 truncate">
                          {item.student.name}
                        </p>
                        <span
                          className={`inline-flex items-center gap-1 text-xs font-bold shrink-0 ${
                            item.riskLevel === 'high'
                              ? 'text-rose-600'
                              : item.riskLevel === 'watch'
                                ? 'text-amber-600'
                                : 'text-emerald-700'
                          }`}
                        >
                          {item.riskLevel === 'high' ? (
                            <>
                              <AlertTriangle className="w-3.5 h-3.5" />
                              <span>Priority</span>
                            </>
                          ) : item.riskLevel === 'watch' ? (
                            <>
                              <AlertTriangle className="w-3.5 h-3.5" />
                              <span>Watch</span>
                            </>
                          ) : (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>On Track</span>
                            </>
                          )}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 tabular-nums">
                        {item.student.className} · Attendance {item.attendanceRate}% · Due{' '}
                        {formatKES(item.dueBalance, 0)}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        disabled={loading}
                        onClick={() => runInterventionCopilot(item)}
                        className="min-h-[38px] px-3 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 disabled:opacity-50 text-blue-800 text-xs font-semibold flex items-center gap-1 whitespace-nowrap"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>AI Plan</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setActiveStudentAlert({
                            student: item.student,
                            title: 'Parent Check-In Outreach',
                            message: `Hello ${item.student.guardianName || 'Parent'}, quick check-in regarding ${item.student.name} (${item.student.className}): ${
                              item.reasons[0] || `Attendance is ${item.attendanceRate}%`
                            }. Let us partner to support them this term. — ${school?.name || 'EduPulse School'}`,
                          })
                        }
                        className="min-h-[38px] px-2.5 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-semibold flex items-center gap-1 whitespace-nowrap"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>Alert</span>
                      </button>
                    </div>
                  </div>

                  {item.reasons.length > 0 && (
                    <p className="text-xs text-slate-600 pl-0.5">
                      {item.reasons.join(' · ')}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Right: Curriculum Copilot Form + Output */}
        <section className="lg:col-span-6 surface-card rounded-3xl p-5 sm:p-6 space-y-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                {school?.schoolType === 'international'
                  ? 'Cambridge / IB Lesson & Revision Copilot'
                  : 'Kenya CBC Strand Lesson Copilot'}
              </h2>
              <p className="text-xs text-slate-500">
                Draft aligned lesson plans, classroom activities, and rubrics in seconds
              </p>
            </div>
          </div>

          <form onSubmit={runLessonCopilot} className="space-y-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="copilot-subject" className="block text-xs font-semibold text-slate-700 mb-1">
                  {school?.schoolType === 'international' ? 'Subject' : 'CBC Learning Area'}
                </label>
                <select
                  id="copilot-subject"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium focus:border-blue-600 focus:outline-none"
                >
                  {curriculum.subjects.map((subj) => (
                    <option key={subj} value={subj}>
                      {subj}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="copilot-class" className="block text-xs font-semibold text-slate-700 mb-1">
                  Class / Year Group
                </label>
                <input
                  id="copilot-class"
                  type="text"
                  maxLength={60}
                  value={className}
                  onChange={(e) => setClassName(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 px-3.5 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="copilot-topic" className="block text-xs font-semibold text-slate-700 mb-1">
                {school?.schoolType === 'international'
                  ? 'Syllabus Unit or Revision Topic'
                  : 'CBC Strand & Sub-Strand'}
              </label>
              <input
                id="copilot-topic"
                type="text"
                required
                maxLength={180}
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="e.g., Fractions & Decimals in Daily Life"
                className="w-full min-h-[44px] rounded-xl border border-slate-200 px-3.5 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[46px] rounded-2xl bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-sm font-bold flex items-center justify-center gap-2 transition-colors"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              {loading ? 'Generating Plan...' : 'Generate Curriculum Plan'}
            </button>
          </form>

          {errorMsg && (
            <div
              role="alert"
              className="rounded-2xl bg-rose-50 border border-rose-200 px-4 py-3 text-xs font-semibold text-rose-700"
            >
              {errorMsg}
            </div>
          )}

          {copilotResult && (
            <div className="pt-4 border-t border-slate-100 space-y-4">
              <div>
                <h3 className="text-base font-bold text-slate-900">{copilotResult.title}</h3>
                <p className="mt-1 text-sm text-slate-600 leading-relaxed">{copilotResult.summary}</p>
              </div>

              <div>
                <h4 className="text-xs font-bold text-slate-800 mb-1.5">
                  {school?.schoolType === 'international'
                    ? 'Learning Objectives'
                    : 'Specific Learning Outcomes & Core Competencies'}
                </h4>
                <ul className="list-disc pl-5 space-y-1 text-xs sm:text-sm text-slate-700">
                  {copilotResult.objectives.map((obj, idx) => (
                    <li key={idx}>{obj}</li>
                  ))}
                </ul>
              </div>

              <div>
                <h4 className="text-xs font-bold text-slate-800 mb-1.5">Classroom Activities</h4>
                <ul className="list-disc pl-5 space-y-1 text-xs sm:text-sm text-slate-700">
                  {copilotResult.activities.map((act, idx) => (
                    <li key={idx}>{act}</li>
                  ))}
                </ul>
              </div>

              <div>
                <h4 className="text-xs font-bold text-slate-800 mb-1.5">
                  {school?.schoolType === 'international'
                    ? 'Assessment & Revision Tasks'
                    : 'CBC Rubric & Next Steps'}
                </h4>
                <ul className="list-disc pl-5 space-y-1 text-xs sm:text-sm text-slate-700">
                  {copilotResult.assessmentOrNextSteps.map((step, idx) => (
                    <li key={idx}>{step}</li>
                  ))}
                </ul>
              </div>

              {copilotResult.parentMessage && (
                <div className="rounded-2xl bg-slate-50 border border-slate-200 p-3.5 space-y-2">
                  <p className="text-xs font-bold text-slate-800">Parent WhatsApp / SMS Note</p>
                  <p className="text-xs text-slate-600 leading-relaxed">{copilotResult.parentMessage}</p>
                  {students[0] && (
                    <button
                      type="button"
                      onClick={() =>
                        setActiveStudentAlert({
                          student: students[0],
                          title: 'Send Curriculum Update to Parent',
                          message: copilotResult.parentMessage,
                        })
                      }
                      className="min-h-[38px] px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1.5"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      Send via WhatsApp / SMS
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </section>
      </div>

      {activeStudentAlert && (
        <ParentAlertModal
          student={activeStudentAlert.student}
          schoolName={school?.name}
          initialTitle={activeStudentAlert.title}
          initialMessage={activeStudentAlert.message}
          onClose={() => setActiveStudentAlert(null)}
        />
      )}
    </div>
  );
};
