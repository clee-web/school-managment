import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, CloudOff, RefreshCw } from 'lucide-react';
import { onSnapshotsInSync } from 'firebase/firestore';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { db } from '../lib/firebase';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  const [syncBadge, setSyncBadge] = useState<'synced' | null>(null);
  const wasOfflineRef = useRef(false);

  useEffect(() => {
    if (!isOnline) {
      wasOfflineRef.current = true;
      setSyncBadge(null);
      return;
    }

    let timeoutId: number | undefined;
    const unsubscribe = onSnapshotsInSync(db, () => {
      if (wasOfflineRef.current) {
        wasOfflineRef.current = false;
        setSyncBadge('synced');
        timeoutId = window.setTimeout(() => setSyncBadge(null), 4500);
      }
    });

    return () => {
      unsubscribe();
      if (timeoutId) window.clearTimeout(timeoutId);
    };
  }, [isOnline]);

  if (!isOnline) {
    return (
      <div
        role="status"
        className="fixed bottom-16 lg:bottom-4 left-4 right-4 sm:left-auto sm:right-4 z-50 flex items-center gap-2.5 rounded-xl bg-amber-600 px-3.5 py-2.5 text-xs font-semibold text-white shadow-lg"
      >
        <CloudOff className="w-4 h-4 shrink-0" />
        <span>Offline Mode — Scans &amp; records queued locally; auto-syncs online.</span>
      </div>
    );
  }

  if (syncBadge === 'synced') {
    return (
      <div
        role="status"
        className="fixed bottom-16 lg:bottom-4 left-4 right-4 sm:left-auto sm:right-4 z-50 flex items-center gap-2 rounded-xl bg-emerald-700 px-3.5 py-2.5 text-xs font-semibold text-white shadow-lg"
      >
        <CheckCircle2 className="w-4 h-4 shrink-0" />
        <span>Back Online — Classroom records synced to cloud.</span>
        <RefreshCw className="w-3.5 h-3.5 shrink-0 opacity-80" />
      </div>
    );
  }

  return null;
};
