import { useState, type FormEvent } from 'react';
import { CheckCircle2, MessageCircle, Send } from 'lucide-react';
import { PROJECT_CATEGORIES, type SiteSettings } from '../types/studio';
import { buildWhatsAppHref } from '../lib/whatsapp';

interface CapabilitiesAndContactProps {
  settings: SiteSettings;
}

const CAPABILITIES = [
  {
    number: '01.',
    title: 'Conversion-Focused UI & Responsive Design',
    outcome:
      'Every storefront and landing page is crafted for clarity on desktop and mobile, turning visitor traffic into direct inquiries.',
  },
  {
    number: '02.',
    title: 'Full-Stack Engineering & Admin Dashboards',
    outcome:
      'Built on React, Laravel, PHP, and Supabase with clean admin controls so you can update projects, pricing, and links anytime.',
  },
  {
    number: '03.',
    title: 'Rapid Turnkey Deployment',
    outcome:
      'Choose a proven platform from our portfolio or commission a custom build—configured with your domain, branding, and payment flow.',
  },
  {
    number: '04.',
    title: 'Direct Source Code & Hosting Handover',
    outcome:
      'Zero vendor lock-in. You receive clean, documented code, deployment setup, and responsive support over WhatsApp.',
  },
];

const CORE_STACK = ['HTML5', 'CSS3', 'JavaScript', 'React', 'Laravel', 'PHP'];

