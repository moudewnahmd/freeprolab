
import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';

export const prerender = false;

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
    },
  });

const allowedSettings = [
  'site_name',
  'site_url',
  'site_description',
  'seo_title',
  'seo_description',
  'contact_email',
  'facebook_url',
  'instagram_url',
  'linkedin_url',
  'adsense_id',
] as const;

type SettingName = typeof allowedSettings[number];

export const GET: APIRoute = async () => {
  try {
    if (!env.DB) {
      return json({ error: 'Database unavailable' }, 500);
    }

    const result = await env.DB.prepare(`
      SELECT name, value
      FROM settings
      ORDER BY name ASC
    `).all();

    const settings: Record<string, string> = {};

    for (const row of result.results ?? []) {
      const name = String(row.name);

      if (allowedSettings.includes(name as SettingName)) {
        settings[name] = String(row.value ?? '');
      }
    }

    return json({
      success: true,
      settings,
    });
  } catch (error) {
    console.error('GET settings error:', error);
    return json({ error: 'Could not load settings' }, 500);
  }
};

export const POST: APIRoute = async ({ request }) => {
  try {
    if (!env.DB) {
      return json({ error: 'Database unavailable' }, 500);
    }

    const body = await request.json() as Record<string, unknown>;

    const entries = allowedSettings
      .filter((name) => Object.prototype.hasOwnProperty.call(body, name))
      .map((name) => ({
        name,
        value: typeof body[name] === 'string'
          ? (body[name] as string).trim()
          : '',
      }));

    if (entries.length === 0) {
      return json({ error: 'No valid settings provided' }, 400);
    }

    const statements = entries.map(({ name, value }) =>
      env.DB.prepare(`
        INSERT INTO settings (name, value, updated_at)
        VALUES (?, ?, datetime('now'))
        ON CONFLICT(name) DO UPDATE SET
          value = excluded.value,
          updated_at = datetime('now')
      `).bind(name, value)
    );

    await env.DB.batch(statements);

    return json({
      success: true,
      message: 'Settings saved successfully',
    });
  } catch (error) {
    console.error('POST settings error:', error);
    return json({ error: 'Could not save settings' }, 500);
  }
};

