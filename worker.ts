/**
 * Cloudflare Workers Entrypoint for MJ LAB BD Studio (workers.dev deployment).
 * Handles /api/* endpoints with Supabase REST + Web Crypto passcode auth,
 * and delegates static/SPA routes (/ and /admin) to Cloudflare Assets.
 */

interface AssetsBinding {
  fetch(request: Request): Promise<Response>;
}

export interface WorkerEnv {
  ASSETS?: AssetsBinding;
  SUPABASE_URL?: string;
  VITE_SUPABASE_URL?: string;
  SUPABASE_SERVICE_ROLE_KEY?: string;
  ADMIN_PASSCODE?: string;
  SESSION_SECRET?: string;
}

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

const STARTER_PROJECTS = [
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

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
    },
  });
}

async function readJsonBody(request: Request): Promise<Record<string, unknown> | null> {
  try {
    const parsed = await request.json();
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return null;
    }
    return parsed as Record<string, unknown>;
  } catch {
    return null;
  }
}

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return copy.buffer;
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function hexToBytes(hex: string): Uint8Array | null {
  if (!hex || hex.length % 2 !== 0 || !/^[0-9a-fA-F]+$/.test(hex)) return null;
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i += 1) {
    out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function base64UrlEncode(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlDecode(str: string): Uint8Array | null {
  try {
    const padded = str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4);
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  } catch {
    return null;
  }
}

async function sha256Bytes(value: string): Promise<Uint8Array> {
  const data = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest('SHA-256', toArrayBuffer(data));
  return new Uint8Array(digest);
}

function constantTimeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

async function hashPasscodePbkdf2(passcode: string): Promise<string> {
  const salt = new Uint8Array(16);
  crypto.getRandomValues(salt);
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    toArrayBuffer(new TextEncoder().encode(passcode)),
    'PBKDF2',
    false,
    ['deriveBits'],
  );
  const derived = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: toArrayBuffer(salt),
      iterations: 100000,
      hash: 'SHA-256',
    },
    keyMaterial,
    256,
  );
  return `pbkdf2$100000$${bytesToHex(salt)}$${bytesToHex(new Uint8Array(derived))}`;
}

async function verifyPbkdf2Hash(passcode: string, stored: string): Promise<boolean> {
  const parts = stored.split('$');
  if (parts.length !== 4 || parts[0] !== 'pbkdf2') return false;
  const iterations = Number.parseInt(parts[1], 10);
  const salt = hexToBytes(parts[2]);
  const expected = hexToBytes(parts[3]);
  if (!Number.isFinite(iterations) || iterations < 1000 || !salt || !expected) {
    return false;
  }
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    toArrayBuffer(new TextEncoder().encode(passcode)),
    'PBKDF2',
    false,
    ['deriveBits'],
  );
  const derived = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: toArrayBuffer(salt),
      iterations,
      hash: 'SHA-256',
    },
    keyMaterial,
    expected.length * 8,
  );
  return constantTimeEqual(new Uint8Array(derived), expected);
}

async function getHmacKey(secret: string): Promise<CryptoKey> {
  const keyData = await sha256Bytes(secret);
  return crypto.subtle.importKey(
    'raw',
    toArrayBuffer(keyData),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify'],
  );
}

async function signSessionToken(secret: string): Promise<string> {
  const payloadBytes = new TextEncoder().encode(
    JSON.stringify({ role: 'admin', exp: Date.now() + 24 * 60 * 60 * 1000 }),
  );
  const payload = base64UrlEncode(payloadBytes);
  const key = await getHmacKey(secret);
  const sig = await crypto.subtle.sign(
    'HMAC',
    key,
    toArrayBuffer(new TextEncoder().encode(payload)),
  );
  return `${payload}.${base64UrlEncode(new Uint8Array(sig))}`;
}

