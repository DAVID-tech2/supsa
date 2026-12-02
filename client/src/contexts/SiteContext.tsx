import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiRequest } from '../lib/api';
import type { PublicSiteData } from '../lib/types';

interface SiteContextValue {
  siteData: PublicSiteData | null;
  loading: boolean;
  error: string | null;
  reloadSiteData: () => Promise<void>;
}

const SiteContext = createContext<SiteContextValue | undefined>(undefined);

export const SiteProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [siteData, setSiteData] = useState<PublicSiteData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reloadSiteData = useCallback(async () => {
    try {
      setError(null);
      const data = await apiRequest<PublicSiteData>('/public/site-data');
      setSiteData(data);
    } catch (err) {
      setError((err as Error).message || 'Unable to load SUPSA site data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    reloadSiteData();
  }, [reloadSiteData]);

  return (
    <SiteContext.Provider value={{ siteData, loading, error, reloadSiteData }}>
      {children}
    </SiteContext.Provider>
  );
};

export function useSite(): SiteContextValue {
  const ctx = useContext(SiteContext);
  if (!ctx) throw new Error('useSite must be used inside SiteProvider');
  return ctx;
}

