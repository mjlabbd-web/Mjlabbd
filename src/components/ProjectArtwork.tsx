import { useState } from 'react';
import { Globe, Layers, ShoppingBag, GraduationCap, TrendingUp, Gamepad2, ShieldCheck } from 'lucide-react';
import type { VisualTheme } from '../types/studio';

interface ProjectArtworkProps {
  title: string;
  category: string;
  thumbnailUrl?: string;
  visualTheme: VisualTheme;
  className?: string;
}

const THEME_PALETTES: Record<
  VisualTheme,
  {
    bg: string;
    accent: string;
    text: string;
    subtext: string;
    surface: string;
    label: string;
  }
> = {
  scania: {
    bg: 'from-[#07142B] via-[#0B224B] to-[#0E3373]',
    accent: 'bg-blue-500',
    text: 'text-white',
    subtext: 'text-blue-200',
    surface: 'bg-white/10 border-white/15',
    label: 'Investment Platform',
  },
  mjlab: {
    bg: 'from-[#090D16] via-[#0E1E40] to-[#132F6B]',
    accent: 'bg-sky-400',
    text: 'text-white',
    subtext: 'text-slate-300',
    surface: 'bg-white/10 border-white/15',
    label: 'Studio Showcase',
  },
  school: {
    bg: 'from-[#EEF2F7] via-[#F8FAFC] to-[#E2E8F0]',
    accent: 'bg-blue-700',
    text: 'text-slate-900',
    subtext: 'text-slate-600',
    surface: 'bg-white border-slate-200',
    label: 'Academy Portal',
  },
  sanetwork: {
    bg: 'from-[#0F172A] via-[#1E293B] to-[#0C4A6E]',
    accent: 'bg-cyan-400',
    text: 'text-white',
    subtext: 'text-slate-300',
    surface: 'bg-white/10 border-white/15',
    label: 'Mobile & Retail',
  },
  nextearn: {
    bg: 'from-[#052E16] via-[#064E3B] to-[#065F46]',
    accent: 'bg-emerald-400',
    text: 'text-white',
    subtext: 'text-emerald-200',
    surface: 'bg-white/10 border-white/15',
    label: 'Growth Platform',
  },
  l7lottry: {
    bg: 'from-[#1E1035] via-[#311B5E] to-[#4C1D95]',
    accent: 'bg-amber-400',
    text: 'text-white',
    subtext: 'text-violet-200',
    surface: 'bg-white/10 border-white/15',
    label: 'Interactive Portal',
  },
  cobalt: {
    bg: 'from-[#0F172A] via-[#1E3A8A] to-[#1D4ED8]',
    accent: 'bg-blue-300',
    text: 'text-white',
    subtext: 'text-blue-100',
    surface: 'bg-white/10 border-white/15',
    label: 'Enterprise Web',
  },
  obsidian: {
    bg: 'from-[#09090B] via-[#18181B] to-[#27272A]',
    accent: 'bg-zinc-200',
    text: 'text-white',
    subtext: 'text-zinc-400',
    surface: 'bg-white/5 border-white/10',
    label: 'Custom Web App',
  },
  emerald: {
    bg: 'from-[#ECFDF5] via-[#F0FDF4] to-[#D1FAE5]',
    accent: 'bg-emerald-700',
    text: 'text-emerald-950',
    subtext: 'text-emerald-700',
    surface: 'bg-white border-emerald-200',
    label: 'Commerce Store',
  },
};

function ThemeIcon({ theme, className }: { theme: VisualTheme; className?: string }) {
  switch (theme) {
    case 'scania':
      return <ShieldCheck className={className} />;
    case 'school':
      return <GraduationCap className={className} />;
    case 'sanetwork':
      return <ShoppingBag className={className} />;
    case 'nextearn':
      return <TrendingUp className={className} />;
    case 'l7lottry':
      return <Gamepad2 className={className} />;
    case 'mjlab':
      return <Layers className={className} />;
    default:
      return <Globe className={className} />;
  }
}

export function ProjectArtwork({
  title,
  category,
  thumbnailUrl,
  visualTheme,
  className = '',
}: ProjectArtworkProps) {
  const [imageFailed, setImageFailed] = useState(false);
  const palette = THEME_PALETTES[visualTheme] || THEME_PALETTES.cobalt;

  if (thumbnailUrl && !imageFailed) {
    return (
      <div className={`relative overflow-hidden bg-zinc-900 ${className}`}>
        <img
          src={thumbnailUrl}
          alt={title}
          referrerPolicy="no-referrer"
          onError={() => setImageFailed(true)}
          className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative overflow-hidden bg-gradient-to-br ${palette.bg} ${palette.text} p-5 flex flex-col justify-between select-none ${className}`}
    >
      {/* Top browser chrome */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 opacity-60">
          <span className="w-2 h-2 rounded-full bg-current" />
          <span className="w-2 h-2 rounded-full bg-current" />
          <span className="w-2 h-2 rounded-full bg-current" />
        </div>
        <span className={`text-[11px] font-mono tracking-tight ${palette.subtext} truncate`}>
          {category}
        </span>
      </div>

      {/* Center bespoke mini-interface layout */}
      <div className="my-auto py-3 grid grid-cols-12 gap-3 items-center">
        <div className="col-span-7 space-y-2">
          <div className="flex items-center gap-2">
            <div className={`w-7 h-7 rounded-lg ${palette.surface} border flex items-center justify-center shrink-0`}>
              <ThemeIcon theme={visualTheme} className="w-4 h-4" />
            </div>
            <span className={`text-[11px] font-medium ${palette.subtext} truncate`}>
              {palette.label}
            </span>
          </div>
          <p className="font-display font-bold text-base sm:text-lg leading-tight tracking-tight line-clamp-2">
            {title}
          </p>
          <div className="flex items-center gap-1.5 pt-1">
            <span className={`h-1.5 w-10 rounded-full ${palette.accent}`} />
            <span className="h-1.5 w-5 rounded-full bg-current opacity-20" />
          </div>
        </div>

        {/* Right miniature UI widget card */}
        <div className={`col-span-5 rounded-xl border ${palette.surface} p-2.5 space-y-2`}>
          <div className="flex items-center justify-between">
            <span className="h-2 w-8 rounded bg-current opacity-30" />
            <span className={`h-2 w-4 rounded ${palette.accent}`} />
          </div>
          {visualTheme === 'nextearn' || visualTheme === 'scania' ? (
            <div className="flex items-end gap-1 h-11 pt-1">
              <div className="flex-1 h-4 rounded-sm bg-current opacity-20" />
              <div className="flex-1 h-6 rounded-sm bg-current opacity-35" />
              <div className="flex-1 h-8 rounded-sm bg-current opacity-55" />
              <div className={`flex-1 h-11 rounded-sm ${palette.accent}`} />
            </div>
          ) : (
            <div className="space-y-1.5 pt-0.5">
              <div className="h-2.5 w-full rounded bg-current opacity-20" />
              <div className="h-2.5 w-4/5 rounded bg-current opacity-15" />
              <div className="grid grid-cols-2 gap-1.5 pt-1">
                <div className="h-5 rounded bg-current opacity-15" />
                <div className={`h-5 rounded ${palette.accent} opacity-80`} />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Bottom baseline bar */}
      <div className={`flex items-center justify-between text-[11px] ${palette.subtext} border-t border-current/10 pt-2.5`}>
        <span>Responsive Desktop & Mobile</span>
        <span className="font-mono">Ready</span>
      </div>
    </div>
  );
}
