import { useState } from 'react';
import { Menu, MessageCircle, X } from 'lucide-react';
import type { SiteSettings } from '../types/studio';
import { buildWhatsAppHref } from '../lib/whatsapp';

interface HeaderProps {
  settings: SiteSettings;
  activeView: 'public' | 'admin';
  onGoHome: () => void;
}

export function Header({ settings, activeView, onGoHome }: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const whatsappHref = buildWhatsAppHref(settings);

  const handleNavClick = () => {
    if (activeView === 'admin') {
      onGoHome();
    }
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 dark:bg-[#0B1120]/95 backdrop-blur-md border-b border-zinc-200 dark:border-slate-800 transition-colors duration-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <a
          href="/#top"
          onClick={(e) => {
            if (activeView === 'admin') {
              e.preventDefault();
              onGoHome();
            }
            setMobileMenuOpen(false);
          }}
          className="font-display text-lg font-extrabold tracking-tight text-[#09090B] dark:text-white whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
        >
          {settings.studioName}
        </a>

        {/* Zone 2: 4 Clean Customer-Facing Single-Line Nav Links */}
        <nav
          aria-label="Primary Navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-zinc-600 dark:text-slate-300"
        >
          <a
            href="/#portfolio"
            onClick={handleNavClick}
            className="hover:text-[#09090B] dark:hover:text-white transition-colors whitespace-nowrap shrink-0 py-1 border-b border-transparent hover:border-zinc-900 dark:hover:border-white"
          >
            Portfolio
          </a>
          <a
            href="/#capabilities"
            onClick={handleNavClick}
            className="hover:text-[#09090B] dark:hover:text-white transition-colors whitespace-nowrap shrink-0 py-1 border-b border-transparent hover:border-zinc-900 dark:hover:border-white"
          >
            Services
          </a>
          <a
            href="/#showcase"
            onClick={handleNavClick}
            className="hover:text-[#09090B] dark:hover:text-white transition-colors whitespace-nowrap shrink-0 py-1 border-b border-transparent hover:border-zinc-900 dark:hover:border-white"
          >
            Showcase
          </a>
          <a
            href="/#contact"
            onClick={handleNavClick}
            className="hover:text-[#09090B] dark:hover:text-white transition-colors whitespace-nowrap shrink-0 py-1 border-b border-transparent hover:border-zinc-900 dark:hover:border-white"
          >
            Contact
          </a>
        </nav>

        {/* Zone 3: 1 Primary Action + Mobile Menu Trigger */}
        <div className="flex items-center gap-3 shrink-0">
          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#16A34A] rounded-lg hover:bg-[#15803D] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#16A34A]"
          >
            <MessageCircle className="w-4 h-4 shrink-0" />
            <span>WhatsApp Contact</span>
          </a>

          <button
            type="button"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg border border-zinc-200 dark:border-slate-700 text-zinc-700 dark:text-slate-200 hover:bg-zinc-100 dark:hover:bg-slate-800 transition-colors"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown Navigation */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-zinc-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] px-4 py-4 space-y-2">
          <a
            href="/#portfolio"
            onClick={handleNavClick}
            className="block px-3 py-2.5 text-sm font-medium text-zinc-800 dark:text-slate-200 rounded-lg hover:bg-zinc-100 dark:hover:bg-slate-800"
          >
            Portfolio
          </a>
          <a
            href="/#capabilities"
            onClick={handleNavClick}
            className="block px-3 py-2.5 text-sm font-medium text-zinc-800 dark:text-slate-200 rounded-lg hover:bg-zinc-100 dark:hover:bg-slate-800"
          >
            Services
          </a>
          <a
            href="/#showcase"
            onClick={handleNavClick}
            className="block px-3 py-2.5 text-sm font-medium text-zinc-800 dark:text-slate-200 rounded-lg hover:bg-zinc-100 dark:hover:bg-slate-800"
          >
            Showcase
          </a>
          <a
            href="/#contact"
            onClick={handleNavClick}
            className="block px-3 py-2.5 text-sm font-medium text-zinc-800 dark:text-slate-200 rounded-lg hover:bg-zinc-100 dark:hover:bg-slate-800"
          >
            Contact
          </a>
        </div>
      )}
    </header>
  );
}