async function verifySessionToken(token: string, secret: string): Promise<boolean> {
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  const providedSig = base64UrlDecode(sig);
  const payloadBytes = base64UrlDecode(payload);
  if (!providedSig || !payloadBytes) return false;

  const key = await getHmacKey(secret);
  const expectedSig = new Uint8Array(
    await crypto.subtle.sign('HMAC', key, toArrayBuffer(new TextEncoder().encode(payload))),
  );
  if (!constantTimeEqual(expectedSig, providedSig)) return false;

  try {
    const decoded = JSON.parse(new TextDecoder().decode(payloadBytes)) as {
      role?: string;
      exp?: number;
    };
    return decoded.role === 'admin' && typeof decoded.exp === 'number' && decoded.exp > Date.now();
  } catch {
    return false;
  }
}

async function supabaseRequest(
  env: WorkerEnv,
  endpoint: string,
  options: RequestInit = {},
): Promise<{ ok: boolean; status: number; data: unknown }> {
  const baseUrl = (env.SUPABASE_URL || env.VITE_SUPABASE_URL || '').trim().replace(/\/+$/, '');
  const serviceKey = (env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  if (!baseUrl || !serviceKey) {
    return { ok: false, status: 500, data: { error: 'Supabase Worker secrets not configured.' } };
  }
  const res = await fetch(`${baseUrl}/rest/v1/${endpoint}`, {
    ...options,
    headers: {
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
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

function mapProject(row: Record<string, unknown>) {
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
    createdAt: String(row.created_at || ''),
    updatedAt: String(row.updated_at || ''),
  };
}

function mapSettings(row: Record<string, unknown>) {
  return {
    whatsappNumber: String(row.whatsapp_number || '8801700000000'),
    whatsappUrl: String(row.whatsapp_url || 'https://wa.me/8801700000000'),
    whatsappPrefill: String(row.whatsapp_prefill || ''),
    studioName: String(row.studio_name || 'MJ LAB BD'),
    studioTagline: String(row.studio_tagline || 'Web Development Studio'),
    heroTitle: String(row.hero_title || ''),
    heroSubtitle: String(row.hero_subtitle || ''),
    contactEmail: String(row.contact_email || ''),
    facebookUrl: String(row.facebook_url || ''),
    youtubeUrl: String(row.youtube_url || ''),
    telegramUrl: String(row.telegram_url || ''),
    linkedinUrl: String(row.linkedin_url || ''),
    updatedAt: String(row.updated_at || ''),
  };
}

function mapInquiry(row: Record<string, unknown>) {
  return {
    id: String(row.id || ''),
    clientName: String(row.client_name || ''),
    contactInfo: String(row.contact_info || ''),
    projectType: String(row.project_type || ''),
    budget: String(row.budget || ''),
    message: String(row.message || ''),
    status: String(row.status || 'new'),
    createdAt: String(row.created_at || ''),
    updatedAt: String(row.updated_at || ''),
  };
}

async function getClaimedPasscodeHash(env: WorkerEnv): Promise<string | null> {
  const resp = await supabaseRequest(env, 'admin_config?id=eq.primary&select=passcode_hash');
  if (resp.ok && Array.isArray(resp.data) && resp.data.length > 0) {
    const hash = (resp.data[0] as { passcode_hash?: string }).passcode_hash;
    if (hash) return hash;
  }
  return null;
}

async function authorizeAdmin(request: Request, env: WorkerEnv): Promise<boolean> {
  const secret = (env.SESSION_SECRET || env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  if (!secret) return false;
  const authHeader = request.headers.get('authorization') || '';
  if (!authHeader.startsWith('Bearer ')) return false;
  return verifySessionToken(authHeader.slice(7).trim(), secret);
}

export default {
  async fetch(request: Request, env: WorkerEnv): Promise<Response> {
    try {
      const url = new URL(request.url);
      const { pathname } = url;

      if (!pathname.startsWith('/api/')) {
        if (!env.ASSETS) {
          return new Response('Static assets binding (ASSETS) is not configured.', { status: 404 });
        }
        return env.ASSETS.fetch(request);
      }

      if (request.method === 'OPTIONS') {
        return new Response(null, { status: 204 });
      }

      const signingSecret = (env.SESSION_SECRET || env.SUPABASE_SERVICE_ROLE_KEY || '').trim();

      if (pathname === '/api/stream' && request.method === 'GET') {
        const body = `retry: 30000\nevent: connected\ndata: ${JSON.stringify({ ok: true })}\n\n`;
        return new Response(body, {
          status: 200,
          headers: {
            'Content-Type': 'text/event-stream; charset=utf-8',
            'Cache-Control': 'no-cache, no-transform',
          },
        });
      }

      if (pathname === '/api/bootstrap' && request.method === 'GET') {
        const [settingsRes, projectsRes] = await Promise.all([
          supabaseRequest(env, 'site_settings?id=eq.site&limit=1'),
          supabaseRequest(env, 'projects?is_published=eq.true&order=created_at.desc&limit=50'),
        ]);
        const settingsRow =
          settingsRes.ok && Array.isArray(settingsRes.data) && settingsRes.data[0]
            ? mapSettings(settingsRes.data[0] as Record<string, unknown>)
            : null;
        const projects =
          projectsRes.ok && Array.isArray(projectsRes.data)
            ? projectsRes.data.map((r) => mapProject(r as Record<string, unknown>))
            : [];
        return jsonResponse({
          settings: settingsRow,
          projects,
          usingSupabase: Boolean(projectsRes.ok),
        });
      }

      if (pathname === '/api/admin/status' && request.method === 'GET') {
        const envPasscode = (env.ADMIN_PASSCODE || '').trim();
        const claimedHash = envPasscode ? null : await getClaimedPasscodeHash(env);
        return jsonResponse({
          hasPasscode: Boolean(envPasscode || claimedHash),
          usingEnvPasscode: Boolean(envPasscode),
          supabaseConfigured: Boolean(
            (env.SUPABASE_URL || env.VITE_SUPABASE_URL || '').trim() &&
              (env.SUPABASE_SERVICE_ROLE_KEY || '').trim(),
          ),
        });
      }

      if (pathname === '/api/admin/claim-passcode' && request.method === 'POST') {
        const envPasscode = (env.ADMIN_PASSCODE || '').trim();
        if (envPasscode) {
          return jsonResponse({ error: 'Passcode is already configured via environment secret.' }, 403);
        }
        if (!signingSecret) {
          return jsonResponse({ error: 'Worker SUPABASE_SERVICE_ROLE_KEY or SESSION_SECRET not configured.' }, 500);
        }
        const existingHash = await getClaimedPasscodeHash(env);
        if (existingHash) {
          return jsonResponse({ error: 'Admin passcode has already been claimed.' }, 403);
        }
        const body = await readJsonBody(request);
        if (!body) {
          return jsonResponse({ error: 'Invalid JSON body.' }, 400);
        }
        const passcode = String(body.passcode || '').trim();
        if (passcode.length < 4 || passcode.length > 64) {
          return jsonResponse({ error: 'Passcode must be 4–64 characters.' }, 400);
        }
        const hash = await hashPasscodePbkdf2(passcode);
        const saveRes = await supabaseRequest(env, 'admin_config', {
          method: 'POST',
          headers: { Prefer: 'resolution=merge-duplicates,return=representation' },
          body: JSON.stringify({
            id: 'primary',
            passcode_hash: hash,
            updated_at: new Date().toISOString(),
          }),
        });
        if (!saveRes.ok) {
          return jsonResponse({ error: 'Failed to save admin passcode.' }, 500);
        }
        const token = await signSessionToken(signingSecret);
        return jsonResponse({ token });
      }

      if (pathname === '/api/admin/login' && request.method === 'POST') {
        if (!signingSecret) {
          return jsonResponse({ error: 'Worker SESSION_SECRET or SUPABASE_SERVICE_ROLE_KEY not configured.' }, 500);
        }
        const body = await readJsonBody(request);
        if (!body) {
          return jsonResponse({ error: 'Invalid JSON body.' }, 400);
        }
        const passcode = String(body.passcode || '').trim();
        if (!passcode) {
          return jsonResponse({ error: 'Passcode is required.' }, 400);
        }

        const expected = (env.ADMIN_PASSCODE || '').trim();
        let valid = false;

        if (expected) {
          const [a, b] = await Promise.all([sha256Bytes(passcode), sha256Bytes(expected)]);
          valid = constantTimeEqual(a, b);
        } else {
          const claimedHash = await getClaimedPasscodeHash(env);
          if (!claimedHash) {
            return jsonResponse({ error: 'No admin passcode configured yet.' }, 400);
          }
          valid = await verifyPbkdf2Hash(passcode, claimedHash);
        }

        if (!valid) {
          return jsonResponse({ error: 'Incorrect passcode.' }, 401);
        }
        const token = await signSessionToken(signingSecret);
        return jsonResponse({ token });
      }

      if (pathname === '/api/inquiries' && request.method === 'POST') {
        const body = await readJsonBody(request);
        if (!body) {
          return jsonResponse({ error: 'Invalid JSON body.' }, 400);
        }
        const clientName = String(body.clientName || '').trim();
        const contactInfo = String(body.contactInfo || '').trim();
        const projectType = String(body.projectType || '').trim().slice(0, 60);
        const budget = String(body.budget || '').trim().slice(0, 40);
        const message = String(body.message || '').trim();
        if (clientName.length < 2 || clientName.length > 80) {
          return jsonResponse({ error: 'Name must be 2–80 characters.' }, 400);
        }
        if (contactInfo.length < 4 || contactInfo.length > 120) {
          return jsonResponse({ error: 'Contact info must be 4–120 characters.' }, 400);
        }
        if (message.length < 5 || message.length > 1000) {
          return jsonResponse({ error: 'Details must be 5–1000 characters.' }, 400);
        }
        const now = new Date().toISOString();
        const resp = await supabaseRequest(env, 'inquiries', {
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
        if (!resp.ok || !Array.isArray(resp.data) || !resp.data[0]) {
          return jsonResponse({ error: 'Failed to submit inquiry.' }, 400);
        }
        return jsonResponse(
          { inquiry: mapInquiry(resp.data[0] as Record<string, unknown>) },
          201,
        );
      }

      // Protected Admin Routes
      const authorized = await authorizeAdmin(request, env);
      if (!authorized) {
        return jsonResponse({ error: 'Unauthorized' }, 401);
      }

      if (pathname === '/api/admin/bootstrap' && request.method === 'GET') {
        const [settingsRes, projectsRes, inqRes] = await Promise.all([
          supabaseRequest(env, 'site_settings?id=eq.site&limit=1'),
          supabaseRequest(env, 'projects?order=created_at.desc&limit=50'),
          supabaseRequest(env, 'inquiries?order=created_at.desc&limit=50'),
        ]);
        return jsonResponse({
          settings:
            settingsRes.ok && Array.isArray(settingsRes.data) && settingsRes.data[0]
              ? mapSettings(settingsRes.data[0] as Record<string, unknown>)
              : null,
          projects:
            projectsRes.ok && Array.isArray(projectsRes.data)
              ? projectsRes.data.map((r) => mapProject(r as Record<string, unknown>))
              : [],
          inquiries:
            inqRes.ok && Array.isArray(inqRes.data)
              ? inqRes.data.map((r) => mapInquiry(r as Record<string, unknown>))
              : [],
          usingSupabase: Boolean(projectsRes.ok),
        });
      }

      if (pathname === '/api/projects/seed' && request.method === 'POST') {
        const now = new Date().toISOString();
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
        const resp = await supabaseRequest(env, 'projects', {
          method: 'POST',
          body: JSON.stringify(rows),
        });
        if (!resp.ok) {
          return jsonResponse({ error: 'Failed to import signature projects.' }, 400);
        }
        return jsonResponse({ ok: true }, 201);
      }

      if (pathname === '/api/projects' && request.method === 'POST') {
        const body = await readJsonBody(request);
        if (!body) {
          return jsonResponse({ error: 'Invalid JSON body.' }, 400);
        }
        const title = String(body.title || '').trim();
        const category = String(body.category || '').trim();
        const description = String(body.description || '').trim();
        const priceLabel = String(body.priceLabel || '').trim();
        const deliveryTime = String(body.deliveryTime || '').trim();
        const liveUrl = String(body.liveUrl || '').trim();
        const thumbnailUrl = String(body.thumbnailUrl || '').trim();
        const visualTheme = String(body.visualTheme || 'cobalt').trim();
        const techStack = Array.isArray(body.techStack)
          ? body.techStack.map((t) => String(t).trim().slice(0, 32)).filter(Boolean).slice(0, 8)
          : [];
        if (
          title.length < 2 ||
          title.length > 100 ||
          !ALLOWED_CATEGORIES.has(category) ||
          description.length < 10 ||
          description.length > 600 ||
          !priceLabel ||
          priceLabel.length > 40 ||
          !deliveryTime ||
          deliveryTime.length > 40 ||
          !ALLOWED_THEMES.has(visualTheme) ||
          !isValidHttpUrl(liveUrl, 300) ||
          !isValidThumbnail(thumbnailUrl)
        ) {
          return jsonResponse({ error: 'Invalid project payload.' }, 400);
        }
        const now = new Date().toISOString();
        const resp = await supabaseRequest(env, 'projects', {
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
            featured: Boolean(body.featured),
            is_published: body.isPublished !== false,
            created_at: now,
            updated_at: now,
          }),
        });
        if (!resp.ok || !Array.isArray(resp.data) || !resp.data[0]) {
          return jsonResponse({ error: 'Failed to create project.' }, 400);
        }
        return jsonResponse(
          { project: mapProject(resp.data[0] as Record<string, unknown>) },
          201,
        );
      }

      if (pathname.startsWith('/api/projects/') && request.method === 'PATCH') {
        const id = pathname.replace('/api/projects/', '');
        if (!isValidId(id)) {
          return jsonResponse({ error: 'Invalid project ID.' }, 400);
        }
        const body = await readJsonBody(request);
        if (!body) {
          return jsonResponse({ error: 'Invalid JSON body.' }, 400);
        }
        const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
        if (typeof body.title === 'string') {
          const v = body.title.trim();
          if (v.length < 2 || v.length > 100) return jsonResponse({ error: 'Invalid title.' }, 400);
          patch.title = v;
        }
        if (typeof body.category === 'string') {
          if (!ALLOWED_CATEGORIES.has(body.category)) return jsonResponse({ error: 'Invalid category.' }, 400);
          patch.category = body.category;
        }
        if (typeof body.description === 'string') {
          const v = body.description.trim();
          if (v.length < 10 || v.length > 600) return jsonResponse({ error: 'Invalid description.' }, 400);
          patch.description = v;
        }
        if (typeof body.priceLabel === 'string') {
          const v = body.priceLabel.trim();
          if (!v || v.length > 40) return jsonResponse({ error: 'Invalid price label.' }, 400);
          patch.price_label = v;
        }
        if (typeof body.deliveryTime === 'string') {
          const v = body.deliveryTime.trim();
          if (!v || v.length > 40) return jsonResponse({ error: 'Invalid delivery time.' }, 400);
          patch.delivery_time = v;
        }
        if (Array.isArray(body.techStack)) {
          patch.tech_stack = body.techStack.map((t) => String(t).trim().slice(0, 32)).filter(Boolean).slice(0, 8);
        }
        if (typeof body.liveUrl === 'string') {
          const v = body.liveUrl.trim();
          if (!isValidHttpUrl(v, 300)) return jsonResponse({ error: 'Invalid live URL.' }, 400);
          patch.live_url = v;
        }
        if (typeof body.thumbnailUrl === 'string') {
          const v = body.thumbnailUrl.trim();
          if (!isValidThumbnail(v)) return jsonResponse({ error: 'Invalid thumbnail.' }, 400);
          patch.thumbnail_url = v;
        }
        if (typeof body.visualTheme === 'string') {
          if (!ALLOWED_THEMES.has(body.visualTheme)) return jsonResponse({ error: 'Invalid visual theme.' }, 400);
          patch.visual_theme = body.visualTheme;
        }
        if (typeof body.featured === 'boolean') patch.featured = body.featured;
        if (typeof body.isPublished === 'boolean') patch.is_published = body.isPublished;

        const resp = await supabaseRequest(env, `projects?id=eq.${encodeURIComponent(id)}`, {
          method: 'PATCH',
          body: JSON.stringify(patch),
        });
        if (!resp.ok || !Array.isArray(resp.data) || !resp.data[0]) {
          return jsonResponse({ error: 'Project not found or update failed.' }, 400);
        }
        return jsonResponse({ project: mapProject(resp.data[0] as Record<string, unknown>) });
      }

      if (pathname.startsWith('/api/projects/') && request.method === 'DELETE') {
        const id = pathname.replace('/api/projects/', '');
        if (!isValidId(id)) {
          return jsonResponse({ error: 'Invalid project ID.' }, 400);
        }
        const resp = await supabaseRequest(env, `projects?id=eq.${encodeURIComponent(id)}`, {
          method: 'DELETE',
        });
        return jsonResponse({ ok: resp.ok }, resp.ok ? 200 : 400);
      }

      if (pathname === '/api/settings' && request.method === 'PUT') {
        const body = await readJsonBody(request);
        if (!body) {
          return jsonResponse({ error: 'Invalid JSON body.' }, 400);
        }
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
          return jsonResponse({ error: 'Valid WhatsApp number and https://wa.me/... URL are required.' }, 400);
        }
        if (studioName.length < 2 || studioName.length > 80) {
          return jsonResponse({ error: 'Studio name must be 2–80 characters.' }, 400);
        }
        if (heroTitle.length < 4 || heroTitle.length > 140) {
          return jsonResponse({ error: 'Hero headline must be 4–140 characters.' }, 400);
        }
        for (const social of [facebookUrl, youtubeUrl, telegramUrl, linkedinUrl]) {
          if (!isValidHttpUrl(social, 300)) {
            return jsonResponse({ error: 'Social links must be valid http:// or https:// URLs.' }, 400);
          }
        }

        const now = new Date().toISOString();
        const resp = await supabaseRequest(env, 'site_settings', {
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
        if (!resp.ok || !Array.isArray(resp.data) || !resp.data[0]) {
          return jsonResponse({ error: 'Failed to save settings.' }, 400);
        }
        return jsonResponse({ settings: mapSettings(resp.data[0] as Record<string, unknown>) });
      }

      if (pathname.startsWith('/api/inquiries/') && request.method === 'PATCH') {
        const id = pathname.replace('/api/inquiries/', '');
        if (!isValidId(id)) {
          return jsonResponse({ error: 'Invalid inquiry ID.' }, 400);
        }
        const body = await readJsonBody(request);
        if (!body) {
          return jsonResponse({ error: 'Invalid JSON body.' }, 400);
        }
        const status = String(body.status || '');
        if (!['new', 'contacted', 'archived'].includes(status)) {
          return jsonResponse({ error: 'Invalid inquiry status.' }, 400);
        }
        const resp = await supabaseRequest(env, `inquiries?id=eq.${encodeURIComponent(id)}`, {
          method: 'PATCH',
          body: JSON.stringify({ status, updated_at: new Date().toISOString() }),
        });
        return jsonResponse({ ok: resp.ok }, resp.ok ? 200 : 400);
      }

      if (pathname.startsWith('/api/inquiries/') && request.method === 'DELETE') {
        const id = pathname.replace('/api/inquiries/', '');
        if (!isValidId(id)) {
          return jsonResponse({ error: 'Invalid inquiry ID.' }, 400);
        }
        const resp = await supabaseRequest(env, `inquiries?id=eq.${encodeURIComponent(id)}`, {
          method: 'DELETE',
        });
        return jsonResponse({ ok: resp.ok }, resp.ok ? 200 : 400);
      }

      return jsonResponse({ error: 'Not found' }, 404);
    } catch {
      return jsonResponse({ error: 'Unexpected Worker error.' }, 500);
    }
  },
};
