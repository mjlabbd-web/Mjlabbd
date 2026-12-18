import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { type NextFunction, type Request, type Response } from 'express';
import { createServer as createViteServer } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const SESSION_SECRET =
  process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const SUPABASE_URL = (
  process.env.SUPABASE_URL ||
  process.env.VITE_SUPABASE_URL ||
  ''
)
  .trim()
  .replace(/\/+$/, '');
const SUPABASE_SERVICE_KEY = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();

const ALLOWED_CATEGORIES = new Set([
  'FinTech & Investment',
  'E-Commerce',
  'Education',
  'Gaming & Entertainment',
  'Agency & Portfolio',
  'SaaS & Web App',
]);

const ALLOWED_THEMES = new Set([
  'scania',
  'mjlab',
  'school',
  'sanetwork',
  'nextearn',
  'l7lottry',
  'cobalt',
  'obsidian',
  'emerald',
]);

interface ProjectRecord {
  id: string;
  title: string;
  category: string;
  description: string;
  priceLabel: string;
  deliveryTime: string;
  techStack: string[];
  liveUrl: string;
  thumbnailUrl: string;
  visualTheme: string;
  featured: boolean;
  isPublished: boolean;
  createdAt: string;
  updatedAt: string;
}

interface SiteSettingsRecord {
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
  updatedAt: string;
}

interface InquiryRecord {
  id: string;
  clientName: string;
  contactInfo: string;
  projectType: string;
  budget: string;
  message: string;
  status: 'new' | 'contacted' | 'archived';
  createdAt: string;
  updatedAt: string;
}

const DEFAULT_SETTINGS: SiteSettingsRecord = {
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
  updatedAt: new Date().toISOString(),
};

const STARTER_PROJECTS: Omit<ProjectRecord, 'id' | 'createdAt' | 'updatedAt'>[] = [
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

// Local fallback data store (used automatically when Supabase env vars or SQL tables are not yet provisioned)
const localStore: {
  settings: SiteSettingsRecord;
  projects: ProjectRecord[];
  inquiries: InquiryRecord[];
  claimedPasscodeHash: string | null;
} = {
  settings: { ...DEFAULT_SETTINGS },
  projects: [],
  inquiries: [],
  claimedPasscodeHash: null,
};

// Local persistence file for non-sensitive projects/settings across preview restarts
const DATA_DIR = path.join(__dirname, '.data');
const STORE_FILE = path.join(DATA_DIR, 'studio-data.json');

function loadLocalStore() {
  try {
    if (fs.existsSync(STORE_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(STORE_FILE, 'utf-8'));
      if (parsed.settings) localStore.settings = { ...DEFAULT_SETTINGS, ...parsed.settings };
      if (Array.isArray(parsed.projects)) localStore.projects = parsed.projects;
      if (Array.isArray(parsed.inquiries)) localStore.inquiries = parsed.inquiries;
    }
  } catch {
    // Keep defaults if corrupt
  }
}

function saveLocalStore() {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(
      STORE_FILE,
      JSON.stringify(
        {
          settings: localStore.settings,
          projects: localStore.projects,
          inquiries: localStore.inquiries,
        },
        null,
        2,
      ),
      'utf-8',
    );
  } catch {
    // Non-fatal in read-only runtimes
  }
}

loadLocalStore();

// SSE clients for instant Admin <-> User real-time broadcast
const sseClients = new Set<Response>();

function broadcastSync(scope: 'projects' | 'settings' | 'inquiries') {
  const payload = `event: sync\ndata: ${JSON.stringify({ scope, ts: Date.now() })}\n\n`;
  for (const res of sseClients) {
    try {
      res.write(payload);
    } catch {
      sseClients.delete(res);
    }
  }
}

