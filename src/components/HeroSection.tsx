import { MessageCircle, Moon, Sun } from 'lucide-react';
import type { SiteSettings } from '../types/studio';
import { buildWhatsAppHref } from '../lib/whatsapp';

interface HeroSectionProps {
  settings: SiteSettings;
  projectCount: number;
  theme: 'light' | 'dark';
  onChangeTheme: (theme: 'light' | 'dark') => void;
}

const TOP_BANNER_IMAGE =
  '/assets/aistudio/file_00000000b1908208ad310d1dc328a417_5f43d036.png';

export function HeroSection({ settings, theme, onChangeTheme }: HeroSectionProps) {
  const whatsappHref = buildWhatsAppHref(settings);

  return (
    <section
      id="top"
      className="bg-white dark:bg-[#0B1120] border-b border-zinc-200 dark:border-slate-800 transition-colors duration-200"
    >
      <div
        id="showcase"
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 pb-8 sm:pt-7 sm:pb-10"
      >
        {/* White / Dark Theme Switcher Toolbar */}
        <div className="flex items-center justify-between gap-4 pb-4">
          <p className="text-xs sm:text-sm font-medium text-zinc-500 dark:text-slate-400">
            {settings.studioName} · {settings.studioTagline}
          </p>

          <div
            role="group"
            aria-label="Theme mode"
            className="inline-flex items-center gap-1 p-1 rounded-lg bg-zinc-100 dark:bg-slate-900 border border-zinc-200 dark:border-slate-800"
          >
            <button
              type="button"
              onClick={() => onChangeTheme('light')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                theme === 'light'
                  ? 'bg-white text-[#09090B] shadow-xs'
                  : 'text-zinc-600 dark:text-slate-400 hover:text-[#09090B] dark:hover:text-white'
              }`}
            >
              <Sun className="w-3.5 h-3.5" />
              <span>White</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeTheme('dark')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                theme === 'dark'
                  ? 'bg-[#0F172A] text-white border border-slate-700'
                  : 'text-zinc-600 dark:text-slate-400 hover:text-[#09090B] dark:hover:text-white'
              }`}
            >
              <Moon className="w-3.5 h-3.5" />
              <span>Dark</span>
            </button>
          </div>
        </div>

        {/* Top Full-Width Adjusted Banner */}
        <div className="w-full overflow-hidden rounded-2xl border border-zinc-200 dark:border-slate-800 bg-[#060F24]">
          <img
            src={TOP_BANNER_IMAGE}
            alt="MJ LAB — Md Naym Hasan Professional Website Developer Banner"
            referrerPolicy="no-referrer"
            className="w-full h-auto block object-contain"
          />
        </div>

        {/* Centered WhatsApp Contact Button Directly Below Banner */}
        <div className="mt-6 flex justify-center">
          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2.5 px-7 py-3.5 text-sm sm:text-base font-semibold text-white bg-[#16A34A] rounded-xl hover:bg-[#15803D] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#16A34A]"
          >
            <MessageCircle className="w-5 h-5 shrink-0" />
            <span>Contact on WhatsApp</span>
          </a>
        </div>
      </div>
    </section>
  );
}
