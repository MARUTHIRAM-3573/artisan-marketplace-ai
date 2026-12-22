import { useCallback, useEffect, useState } from 'react';
import { dashboardApi, type ArtisanDashboardData } from '../services/dashboardApi';

export function useArtisanDashboard(artisanName?: string) {
  const [data, setData] = useState<ArtisanDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchDashboard = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await dashboardApi.getDashboardData(artisanName);
      setData(res);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to load artisan dashboard.'
      );
    } finally {
      setLoading(false);
    }
  }, [artisanName]);

  useEffect(() => {
    void fetchDashboard();
  }, [fetchDashboard]);

  return { data, loading, error, refresh: fetchDashboard };
}
