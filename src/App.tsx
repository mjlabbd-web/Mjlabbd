/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  DEFAULT_SITE_SETTINGS,
  SIGNATURE_STARTER_PROJECTS,
  type PortfolioProject,
  type SiteSettings,
} from './types/studio';
import { supabaseClient } from './lib/supabase';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { PortfolioSection } from './components/PortfolioSection';
import { CapabilitiesAndContact } from './components/CapabilitiesAndContact';
import { Footer } from './components/Footer';
import { AdminPanel } from './components/AdminPanel';

function isAdminLocation(): boolean {
  const path = window.location.pathname.replace(/\/+$/, '');
  return path === '/admin' || window.location.hash === '#admin';
}

function getInitialTheme(): 'light' | 'dark' {
  try {
    const saved = window.localStorage.getItem('mjlab_theme');
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // Ignore storage access errors
  }
  return 'light';
}

function StudioApp() {
  const [theme, setTheme] = useState<'light' | 'dark'>(getInitialTheme);
  const [activeView, setActiveView] = useState<'public' | 'admin'>(() =>
    isAdminLocation() ? 'admin' : 'public',
  );
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  const [dbProjects, setDbProjects] = useState<PortfolioProject[]>([]);
  const [projectsLoading, setProjectsLoading] = useState(true);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    try {
      window.localStorage.setItem('mjlab_theme', theme);
    } catch {
      // Ignore storage access errors
    }
  }, [theme]);

  const refreshPublicData = useCallback(async () => {
    try {
      const res = await fetch('/api/bootstrap', { cache: 'no-store' });
      if (!res.ok) return;
      const data = (await res.json()) as {
        settings?: SiteSettings | null;
        projects?: PortfolioProject[];
      };
      if (data.settings) {
        setSettings({ ...DEFAULT_SITE_SETTINGS, ...data.settings });
      }
      if (Array.isArray(data.projects)) {
        setDbProjects(data.projects);
      }
    } finally {
      setProjectsLoading(false);
    }
  }, []);

  // Initial load + URL route sync (/ vs /admin)
  useEffect(() => {
    void refreshPublicData();

    const syncRoute = () => {
      setActiveView(isAdminLocation() ? 'admin' : 'public');
    };
    window.addEventListener('popstate', syncRoute);
    window.addEventListener('hashchange', syncRoute);
    return () => {
      window.removeEventListener('popstate', syncRoute);
      window.removeEventListener('hashchange', syncRoute);
    };
  }, [refreshPublicData]);

  // Realtime sync via Express SSE (/api/stream)
  useEffect(() => {
    if (typeof EventSource === 'undefined') return;
    const source = new EventSource('/api/stream');
    source.addEventListener('sync', () => {
      void refreshPublicData();
    });
    return () => {
      source.close();
    };
  }, [refreshPublicData]);

  // Realtime sync via Supabase Postgres Changes (when VITE_SUPABASE_URL & ANON KEY are set)
  useEffect(() => {
    if (!supabaseClient) return;
    const channel = supabaseClient
      .channel('studio-realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'projects' },
        () => {
          void refreshPublicData();
        },
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'site_settings' },
        () => {
          void refreshPublicData();
        },
      )
      .subscribe();

    return () => {
      void supabaseClient?.removeChannel(channel);
    };
  }, [refreshPublicData]);

  const starterProjects = useMemo<PortfolioProject[]>(
    () =>
      SIGNATURE_STARTER_PROJECTS.map((item, idx) => ({
        ...item,
        id: `starter-${idx}`,
        authorId: 'studio',
      })),
    [],
  );

  const usingStarterShowcase = !projectsLoading && dbProjects.length === 0;
  const publicProjects = usingStarterShowcase ? starterProjects : dbProjects;

  const goHome = () => {
    if (window.location.pathname !== '/') {
      window.history.pushState(null, '', '/');
    } else if (window.location.hash) {
      window.history.replaceState(null, '', '/');
    }
    setActiveView('public');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAFA] dark:bg-[#070B14] text-[#09090B] dark:text-slate-100 transition-colors duration-200">
      <Header settings={settings} activeView={activeView} onGoHome={goHome} />

      <main className="flex-1">
        {activeView === 'admin' ? (
          <AdminPanel
            settings={settings}
            onBackToSite={goHome}
            onDataChanged={() => void refreshPublicData()}
          />
        ) : (
          <>
            <HeroSection
              settings={settings}
              projectCount={publicProjects.length}
              theme={theme}
              onChangeTheme={setTheme}
            />
            <PortfolioSection
              projects={publicProjects}
              settings={settings}
              loading={projectsLoading}
              usingStarterShowcase={usingStarterShowcase}
            />
            <CapabilitiesAndContact settings={settings} />
          </>
        )}
      </main>

      <Footer settings={settings} />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <StudioApp />
    </ErrorBoundary>
  );
}