// Supabase REST helper (only active when SUPABASE_URL & SUPABASE_SERVICE_ROLE_KEY are provided)
async function supabaseFetch(
  endpoint: string,
  options: RequestInit = {},
): Promise<{ ok: boolean; status: number; data: unknown }> {
  if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY) {
    return { ok: false, status: 0, data: null };
  }
  const url = `${SUPABASE_URL}/rest/v1/${endpoint}`;
  const res = await fetch(url, {
    ...options,
    headers: {
      apikey: SUPABASE_SERVICE_KEY,
      Authorization: `Bearer ${SUPABASE_SERVICE_KEY}`,
      'Content-Type': 'application/json',
      Prefer: 'return=representation',
      ...(options.headers || {}),
    },
  });
  const text = await res.text();
  let data: unknown = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }
  return { ok: res.ok, status: res.status, data };
}

function mapSupabaseProject(row: Record<string, unknown>): ProjectRecord {
  return {
    id: String(row.id || ''),
    title: String(row.title || ''),
    category: String(row.category || 'SaaS & Web App'),
    description: String(row.description || ''),
    priceLabel: String(row.price_label || '$499'),
    deliveryTime: String(row.delivery_time || '4 Days'),
    techStack: Array.isArray(row.tech_stack) ? row.tech_stack.map(String) : [],
    liveUrl: String(row.live_url || ''),
    thumbnailUrl: String(row.thumbnail_url || ''),
    visualTheme: String(row.visual_theme || 'cobalt'),
    featured: Boolean(row.featured),
    isPublished: Boolean(row.is_published),
    createdAt: String(row.created_at || new Date().toISOString()),
    updatedAt: String(row.updated_at || new Date().toISOString()),
  };
}

function mapSupabaseSettings(row: Record<string, unknown>): SiteSettingsRecord {
  return {
    whatsappNumber: String(row.whatsapp_number || DEFAULT_SETTINGS.whatsappNumber),
    whatsappUrl: String(row.whatsapp_url || DEFAULT_SETTINGS.whatsappUrl),
    whatsappPrefill: String(row.whatsapp_prefill || DEFAULT_SETTINGS.whatsappPrefill),
    studioName: String(row.studio_name || DEFAULT_SETTINGS.studioName),
    studioTagline: String(row.studio_tagline || DEFAULT_SETTINGS.studioTagline),
    heroTitle: String(row.hero_title || DEFAULT_SETTINGS.heroTitle),
    heroSubtitle: String(row.hero_subtitle || DEFAULT_SETTINGS.heroSubtitle),
    contactEmail: String(row.contact_email || DEFAULT_SETTINGS.contactEmail),
    facebookUrl: String(row.facebook_url || DEFAULT_SETTINGS.facebookUrl),
    youtubeUrl: String(row.youtube_url || DEFAULT_SETTINGS.youtubeUrl),
    telegramUrl: String(row.telegram_url || DEFAULT_SETTINGS.telegramUrl),
    linkedinUrl: String(row.linkedin_url || DEFAULT_SETTINGS.linkedinUrl),
    updatedAt: String(row.updated_at || new Date().toISOString()),
  };
}

function mapSupabaseInquiry(row: Record<string, unknown>): InquiryRecord {
  return {
    id: String(row.id || ''),
    clientName: String(row.client_name || ''),
    contactInfo: String(row.contact_info || ''),
    projectType: String(row.project_type || ''),
    budget: String(row.budget || ''),
    message: String(row.message || ''),
    status: (row.status as InquiryRecord['status']) || 'new',
    createdAt: String(row.created_at || new Date().toISOString()),
    updatedAt: String(row.updated_at || new Date().toISOString()),
  };
}

// Security Helpers
function isValidId(id: string): boolean {
  return /^[a-zA-Z0-9_-]{1,64}$/.test(id);
}

