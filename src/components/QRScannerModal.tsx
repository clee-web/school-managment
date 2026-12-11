import React, { useCallback, useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import {
  Camera,
  Check,
  CheckCircle2,
  Clock,
  ImagePlus,
  QrCode,
  Search,
  X,
} from 'lucide-react';
import { AttendanceStatus, Student } from '../types/school';

interface QRScannerModalProps {
  date: string;
  students: Student[];
  onScanStudent: (student: Student, status: AttendanceStatus) => Promise<'created' | 'updated' | 'unchanged'>;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  primaryStatusLabel?: string;
  hideStatusToggle?: boolean;
}

export const QRScannerModal: React.FC<QRScannerModalProps> = ({
  date,
  students,
  onScanStudent,
  onClose,
  title = 'QR Attendance Scanner',
  subtitle,
  primaryStatusLabel,
  hideStatusToggle = false,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const lastScannedRef = useRef<{ code: string; time: number }>({ code: '', time: 0 });

  const [scanMode, setScanMode] = useState<'present' | 'late'>('present');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [manualQuery, setManualQuery] = useState('');
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [recentScans, setRecentScans] = useState<
    { id: string; name: string; rollNo: string; status: AttendanceStatus; time: string }[]
  >([]);

  const resolveStudentFromCode = useCallback(
    (rawCode: string): Student | undefined => {
      const cleaned = rawCode.trim();
      const withoutPrefix = cleaned.startsWith('EDUPULSE:')
        ? cleaned.slice('EDUPULSE:'.length)
        : cleaned;
      return students.find(
        (s) =>
          s.id === withoutPrefix ||
          s.rollNo.toLowerCase() === withoutPrefix.toLowerCase()
      );
    },
    [students]
  );

  const handleDecodedPayload = useCallback(
    async (rawCode: string) => {
      const now = Date.now();
      if (
        lastScannedRef.current.code === rawCode &&
        now - lastScannedRef.current.time < 2500
      ) {
        return;
      }
      lastScannedRef.current = { code: rawCode, time: now };

      const matched = resolveStudentFromCode(rawCode);
      if (!matched) {
        setStatusMessage({
          type: 'error',
          text: `Unrecognized QR code: "${rawCode.slice(0, 32)}"`,
        });
        return;
      }

      try {
        await onScanStudent(matched, scanMode);
        const timeStr = new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        });
        setStatusMessage({
          type: 'success',
          text: primaryStatusLabel
            ? `Logged ${matched.name} (Roll ${matched.rollNo}): ${primaryStatusLabel}.`
            : `Marked ${matched.name} (Roll ${matched.rollNo}) as ${
                scanMode === 'present' ? 'Present' : 'Late'
              }.`,
        });
        setRecentScans((prev) => [
          {
            id: `${matched.id}-${now}`,
            name: matched.name,
            rollNo: matched.rollNo,
            status: scanMode,
            time: timeStr,
          },
          ...prev.slice(0, 5),
        ]);
      } catch (err) {
        setStatusMessage({
          type: 'error',
          text: err instanceof Error ? err.message : 'Failed to save scanned attendance.',
        });
      }
    },
    [onScanStudent, primaryStatusLabel, resolveStudentFromCode, scanMode]
  );

  useEffect(() => {
    let cancelled = false;
    let rafId = 0;
    let lastFrameAt = 0;

    async function startCamera() {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraError('Camera API unavailable in this browser. Upload a QR image or use Roll No. check-in below.');
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' } },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
          setCameraActive(true);
        }

        const tick = (ts: number) => {
          if (cancelled) return;
          if (ts - lastFrameAt >= 120) {
            lastFrameAt = ts;
            const video = videoRef.current;
            const canvas = canvasRef.current;
            if (video && canvas && video.readyState === video.HAVE_ENOUGH_DATA) {
              const ctx = canvas.getContext('2d', { willReadFrequently: true });
              if (ctx && video.videoWidth > 0 && video.videoHeight > 0) {
                canvas.width = video.videoWidth;
                canvas.height = video.videoHeight;
                ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
                const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
                const decoded = jsQR(imgData.data, imgData.width, imgData.height, {
                  inversionAttempts: 'dontInvert',
                });
                if (decoded && decoded.data) {
                  void handleDecodedPayload(decoded.data);
                }
              }
            }
          }
          rafId = requestAnimationFrame(tick);
        };
        rafId = requestAnimationFrame(tick);
      } catch {
        setCameraError('Camera access blocked or unavailable. You can upload a student QR image or check in by Roll No.');
      }
    }

    void startCamera();

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
    };
  }, [handleDecodedPayload]);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = canvasRef.current || document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(img, 0, 0);
        const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const decoded = jsQR(imgData.data, imgData.width, imgData.height);
        if (decoded?.data) {
          void handleDecodedPayload(decoded.data);
        } else {
          setStatusMessage({
            type: 'error',
            text: 'No valid QR code found in the selected image.',
          });
        }
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleManualCheckIn = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualQuery.trim()) return;
    void handleDecodedPayload(manualQuery.trim());
    setManualQuery('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/75 backdrop-blur-sm p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="qr-scanner-title"
    >
      <div className="w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-3xl bg-white p-5 sm:p-6 shadow-2xl border border-slate-200 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
              <QrCode className="w-5 h-5" />
            </div>
            <div>
              <h2 id="qr-scanner-title" className="text-base font-bold text-slate-900">
                {title}
              </h2>
              <p className="text-xs text-slate-500 font-mono tabular-nums">
                {subtitle || `Date: ${date}`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] rounded-xl text-slate-400 hover:bg-slate-100 flex items-center justify-center"
            aria-label="Close scanner"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scan Mode Toggle: Present vs Late */}
        {!hideStatusToggle && (
          <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-2xl">
            <button
              type="button"
              onClick={() => setScanMode('present')}
              className={`min-h-[40px] rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                scanMode === 'present'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Check className="w-4 h-4" />
              Mark as Present
            </button>
            <button
              type="button"
              onClick={() => setScanMode('late')}
              className={`min-h-[40px] rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                scanMode === 'late'
                  ? 'bg-amber-500 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Clock className="w-4 h-4" />
              Mark as Late
            </button>
          </div>
        )}

        {/* Camera Viewfinder */}
        <div className="relative rounded-2xl bg-slate-900 aspect-[4/3] overflow-hidden flex items-center justify-center">
          <video
            ref={videoRef}
            playsInline
            muted
            className={`w-full h-full object-cover ${cameraActive ? 'opacity-100' : 'opacity-0'}`}
          />
          <canvas ref={canvasRef} className="hidden" />

          {cameraActive ? (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <div className="w-48 h-48 border-2 border-white/80 rounded-2xl shadow-[0_0_0_9999px_rgba(15,23,42,0.4)]" />
            </div>
          ) : (
            <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center text-slate-200">
              <Camera className="w-9 h-9 text-slate-400 mb-2" />
              <p className="text-xs leading-relaxed max-w-xs">
                {cameraError || 'Starting rear camera...'}
              </p>
            </div>
          )}
        </div>

        {/* Live Feedback Banner */}
        {statusMessage && (
          <div
            role="status"
            className={`rounded-2xl px-4 py-3 text-xs font-semibold flex items-center gap-2 ${
              statusMessage.type === 'success'
                ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
                : 'bg-rose-50 border border-rose-200 text-rose-700'
            }`}
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{statusMessage.text}</span>
          </div>
        )}

        {/* Upload QR Image + Manual Check-in Fallback */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="min-h-[44px] px-3.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer">
            <ImagePlus className="w-4 h-4 text-blue-700" />
            <span>Scan QR Image</span>
            <input
              type="file"
              accept="image/*"
              onChange={handleImageUpload}
              className="hidden"
            />
          </label>

          <form onSubmit={handleManualCheckIn} className="flex items-center gap-1.5">
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Roll No. or QR code"
                value={manualQuery}
                onChange={(e) => setManualQuery(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-slate-200 pl-8 pr-3 text-xs focus:border-blue-600 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="min-h-[44px] px-3.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold shrink-0"
            >
              Check
            </button>
          </form>
        </div>

        {/* Recent Scans Log */}
        {recentScans.length > 0 && (
          <div className="pt-2 border-t border-slate-100">
            <p className="text-xs font-semibold text-slate-500 mb-2">Scanned This Session</p>
            <div className="space-y-1.5">
              {recentScans.map((entry) => (
                <div
                  key={entry.id}
                  className="flex items-center justify-between text-xs py-1.5 px-3 rounded-xl bg-slate-50"
                >
                  <span className="font-semibold text-slate-800">
                    {entry.name} · Roll {entry.rollNo}
                  </span>
                  <span className="font-mono text-slate-500 tabular-nums">
                    {entry.status === 'present' ? 'Present' : 'Late'} · {entry.time}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
