export type ProjectCategory =
  | 'FinTech & Investment'
  | 'E-Commerce'
  | 'Education'
  | 'Gaming & Entertainment'
  | 'Agency & Portfolio'
  | 'SaaS & Web App';

export const PROJECT_CATEGORIES: ProjectCategory[] = [
  'FinTech & Investment',
  'E-Commerce',
  'Education',
  'Gaming & Entertainment',
  'Agency & Portfolio',
  'SaaS & Web App',
];

export type VisualTheme =
  | 'scania'
  | 'mjlab'
  | 'school'
  | 'sanetwork'
  | 'nextearn'
  | 'l7lottry'
  | 'cobalt'
  | 'obsidian'
  | 'emerald';

export const VISUAL_THEMES: { id: VisualTheme; label: string }[] = [
  { id: 'scania', label: 'FinTech Deep Blue' },
  { id: 'mjlab', label: 'Studio Midnight' },
  { id: 'school', label: 'Academic Ivory' },
  { id: 'sanetwork', label: 'Commerce Slate' },
  { id: 'nextearn', label: 'Growth Emerald' },
  { id: 'l7lottry', label: 'Arcade Violet' },
  { id: 'cobalt', label: 'Enterprise Cobalt' },
  { id: 'obsidian', label: 'Minimal Obsidian' },
  { id: 'emerald', label: 'Clean Mint' },
];

export interface PortfolioProject {
  id: string;
  title: string;
  category: ProjectCategory;
  description: string;
  priceLabel: string;
  deliveryTime: string;
  techStack: string[];
  liveUrl: string;
  thumbnailUrl: string;
  visualTheme: VisualTheme;
  featured: boolean;
  isPublished: boolean;
  authorId: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SiteSettings {
  whatsappNumber: string;
  whatsappUrl: string;
  whatsappPrefill: string;
  studioName: string;
  studioTagline: string;
  heroTitle: string;
  heroSubtitle: string;
  contactEmail: string;
  facebookUrl: string;
  youtubeUrl: string;
  telegramUrl: string;
  linkedinUrl: string;
  updatedAt?: unknown;
  updatedBy?: string;
}

export interface ClientInquiry {
  id: string;
  clientName: string;
  contactInfo: string;
  projectType: string;
  budget: string;
  message: string;
  status: 'new' | 'contacted' | 'archived';
  senderId: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export const ADMIN_EMAIL = 'freebuysite@gmail.com';

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  whatsappNumber: '8801700000000',
  whatsappUrl: 'https://wa.me/8801700000000',
  whatsappPrefill:
    'Hello MJ LAB BD, I would like to discuss a website project from your portfolio.',
  studioName: 'MJ LAB BD',
  studioTagline: 'Web Development Studio',
  heroTitle: 'Custom websites engineered to launch and grow your business.',
  heroSubtitle:
    'We design and build fast, responsive web platforms, e-commerce stores, and turnkey business websites ready for immediate deployment.',
  contactEmail: 'freebuysite@gmail.com',
  facebookUrl: 'https://facebook.com',
  youtubeUrl: 'https://youtube.com',
  telegramUrl: 'https://t.me',
  linkedinUrl: 'https://linkedin.com',
};

export const SIGNATURE_STARTER_PROJECTS: Omit<
  PortfolioProject,
  'id' | 'authorId' | 'createdAt' | 'updatedAt'
>[] = [
  {
    title: 'Scania Investment Platform',
    category: 'FinTech & Investment',
    description:
      'Fleet and capital investment web platform with structured asset plans, user portfolio dashboards, and responsive reporting views.',
    priceLabel: '$650',
    deliveryTime: '5 Days',
    techStack: ['Laravel', 'PHP', 'JavaScript', 'CSS3'],
    liveUrl: '',
    thumbnailUrl: '',
    visualTheme: 'scania',
    featured: true,
    isPublished: true,
  },
  {
    title: 'MJ LAB BD Portfolio',
    category: 'Agency & Portfolio',
    description:
      'Digital agency portfolio and service showcase engineered for client conversion, featuring responsive device previews and WhatsApp onboarding.',
    priceLabel: '$450',
    deliveryTime: '3 Days',
    techStack: ['React', 'JavaScript', 'HTML5', 'CSS3'],
    liveUrl: '',
    thumbnailUrl: '',
    visualTheme: 'mjlab',
    featured: true,
    isPublished: true,
  },
  {
    title: 'MJ Development School',
    category: 'Education',
    description:
      'Educational academy website with course catalogs, student registration workflows, instructor profiles, and clean academic navigation.',
    priceLabel: '$490',
    deliveryTime: '4 Days',
    techStack: ['React', 'Laravel', 'PHP', 'CSS3'],
    liveUrl: '',
    thumbnailUrl: '',
    visualTheme: 'school',
    featured: false,
    isPublished: true,
  },
  {
    title: 'S.A Network',
    category: 'E-Commerce',
    description:
      'Mobile devices and accessories storefront designed for product discovery, category filtering, and streamlined mobile ordering.',
    priceLabel: '$550',
    deliveryTime: '5 Days',
    techStack: ['Laravel', 'JavaScript', 'HTML5', 'CSS3'],
    liveUrl: '',
    thumbnailUrl: '',
    visualTheme: 'sanetwork',
    featured: true,
    isPublished: true,
  },
  {
    title: 'NEXTEARN Platform',
    category: 'SaaS & Web App',
    description:
      'Growth analytics and partner referral web platform featuring performance tracking charts, tiered rewards, and account management.',
    priceLabel: '$590',
    deliveryTime: '5 Days',
    techStack: ['React', 'Laravel', 'PHP', 'JavaScript'],
    liveUrl: '',
    thumbnailUrl: '',
    visualTheme: 'nextearn',
    featured: false,
    isPublished: true,
  },
  {
    title: 'L7lottry Game',
    category: 'Gaming & Entertainment',
    description:
      'Interactive web entertainment portal featuring live countdown timers, responsive game UI, and instant user account status views.',
    priceLabel: '$620',
    deliveryTime: '6 Days',
    techStack: ['JavaScript', 'HTML5', 'Laravel', 'PHP'],
    liveUrl: '',
    thumbnailUrl: '',
    visualTheme: 'l7lottry',
    featured: false,
    isPublished: true,
  },
];
