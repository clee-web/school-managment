import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  CreditCard,
  Download,
  MessageCircle,
  Plus,
  Receipt,
  Wallet,
  X,
} from 'lucide-react';
import { formatKES } from '../lib/validation';
import { FeeItem, Student } from '../types/school';
import { ParentAlertModal } from './ParentAlertModal';

interface FeeManagementViewProps {
  students: Student[];
  fees: FeeItem[];
  schoolName?: string;
  onCreateFee: (
    student: Student,
    input: { title: string; amount: number; dueDate: string }
  ) => Promise<void>;
  onMarkPaid: (feeId: string, method: string) => Promise<void>;
  onPayAllForStudent: (fees: FeeItem[], method: string) => Promise<number>;
  onOpenAddStudent: () => void;
  readOnly?: boolean;
}

export const FeeManagementView: React.FC<FeeManagementViewProps> = ({
  students,
  fees,
  schoolName,
  onCreateFee,
  onMarkPaid,
  onPayAllForStudent,
  onOpenAddStudent,
  readOnly = false,
}) => {
  const [selectedStudentId, setSelectedStudentId] = useState<string>('');
  const [showAddFee, setShowAddFee] = useState(false);
  const [showPaySheet, setShowPaySheet] = useState(false);
  const [showFeeReminder, setShowFeeReminder] = useState(false);
  const [receiptFee, setReceiptFee] = useState<FeeItem | null>(null);
  const [feeTitle, setFeeTitle] = useState('');
  const [feeAmount, setFeeAmount] = useState('');
  const [feeDueDate, setFeeDueDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [paymentMethod, setPaymentMethod] = useState('M-Pesa');
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (students.length > 0 && !students.some((s) => s.id === selectedStudentId)) {
      setSelectedStudentId(students[0].id);
    }
  }, [students, selectedStudentId]);

  const selectedStudent = useMemo(
    () => students.find((s) => s.id === selectedStudentId) || null,
    [students, selectedStudentId]
  );

  const studentFees = useMemo(
    () => fees.filter((f) => f.studentId === selectedStudentId),
    [fees, selectedStudentId]
  );

  const totalDue = useMemo(
    () => studentFees.filter((f) => f.status === 'due').reduce((sum, f) => sum + f.amount, 0),
    [studentFees]
  );

  const totalPaid = useMemo(
    () => studentFees.filter((f) => f.status === 'paid').reduce((sum, f) => sum + f.amount, 0),
    [studentFees]
  );

  const campusTotalDue = useMemo(
    () => fees.filter((f) => f.status === 'due').reduce((sum, f) => sum + f.amount, 0),
    [fees]
  );

  const handleAddFee = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent) return;
    setFormError(null);
    setBusy(true);
    try {
      await onCreateFee(selectedStudent, {
        title: feeTitle,
        amount: Number(feeAmount),
        dueDate: feeDueDate,
      });
      setFeeTitle('');
      setFeeAmount('');
      setShowAddFee(false);
      setNotice(`Added fee item for ${selectedStudent.name}.`);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to add fee item.');
    } finally {
      setBusy(false);
    }
  };

  const handlePayAll = async () => {
    if (!selectedStudent) return;
    setBusy(true);
    setNotice(null);
    try {
      const count = await onPayAllForStudent(studentFees, paymentMethod);
      setShowPaySheet(false);
      setNotice(
        count > 0
          ? `Recorded payment of ${formatKES(totalDue)} via ${paymentMethod} for ${selectedStudent.name}.`
          : 'No outstanding dues for this student.'
      );
    } finally {
      setBusy(false);
    }
  };

  const handlePaySingle = async (fee: FeeItem) => {
    setBusy(true);
    setNotice(null);
    try {
      await onMarkPaid(fee.id, paymentMethod);
      setNotice(`Marked ${fee.title} (${formatKES(fee.amount)}) as Paid.`);
    } finally {
      setBusy(false);
    }
  };

  if (students.length === 0) {
    return (
      <section className="bg-white rounded-3xl border border-slate-200 p-8 text-center">
        <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto">
          <Wallet className="w-6 h-6" />
        </div>
        <h2 className="mt-4 text-base font-bold text-slate-900">No student billing profiles yet</h2>
        <p className="mt-1 text-sm text-slate-500">Enroll a student first to assign tuition and fee invoices.</p>
        <button
          type="button"
          onClick={onOpenAddStudent}
          className="mt-5 min-h-[44px] px-5 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold inline-flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          Add Student
        </button>
      </section>
    );
  }

  return (
    <div className="space-y-5 pb-20 lg:pb-8">
      {/* Student Selector Strip */}
      <section className="bg-white rounded-3xl border border-slate-200 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex-1 min-w-0">
          <label htmlFor="fee-student-select" className="block text-xs font-semibold text-slate-500 mb-1.5">
            Select Student Account
          </label>
          <select
            id="fee-student-select"
            value={selectedStudentId}
            onChange={(e) => setSelectedStudentId(e.target.value)}
            className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm font-semibold text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
          >
            {students.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} · {s.className} (Roll {s.rollNo})
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
          <div>
            <p className="text-xs text-slate-500">All Students Due</p>
            <p className="text-base font-bold font-mono tabular-nums text-slate-900">
              {formatKES(campusTotalDue)}
            </p>
          </div>
          {!readOnly && (
            <button
              type="button"
              onClick={() => setShowAddFee(true)}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              Add Fee
            </button>
          )}
        </div>
      </section>

      {notice && (
        <div
          role="status"
          className="rounded-2xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-xs sm:text-sm font-semibold text-emerald-800 flex items-center gap-2"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
          <span>{notice}</span>
        </div>
      )}

      {/* Main Split: Dark Navy Total Due Card + Fee Structure Breakdown (from Screenshot_2026-12-11_121400_5acf05ef.png) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Deep Navy Summary Card */}
        {selectedStudent && (
          <section className="lg:col-span-5 rounded-3xl bg-gradient-to-br from-slate-900 via-blue-950 to-blue-900 text-white p-6 shadow-sm">
            <div className="flex items-center gap-3.5">
              <div
                className={`w-12 h-12 rounded-2xl ${selectedStudent.avatarColor || 'bg-blue-600'} flex items-center justify-center text-sm font-bold shrink-0`}
              >
                {selectedStudent.name
                  .split(' ')
                  .map((n) => n[0])
                  .join('')
                  .slice(0, 2)
                  .toUpperCase()}
              </div>
              <div className="min-w-0">
                <h2 className="text-base font-bold truncate">{selectedStudent.name}</h2>
                <p className="text-xs text-blue-200 tabular-nums">
                  {selectedStudent.className} · Roll No. {selectedStudent.rollNo}
                </p>
              </div>
            </div>

            <div className="mt-6 rounded-2xl bg-white/10 border border-white/10 p-5 text-center">
              <p className="text-xs font-medium text-blue-200">Total Due</p>
              <p className="mt-1 font-display text-3xl sm:text-4xl font-extrabold font-mono tabular-nums tracking-tight">
                {formatKES(totalDue)}
              </p>
              <p className="mt-2 text-xs text-blue-200 tabular-nums">
                Paid to date: <span className="font-mono font-semibold text-white">{formatKES(totalPaid)}</span>
              </p>
              {totalPaid + totalDue > 0 && (
                <div className="mt-4 text-left">
                  <div className="flex items-center justify-between text-[11px] text-blue-200 mb-1.5 tabular-nums">
                    <span>Clearance Progress</span>
                    <span className="font-mono font-semibold text-white">
                      {Math.round((totalPaid / (totalPaid + totalDue)) * 100)}%
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-white/15 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-emerald-400 transition-all"
                      style={{ width: `${Math.round((totalPaid / (totalPaid + totalDue)) * 100)}%` }}
                    />
                  </div>
                </div>
              )}
            </div>

            {!readOnly && (
              <div className="mt-5 space-y-2.5">
                <button
                  type="button"
                  disabled={totalDue <= 0 || busy}
                  onClick={() => setShowPaySheet(true)}
                  className="w-full min-h-[48px] rounded-2xl bg-blue-600 hover:bg-blue-500 disabled:bg-white/10 disabled:text-blue-200 text-white text-sm font-bold flex items-center justify-center gap-2 transition-colors"
                >
                  <CreditCard className="w-4 h-4" />
                  {totalDue > 0 ? `Pay Now · ${formatKES(totalDue)}` : 'All Dues Settled'}
                </button>
                {totalDue > 0 && (
                  <button
                    type="button"
                    onClick={() => setShowFeeReminder(true)}
                    className="w-full min-h-[44px] rounded-2xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
                  >
                    <MessageCircle className="w-4 h-4" />
                    Send WhatsApp / SMS Balance Reminder
                  </button>
                )}
              </div>
            )}
          </section>
        )}

        {/* Fee Structure List */}
        <section className="lg:col-span-7 surface-card rounded-3xl p-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-slate-900">Fee Structure</h2>
            <span className="text-xs text-slate-500 tabular-nums">
              {studentFees.length} item{studentFees.length === 1 ? '' : 's'}
            </span>
          </div>

          {studentFees.length === 0 ? (
            <div className="py-10 text-center">
              <Receipt className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="mt-3 text-sm font-medium text-slate-600">
                No fee items assigned to {selectedStudent?.name} yet.
              </p>
              {!readOnly && (
                <button
                  type="button"
                  onClick={() => setShowAddFee(true)}
                  className="mt-4 min-h-[44px] px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold"
                >
                  Assign First Fee
                </button>
              )}
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {studentFees.map((fee) => (
                <div key={fee.id} className="py-3.5 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 truncate">{fee.title}</p>
                    <p className="text-xs text-slate-500 tabular-nums">
                      {fee.status === 'paid'
                        ? `Paid ${fee.paidAt}${fee.paymentMethod ? ` · ${fee.paymentMethod}` : ''}`
                        : `Due ${fee.dueDate}`}
                    </p>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <div className="text-right">
                      <p className="text-sm font-bold font-mono tabular-nums text-slate-900">
                        {formatKES(fee.amount)}
                      </p>
                      <div
                        className={`mt-0.5 inline-flex items-center gap-1 text-xs font-semibold ${
                          fee.status === 'paid' ? 'text-emerald-700' : 'text-rose-600'
                        }`}
                      >
                        {fee.status === 'paid' ? (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Paid</span>
                          </>
                        ) : (
                          <>
                            <Clock className="w-3.5 h-3.5" />
                            <span>Due</span>
                          </>
                        )}
                      </div>
                    </div>

                    {fee.status === 'due' ? (
                      !readOnly ? (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handlePaySingle(fee)}
                          className="min-h-[40px] px-3 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-semibold whitespace-nowrap"
                        >
                          Mark Paid
                        </button>
                      ) : null
                    ) : (
                      <button
                        type="button"
                        onClick={() => setReceiptFee(fee)}
                        className="min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center gap-1 whitespace-nowrap"
                      >
                        <Receipt className="w-3.5 h-3.5 text-slate-500" />
                        Receipt
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Add Fee Modal */}
      {showAddFee && selectedStudent && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-xl border border-slate-200">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-base font-bold text-slate-900">Add Fee Invoice</h3>
                <p className="text-xs text-slate-500">For {selectedStudent.name}</p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddFee(false)}
                className="min-h-[40px] min-w-[40px] rounded-xl text-slate-400 hover:bg-slate-100 flex items-center justify-center"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddFee} className="space-y-4">
              <div>
                <label htmlFor="fee-title" className="block text-xs font-semibold text-slate-700 mb-1">
                  Fee Title
                </label>
                <input
                  id="fee-title"
                  type="text"
                  required
                  maxLength={80}
                  placeholder="e.g., Tuition Fee, Transport Fee, Lab Fee"
                  value={feeTitle}
                  onChange={(e) => setFeeTitle(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 px-3.5 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="fee-amount" className="block text-xs font-semibold text-slate-700 mb-1">
                    Amount (KSh)
                  </label>
                  <input
                    id="fee-amount"
                    type="number"
                    required
                    min="1"
                    max="10000000"
                    step="0.01"
                    placeholder="2500.00"
                    value={feeAmount}
                    onChange={(e) => setFeeAmount(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl border border-slate-200 px-3.5 text-sm font-mono focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="fee-due" className="block text-xs font-semibold text-slate-700 mb-1">
                    Due Date
                  </label>
                  <input
                    id="fee-due"
                    type="date"
                    required
                    value={feeDueDate}
                    onChange={(e) => setFeeDueDate(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl border border-slate-200 px-3 text-sm font-mono focus:border-blue-600 focus:outline-none"
                  />
                </div>
              </div>

              {formError && <p className="text-xs font-medium text-rose-600">{formError}</p>}

              <button
                type="submit"
                disabled={busy}
                className="w-full min-h-[48px] rounded-2xl bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-sm font-bold"
              >
                {busy ? 'Saving...' : 'Create Fee Item'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Payment Confirmation Bottom Sheet */}
      {showPaySheet && selectedStudent && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-xl border border-slate-200">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-base font-bold text-slate-900">Settle Outstanding Dues</h3>
                <p className="text-xs text-slate-500">
                  {selectedStudent.name} · {formatKES(totalDue)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowPaySheet(false)}
                className="min-h-[40px] min-w-[40px] rounded-xl text-slate-400 hover:bg-slate-100 flex items-center justify-center"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold text-slate-700">Payment Method</p>
              {['M-Pesa', 'Bank Card', 'Cash Counter', 'Bank Transfer'].map((method) => (
                <button
                  key={method}
                  type="button"
                  onClick={() => setPaymentMethod(method)}
                  className={`w-full min-h-[44px] px-4 rounded-xl border text-left text-sm font-semibold flex items-center justify-between transition-colors ${
                    paymentMethod === method
                      ? 'border-blue-700 bg-blue-50 text-blue-800'
                      : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <span>{method}</span>
                  {paymentMethod === method && <CheckCircle2 className="w-4 h-4 text-blue-700" />}
                </button>
              ))}
            </div>

            <button
              type="button"
              disabled={busy}
              onClick={handlePayAll}
              className="mt-5 w-full min-h-[48px] rounded-2xl bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-sm font-bold"
            >
              {busy ? 'Processing Payment...' : `Confirm Payment · ${formatKES(totalDue)}`}
            </button>
          </div>
        </div>
      )}

      {/* Official Payment Receipt Modal */}
      {receiptFee && selectedStudent && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
                  <Receipt className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Official Payment Receipt</h3>
                  <p className="text-xs text-slate-500 font-mono">REF-{receiptFee.id.slice(0, 8).toUpperCase()}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setReceiptFee(null)}
                className="min-h-[40px] min-w-[40px] rounded-xl text-slate-400 hover:bg-slate-100 flex items-center justify-center"
                aria-label="Close receipt"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="py-5 space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-500">Student</span>
                <span className="font-semibold text-slate-900">{selectedStudent.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Class &amp; Roll</span>
                <span className="font-medium text-slate-800 tabular-nums">
                  {selectedStudent.className} · Roll {selectedStudent.rollNo}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Fee Item</span>
                <span className="font-semibold text-slate-900">{receiptFee.title}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Method</span>
                <span className="font-semibold text-slate-900">{receiptFee.paymentMethod || 'M-Pesa'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Date Paid</span>
                <span className="font-mono tabular-nums text-slate-800">{receiptFee.paidAt}</span>
              </div>
              <div className="pt-3 border-t border-slate-100 flex justify-between items-baseline">
                <span className="font-semibold text-slate-700">Amount Settled</span>
                <span className="text-xl font-extrabold font-mono tabular-nums text-emerald-700">
                  {formatKES(receiptFee.amount)}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  const text = [
                    'EDUPULSE SCHOOL — OFFICIAL RECEIPT',
                    `Receipt Ref: REF-${receiptFee.id.slice(0, 8).toUpperCase()}`,
                    `Student: ${selectedStudent.name} (${selectedStudent.className}, Roll ${selectedStudent.rollNo})`,
                    `Fee Item: ${receiptFee.title}`,
                    `Amount Paid: ${formatKES(receiptFee.amount)}`,
                    `Method: ${receiptFee.paymentMethod || 'M-Pesa'}`,
                    `Date Paid: ${receiptFee.paidAt}`,
                    'Status: PAID',
                  ].join('\n');
                  const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = `receipt-${receiptFee.id.slice(0, 8)}.txt`;
                  a.click();
                  URL.revokeObjectURL(url);
                }}
                className="min-h-[44px] rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-800 text-xs font-semibold flex items-center justify-center gap-1.5"
              >
                <Download className="w-4 h-4" />
                Save Copy
              </button>
              <button
                type="button"
                onClick={() => setReceiptFee(null)}
                className="min-h-[44px] rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
      {showFeeReminder && selectedStudent && totalDue > 0 && (
        <ParentAlertModal
          student={selectedStudent}
          schoolName={schoolName}
          initialTitle="Send Fee Balance Reminder"
          initialMessage={`Hello ${selectedStudent.guardianName || 'Parent'}, friendly fee reminder for ${selectedStudent.name} (${selectedStudent.className}): outstanding balance is ${formatKES(totalDue)}. Kindly settle via M-Pesa Paybill or view details in the Parent Portal. — ${schoolName || 'EduPulse School'}`}
          onClose={() => setShowFeeReminder(false)}
        />
      )}
    </div>
  );
};
