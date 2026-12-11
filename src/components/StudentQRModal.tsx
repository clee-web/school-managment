import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Download, QrCode, X } from 'lucide-react';
import { Student } from '../types/school';

interface StudentQRModalProps {
  students: Student[];
  onClose: () => void;
}

export const StudentQRModal: React.FC<StudentQRModalProps> = ({ students, onClose }) => {
  const [qrMap, setQrMap] = useState<Record<string, string>>({});

  useEffect(() => {
    let active = true;
    async function generateAll() {
      const next: Record<string, string> = {};
      for (const s of students) {
        const url = await QRCode.toDataURL(`EDUPULSE:${s.id}`, {
          width: 240,
          margin: 2,
          color: {
            dark: '#0F172A',
            light: '#FFFFFF',
          },
        });
        next[s.id] = url;
      }
      if (active) setQrMap(next);
    }
    void generateAll();
    return () => {
      active = false;
    };
  }, [students]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 backdrop-blur-sm p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="student-qr-title"
    >
      <div className="w-full max-w-2xl max-h-[88vh] overflow-y-auto rounded-3xl bg-white p-5 sm:p-6 shadow-2xl border border-slate-200">
        <div className="flex items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
              <QrCode className="w-5 h-5" />
            </div>
            <div>
              <h2 id="student-qr-title" className="text-base font-bold text-slate-900">
                Student QR ID Badges
              </h2>
              <p className="text-xs text-slate-500">
                Download or display these QR badges to scan attendance
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] rounded-xl text-slate-400 hover:bg-slate-100 flex items-center justify-center"
            aria-label="Close QR cards"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {students.map((student) => {
            const dataUrl = qrMap[student.id];
            return (
              <div
                key={student.id}
                className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 flex items-center gap-4"
              >
                <div className="w-24 h-24 rounded-xl bg-white border border-slate-200 p-1.5 flex items-center justify-center shrink-0">
                  {dataUrl ? (
                    <img
                      src={dataUrl}
                      alt={`QR code for ${student.name}`}
                      className="w-full h-full object-contain"
                    />
                  ) : (
                    <QrCode className="w-8 h-8 text-slate-300" />
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-slate-900 truncate">{student.name}</p>
                  <p className="text-xs text-slate-500 tabular-nums">
                    Roll {student.rollNo} · {student.className}
                  </p>
                  {dataUrl && (
                    <a
                      href={dataUrl}
                      download={`${student.name.toLowerCase().replace(/\s+/g, '-')}-qr.png`}
                      className="mt-3 min-h-[36px] px-3 py-1.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold inline-flex items-center gap-1.5"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Save PNG
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
