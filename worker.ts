/**
 * Cloudflare Workers Entrypoint for MJ LAB BD Studio (workers.dev deployment).
 * Handles /api/* endpoints with Supabase REST + Web Crypto passcode auth,
 * and delegates static/SPA routes (/ and /admin) to Cloudflare Assets.
 */

interface AssetsBinding {
  fetch(request: Request): Promise<Response>;
}

export interface WorkerEnv {
  ASSETS: AssetsBinding;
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

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
    },
  });
}

function base64UrlEncode(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlDecode(str: string): Uint8Array {
  const padded = str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function sha256Bytes(value: string): Promise<Uint8Array> {
  const data = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest('SHA-256', data);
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

async function getHmacKey(secret: string): Promise<CryptoKey> {
  const keyData = await sha256Bytes(secret);
  return crypto.subtle.importKey(
    'raw',
    keyData.buffer as ArrayBuffer,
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
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(payload));
  return `${payload}.${base64UrlEncode(new Uint8Array(sig))}`;
}

async function verifySessionToken(token: string, secret: string): Promise<boolean> {
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  const key = await getHmacKey(secret);
  const expectedSig = new Uint8Array(
    await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(payload)),
  );
  const providedSig = base64UrlDecode(sig);
  if (!constantTimeEqual(expectedSig, providedSig)) return false;
  try {
    const decoded = JSON.parse(new TextDecoder().decode(base64UrlDecode(payload))) as {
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

async function authorizeAdmin(request: Request, env: WorkerEnv): Promise<boolean> {
  const secret = env.SESSION_SECRET || env.SUPABASE_SERVICE_ROLE_KEY || '';
  if (!secret) return false;
  const authHeader = request.headers.get('authorization') || '';
  if (!authHeader.startsWith('Bearer ')) return false;
  return verifySessionToken(authHeader.slice(7).trim(), secret);
}

export default {
  async fetch(request: Request, env: WorkerEnv): Promise<Response> {
    const url = new URL(request.url);
    const { pathname } = url;

    if (!pathname.startsWith('/api/')) {
      return env.ASSETS.fetch(request);
    }

    const signingSecret = env.SESSION_SECRET || env.SUPABASE_SERVICE_ROLE_KEY || '';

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
      return jsonResponse({
        hasPasscode: Boolean((env.ADMIN_PASSCODE || '').trim()),
        usingEnvPasscode: Boolean((env.ADMIN_PASSCODE || '').trim()),
        supabaseConfigured: Boolean(env.SUPABASE_SERVICE_ROLE_KEY),
      });
    }

    if (pathname === '/api/admin/login' && request.method === 'POST') {
      const expected = (env.ADMIN_PASSCODE || '').trim();
      if (!expected || !signingSecret) {
        return jsonResponse({ error: 'Worker ADMIN_PASSCODE or SESSION_SECRET not configured.' }, 500);
      }
      const body = (await request.json()) as { passcode?: unknown };
      const passcode = String(body.passcode || '').trim();
      const [a, b] = await Promise.all([sha256Bytes(passcode), sha256Bytes(expected)]);
      if (!constantTimeEqual(a, b)) {
        return jsonResponse({ error: 'Incorrect passcode.' }, 401);
      }
      const token = await signSessionToken(signingSecret);
      return jsonResponse({ token });
    }

    if (pathname === '/api/inquiries' && request.method === 'POST') {
      const body = (await request.json()) as Record<string, unknown>;
      const clientName = String(body.clientName || '').trim();
      const contactInfo = String(body.contactInfo || '').trim();
      const projectType = String(body.projectType || '').trim().slice(0, 60);
      const budget = String(body.budget || '').trim().slice(0, 40);
      const message = String(body.message || '').trim();
      if (clientName.length < 2 || contactInfo.length < 4 || message.length < 5) {
        return jsonResponse({ error: 'Invalid inquiry fields.' }, 400);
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
      return jsonResponse({ ok: resp.ok }, resp.ok ? 201 : 400);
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
        inquiries: Array.isArray(inqRes.data) ? inqRes.data : [],
        usingSupabase: true,
      });
    }

    if (pathname === '/api/projects' && request.method === 'POST') {
      const body = (await request.json()) as Record<string, unknown>;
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
        !ALLOWED_CATEGORIES.has(category) ||
        description.length < 10 ||
        !ALLOWED_THEMES.has(visualTheme) ||
        !isValidHttpUrl(liveUrl) ||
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
      return jsonResponse({ ok: resp.ok, data: resp.data }, resp.ok ? 201 : 400);
    }

    if (pathname.startsWith('/api/projects/') && request.method === 'PATCH') {
      const id = pathname.replace('/api/projects/', '');
      if (!/^[a-zA-Z0-9_-]{1,64}$/.test(id)) {
        return jsonResponse({ error: 'Invalid project ID.' }, 400);
      }
      const body = (await request.json()) as Record<string, unknown>;
      const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
      if (typeof body.title === 'string') patch.title = body.title.trim();
      if (typeof body.category === 'string' && ALLOWED_CATEGORIES.has(body.category)) patch.category = body.category;
      if (typeof body.description === 'string') patch.description = body.description.trim();
      if (typeof body.priceLabel === 'string') patch.price_label = body.priceLabel.trim();
      if (typeof body.deliveryTime === 'string') patch.delivery_time = body.deliveryTime.trim();
      if (Array.isArray(body.techStack)) patch.tech_stack = body.techStack.slice(0, 8);
      if (typeof body.liveUrl === 'string' && isValidHttpUrl(body.liveUrl)) patch.live_url = body.liveUrl.trim();
      if (typeof body.thumbnailUrl === 'string' && isValidThumbnail(body.thumbnailUrl)) patch.thumbnail_url = body.thumbnailUrl.trim();
      if (typeof body.visualTheme === 'string' && ALLOWED_THEMES.has(body.visualTheme)) patch.visual_theme = body.visualTheme;
      if (typeof body.featured === 'boolean') patch.featured = body.featured;
      if (typeof body.isPublished === 'boolean') patch.is_published = body.isPublished;

      const resp = await supabaseRequest(env, `projects?id=eq.${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });
      return jsonResponse({ ok: resp.ok }, resp.ok ? 200 : 400);
    }

    if (pathname.startsWith('/api/projects/') && request.method === 'DELETE') {
      const id = pathname.replace('/api/projects/', '');
      if (!/^[a-zA-Z0-9_-]{1,64}$/.test(id)) {
        return jsonResponse({ error: 'Invalid project ID.' }, 400);
      }
      const resp = await supabaseRequest(env, `projects?id=eq.${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      return jsonResponse({ ok: resp.ok }, resp.ok ? 200 : 400);
    }

    if (pathname === '/api/settings' && request.method === 'PUT') {
      const body = (await request.json()) as Record<string, unknown>;
      const whatsappUrl = String(body.whatsappUrl || '').trim();
      if (!/^https:\/\/(wa\.me|api\.whatsapp\.com|chat\.whatsapp\.com)\/.+$/.test(whatsappUrl)) {
        return jsonResponse({ error: 'Invalid WhatsApp URL.' }, 400);
      }
      const resp = await supabaseRequest(env, 'site_settings', {
        method: 'POST',
        headers: { Prefer: 'resolution=merge-duplicates,return=representation' },
        body: JSON.stringify({
          id: 'site',
          whatsapp_number: String(body.whatsappNumber || '').trim(),
          whatsapp_url: whatsappUrl,
          whatsapp_prefill: String(body.whatsappPrefill || '').trim(),
          studio_name: String(body.studioName || '').trim(),
          studio_tagline: String(body.studioTagline || '').trim(),
          hero_title: String(body.heroTitle || '').trim(),
          hero_subtitle: String(body.heroSubtitle || '').trim(),
          contact_email: String(body.contactEmail || '').trim(),
          facebook_url: String(body.facebookUrl || '').trim(),
          youtube_url: String(body.youtubeUrl || '').trim(),
          telegram_url: String(body.telegramUrl || '').trim(),
          linkedin_url: String(body.linkedinUrl || '').trim(),
          updated_at: new Date().toISOString(),
        }),
      });
      return jsonResponse({ ok: resp.ok }, resp.ok ? 200 : 400);
    }

    return jsonResponse({ error: 'Not found' }, 404);
  },
};
