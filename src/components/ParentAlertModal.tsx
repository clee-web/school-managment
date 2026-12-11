import React, { useMemo, useState } from 'react';
import { Check, Copy, MessageCircle, MessageSquare, Phone, X } from 'lucide-react';
import { normalizePhoneForWhatsApp } from '../lib/validation';
import { Student } from '../types/school';

interface ParentAlertModalProps {
  student: Student;
  schoolName?: string;
  initialTitle: string;
  initialMessage: string;
  onClose: () => void;
}

export const ParentAlertModal: React.FC<ParentAlertModalProps> = ({
  student,
  schoolName = 'EduPulse School',
  initialTitle,
  initialMessage,
  onClose,
}) => {
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState(initialMessage);
  const [copied, setCopied] = useState(false);

  const normalizedWaPhone = useMemo(() => normalizePhoneForWhatsApp(phone), [phone]);
  const encodedText = useMemo(() => encodeURIComponent(message), [message]);

  const whatsappHref = normalizedWaPhone
    ? `https://wa.me/${normalizedWaPhone}?text=${encodedText}`
    : `https://wa.me/?text=${encodedText}`;

  const smsHref = normalizedWaPhone
    ? `sms:+${normalizedWaPhone}?body=${encodedText}`
    : `sms:?body=${encodedText}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/65 backdrop-blur-sm p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="parent-alert-title"
    >
      <div className="w-full max-w-md rounded-3xl bg-white p-5 sm:p-6 shadow-2xl border border-slate-200 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 id="parent-alert-title" className="text-base font-bold text-slate-900">
              {initialTitle}
            </h2>
            <p className="text-xs text-slate-500">
              {student.name} · Guardian: {student.guardianName || 'Parent'} · {schoolName}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] rounded-xl text-slate-400 hover:bg-slate-100 flex items-center justify-center"
            aria-label="Close alert sheet"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div>
          <label htmlFor="guardian-phone" className="block text-xs font-semibold text-slate-700 mb-1">
            Parent Phone (Kenyan 07xx / +254 optional)
          </label>
          <div className="relative">
            <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              id="guardian-phone"
              type="tel"
              placeholder="e.g., 0712 345 678 or +254712345678"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-slate-200 pl-10 pr-3.5 text-sm font-mono focus:border-blue-600 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label htmlFor="guardian-msg" className="block text-xs font-semibold text-slate-700 mb-1">
            Alert Message Preview
          </label>
          <textarea
            id="guardian-msg"
            rows={4}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className="w-full rounded-xl border border-slate-200 p-3 text-sm text-slate-800 focus:border-blue-600 focus:outline-none leading-relaxed"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[46px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-2 transition-colors"
          >
            <MessageCircle className="w-4 h-4" />
            Send via WhatsApp
          </a>
          <a
            href={smsHref}
            className="min-h-[46px] px-4 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold flex items-center justify-center gap-2 transition-colors"
          >
            <MessageSquare className="w-4 h-4" />
            Send via SMS
          </a>
        </div>

        <button
          type="button"
          onClick={handleCopy}
          className="w-full min-h-[42px] rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center justify-center gap-1.5"
        >
          {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
          {copied ? 'Message Copied to Clipboard' : 'Copy Alert Message'}
        </button>
      </div>
    </div>
  );
};
