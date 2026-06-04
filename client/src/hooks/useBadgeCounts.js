import { useState, useEffect, useCallback } from 'react';
import { api } from '../api';

/**
 * Polls notification unseen count + pending inspection count every 60s.
 * Returns { notifCount, inspectionCount, refresh }
 */
export function useBadgeCounts(user) {
  const [notifCount, setNotifCount] = useState(0);
  const [inspectionCount, setInspectionCount] = useState(0);

  const refresh = useCallback(async () => {
    if (!user) return;
    try {
      const stats = await api.notificationStats();
      setNotifCount(stats.unseen ?? 0);
    } catch {
      // silently ignore
    }

    if (user.role === 'inspector') {
      try {
        const res = await api.getInspections('status=scheduled&limit=1');
        setInspectionCount(res.pagination?.total ?? 0);
      } catch {
        // silently ignore
      }
    }
  }, [user]);

  useEffect(() => {
    refresh();
    const id = setInterval(refresh, 60_000);
    return () => clearInterval(id);
  }, [refresh]);

  return { notifCount, inspectionCount, refresh };
}