function isValidHttpUrl(val: string, maxLen = 300): boolean {
  if (!val) return true;
  if (val.length > maxLen) return false;
  try {
    const parsed = new URL(val);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function isValidThumbnail(val: string): boolean {
  if (!val) return true;
  if (val.startsWith('data:image/')) {
    return (
      val.length <= 200000 &&
      /^data:image\/(webp|png|jpeg|jpg);base64,[A-Za-z0-9+/=]+$/.test(val)
    );
  }
  return isValidHttpUrl(val, 300);
}

function isValidWhatsAppUrl(val: string): boolean {
  if (!val || val.length < 10 || val.length > 300) return false;
  return /^https:\/\/(wa\.me|api\.whatsapp\.com|chat\.whatsapp\.com)\/.+$/.test(val);
}

function hashPasscode(passcode: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(passcode, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyStoredPasscodeHash(passcode: string, stored: string): boolean {
  if (stored.startsWith('pbkdf2$')) {
    const parts = stored.split('$');
    if (parts.length !== 4) return false;
    const iterations = Number.parseInt(parts[1], 10);
    const salt = Buffer.from(parts[2], 'hex');
    const expected = Buffer.from(parts[3], 'hex');
    if (!Number.isFinite(iterations) || iterations < 1000 || salt.length === 0 || expected.length === 0) {
      return false;
    }
    const derived = crypto.pbkdf2Sync(passcode, salt, iterations, expected.length, 'sha256');
    return derived.length === expected.length && crypto.timingSafeEqual(derived, expected);
  }
  const parts = stored.split(':');
  if (parts.length !== 2) return false;
  const [salt, hexHash] = parts;
  const derived = crypto.scryptSync(passcode, salt, 64);
  const expected = Buffer.from(hexHash, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function verifyEnvPasscode(passcode: string, envPasscode: string): boolean {
  const a = crypto.createHash('sha256').update(passcode).digest();
  const b = crypto.createHash('sha256').update(envPasscode).digest();
  return crypto.timingSafeEqual(a, b);
}

function signSessionToken(): string {
  const payload = Buffer.from(
    JSON.stringify({ role: 'admin', exp: Date.now() + 24 * 60 * 60 * 1000 }),
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

function verifySessionToken(token: string): boolean {
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return false;
  }
  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf-8')) as {
      role?: string;
      exp?: number;
    };
    return decoded.role === 'admin' && typeof decoded.exp === 'number' && decoded.exp > Date.now();
  } catch {
    return false;
  }
}

function requireAdmin(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Unauthorized: missing Bearer token.' });
    return;
  }
  const token = authHeader.slice(7).trim();
  if (!verifySessionToken(token)) {
    res.status(401).json({ error: 'Session expired or invalid. Please log in again.' });
    return;
  }
  next();
}

async function getPasscodeHashFromStore(): Promise<string | null> {
  if (SUPABASE_URL && SUPABASE_SERVICE_KEY) {
    const resp = await supabaseFetch('admin_config?id=eq.primary&select=passcode_hash');
    if (resp.ok && Array.isArray(resp.data) && resp.data.length > 0) {
      const hash = (resp.data[0] as { passcode_hash?: string }).passcode_hash;
      if (hash) return hash;
    }
  }
  return localStore.claimedPasscodeHash;
}

async function savePasscodeHashToStore(hash: string): Promise<void> {
  localStore.claimedPasscodeHash = hash;
  if (SUPABASE_URL && SUPABASE_SERVICE_KEY) {
    await supabaseFetch('admin_config', {
      method: 'POST',
      headers: { Prefer: 'resolution=merge-duplicates,return=representation' },
      body: JSON.stringify({
        id: 'primary',
        passcode_hash: hash,
        updated_at: new Date().toISOString(),
      }),
    });
  }
}

async function fetchProjects(includeDrafts: boolean): Promise<{
  projects: ProjectRecord[];
  usingSupabase: boolean;
}> {
  if (SUPABASE_URL && SUPABASE_SERVICE_KEY) {
    const filter = includeDrafts ? '' : 'is_published=eq.true&';
    const resp = await supabaseFetch(
      `projects?${filter}order=created_at.desc&limit=50`,
    );
    if (resp.ok && Array.isArray(resp.data)) {
      return {
        projects: resp.data.map((r) => mapSupabaseProject(r as Record<string, unknown>)),
        usingSupabase: true,
      };
    }
  }
  const list = includeDrafts
    ? [...localStore.projects]
    : localStore.projects.filter((p) => p.isPublished);
  list.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  return { projects: list, usingSupabase: false };
}

async function fetchSettings(): Promise<SiteSettingsRecord> {
  if (SUPABASE_URL && SUPABASE_SERVICE_KEY) {
    const resp = await supabaseFetch('site_settings?id=eq.site&limit=1');
    if (resp.ok && Array.isArray(resp.data) && resp.data.length > 0) {
      return mapSupabaseSettings(resp.data[0] as Record<string, unknown>);
    }
  }
  return localStore.settings;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '512kb' }));

  // SSE Realtime Broadcast Endpoint
  app.get('/api/stream', (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    res.write(`event: connected\ndata: ${JSON.stringify({ ok: true })}\n\n`);
    sseClients.add(res);

    const keepAlive = setInterval(() => {
      try {
        res.write(': ping\n\n');
      } catch {
        clearInterval(keepAlive);
        sseClients.delete(res);
      }
    }, 25000);

    req.on('close', () => {
      clearInterval(keepAlive);
      sseClients.delete(res);
    });
  });

  // Public Bootstrap Endpoint
  app.get('/api/bootstrap', async (_req, res) => {
    const [settings, projectsRes] = await Promise.all([
      fetchSettings(),
      fetchProjects(false),
    ]);
    res.json({
      settings,
      projects: projectsRes.projects,
      usingSupabase: projectsRes.usingSupabase,
    });
  });

  // Public Inquiry Creation
  app.post('/api/inquiries', async (req, res) => {
    const body = req.body as Record<string, unknown>;
    const clientName = String(body.clientName || '').trim();
    const contactInfo = String(body.contactInfo || '').trim();
    const projectType = String(body.projectType || '').trim().slice(0, 60);
    const budget = String(body.budget || '').trim().slice(0, 40);
    const message = String(body.message || '').trim();

    if (clientName.length < 2 || clientName.length > 80) {
      res.status(400).json({ error: 'Name must be 2–80 characters.' });
      return;
    }
    if (contactInfo.length < 4 || contactInfo.length > 120) {
      res.status(400).json({ error: 'Contact info must be 4–120 characters.' });
      return;
    }
    if (message.length < 5 || message.length > 1000) {
      res.status(400).json({ error: 'Details must be 5–1000 characters.' });
      return;
    }

    const now = new Date().toISOString();
    let created: InquiryRecord | null = null;

    if (SUPABASE_URL && SUPABASE_SERVICE_KEY) {
      const resp = await supabaseFetch('inquiries', {
        method: 'POST',
        body: JSON.stringify({
          client_name: clientName,
          contact_info: contactInfo,
          project_type: projectType,
          budget,
          message,
          status: 'new',
          created_at: now,
          updated_at: now,
        }),
      });
      if (resp.ok && Array.isArray(resp.data) && resp.data[0]) {
        created = mapSupabaseInquiry(resp.data[0] as Record<string, unknown>);
      }
    }

    if (!created) {
      created = {
        id: crypto.randomUUID(),
        clientName,
        contactInfo,
        projectType,
        budget,
        message,
        status: 'new',
        createdAt: now,
        updatedAt: now,
      };
      localStore.inquiries.unshift(created);
      saveLocalStore();
    }

    broadcastSync('inquiries');
    res.status(201).json({ inquiry: created });
  });

  // Admin Auth Status
  app.get('/api/admin/status', async (_req, res) => {
    const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
    const claimedHash = envPasscode ? null : await getPasscodeHashFromStore();
    res.json({
      hasPasscode: Boolean(envPasscode || claimedHash),
      usingEnvPasscode: Boolean(envPasscode),
      supabaseConfigured: Boolean(SUPABASE_URL && SUPABASE_SERVICE_KEY),
    });
  });

  // First-Run Passcode Claim (only available when ADMIN_PASSCODE env is unset and no hash claimed yet)
  app.post('/api/admin/claim-passcode', async (req, res) => {
    const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
    if (envPasscode) {
      res.status(403).json({ error: 'Passcode is already configured via environment secret.' });
      return;
    }
    const existingHash = await getPasscodeHashFromStore();
    if (existingHash) {
      res.status(403).json({ error: 'Admin passcode has already been claimed.' });
      return;
    }

    const passcode = String((req.body as { passcode?: unknown })?.passcode || '').trim();
    if (passcode.length < 4 || passcode.length > 64) {
      res.status(400).json({ error: 'Passcode must be 4–64 characters.' });
      return;
    }

    const hash = hashPasscode(passcode);
    await savePasscodeHashToStore(hash);
    const token = signSessionToken();
    res.json({ token });
  });

  // Admin Passcode Login
  app.post('/api/admin/login', async (req, res) => {
    const passcode = String((req.body as { passcode?: unknown })?.passcode || '').trim();
    if (!passcode) {
      res.status(400).json({ error: 'Passcode is required.' });
      return;
    }

    const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
    let valid = false;

    if (envPasscode) {
      valid = verifyEnvPasscode(passcode, envPasscode);
    } else {
      const storedHash = await getPasscodeHashFromStore();
      if (!storedHash) {
        res.status(400).json({ error: 'No admin passcode configured yet.' });
        return;
      }
      valid = verifyStoredPasscodeHash(passcode, storedHash);
    }

    if (!valid) {
      res.status(401).json({ error: 'Incorrect passcode.' });
      return;
    }

    res.json({ token: signSessionToken() });
  });

  // Admin Bootstrap (all projects including drafts, settings, inquiries)
  app.get('/api/admin/bootstrap', requireAdmin, async (_req, res) => {
    const [settings, projectsRes] = await Promise.all([
      fetchSettings(),
      fetchProjects(true),
    ]);

    let inquiries: InquiryRecord[] = localStore.inquiries;
    if (SUPABASE_URL && SUPABASE_SERVICE_KEY) {
      const inqResp = await supabaseFetch('inquiries?order=created_at.desc&limit=50');
      if (inqResp.ok && Array.isArray(inqResp.data)) {
        inquiries = inqResp.data.map((r) => mapSupabaseInquiry(r as Record<string, unknown>));
      }
    }

    res.json({
      settings,
      projects: projectsRes.projects,
      inquiries,
      usingSupabase: projectsRes.usingSupabase,
    });
  });

  // Admin Create Project
  app.post('/api/projects', requireAdmin, async (req, res) => {
    const body = req.body as Record<string, unknown>;
    const title = String(body.title || '').trim();
    const category = String(body.category || '').trim();
    const description = String(body.description || '').trim();
    const priceLabel = String(body.priceLabel || '').trim();
    const deliveryTime = String(body.deliveryTime || '').trim();
    const liveUrl = String(body.liveUrl || '').trim();
    const thumbnailUrl = String(body.thumbnailUrl || '').trim();
    const visualTheme = String(body.visualTheme || 'cobalt').trim();
    const featured = Boolean(body.featured);
    const isPublished = body.isPublished !== false;
    const techStack = Array.isArray(body.techStack)
      ? body.techStack.map((t) => String(t).trim().slice(0, 32)).filter(Boolean).slice(0, 8)
      : [];

    if (title.length < 2 || title.length > 100) {
      res.status(400).json({ error: 'Project title must be 2–100 characters.' });
      return;
    }
    if (!ALLOWED_CATEGORIES.has(category)) {
      res.status(400).json({ error: 'Invalid project category.' });
      return;
    }
    if (description.length < 10 || description.length > 600) {
      res.status(400).json({ error: 'Description must be 10–600 characters.' });
      return;
    }
    if (!priceLabel || priceLabel.length > 40 || !deliveryTime || deliveryTime.length > 40) {
      res.status(400).json({ error: 'Price label and delivery time are required (max 40 chars).' });
      return;
    }
    if (!ALLOWED_THEMES.has(visualTheme)) {
      res.status(400).json({ error: 'Invalid visual theme.' });
      return;
    }
    if (!isValidHttpUrl(liveUrl, 300)) {
      res.status(400).json({ error: 'Live demo URL must start with https:// or http://.' });
      return;
    }
    if (!isValidThumbnail(thumbnailUrl)) {
      res.status(400).json({ error: 'Invalid thumbnail image URL or oversized image.' });
      return;
    }

    const now = new Date().toISOString();
    let created: ProjectRecord | null = null;

    if (SUPABASE_URL && SUPABASE_SERVICE_KEY) {
      const resp = await supabaseFetch('projects', {
        method: 'POST',
        body: JSON.stringify({
          title,
          category,
          description,
          price_label: priceLabel,
          delivery_time: deliveryTime,
          tech_stack: techStack,
          live_url: liveUrl,
          thumbnail_url: thumbnailUrl,
          visual_theme: visualTheme,
          featured,
          is_published: isPublished,
          created_at: now,
          updated_at: now,
        }),
      });
      if (resp.ok && Array.isArray(resp.data) && resp.data[0]) {
        created = mapSupabaseProject(resp.data[0] as Record<string, unknown>);
      }
    }

    if (!created) {
      created = {
        id: crypto.randomUUID(),
        title,
        category,
        description,
        priceLabel,
        deliveryTime,
        techStack,
        liveUrl,
        thumbnailUrl,
        visualTheme,
        featured,
        isPublished,
        createdAt: now,
        updatedAt: now,
      };
      localStore.projects.unshift(created);
      saveLocalStore();
    }

    broadcastSync('projects');
    res.status(201).json({ project: created });
  });

  // Admin Update Project
  app.patch('/api/projects/:id', requireAdmin, async (req, res) => {
    const { id } = req.params;
    if (!isValidId(id)) {
      res.status(400).json({ error: 'Invalid project ID.' });
      return;
    }

    const body = req.body as Record<string, unknown>;
    const updates: Record<string, unknown> = {};
    const sbUpdates: Record<string, unknown> = {};

    if (typeof body.title === 'string') {
      const v = body.title.trim();
      if (v.length < 2 || v.length > 100) {
        res.status(400).json({ error: 'Project title must be 2–100 characters.' });
        return;
      }
      updates.title = v;
      sbUpdates.title = v;
    }
    if (typeof body.category === 'string') {
      if (!ALLOWED_CATEGORIES.has(body.category)) {
        res.status(400).json({ error: 'Invalid project category.' });
        return;
      }
      updates.category = body.category;
      sbUpdates.category = body.category;
    }
    if (typeof body.description === 'string') {
      const v = body.description.trim();
      if (v.length < 10 || v.length > 600) {
        res.status(400).json({ error: 'Description must be 10–600 characters.' });
        return;
      }
      updates.description = v;
      sbUpdates.description = v;
    }
    if (typeof body.priceLabel === 'string') {
      const v = body.priceLabel.trim();
      if (!v || v.length > 40) {
        res.status(400).json({ error: 'Price label must be 1–40 characters.' });
        return;
      }
      updates.priceLabel = v;
      sbUpdates.price_label = v;
    }
    if (typeof body.deliveryTime === 'string') {
      const v = body.deliveryTime.trim();
      if (!v || v.length > 40) {
        res.status(400).json({ error: 'Delivery time must be 1–40 characters.' });
        return;
      }
      updates.deliveryTime = v;
      sbUpdates.delivery_time = v;
    }
    if (Array.isArray(body.techStack)) {
      const arr = body.techStack.map((t) => String(t).trim().slice(0, 32)).filter(Boolean).slice(0, 8);
      updates.techStack = arr;
      sbUpdates.tech_stack = arr;
    }
    if (typeof body.liveUrl === 'string') {
      const v = body.liveUrl.trim();
      if (!isValidHttpUrl(v, 300)) {
        res.status(400).json({ error: 'Invalid live URL.' });
        return;
      }
      updates.liveUrl = v;
      sbUpdates.live_url = v;
    }
    if (typeof body.thumbnailUrl === 'string') {
      const v = body.thumbnailUrl.trim();
      if (!isValidThumbnail(v)) {
        res.status(400).json({ error: 'Invalid thumbnail image.' });
        return;
      }
      updates.thumbnailUrl = v;
      sbUpdates.thumbnail_url = v;
    }
    if (typeof body.visualTheme === 'string') {
      if (!ALLOWED_THEMES.has(body.visualTheme)) {
        res.status(400).json({ error: 'Invalid visual theme.' });
        return;
      }
      updates.visualTheme = body.visualTheme;
      sbUpdates.visual_theme = body.visualTheme;
    }
    if (typeof body.featured === 'boolean') {
      updates.featured = body.featured;
      sbUpdates.featured = body.featured;
    }
    if (typeof body.isPublished === 'boolean') {
      updates.isPublished = body.isPublished;
      sbUpdates.is_published = body.isPublished;
    }

    const now = new Date().toISOString();
    updates.updatedAt = now;
    sbUpdates.updated_at = now;

    let updated: ProjectRecord | null = null;
    if (SUPABASE_URL && SUPABASE_SERVICE_KEY) {
      const resp = await supabaseFetch(`projects?id=eq.${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: JSON.stringify(sbUpdates),
      });
      if (resp.ok && Array.isArray(resp.data) && resp.data[0]) {
        updated = mapSupabaseProject(resp.data[0] as Record<string, unknown>);
      }
    }

    if (!updated) {
      const idx = localStore.projects.findIndex((p) => p.id === id);
      if (idx === -1) {
        res.status(404).json({ error: 'Project not found.' });
        return;
      }
      localStore.projects[idx] = { ...localStore.projects[idx], ...updates };
      updated = localStore.projects[idx];
      saveLocalStore();
    }

    broadcastSync('projects');
    res.json({ project: updated });
  });

  // Admin Delete Project
  app.delete('/api/projects/:id', requireAdmin, async (req, res) => {
    const { id } = req.params;
    if (!isValidId(id)) {
      res.status(400).json({ error: 'Invalid project ID.' });
      return;
    }

    let deletedInSupabase = false;
    if (SUPABASE_URL && SUPABASE_SERVICE_KEY) {
      const resp = await supabaseFetch(`projects?id=eq.${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      if (resp.ok) deletedInSupabase = true;
    }

    if (!deletedInSupabase) {
      localStore.projects = localStore.projects.filter((p) => p.id !== id);
      saveLocalStore();
    }

    broadcastSync('projects');
    res.json({ ok: true });
  });

  // Admin Import 6 Signature Projects
  app.post('/api/projects/seed', requireAdmin, async (_req, res) => {
    const now = new Date().toISOString();
    let inserted = false;

    if (SUPABASE_URL && SUPABASE_SERVICE_KEY) {
      const rows = STARTER_PROJECTS.map((item) => ({
        title: item.title,
        category: item.category,
        description: item.description,
        price_label: item.priceLabel,
        delivery_time: item.deliveryTime,
        tech_stack: item.techStack,
        live_url: item.liveUrl,
        thumbnail_url: item.thumbnailUrl,
        visual_theme: item.visualTheme,
        featured: item.featured,
        is_published: item.isPublished,
        created_at: now,
        updated_at: now,
      }));
      const resp = await supabaseFetch('projects', {
        method: 'POST',
        body: JSON.stringify(rows),
      });
      if (resp.ok) inserted = true;
    }

    if (!inserted) {
      const seeded = STARTER_PROJECTS.map((item) => ({
        ...item,
        id: crypto.randomUUID(),
        createdAt: now,
        updatedAt: now,
      }));
      localStore.projects = [...seeded, ...localStore.projects];
      saveLocalStore();
    }

    broadcastSync('projects');
    res.status(201).json({ ok: true });
  });

  // Admin Update Settings & WhatsApp Link
  app.put('/api/settings', requireAdmin, async (req, res) => {
    const body = req.body as Record<string, unknown>;
    const whatsappNumber = String(body.whatsappNumber || '').trim();
    const whatsappUrl = String(body.whatsappUrl || '').trim();
    const whatsappPrefill = String(body.whatsappPrefill || '').trim().slice(0, 300);
    const studioName = String(body.studioName || '').trim();
    const studioTagline = String(body.studioTagline || '').trim().slice(0, 100);
    const heroTitle = String(body.heroTitle || '').trim();
    const heroSubtitle = String(body.heroSubtitle || '').trim().slice(0, 320);
    const contactEmail = String(body.contactEmail || '').trim().slice(0, 120);
    const facebookUrl = String(body.facebookUrl || '').trim();
    const youtubeUrl = String(body.youtubeUrl || '').trim();
    const telegramUrl = String(body.telegramUrl || '').trim();
    const linkedinUrl = String(body.linkedinUrl || '').trim();

    if (!/^[0-9+\-\s]{6,32}$/.test(whatsappNumber) || !isValidWhatsAppUrl(whatsappUrl)) {
      res.status(400).json({ error: 'Valid WhatsApp number and https://wa.me/... URL are required.' });
      return;
    }
    if (studioName.length < 2 || studioName.length > 80) {
      res.status(400).json({ error: 'Studio name must be 2–80 characters.' });
      return;
    }
    if (heroTitle.length < 4 || heroTitle.length > 140) {
      res.status(400).json({ error: 'Hero headline must be 4–140 characters.' });
      return;
    }
    for (const social of [facebookUrl, youtubeUrl, telegramUrl, linkedinUrl]) {
      if (!isValidHttpUrl(social, 300)) {
        res.status(400).json({ error: 'Social links must be valid http:// or https:// URLs.' });
        return;
      }
    }

    const now = new Date().toISOString();
    const nextSettings: SiteSettingsRecord = {
      whatsappNumber,
      whatsappUrl,
      whatsappPrefill,
      studioName,
      studioTagline,
      heroTitle,
      heroSubtitle,
      contactEmail,
      facebookUrl,
      youtubeUrl,
      telegramUrl,
      linkedinUrl,
      updatedAt: now,
    };

    let savedInSupabase = false;
    if (SUPABASE_URL && SUPABASE_SERVICE_KEY) {
      const resp = await supabaseFetch('site_settings', {
        method: 'POST',
        headers: { Prefer: 'resolution=merge-duplicates,return=representation' },
        body: JSON.stringify({
          id: 'site',
          whatsapp_number: whatsappNumber,
          whatsapp_url: whatsappUrl,
          whatsapp_prefill: whatsappPrefill,
          studio_name: studioName,
          studio_tagline: studioTagline,
          hero_title: heroTitle,
          hero_subtitle: heroSubtitle,
          contact_email: contactEmail,
          facebook_url: facebookUrl,
          youtube_url: youtubeUrl,
          telegram_url: telegramUrl,
          linkedin_url: linkedinUrl,
          updated_at: now,
        }),
      });
      if (resp.ok) savedInSupabase = true;
    }

    if (!savedInSupabase) {
      localStore.settings = nextSettings;
      saveLocalStore();
    }

    broadcastSync('settings');
    res.json({ settings: nextSettings });
  });

  // Admin Inquiry Actions
  app.patch('/api/inquiries/:id', requireAdmin, async (req, res) => {
    const { id } = req.params;
    if (!isValidId(id)) {
      res.status(400).json({ error: 'Invalid inquiry ID.' });
      return;
    }
    const status = String((req.body as { status?: unknown })?.status || '');
    if (!['new', 'contacted', 'archived'].includes(status)) {
      res.status(400).json({ error: 'Invalid inquiry status.' });
      return;
    }
    const now = new Date().toISOString();

    let updatedInSupabase = false;
    if (SUPABASE_URL && SUPABASE_SERVICE_KEY) {
      const resp = await supabaseFetch(`inquiries?id=eq.${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: JSON.stringify({ status, updated_at: now }),
      });
      if (resp.ok) updatedInSupabase = true;
    }

    if (!updatedInSupabase) {
      const idx = localStore.inquiries.findIndex((i) => i.id === id);
      if (idx !== -1) {
        localStore.inquiries[idx] = {
          ...localStore.inquiries[idx],
          status: status as InquiryRecord['status'],
          updatedAt: now,
        };
        saveLocalStore();
      }
    }

    res.json({ ok: true });
  });

  app.delete('/api/inquiries/:id', requireAdmin, async (req, res) => {
    const { id } = req.params;
    if (!isValidId(id)) {
      res.status(400).json({ error: 'Invalid inquiry ID.' });
      return;
    }

    let deletedInSupabase = false;
    if (SUPABASE_URL && SUPABASE_SERVICE_KEY) {
      const resp = await supabaseFetch(`inquiries?id=eq.${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      if (resp.ok) deletedInSupabase = true;
    }

    if (!deletedInSupabase) {
      localStore.inquiries = localStore.inquiries.filter((i) => i.id !== id);
      saveLocalStore();
    }

    res.json({ ok: true });
  });

  // Frontend Vite Dev Middleware or Static Production Build
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.join(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`MJ LAB BD Studio server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
