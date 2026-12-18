import { useCallback, useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  LogOut,
  MessageCircle,
  Pencil,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  PROJECT_CATEGORIES,
  VISUAL_THEMES,
  type ClientInquiry,
  type PortfolioProject,
  type ProjectCategory,
  type SiteSettings,
  type VisualTheme,
} from '../types/studio';
import { buildWhatsAppHref, compressImageToWebP, normalizeWhatsAppInput } from '../lib/whatsapp';
import { ProjectArtwork } from './ProjectArtwork';

interface AdminPanelProps {
  settings: SiteSettings;
  onBackToSite: () => void;
  onDataChanged: () => void;
}

type AdminTab = 'projects' | 'settings' | 'inquiries';

interface AdminStatusResponse {
  hasPasscode: boolean;
  usingEnvPasscode: boolean;
  supabaseConfigured: boolean;
}

export function AdminPanel({ settings, onBackToSite, onDataChanged }: AdminPanelProps) {
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [statusLoading, setStatusLoading] = useState(true);
  const [adminStatus, setAdminStatus] = useState<AdminStatusResponse>({
    hasPasscode: true,
    usingEnvPasscode: false,
    supabaseConfigured: false,
  });

  const [passcodeInput, setPasscodeInput] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);
  const [authError, setAuthError] = useState('');

  const [activeTab, setActiveTab] = useState<AdminTab>('projects');
  const [adminProjects, setAdminProjects] = useState<PortfolioProject[]>([]);
  const [inquiries, setInquiries] = useState<ClientInquiry[]>([]);
  const [loadingAdminData, setLoadingAdminData] = useState(false);

  // Project Form State
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ProjectCategory>('FinTech & Investment');
  const [priceLabel, setPriceLabel] = useState('$499');
  const [deliveryTime, setDeliveryTime] = useState('4 Days');
  const [techStackInput, setTechStackInput] = useState('React, Laravel, PHP');
  const [liveUrl, setLiveUrl] = useState('');
  const [thumbnailUrl, setThumbnailUrl] = useState('');
  const [visualTheme, setVisualTheme] = useState<VisualTheme>('cobalt');
  const [description, setDescription] = useState('');
  const [featured, setFeatured] = useState(false);
  const [isPublished, setIsPublished] = useState(true);
  const [projectSaving, setProjectSaving] = useState(false);
  const [projectStatus, setProjectStatus] = useState('');
  const [projectError, setProjectError] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [seedingStarter, setSeedingStarter] = useState(false);

  // Settings Form State
  const [whatsappInput, setWhatsappInput] = useState(settings.whatsappUrl);
  const [whatsappPrefill, setWhatsappPrefill] = useState(settings.whatsappPrefill);
  const [studioName, setStudioName] = useState(settings.studioName);
  const [studioTagline, setStudioTagline] = useState(settings.studioTagline);
  const [heroTitle, setHeroTitle] = useState(settings.heroTitle);
  const [heroSubtitle, setHeroSubtitle] = useState(settings.heroSubtitle);
  const [contactEmail, setContactEmail] = useState(settings.contactEmail);
  const [facebookUrl, setFacebookUrl] = useState(settings.facebookUrl);
  const [youtubeUrl, setYoutubeUrl] = useState(settings.youtubeUrl);
  const [telegramUrl, setTelegramUrl] = useState(settings.telegramUrl);
  const [linkedinUrl, setLinkedinUrl] = useState(settings.linkedinUrl);
  const [settingsSaving, setSettingsSaving] = useState(false);
  const [settingsStatus, setSettingsStatus] = useState('');
  const [settingsError, setSettingsError] = useState('');

  useEffect(() => {
    setWhatsappInput(settings.whatsappUrl);
    setWhatsappPrefill(settings.whatsappPrefill);
    setStudioName(settings.studioName);
    setStudioTagline(settings.studioTagline);
    setHeroTitle(settings.heroTitle);
    setHeroSubtitle(settings.heroSubtitle);
    setContactEmail(settings.contactEmail);
    setFacebookUrl(settings.facebookUrl);
    setYoutubeUrl(settings.youtubeUrl);
    setTelegramUrl(settings.telegramUrl);
    setLinkedinUrl(settings.linkedinUrl);
  }, [settings]);

  // Check if admin passcode is configured / claimed
  useEffect(() => {
    let cancelled = false;
    const loadStatus = async () => {
      setStatusLoading(true);
      try {
        const res = await fetch('/api/admin/status');
        if (res.ok) {
          const data = (await res.json()) as AdminStatusResponse;
          if (!cancelled) setAdminStatus(data);
        }
      } catch {
        // Keep defaults
      } finally {
        if (!cancelled) setStatusLoading(false);
      }
    };
    void loadStatus();
    return () => {
      cancelled = true;
    };
  }, []);

  const loadAdminBootstrap = useCallback(async (token: string) => {
    setLoadingAdminData(true);
    try {
      const res = await fetch('/api/admin/bootstrap', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 401) {
        setAdminToken(null);
        return;
      }
      if (res.ok) {
        const data = (await res.json()) as {
          projects?: PortfolioProject[];
          inquiries?: ClientInquiry[];
        };
        if (Array.isArray(data.projects)) setAdminProjects(data.projects);
        if (Array.isArray(data.inquiries)) setInquiries(data.inquiries);
      }
    } finally {
      setLoadingAdminData(false);
    }
  }, []);

  useEffect(() => {
    if (!adminToken) return;
    void loadAdminBootstrap(adminToken);
  }, [adminToken, loadAdminBootstrap]);

  const handlePasscodeSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');
    const trimmed = passcodeInput.trim();
    if (trimmed.length < 4) {
      setAuthError('Passcode must be at least 4 characters.');
      return;
    }

    setAuthSubmitting(true);
    try {
      const endpoint = adminStatus.hasPasscode
        ? '/api/admin/login'
        : '/api/admin/claim-passcode';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode: trimmed }),
      });
      const data = (await res.json()) as { token?: string; error?: string };
      if (!res.ok || !data.token) {
        setAuthError(data.error || 'Authentication failed.');
        return;
      }
      setPasscodeInput('');
      setAdminStatus((prev) => ({ ...prev, hasPasscode: true }));
      setAdminToken(data.token);
    } catch {
      setAuthError('Unable to verify passcode. Please try again.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const resetProjectForm = () => {
    setEditingId(null);
    setTitle('');
    setCategory('FinTech & Investment');
    setPriceLabel('$499');
    setDeliveryTime('4 Days');
    setTechStackInput('React, Laravel, PHP');
    setLiveUrl('');
    setThumbnailUrl('');
    setVisualTheme('cobalt');
    setDescription('');
    setFeatured(false);
    setIsPublished(true);
    setProjectError('');
  };

  const handleEditProject = (proj: PortfolioProject) => {
    setEditingId(proj.id);
    setTitle(proj.title);
    setCategory(proj.category);
    setPriceLabel(proj.priceLabel);
    setDeliveryTime(proj.deliveryTime);
    setTechStackInput(proj.techStack.join(', '));
    setLiveUrl(proj.liveUrl);
    setThumbnailUrl(proj.thumbnailUrl);
    setVisualTheme(proj.visualTheme);
    setDescription(proj.description);
    setFeatured(proj.featured);
    setIsPublished(proj.isPublished);
    setProjectStatus('');
    setProjectError('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleImageFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setProjectError('');
    try {
      const webpDataUrl = await compressImageToWebP(file);
      setThumbnailUrl(webpDataUrl);
    } catch (err) {
      setProjectError(
        err instanceof Error ? err.message : 'Failed to process image file.',
      );
    }
  };

  const handleSaveProject = async (e: FormEvent) => {
    e.preventDefault();
    if (!adminToken) return;
    setProjectError('');
    setProjectStatus('');

    const cleanTitle = title.trim();
    const cleanDesc = description.trim();
    const cleanPrice = priceLabel.trim();
    const cleanDelivery = deliveryTime.trim();
    const cleanLiveUrl = liveUrl.trim().slice(0, 300);
    const cleanThumb = thumbnailUrl.trim();
    const parsedStack = techStackInput
      .split(',')
      .map((s) => s.trim().slice(0, 32))
      .filter(Boolean)
      .slice(0, 8);

    if (cleanTitle.length < 2 || cleanTitle.length > 100) {
      setProjectError('Project title must be 2–100 characters.');
      return;
    }
    if (cleanDesc.length < 10 || cleanDesc.length > 600) {
      setProjectError('Project description must be 10–600 characters.');
      return;
    }
    if (!cleanPrice || cleanPrice.length > 40) {
      setProjectError('Price label is required (max 40 characters).');
      return;
    }
    if (!cleanDelivery || cleanDelivery.length > 40) {
      setProjectError('Delivery time is required (max 40 characters).');
      return;
    }

    setProjectSaving(true);
    try {
      const endpoint = editingId ? `/api/projects/${editingId}` : '/api/projects';
      const method = editingId ? 'PATCH' : 'POST';
      const res = await fetch(endpoint, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          title: cleanTitle,
          category,
          description: cleanDesc,
          priceLabel: cleanPrice,
          deliveryTime: cleanDelivery,
          techStack: parsedStack,
          liveUrl: cleanLiveUrl,
          thumbnailUrl: cleanThumb,
          visualTheme,
          featured,
          isPublished,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        if (res.status === 401) setAdminToken(null);
        setProjectError(data.error || 'Failed to save project.');
        return;
      }

      setProjectStatus(
        editingId
          ? `Updated "${cleanTitle}" — live on User Panel now.`
          : `Uploaded "${cleanTitle}" — live on User Panel now.`,
      );
      resetProjectForm();
      await loadAdminBootstrap(adminToken);
      onDataChanged();
    } catch {
      setProjectError('Network error while saving project.');
    } finally {
      setProjectSaving(false);
    }
  };

  const handleTogglePublished = async (proj: PortfolioProject) => {
    if (!adminToken) return;
    const res = await fetch(`/api/projects/${proj.id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ isPublished: !proj.isPublished }),
    });
    if (res.ok) {
      await loadAdminBootstrap(adminToken);
      onDataChanged();
    }
  };

  const handleDeleteProject = async (projectId: string) => {
    if (!adminToken) return;
    const res = await fetch(`/api/projects/${projectId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    if (res.ok) {
      setConfirmDeleteId(null);
      if (editingId === projectId) resetProjectForm();
      await loadAdminBootstrap(adminToken);
      onDataChanged();
    }
  };

  const handleImportSignatureProjects = async () => {
    if (!adminToken) return;
    setSeedingStarter(true);
    setProjectError('');
    try {
      const res = await fetch('/api/projects/seed', {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      if (res.ok) {
        setProjectStatus('Imported all 6 signature projects — live on User Panel.');
        await loadAdminBootstrap(adminToken);
        onDataChanged();
      } else {
        setProjectError('Failed to import signature projects.');
      }
    } finally {
      setSeedingStarter(false);
    }
  };

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    if (!adminToken) return;
    setSettingsError('');
    setSettingsStatus('');

    const normalized = normalizeWhatsAppInput(whatsappInput);
    if (!normalized.isValid) {
      setSettingsError(
        'Enter a valid WhatsApp phone number with country code (e.g. 8801712345678) or a valid https://wa.me/... link.',
      );
      return;
    }

    const cleanStudioName = studioName.trim();
    const cleanHeroTitle = heroTitle.trim();
    if (cleanStudioName.length < 2 || cleanStudioName.length > 80) {
      setSettingsError('Studio name must be 2–80 characters.');
      return;
    }
    if (cleanHeroTitle.length < 4 || cleanHeroTitle.length > 140) {
      setSettingsError('Hero headline must be 4–140 characters.');
      return;
    }

    setSettingsSaving(true);
    try {
      const res = await fetch('/api/settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          whatsappNumber: normalized.whatsappNumber,
          whatsappUrl: normalized.whatsappUrl,
          whatsappPrefill: whatsappPrefill.trim().slice(0, 300),
          studioName: cleanStudioName,
          studioTagline: studioTagline.trim().slice(0, 100),
          heroTitle: cleanHeroTitle,
          heroSubtitle: heroSubtitle.trim().slice(0, 320),
          contactEmail: contactEmail.trim().slice(0, 120),
          facebookUrl: facebookUrl.trim().slice(0, 300),
          youtubeUrl: youtubeUrl.trim().slice(0, 300),
          telegramUrl: telegramUrl.trim().slice(0, 300),
          linkedinUrl: linkedinUrl.trim().slice(0, 300),
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        if (res.status === 401) setAdminToken(null);
        setSettingsError(data.error || 'Failed to save settings.');
        return;
      }

      setSettingsStatus('WhatsApp link & studio settings synced live to User Panel.');
      onDataChanged();
    } catch {
      setSettingsError('Network error while saving settings.');
    } finally {
      setSettingsSaving(false);
    }
  };

  const handleUpdateInquiryStatus = async (
    inquiryId: string,
    status: 'contacted' | 'archived',
  ) => {
    if (!adminToken) return;
    const res = await fetch(`/api/inquiries/${inquiryId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      setInquiries((prev) =>
        prev.map((item) => (item.id === inquiryId ? { ...item, status } : item)),
      );
    }
  };

  const handleDeleteInquiry = async (inquiryId: string) => {
    if (!adminToken) return;
    const res = await fetch(`/api/inquiries/${inquiryId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    if (res.ok) {
      setInquiries((prev) => prev.filter((item) => item.id !== inquiryId));
    }
  };

  const liveWhatsAppPreview = normalizeWhatsAppInput(whatsappInput);

  if (statusLoading) {
    return (
      <div className="min-h-[75vh] flex items-center justify-center p-6">
        <p className="text-sm text-zinc-600 dark:text-slate-400">Connecting to Studio Admin...</p>
      </div>
    );
  }

  // Passcode Login / First-Run Setup Gate
  if (!adminToken) {
    return (
      <section className="min-h-[75vh] bg-[#FAFAFA] dark:bg-[#070B14] flex items-center justify-center p-6 transition-colors duration-200">
        <form
          onSubmit={handlePasscodeSubmit}
          className="max-w-md w-full bg-white dark:bg-[#0F172A] border border-zinc-200 dark:border-slate-800 rounded-2xl p-8 space-y-6"
        >
          <div className="space-y-2">
            <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-sky-400 flex items-center justify-center">
              <KeyRound className="w-5 h-5" />
            </div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-[#09090B] dark:text-white">
              {adminStatus.hasPasscode
                ? 'Studio Admin Passcode'
                : 'Claim Studio Admin Passcode'}
            </h1>
            <p className="text-sm text-zinc-600 dark:text-slate-400 leading-relaxed">
              {adminStatus.hasPasscode
                ? 'Enter your studio passcode to manage projects, upload new websites, and update your WhatsApp link in real time.'
                : 'No server passcode secret is configured yet. Set your initial admin passcode once below to unlock the Admin Studio.'}
            </p>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="admin-passcode"
              className="block text-xs font-semibold text-zinc-700 dark:text-slate-300"
            >
              Admin Passcode
            </label>
            <input
              id="admin-passcode"
              type="password"
              required
              autoFocus
              minLength={4}
              maxLength={64}
              value={passcodeInput}
              onChange={(e) => setPasscodeInput(e.target.value)}
              placeholder={
                adminStatus.hasPasscode ? 'Enter passcode' : 'Choose your admin passcode'
              }
              className="w-full px-3.5 py-3 text-sm bg-[#FAFAFA] dark:bg-[#090E1A] border border-zinc-200 dark:border-slate-700 rounded-lg text-[#09090B] dark:text-slate-100 focus:outline-none focus:border-blue-700 dark:focus:border-sky-400"
            />
          </div>

          {authError && (
            <p role="alert" className="text-sm font-medium text-red-600 dark:text-red-400">
              {authError}
            </p>
          )}

          <div className="space-y-3">
            <button
              type="submit"
              disabled={authSubmitting}
              className="w-full py-3 px-4 bg-[#09090B] dark:bg-blue-600 text-white text-sm font-semibold rounded-lg hover:bg-blue-700 disabled:opacity-60 transition-colors cursor-pointer"
            >
              {authSubmitting
                ? 'Verifying...'
                : adminStatus.hasPasscode
                  ? 'Unlock Admin Panel'
                  : 'Set Passcode & Enter'}
            </button>
            <button
              type="button"
              onClick={onBackToSite}
              className="w-full py-2.5 px-4 bg-zinc-100 dark:bg-slate-800 text-zinc-800 dark:text-slate-200 text-sm font-medium rounded-lg hover:bg-zinc-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
            >
              Return to User Portfolio
            </button>
          </div>
        </form>
      </section>
    );
  }

  return (
    <section className="min-h-screen bg-[#FAFAFA] dark:bg-[#070B14] py-10 transition-colors duration-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Admin Top Toolbar */}
        <div className="bg-white dark:bg-[#0F172A] border border-zinc-200 dark:border-slate-800 rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <button
              type="button"
              onClick={onBackToSite}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-600 dark:text-slate-400 hover:text-[#09090B] dark:hover:text-white cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Open User Panel (/)</span>
            </button>
            <h1 className="font-display text-2xl font-bold tracking-tight text-[#09090B] dark:text-white">
              {settings.studioName} Admin Studio
            </h1>
            <p className="text-xs text-zinc-500 dark:text-slate-400">
              Admin URL: /admin · {adminProjects.length} projects ·{' '}
              {adminStatus.supabaseConfigured ? 'Supabase Connected' : 'Live Sync Active'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('projects')}
              className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                activeTab === 'projects'
                  ? 'bg-[#09090B] dark:bg-blue-600 text-white'
                  : 'bg-zinc-100 dark:bg-slate-800 text-zinc-700 dark:text-slate-300 hover:bg-zinc-200 dark:hover:bg-slate-700'
              }`}
            >
              Projects ({adminProjects.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('settings')}
              className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                activeTab === 'settings'
                  ? 'bg-[#09090B] dark:bg-blue-600 text-white'
                  : 'bg-zinc-100 dark:bg-slate-800 text-zinc-700 dark:text-slate-300 hover:bg-zinc-200 dark:hover:bg-slate-700'
              }`}
            >
              WhatsApp &amp; Settings
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('inquiries')}
              className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                activeTab === 'inquiries'
                  ? 'bg-[#09090B] dark:bg-blue-600 text-white'
                  : 'bg-zinc-100 dark:bg-slate-800 text-zinc-700 dark:text-slate-300 hover:bg-zinc-200 dark:hover:bg-slate-700'
              }`}
            >
              Inquiries ({inquiries.length})
            </button>
            <button
              type="button"
              onClick={() => setAdminToken(null)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-zinc-600 dark:text-slate-300 border border-zinc-200 dark:border-slate-700 rounded-lg hover:bg-zinc-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Lock</span>
            </button>
          </div>
        </div>

        {/* TAB 1: PROJECTS MANAGEMENT */}
        {activeTab === 'projects' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Upload / Edit Form */}
            <form
              onSubmit={handleSaveProject}
              className="lg:col-span-5 bg-white dark:bg-[#0F172A] border border-zinc-200 dark:border-slate-800 rounded-2xl p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-bold text-[#09090B] dark:text-white">
                  {editingId ? 'Edit Website Project' : 'Upload New Website Project'}
                </h2>
                {editingId && (
                  <button
                    type="button"
                    onClick={resetProjectForm}
                    className="text-xs font-medium text-blue-700 hover:underline cursor-pointer"
                  >
                    Cancel Edit
                  </button>
                )}
              </div>

              <div className="space-y-1.5">
                <label htmlFor="proj-title" className="block text-xs font-semibold text-zinc-700 dark:text-slate-300">
                  Project Title
                </label>
                <input
                  id="proj-title"
                  type="text"
                  required
                  minLength={2}
                  maxLength={100}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Scania Investment Platform"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FAFAFA] dark:bg-[#090E1A] border border-zinc-200 dark:border-slate-700 rounded-lg focus:outline-none focus:border-blue-700"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label htmlFor="proj-cat" className="block text-xs font-semibold text-zinc-700 dark:text-slate-300">
                    Category
                  </label>
                  <select
                    id="proj-cat"
                    value={category}
                    onChange={(e) => setCategory(e.target.value as ProjectCategory)}
                    className="w-full px-3 py-2.5 text-sm bg-[#FAFAFA] dark:bg-[#090E1A] border border-zinc-200 dark:border-slate-700 rounded-lg focus:outline-none focus:border-blue-700"
                  >
                    {PROJECT_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="proj-theme" className="block text-xs font-semibold text-zinc-700 dark:text-slate-300">
                    Fallback Card Theme
                  </label>
                  <select
                    id="proj-theme"
                    value={visualTheme}
                    onChange={(e) => setVisualTheme(e.target.value as VisualTheme)}
                    className="w-full px-3 py-2.5 text-sm bg-[#FAFAFA] dark:bg-[#090E1A] border border-zinc-200 dark:border-slate-700 rounded-lg focus:outline-none focus:border-blue-700"
                  >
                    {VISUAL_THEMES.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label htmlFor="proj-price" className="block text-xs font-semibold text-zinc-700 dark:text-slate-300">
                    Price Label
                  </label>
                  <input
                    id="proj-price"
                    type="text"
                    required
                    maxLength={40}
                    value={priceLabel}
                    onChange={(e) => setPriceLabel(e.target.value)}
                    placeholder="$499 or ৳15,000"
                    className="w-full px-3.5 py-2.5 text-sm bg-[#FAFAFA] dark:bg-[#090E1A] border border-zinc-200 dark:border-slate-700 rounded-lg focus:outline-none focus:border-blue-700"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="proj-delivery"
                    className="block text-xs font-semibold text-zinc-700 dark:text-slate-300"
                  >
                    Delivery Time
                  </label>
                  <input
                    id="proj-delivery"
                    type="text"
                    required
                    maxLength={40}
                    value={deliveryTime}
                    onChange={(e) => setDeliveryTime(e.target.value)}
                    placeholder="4 Days"
                    className="w-full px-3.5 py-2.5 text-sm bg-[#FAFAFA] dark:bg-[#090E1A] border border-zinc-200 dark:border-slate-700 rounded-lg focus:outline-none focus:border-blue-700"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="proj-stack" className="block text-xs font-semibold text-zinc-700 dark:text-slate-300">
                  Tech Stack (comma separated, max 8)
                </label>
                <input
                  id="proj-stack"
                  type="text"
                  value={techStackInput}
                  onChange={(e) => setTechStackInput(e.target.value)}
                  placeholder="React, Laravel, PHP, Tailwind CSS"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FAFAFA] dark:bg-[#090E1A] border border-zinc-200 dark:border-slate-700 rounded-lg focus:outline-none focus:border-blue-700"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="proj-live" className="block text-xs font-semibold text-zinc-700 dark:text-slate-300">
                  Live Demo URL (optional)
                </label>
                <input
                  id="proj-live"
                  type="url"
                  maxLength={300}
                  value={liveUrl}
                  onChange={(e) => setLiveUrl(e.target.value)}
                  placeholder="https://demo.yourdomain.com"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FAFAFA] dark:bg-[#090E1A] border border-zinc-200 dark:border-slate-700 rounded-lg focus:outline-none focus:border-blue-700"
                />
              </div>

              {/* Screenshot Upload or URL */}
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-zinc-700 dark:text-slate-300">
                  Project Screenshot (Upload File or Paste Image URL)
                </label>
                <div className="flex items-center gap-2">
                  <label className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold bg-zinc-100 hover:bg-zinc-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-[#09090B] dark:text-white rounded-lg cursor-pointer shrink-0 transition-colors">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload Image</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageFileUpload}
                      className="sr-only"
                    />
                  </label>
                  <input
                    type="text"
                    value={thumbnailUrl.startsWith('data:') ? '' : thumbnailUrl}
                    onChange={(e) => setThumbnailUrl(e.target.value)}
                    placeholder="Or paste https://... image URL"
                    className="w-full px-3 py-2 text-xs bg-[#FAFAFA] dark:bg-[#090E1A] border border-zinc-200 dark:border-slate-700 rounded-lg focus:outline-none focus:border-blue-700"
                  />
                  {thumbnailUrl && (
                    <button
                      type="button"
                      onClick={() => setThumbnailUrl('')}
                      className="text-xs text-red-600 hover:underline shrink-0 cursor-pointer"
                    >
                      Clear
                    </button>
                  )}
                </div>

                <ProjectArtwork
                  title={title || 'New Website Preview'}
                  category={category}
                  thumbnailUrl={thumbnailUrl}
                  visualTheme={visualTheme}
                  className="aspect-[16/10] w-full rounded-xl border border-zinc-200 dark:border-slate-700"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="proj-desc" className="block text-xs font-semibold text-zinc-700 dark:text-slate-300">
                  Description (10–600 characters)
                </label>
                <textarea
                  id="proj-desc"
                  required
                  minLength={10}
                  maxLength={600}
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe the website's business goal, key features, and included admin panel..."
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FAFAFA] dark:bg-[#090E1A] border border-zinc-200 dark:border-slate-700 rounded-lg focus:outline-none focus:border-blue-700"
                />
              </div>

              <div className="flex items-center gap-6 pt-1">
                <label className="inline-flex items-center gap-2 text-xs font-medium text-zinc-700 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isPublished}
                    onChange={(e) => setIsPublished(e.target.checked)}
                    className="rounded border-zinc-300"
                  />
                  <span>Publish immediately</span>
                </label>
                <label className="inline-flex items-center gap-2 text-xs font-medium text-zinc-700 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={featured}
                    onChange={(e) => setFeatured(e.target.checked)}
                    className="rounded border-zinc-300"
                  />
                  <span>Featured project</span>
                </label>
              </div>

              {projectError && (
                <p role="alert" className="text-xs font-medium text-red-600">
                  {projectError}
                </p>
              )}
              {projectStatus && (
                <div className="flex items-center gap-1.5 text-xs font-medium text-[#15803D]">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{projectStatus}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={projectSaving}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#09090B] rounded-lg hover:bg-blue-700 dark:bg-blue-600 dark:hover:bg-blue-500 disabled:opacity-60 transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>
                  {projectSaving
                    ? 'Publishing...'
                    : editingId
                      ? 'Save Project Changes'
                      : 'Upload Project to User Panel'}
                </span>
              </button>
            </form>

            {/* Uploaded Projects List */}
            <div className="lg:col-span-7 space-y-4">
              {loadingAdminData && (
                <p className="text-sm text-zinc-500">Loading projects...</p>
              )}

              {!loadingAdminData && adminProjects.length === 0 && (
                <div className="bg-white dark:bg-[#0F172A] border border-zinc-200 dark:border-slate-800 rounded-2xl p-8 text-center space-y-4">
                  <h3 className="font-display text-lg font-bold text-[#09090B] dark:text-white">
                    No custom projects uploaded yet
                  </h3>
                  <p className="text-sm text-zinc-600 dark:text-slate-400 max-w-md mx-auto">
                    Upload a new project using the form, or import the 6 signature projects from
                    your studio showcase in one click.
                  </p>
                  <button
                    type="button"
                    disabled={seedingStarter}
                    onClick={handleImportSignatureProjects}
                    className="px-5 py-2.5 text-sm font-semibold bg-blue-700 text-white rounded-lg hover:bg-blue-800 disabled:opacity-60 transition-colors cursor-pointer"
                  >
                    {seedingStarter ? 'Importing...' : 'Import 6 Signature Projects'}
                  </button>
                </div>
              )}

              {adminProjects.map((proj) => (
                <div
                  key={proj.id}
                  className="bg-white dark:bg-[#0F172A] border border-zinc-200 dark:border-slate-800 rounded-2xl p-4 flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between"
                >
                  <div className="flex items-center gap-4 min-w-0 flex-1">
                    <ProjectArtwork
                      title={proj.title}
                      category={proj.category}
                      thumbnailUrl={proj.thumbnailUrl}
                      visualTheme={proj.visualTheme}
                      className="w-28 h-20 rounded-xl shrink-0"
                    />
                    <div className="min-w-0 space-y-1">
                      <p className="text-xs text-zinc-500 truncate">
                        {proj.category} · {proj.priceLabel} ·{' '}
                        {proj.isPublished ? 'Published' : 'Hidden Draft'}
                      </p>
                      <h3 className="font-display text-base font-bold text-[#09090B] dark:text-white truncate">
                        {proj.title}
                      </h3>
                      <p className="text-xs text-zinc-600 dark:text-slate-400 line-clamp-1">{proj.description}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                    <button
                      type="button"
                      onClick={() => void handleTogglePublished(proj)}
                      title={proj.isPublished ? 'Hide from public' : 'Publish to public'}
                      className="p-2 rounded-lg border border-zinc-200 dark:border-slate-700 text-zinc-600 dark:text-slate-400 hover:bg-zinc-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      {proj.isPublished ? (
                        <Eye className="w-4 h-4" />
                      ) : (
                        <EyeOff className="w-4 h-4" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleEditProject(proj)}
                      title="Edit project"
                      className="p-2 rounded-lg border border-zinc-200 dark:border-slate-700 text-zinc-600 dark:text-slate-400 hover:bg-zinc-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>

                    {confirmDeleteId === proj.id ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => void handleDeleteProject(proj.id)}
                          className="px-2.5 py-1.5 text-xs font-semibold bg-red-600 text-white rounded-lg hover:bg-red-700 cursor-pointer"
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2 py-1.5 text-xs text-zinc-600 dark:text-slate-400 hover:underline cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(proj.id)}
                        title="Delete project"
                        className="p-2 rounded-lg border border-zinc-200 dark:border-slate-700 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 2: WHATSAPP & STUDIO SETTINGS */}
        {activeTab === 'settings' && (
          <form
            onSubmit={handleSaveSettings}
            className="bg-white dark:bg-[#0F172A] border border-zinc-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 max-w-3xl space-y-6"
          >
            <div className="space-y-1">
              <h2 className="font-display text-xl font-bold text-[#09090B] dark:text-white">
                WhatsApp Link &amp; Studio Settings
              </h2>
              <p className="text-sm text-zinc-600 dark:text-slate-400">
                Changes saved here sync in real time to every button on the User Panel.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-[#FAFAFA] dark:bg-[#090E1A] border border-zinc-200 dark:border-slate-700 space-y-3">
              <div className="space-y-1.5">
                <label
                  htmlFor="set-whatsapp"
                  className="block text-xs font-semibold text-zinc-700 dark:text-slate-300"
                >
                  WhatsApp Phone Number or Full WhatsApp Link
                </label>
                <input
                  id="set-whatsapp"
                  type="text"
                  required
                  value={whatsappInput}
                  onChange={(e) => setWhatsappInput(e.target.value)}
                  placeholder="e.g. 8801712345678 or https://wa.me/8801712345678"
                  className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-[#0F172A] border border-zinc-200 dark:border-slate-800 rounded-lg font-mono focus:outline-none focus:border-blue-700"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-zinc-600 dark:text-slate-400">
                  Resolved link:{' '}
                  <strong className="font-mono text-[#09090B] dark:text-white">
                    {liveWhatsAppPreview.isValid
                      ? liveWhatsAppPreview.whatsappUrl
                      : 'Enter valid number with country code'}
                  </strong>
                </span>
                {liveWhatsAppPreview.isValid && (
                  <a
                    href={buildWhatsAppHref({
                      ...settings,
                      whatsappUrl: liveWhatsAppPreview.whatsappUrl,
                      whatsappPrefill,
                    })}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[#15803D] font-semibold hover:underline"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>Test WhatsApp Link</span>
                  </a>
                )}
              </div>

              <div className="space-y-1.5 pt-2">
                <label
                  htmlFor="set-prefill"
                  className="block text-xs font-semibold text-zinc-700 dark:text-slate-300"
                >
                  Default Pre-filled WhatsApp Greeting
                </label>
                <input
                  id="set-prefill"
                  type="text"
                  maxLength={300}
                  value={whatsappPrefill}
                  onChange={(e) => setWhatsappPrefill(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-[#0F172A] border border-zinc-200 dark:border-slate-800 rounded-lg focus:outline-none focus:border-blue-700"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="set-name" className="block text-xs font-semibold text-zinc-700 dark:text-slate-300">
                  Studio Name
                </label>
                <input
                  id="set-name"
                  type="text"
                  required
                  maxLength={80}
                  value={studioName}
                  onChange={(e) => setStudioName(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FAFAFA] dark:bg-[#090E1A] border border-zinc-200 dark:border-slate-700 rounded-lg focus:outline-none focus:border-blue-700"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="set-tagline"
                  className="block text-xs font-semibold text-zinc-700 dark:text-slate-300"
                >
                  Studio Tagline
                </label>
                <input
                  id="set-tagline"
                  type="text"
                  maxLength={100}
                  value={studioTagline}
                  onChange={(e) => setStudioTagline(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FAFAFA] dark:bg-[#090E1A] border border-zinc-200 dark:border-slate-700 rounded-lg focus:outline-none focus:border-blue-700"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="set-hero-title" className="block text-xs font-semibold text-zinc-700 dark:text-slate-300">
                Hero Headline
              </label>
              <input
                id="set-hero-title"
                type="text"
                required
                maxLength={140}
                value={heroTitle}
                onChange={(e) => setHeroTitle(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-[#FAFAFA] dark:bg-[#090E1A] border border-zinc-200 dark:border-slate-700 rounded-lg focus:outline-none focus:border-blue-700"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="set-hero-sub" className="block text-xs font-semibold text-zinc-700 dark:text-slate-300">
                Hero Description
              </label>
              <textarea
                id="set-hero-sub"
                rows={3}
                maxLength={320}
                value={heroSubtitle}
                onChange={(e) => setHeroSubtitle(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-[#FAFAFA] dark:bg-[#090E1A] border border-zinc-200 dark:border-slate-700 rounded-lg focus:outline-none focus:border-blue-700"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="set-email" className="block text-xs font-semibold text-zinc-700 dark:text-slate-300">
                  Contact Email
                </label>
                <input
                  id="set-email"
                  type="email"
                  maxLength={120}
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FAFAFA] dark:bg-[#090E1A] border border-zinc-200 dark:border-slate-700 rounded-lg focus:outline-none focus:border-blue-700"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="set-fb" className="block text-xs font-semibold text-zinc-700 dark:text-slate-300">
                  Facebook URL
                </label>
                <input
                  id="set-fb"
                  type="url"
                  maxLength={300}
                  value={facebookUrl}
                  onChange={(e) => setFacebookUrl(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FAFAFA] dark:bg-[#090E1A] border border-zinc-200 dark:border-slate-700 rounded-lg focus:outline-none focus:border-blue-700"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="set-yt" className="block text-xs font-semibold text-zinc-700 dark:text-slate-300">
                  YouTube URL
                </label>
                <input
                  id="set-yt"
                  type="url"
                  maxLength={300}
                  value={youtubeUrl}
                  onChange={(e) => setYoutubeUrl(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FAFAFA] dark:bg-[#090E1A] border border-zinc-200 dark:border-slate-700 rounded-lg focus:outline-none focus:border-blue-700"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="set-tg" className="block text-xs font-semibold text-zinc-700 dark:text-slate-300">
                  Telegram URL
                </label>
                <input
                  id="set-tg"
                  type="url"
                  maxLength={300}
                  value={telegramUrl}
                  onChange={(e) => setTelegramUrl(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FAFAFA] dark:bg-[#090E1A] border border-zinc-200 dark:border-slate-700 rounded-lg focus:outline-none focus:border-blue-700"
                />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <label htmlFor="set-li" className="block text-xs font-semibold text-zinc-700 dark:text-slate-300">
                  LinkedIn URL
                </label>
                <input
                  id="set-li"
                  type="url"
                  maxLength={300}
                  value={linkedinUrl}
                  onChange={(e) => setLinkedinUrl(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FAFAFA] dark:bg-[#090E1A] border border-zinc-200 dark:border-slate-700 rounded-lg focus:outline-none focus:border-blue-700"
                />
              </div>
            </div>

            {settingsError && (
              <p role="alert" className="text-sm font-medium text-red-600">
                {settingsError}
              </p>
            )}
            {settingsStatus && (
              <div className="flex items-center gap-2 text-sm font-medium text-[#15803D]">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{settingsStatus}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={settingsSaving}
              className="px-6 py-3 text-sm font-semibold text-white bg-[#09090B] rounded-lg hover:bg-blue-700 dark:bg-blue-600 dark:hover:bg-blue-500 disabled:opacity-60 transition-colors cursor-pointer"
            >
              {settingsSaving ? 'Saving Settings...' : 'Save WhatsApp & Studio Settings'}
            </button>
          </form>
        )}

        {/* TAB 3: CLIENT INQUIRIES */}
        {activeTab === 'inquiries' && (
          <div className="space-y-4">
            {inquiries.length === 0 && (
              <div className="bg-white dark:bg-[#0F172A] border border-zinc-200 dark:border-slate-800 rounded-2xl p-10 text-center space-y-2">
                <h3 className="font-display text-lg font-bold text-[#09090B] dark:text-white">
                  No inquiries submitted yet
                </h3>
                <p className="text-sm text-zinc-600 dark:text-slate-400">
                  Inquiries sent from the Contact form on the User Panel appear here in real time.
                </p>
              </div>
            )}
            {inquiries.map((inq) => (
              <div
                key={inq.id}
                className="bg-white dark:bg-[#0F172A] border border-zinc-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <p className="text-xs text-zinc-500">
                    {inq.projectType} · {inq.budget} · Status: {inq.status}
                  </p>
                  <h3 className="font-display text-base font-bold text-[#09090B] dark:text-white">
                    {inq.clientName} ({inq.contactInfo})
                  </h3>
                  <p className="text-sm text-zinc-600 dark:text-slate-400">{inq.message}</p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {inq.status === 'new' && (
                    <button
                      type="button"
                      onClick={() => void handleUpdateInquiryStatus(inq.id, 'contacted')}
                      className="px-3 py-1.5 text-xs font-semibold bg-zinc-100 hover:bg-zinc-200 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-200 rounded-lg cursor-pointer transition-colors"
                    >
                      Mark Contacted
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => void handleDeleteInquiry(inq.id)}
                    className="p-2 rounded-lg border border-zinc-200 dark:border-slate-700 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
                    title="Delete inquiry"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
