import { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, ExternalLink, MessageCircle, Search, X } from 'lucide-react';
import {
  PROJECT_CATEGORIES,
  type PortfolioProject,
  type SiteSettings,
} from '../types/studio';
import { buildWhatsAppHref } from '../lib/whatsapp';
import { ProjectArtwork } from './ProjectArtwork';

interface PortfolioSectionProps {
  projects: PortfolioProject[];
  settings: SiteSettings;
  loading: boolean;
  usingStarterShowcase: boolean;
}

export function PortfolioSection({
  projects,
  settings,
  loading,
  usingStarterShowcase,
}: PortfolioSectionProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeProject, setActiveProject] = useState<PortfolioProject | null>(null);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setActiveProject(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return projects.filter((project) => {
      const matchesCategory =
        selectedCategory === 'All' || project.category === selectedCategory;
      const matchesSearch =
        !q ||
        project.title.toLowerCase().includes(q) ||
        project.description.toLowerCase().includes(q) ||
        project.techStack.some((t) => t.toLowerCase().includes(q));
      return matchesCategory && matchesSearch;
    });
  }, [projects, selectedCategory, searchQuery]);

  return (
    <section
      id="portfolio"
      className="py-16 lg:py-24 bg-[#FAFAFA] dark:bg-[#070B14] border-b border-zinc-200 dark:border-slate-800 transition-colors duration-200"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-zinc-200 dark:border-slate-800">
          <div className="space-y-2 max-w-2xl">
            <p className="text-sm font-medium text-blue-700 dark:text-sky-400">
              Selected Portfolio
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#09090B] dark:text-white text-balance">
              Production websites built for speed, trust, and conversion.
            </h2>
          </div>

          {/* Search Input */}
          <div className="relative w-full lg:w-72 shrink-0">
            <Search className="w-4 h-4 text-zinc-400 dark:text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search projects or stack..."
              aria-label="Search portfolio projects"
              className="w-full pl-10 pr-4 py-2.5 text-sm bg-white dark:bg-[#0F172A] border border-zinc-200 dark:border-slate-800 rounded-lg text-[#09090B] dark:text-slate-100 placeholder:text-zinc-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-blue-700 dark:focus:border-sky-400"
            />
          </div>
        </div>

        {/* Category Filter Tabs (Functional Segmented Buttons) */}
        <div className="pt-6 pb-10 flex items-center gap-2 overflow-x-auto">
          <button
            type="button"
            onClick={() => setSelectedCategory('All')}
            className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              selectedCategory === 'All'
                ? 'bg-[#09090B] text-white dark:bg-blue-600 dark:text-white'
                : 'bg-white dark:bg-[#0F172A] text-zinc-600 dark:text-slate-300 border border-zinc-200 dark:border-slate-800 hover:text-[#09090B] dark:hover:text-white'
            }`}
          >
            All Projects ({projects.length})
          </button>
          {PROJECT_CATEGORIES.map((category) => (
            <button
              key={category}
              type="button"
              onClick={() => setSelectedCategory(category)}
              className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                selectedCategory === category
                  ? 'bg-[#09090B] text-white dark:bg-blue-600 dark:text-white'
                  : 'bg-white dark:bg-[#0F172A] text-zinc-600 dark:text-slate-300 border border-zinc-200 dark:border-slate-800 hover:text-[#09090B] dark:hover:text-white'
              }`}
            >
              {category}
            </button>
          ))}
        </div>

        {/* Loading State */}
        {loading && (
          <div className="grid grid-cols-2 gap-3 sm:gap-6">
            {[1, 2, 3, 4].map((item) => (
              <div
                key={item}
                className="bg-white dark:bg-[#0F172A] border border-zinc-200 dark:border-slate-800 rounded-2xl p-3 sm:p-4 space-y-4 animate-pulse"
              >
                <div className="aspect-[16/10] rounded-xl bg-zinc-200 dark:bg-slate-800" />
                <div className="h-4 w-2/3 bg-zinc-200 dark:bg-slate-800 rounded" />
                <div className="h-3 w-full bg-zinc-100 dark:bg-slate-800/70 rounded" />
              </div>
            ))}
          </div>
        )}

        {/* Empty Filter State */}
        {!loading && filteredProjects.length === 0 && (
          <div className="bg-white dark:bg-[#0F172A] border border-zinc-200 dark:border-slate-800 rounded-2xl p-12 text-center space-y-3">
            <h3 className="font-display text-lg font-semibold text-[#09090B] dark:text-white">
              No matching websites found
            </h3>
            <p className="text-sm text-zinc-600 dark:text-slate-400 max-w-md mx-auto">
              Try clearing your search filter or selecting another project category.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('All');
                setSearchQuery('');
              }}
              className="px-4 py-2 text-sm font-medium bg-[#09090B] dark:bg-blue-600 text-white rounded-lg hover:bg-zinc-800 dark:hover:bg-blue-700 transition-colors cursor-pointer"
            >
              Show All Projects
            </button>
          </div>
        )}

        {/* Project Grid (2-by-2 Side-by-Side) */}
        {!loading && filteredProjects.length > 0 && (
          <div className="grid grid-cols-2 gap-3 sm:gap-6">
            {filteredProjects.map((project) => {
              const orderHref = buildWhatsAppHref(
                settings,
                `Hello ${settings.studioName}, I am interested in "${project.title}" (${project.priceLabel}). Please share live demo & setup details.`,
              );

              return (
                <article
                  key={project.id}
                  className="group bg-white dark:bg-[#0F172A] border border-zinc-200 dark:border-slate-800 rounded-2xl p-3 sm:p-5 flex flex-col justify-between transition-transform duration-200 hover:-translate-y-0.5"
                >
                  <div>
                    <button
                      type="button"
                      onClick={() => setActiveProject(project)}
                      className="w-full text-left block focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 rounded-xl cursor-pointer"
                    >
                      <ProjectArtwork
                        title={project.title}
                        category={project.category}
                        thumbnailUrl={project.thumbnailUrl}
                        visualTheme={project.visualTheme}
                        className="aspect-[16/10] w-full rounded-xl"
                      />
                    </button>

                    <div className="pt-3 sm:pt-4 space-y-1.5 sm:space-y-2">
                      {/* Clean unboxed metadata */}
                      <div className="flex items-center justify-between gap-2 text-[11px] sm:text-xs text-zinc-500 dark:text-slate-400">
                        <span className="truncate">
                          {project.category}
                          <span aria-hidden="true" className="hidden sm:inline mx-1.5">
                            ·
                          </span>
                          <span className="hidden sm:inline">{project.deliveryTime}</span>
                        </span>
                        <span className="font-mono font-semibold text-[#09090B] dark:text-white tabular-nums shrink-0">
                          {project.priceLabel}
                        </span>
                      </div>

                      <h3 className="font-display text-sm sm:text-lg font-bold tracking-tight text-[#09090B] dark:text-white">
                        <button
                          type="button"
                          onClick={() => setActiveProject(project)}
                          className="text-left hover:text-blue-700 dark:hover:text-sky-400 transition-colors cursor-pointer line-clamp-1"
                        >
                          {project.title}
                        </button>
                      </h3>

                      <p className="text-xs sm:text-sm text-zinc-600 dark:text-slate-400 leading-relaxed line-clamp-2">
                        {project.description}
                      </p>

                      {project.techStack.length > 0 && (
                        <p className="hidden sm:block text-xs text-zinc-500 dark:text-slate-400 pt-1 truncate">
                          {project.techStack.join(' · ')}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Card Footer Actions */}
                  <div className="mt-3 sm:mt-5 pt-3 sm:pt-4 border-t border-zinc-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setActiveProject(project)}
                      className="inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-[#09090B] dark:text-slate-200 hover:text-blue-700 dark:hover:text-sky-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>Details</span>
                      <ArrowUpRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                    </button>

                    <a
                      href={orderHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 sm:py-2 text-[11px] sm:text-xs font-semibold text-white bg-[#16A34A] rounded-lg hover:bg-[#15803D] transition-colors whitespace-nowrap shrink-0"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>Order</span>
                    </a>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {usingStarterShowcase && (
          <p className="mt-6 text-xs text-zinc-500 dark:text-slate-400">
            Showing studio starter catalog. Upload projects in the Admin Panel to replace or expand this showcase.
          </p>
        )}
      </div>

      {/* Project Inspection Modal */}
      {activeProject && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activeProject.title}
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setActiveProject(null)}
        >
          <div
            className="bg-white dark:bg-[#0F172A] border border-zinc-200 dark:border-slate-800 rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1">
                <p className="text-xs font-medium text-zinc-500 dark:text-slate-400">
                  {activeProject.category} · Ready in {activeProject.deliveryTime}
                </p>
                <h3 className="font-display text-2xl font-bold tracking-tight text-[#09090B] dark:text-white">
                  {activeProject.title}
                </h3>
              </div>
              <button
                type="button"
                aria-label="Close project details"
                onClick={() => setActiveProject(null)}
                className="w-10 h-10 rounded-lg border border-zinc-200 dark:border-slate-700 flex items-center justify-center text-zinc-600 dark:text-slate-300 hover:bg-zinc-100 dark:hover:bg-slate-800 hover:text-[#09090B] dark:hover:text-white transition-colors shrink-0 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <ProjectArtwork
              title={activeProject.title}
              category={activeProject.category}
              thumbnailUrl={activeProject.thumbnailUrl}
              visualTheme={activeProject.visualTheme}
              className="aspect-[16/9] w-full rounded-xl"
            />

            <div className="space-y-4">
              <p className="text-sm sm:text-base text-zinc-700 dark:text-slate-300 leading-relaxed">
                {activeProject.description}
              </p>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 py-4 border-y border-zinc-200 dark:border-slate-800">
                <div>
                  <p className="text-xs text-zinc-500 dark:text-slate-400">Package Price</p>
                  <p className="font-mono font-semibold text-base text-[#09090B] dark:text-white tabular-nums mt-0.5">
                    {activeProject.priceLabel}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-zinc-500 dark:text-slate-400">Delivery Window</p>
                  <p className="font-medium text-sm text-[#09090B] dark:text-slate-100 mt-0.5">
                    {activeProject.deliveryTime}
                  </p>
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <p className="text-xs text-zinc-500 dark:text-slate-400">Tech Stack</p>
                  <p className="font-medium text-sm text-[#09090B] dark:text-slate-100 mt-0.5">
                    {activeProject.techStack.join(', ') || 'Custom Stack'}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              {activeProject.liveUrl ? (
                <a
                  href={activeProject.liveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-[#09090B] dark:text-white bg-zinc-100 dark:bg-slate-800 rounded-lg hover:bg-zinc-200 dark:hover:bg-slate-700 transition-colors"
                >
                  <span>Open Live Demo</span>
                  <ExternalLink className="w-4 h-4" />
                </a>
              ) : (
                <span className="text-xs text-zinc-500 dark:text-slate-400">
                  Request a private walkthrough link directly on WhatsApp.
                </span>
              )}

              <a
                href={buildWhatsAppHref(
                  settings,
                  `Hello ${settings.studioName}, I want to order "${activeProject.title}" (${activeProject.priceLabel}). Please let me know the next steps.`,
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#16A34A] rounded-lg hover:bg-[#15803D] transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Order via WhatsApp</span>
              </a>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
