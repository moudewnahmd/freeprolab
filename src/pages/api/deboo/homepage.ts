
import { env } from 'cloudflare:workers';

export const prerender = false;

const allowedKeys = [
  'hero_title',
  'hero_description',
  'search_placeholder',
  'show_get_pro',
  'show_alternatives',
  'show_compare',
  'show_best_sites',
  'show_guides',
  'show_news',
];

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

function validOrigin(request: Request) {
  const origin = request.headers.get('Origin');

  if (!origin) return false;

  try {
    return new URL(origin).origin === new URL(request.url).origin;
  } catch {
    return false;
  }
}

export async function GET() {
  try {
    const section = await env.DB.prepare(
      `SELECT section_key, title, description, is_enabled, sort_order, config_json, updated_at
       FROM homepage_sections
       WHERE section_key = 'home'
       LIMIT 1`
    ).first();

    return json({ success: true, section });
  } catch (error) {
    console.error('Homepage GET error:', error);
    return json({ error: 'Could not load homepage settings.' }, 500);
  }
}

export async function PUT({ request }: { request: Request }) {
  try {
    if (!validOrigin(request)) {
      return json({ error: 'Invalid request origin.' }, 403);
    }

    const contentLength = Number(request.headers.get('Content-Length') || 0);

    if (contentLength > 12000) {
      return json({ error: 'Request is too large.' }, 413);
    }

    const data = await request.json().catch(() => null);

    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      return json({ error: 'Invalid JSON request.' }, 400);
    }

    const config = (data as Record<string, unknown>).config;

    if (!config || typeof config !== 'object' || Array.isArray(config)) {
      return json({ error: 'Invalid homepage configuration.' }, 400);
    }

    const input = config as Record<string, unknown>;

    if (Object.keys(input).some(key => !allowedKeys.includes(key))) {
      return json({ error: 'Unknown configuration field.' }, 400);
    }

    const textFields = [
      ['hero_title', 180],
      ['hero_description', 500],
      ['search_placeholder', 120],
    ] as const;

    const cleanConfig: Record<string, string | boolean> = {};

    for (const [key, maxLength] of textFields) {
      const value = input[key];

      if (typeof value !== 'string' || value.length > maxLength) {
        return json({ error: `Invalid field: ${key}.` }, 400);
      }

      cleanConfig[key] = value.trim();
    }

    const booleanFields = [
      'show_get_pro',
      'show_alternatives',
      'show_compare',
      'show_best_sites',
      'show_guides',
      'show_news',
    ];

    for (const key of booleanFields) {
      if (typeof input[key] !== 'boolean') {
        return json({ error: `Invalid field: ${key}.` }, 400);
      }

      cleanConfig[key] = input[key] as boolean;
    }

    const isEnabled = (data as Record<string, unknown>).is_enabled;

    if (typeof isEnabled !== 'boolean') {
      return json({ error: 'Invalid section status.' }, 400);
    }

    await env.DB.prepare(`
      INSERT INTO homepage_sections (
        section_key,
        title,
        description,
        is_enabled,
        sort_order,
        config_json,
        updated_at
      )
      VALUES ('home', 'Home', ?, ?, 1, ?, datetime('now'))
      ON CONFLICT(section_key) DO UPDATE SET
        title = 'Home',
        description = excluded.description,
        is_enabled = excluded.is_enabled,
        config_json = excluded.config_json,
        updated_at = datetime('now')
    `).bind(
      'Manage your homepage hero and discovery experience.',
      isEnabled ? 1 : 0,
      JSON.stringify(cleanConfig)
    ).run();

    return json({
      success: true,
      message: 'Homepage settings saved successfully.',
    });
  } catch (error) {
    console.error('Homepage PUT error:', error);
    return json({ error: 'Could not save homepage settings.' }, 500);
  }
}