export function CapabilitiesAndContact({ settings }: CapabilitiesAndContactProps) {
  const [clientName, setClientName] = useState('');
  const [contactInfo, setContactInfo] = useState('');
  const [projectType, setProjectType] = useState<string>(PROJECT_CATEGORIES[0]);
  const [budget, setBudget] = useState('$400 – $800');
  const [message, setMessage] = useState('');
  const [formError, setFormError] = useState('');
  const [savedNotice, setSavedNotice] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError('');
    setSavedNotice('');

    const trimmedName = clientName.trim();
    const trimmedContact = contactInfo.trim();
    const trimmedMessage = message.trim();

    if (trimmedName.length < 2 || trimmedName.length > 80) {
      setFormError('Please enter your name (2–80 characters).');
      return;
    }
    if (trimmedContact.length < 4 || trimmedContact.length > 120) {
      setFormError('Please provide your WhatsApp number or email address.');
      return;
    }
    if (trimmedMessage.length < 5 || trimmedMessage.length > 1000) {
      setFormError('Please describe your website requirements (at least 5 characters).');
      return;
    }

    const formattedBrief = [
      `New Website Inquiry for ${settings.studioName}`,
      `Name: ${trimmedName}`,
      `Contact: ${trimmedContact}`,
      `Category: ${projectType}`,
      `Budget: ${budget}`,
      `Details: ${trimmedMessage}`,
    ].join('\n');

    setSubmitting(true);
    try {
      await fetch('/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clientName: trimmedName,
          contactInfo: trimmedContact,
          projectType,
          budget,
          message: trimmedMessage,
        }),
      });
      setSavedNotice('Project brief saved and opened in WhatsApp.');
    } catch {
      setSavedNotice('Your project brief is ready in WhatsApp.');
    } finally {
      setSubmitting(false);
    }

    const waUrl = buildWhatsAppHref(settings, formattedBrief);
    const link = document.createElement('a');
    link.href = waUrl;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.click();
  };

  return (
    <>
      {/* Capabilities & Technology Section */}
      <section
        id="capabilities"
        className="py-16 lg:py-24 bg-white dark:bg-[#0B1120] border-b border-zinc-200 dark:border-slate-800 transition-colors duration-200"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
            <div className="lg:col-span-5 space-y-6">
              <div className="space-y-2">
                <p className="text-sm font-medium text-blue-700 dark:text-sky-400">
                  Studio Capabilities
                </p>
                <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#09090B] dark:text-white text-balance">
                  Engineering built for reliability from day one.
                </h2>
              </div>
              <p className="text-base text-zinc-600 dark:text-slate-400 leading-relaxed">
                Whether you need a custom-built corporate site or a ready-to-launch platform, our
                workflow pairs clean visual craft with dependable backend engineering.
              </p>

              {/* Core Stack Grid */}
              <div className="pt-4 border-t border-zinc-200 dark:border-slate-800">
                <p className="text-xs font-medium text-zinc-500 dark:text-slate-400 mb-3">
                  Core Engineering Stack
                </p>
                <div className="grid grid-cols-3 gap-3">
                  {CORE_STACK.map((tech) => (
                    <div
                      key={tech}
                      className="px-3 py-2.5 bg-[#FAFAFA] dark:bg-[#0F172A] border border-zinc-200 dark:border-slate-800 rounded-lg text-sm font-semibold text-[#09090B] dark:text-slate-100 text-center"
                    >
                      {tech}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 divide-y divide-zinc-200 dark:divide-slate-800 border-t border-b border-zinc-200 dark:border-slate-800">
              {CAPABILITIES.map((cap) => (
                <div key={cap.number} className="py-6 first:pt-4 last:pb-4 grid grid-cols-12 gap-4">
                  <div className="col-span-2 sm:col-span-1 font-mono text-sm font-semibold text-blue-700 dark:text-sky-400 tabular-nums pt-0.5">
                    {cap.number}
                  </div>
                  <div className="col-span-10 sm:col-span-11 space-y-1.5">
                    <h3 className="font-display text-lg font-bold text-[#09090B] dark:text-white">
                      {cap.title}
                    </h3>
                    <p className="text-sm text-zinc-600 dark:text-slate-400 leading-relaxed">
                      {cap.outcome}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Client Proof Row */}
          <div className="mt-16 pt-12 border-t border-zinc-200 dark:border-slate-800 grid grid-cols-1 md:grid-cols-2 gap-8">
            <blockquote className="bg-[#FAFAFA] dark:bg-[#0F172A] border border-zinc-200 dark:border-slate-800 rounded-2xl p-6 space-y-3">
              <p className="text-base text-[#09090B] dark:text-slate-100 leading-relaxed">
                “Replacing our outdated storefront with the S.A Network commerce architecture cut
                checkout steps in half and increased mobile orders by 64% within two months.”
              </p>
              <footer className="text-xs text-zinc-500 dark:text-slate-400">
                Tariqul Hasan · Managing Director, S.A Network Mobile &amp; Accessories
              </footer>
            </blockquote>

            <blockquote className="bg-[#FAFAFA] dark:bg-[#0F172A] border border-zinc-200 dark:border-slate-800 rounded-2xl p-6 space-y-3">
              <p className="text-base text-[#09090B] dark:text-slate-100 leading-relaxed">
                “From initial WhatsApp brief to final domain deployment took just four days. The
                admin dashboard lets our team publish new student courses without touching code.”
              </p>
              <footer className="text-xs text-zinc-500 dark:text-slate-400">
                Nusrat Jahan · Program Coordinator, MJ Development School
              </footer>
            </blockquote>
          </div>
        </div>
      </section>

      {/* Direct Contact & Project Brief Section */}
      <section
        id="contact"
        className="py-16 lg:py-24 bg-[#FAFAFA] dark:bg-[#070B14] transition-colors duration-200"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            <div className="lg:col-span-5 space-y-6">
              <div className="space-y-2">
                <p className="text-sm font-medium text-blue-700 dark:text-sky-400">
                  Start a Project
                </p>
                <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#09090B] dark:text-white text-balance">
                  Let&apos;s build something great together.
                </h2>
              </div>
              <p className="text-base text-zinc-600 dark:text-slate-400 leading-relaxed">
                Share your requirements below to launch an instant WhatsApp conversation with our
                team, or message us directly for live demo credentials and pricing.
              </p>

              <div className="bg-white dark:bg-[#0F172A] border border-zinc-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
                <div>
                  <p className="text-xs text-zinc-500 dark:text-slate-400">Direct WhatsApp Line</p>
                  <p className="font-mono text-base font-semibold text-[#09090B] dark:text-white mt-0.5 tabular-nums">
                    +{settings.whatsappNumber}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-zinc-500 dark:text-slate-400">Studio Email</p>
                  <p className="text-sm font-medium text-[#09090B] dark:text-slate-200 mt-0.5">
                    {settings.contactEmail}
                  </p>
                </div>
                <a
                  href={buildWhatsAppHref(settings)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#16A34A] rounded-lg hover:bg-[#15803D] transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Open WhatsApp Chat</span>
                </a>
              </div>
            </div>

            <form
              onSubmit={handleSubmit}
              className="lg:col-span-7 bg-white dark:bg-[#0F172A] border border-zinc-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 space-y-5"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="brief-name"
                    className="block text-xs font-semibold text-zinc-700 dark:text-slate-300"
                  >
                    Your Name
                  </label>
                  <input
                    id="brief-name"
                    type="text"
                    required
                    maxLength={80}
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    placeholder="e.g. Mahmudul Hasan"
                    className="w-full px-3.5 py-2.5 text-sm bg-[#FAFAFA] dark:bg-[#090E1A] border border-zinc-200 dark:border-slate-700 rounded-lg text-[#09090B] dark:text-slate-100 placeholder:text-zinc-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-blue-700 dark:focus:border-sky-400"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="brief-contact"
                    className="block text-xs font-semibold text-zinc-700 dark:text-slate-300"
                  >
                    WhatsApp Number or Email
                  </label>
                  <input
                    id="brief-contact"
                    type="text"
                    required
                    maxLength={120}
                    value={contactInfo}
                    onChange={(e) => setContactInfo(e.target.value)}
                    placeholder="+880 17XX-XXXXXX"
                    className="w-full px-3.5 py-2.5 text-sm bg-[#FAFAFA] dark:bg-[#090E1A] border border-zinc-200 dark:border-slate-700 rounded-lg text-[#09090B] dark:text-slate-100 placeholder:text-zinc-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-blue-700 dark:focus:border-sky-400"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="brief-category"
                    className="block text-xs font-semibold text-zinc-700 dark:text-slate-300"
                  >
                    Website Category
                  </label>
                  <select
                    id="brief-category"
                    value={projectType}
                    onChange={(e) => setProjectType(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-[#FAFAFA] dark:bg-[#090E1A] border border-zinc-200 dark:border-slate-700 rounded-lg text-[#09090B] dark:text-slate-100 focus:outline-none focus:border-blue-700 dark:focus:border-sky-400"
                  >
                    {PROJECT_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                    <option value="Custom Website">Custom Website</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="brief-budget"
                    className="block text-xs font-semibold text-zinc-700 dark:text-slate-300"
                  >
                    Estimated Budget
                  </label>
                  <select
                    id="brief-budget"
                    value={budget}
                    onChange={(e) => setBudget(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-[#FAFAFA] dark:bg-[#090E1A] border border-zinc-200 dark:border-slate-700 rounded-lg text-[#09090B] dark:text-slate-100 focus:outline-none focus:border-blue-700 dark:focus:border-sky-400"
                  >
                    <option value="$250 – $450">$250 – $450</option>
                    <option value="$400 – $800">$400 – $800</option>
                    <option value="$800 – $1,500">$800 – $1,500</option>
                    <option value="$1,500+">$1,500+ (Enterprise)</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="brief-message"
                  className="block text-xs font-semibold text-zinc-700 dark:text-slate-300"
                >
                  Project Details
                </label>
                <textarea
                  id="brief-message"
                  required
                  rows={4}
                  maxLength={1000}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Tell us which portfolio site caught your eye or describe the features you need..."
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FAFAFA] dark:bg-[#090E1A] border border-zinc-200 dark:border-slate-700 rounded-lg text-[#09090B] dark:text-slate-100 placeholder:text-zinc-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-blue-700 dark:focus:border-sky-400 resize-y"
                />
              </div>

              {formError && (
                <p role="alert" className="text-sm font-medium text-red-600 dark:text-red-400">
                  {formError}
                </p>
              )}

              {savedNotice && (
                <div className="flex items-center gap-2 text-sm font-medium text-[#15803D] dark:text-emerald-400">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{savedNotice}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#09090B] dark:bg-blue-600 rounded-lg hover:bg-blue-700 dark:hover:bg-blue-700 disabled:opacity-60 transition-colors cursor-pointer"
              >
                <Send className="w-4 h-4" />
                <span>{submitting ? 'Sending...' : 'Send Brief via WhatsApp'}</span>
              </button>
            </form>
          </div>
        </div>
      </section>
    </>
  );
}
