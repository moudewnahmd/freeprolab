
import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';

export const prerender = false;

const ARTICLE_TYPES = [
  'get-pro',
  'alternatives',
  'compare',
  'best-sites',
  'guides',
  'news',
] as const;

type ArticleType = typeof ARTICLE_TYPES[number];

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });

function cleanText(value: unknown, maxLength = 1000) {
  if (typeof value !== 'string') return null;
  const cleaned = value.trim();
  return cleaned ? cleaned.slice(0, maxLength) : null;
}

function validId(value: unknown) {
  if (value === '' || value === null || value === undefined) return null;
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
}

function booleanValue(value: unknown) {
  return value === true || value === 1 || value === '1' || value === 'true'
    ? 1
    : 0;
}

function slugify(value: string) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function validType(value: unknown): value is ArticleType {
  return typeof value === 'string' &&
    ARTICLE_TYPES.includes(value as ArticleType);
}

async function uniqueSlug(title: string, excludeId?: number) {
  const base = slugify(title) || 'article';
  let slug = base;
  let suffix = 2;

  while (true) {
    const existing = await env.DB.prepare(`
      SELECT id
      FROM articles
      WHERE slug = ?
      AND (? IS NULL OR id != ?)
      LIMIT 1
    `)
      .bind(slug, excludeId ?? null, excludeId ?? null)
      .first();

    if (!existing) return slug;

    slug = `${base}-${suffix}`;
    suffix++;
  }
}

async function validSoftwareId(value: unknown) {
  const id = validId(value);

  if (!id) return null;

  const software = await env.DB.prepare(`
    SELECT id FROM software WHERE id = ? LIMIT 1
  `).bind(id).first();

  return software ? id : false;
}

// GET: liste des articles
export const GET: APIRoute = async () => {
  try {
    if (!env.DB) {
      return json({ error: 'Database unavailable' }, 500);
    }

    const result = await env.DB.prepare(`
      SELECT
        a.id,
        a.type,
        a.software_id,
        a.title,
        a.slug,
        a.excerpt,
        a.content,
        a.cover_image_url,
        a.seo_title,
        a.meta_description,
        a.is_published,
        a.published_at,
        a.created_at,
        a.updated_at,
        s.name AS software_name
      FROM articles a
      LEFT JOIN software s ON s.id = a.software_id
      ORDER BY a.created_at DESC
    `).all();

    return json({ articles: result.results ?? [] });
  } catch (error) {
    console.error('GET articles error:', error);
    return json({ error: 'Could not load articles' }, 500);
  }
};

// POST: créer un article
export const POST: APIRoute = async ({ request }) => {
  try {
    if (!env.DB) {
      return json({ error: 'Database unavailable' }, 500);
    }

    const body = await request.json() as Record<string, unknown>;

    const title = cleanText(body.title, 250);

    if (!title) {
      return json({ error: 'Article title is required' }, 400);
    }

    if (!validType(body.type)) {
      return json({ error: 'Invalid article type' }, 400);
    }

    const softwareId = await validSoftwareId(body.software_id);

    if (softwareId === false) {
      return json({ error: 'Selected software does not exist' }, 400);
    }

    const published = booleanValue(body.is_published);
    const slug = await uniqueSlug(title);

    const result = await env.DB.prepare(`
      INSERT INTO articles (
        type,
        software_id,
        title,
        slug,
        excerpt,
        content,
        cover_image_url,
        seo_title,
        meta_description,
        is_published,
        published_at,
        created_at,
        updated_at
      )
      VALUES (
        ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,
        CASE WHEN ? = 1 THEN datetime('now') ELSE NULL END,
        datetime('now'),
        datetime('now')
      )
    `).bind(
      body.type,
      softwareId,
      title,
      slug,
      cleanText(body.excerpt, 500),
      cleanText(body.content, 1000000),
      cleanText(body.cover_image_url, 2000),
      cleanText(body.seo_title, 250),
      cleanText(body.meta_description, 320),
      published,
      published
    ).run();

    return json({
      success: true,
      id: result.meta.last_row_id,
      slug,
    }, 201);
  } catch (error) {
    console.error('POST articles error:', error);
    return json({ error: 'Could not create article' }, 500);
  }
};

// PUT: modifier un article
export const PUT: APIRoute = async ({ request }) => {
  try {
    if (!env.DB) {
      return json({ error: 'Database unavailable' }, 500);
    }

    const body = await request.json() as Record<string, unknown>;
    const id = validId(body.id);
    const title = cleanText(body.title, 250);

    if (!id || !title) {
      return json({
        error: 'A valid article ID and title are required',
      }, 400);
    }

    if (!validType(body.type)) {
      return json({ error: 'Invalid article type' }, 400);
    }

    const current = await env.DB.prepare(`
      SELECT id, published_at
      FROM articles
      WHERE id = ?
      LIMIT 1
    `).bind(id).first<{ id: number; published_at: string | null }>();

    if (!current) {
      return json({ error: 'Article not found' }, 404);
    }

    const softwareId = await validSoftwareId(body.software_id);

    if (softwareId === false) {
      return json({ error: 'Selected software does not exist' }, 400);
    }

    const published = booleanValue(body.is_published);
    const slug = await uniqueSlug(title, id);

    await env.DB.prepare(`
      UPDATE articles SET
        type = ?,
        software_id = ?,
        title = ?,
        slug = ?,
        excerpt = ?,
        content = ?,
        cover_image_url = ?,
        seo_title = ?,
        meta_description = ?,
        is_published = ?,
        published_at = CASE
          WHEN ? = 0 THEN NULL
          ELSE COALESCE(published_at, datetime('now'))
        END,
        updated_at = datetime('now')
      WHERE id = ?
    `).bind(
      body.type,
      softwareId,
      title,
      slug,
      cleanText(body.excerpt, 500),
      cleanText(body.content, 1000000),
      cleanText(body.cover_image_url, 2000),
      cleanText(body.seo_title, 250),
      cleanText(body.meta_description, 320),
      published,
      published,
      id
    ).run();

    return json({ success: true, id, slug });
  } catch (error) {
    console.error('PUT articles error:', error);
    return json({ error: 'Could not update article' }, 500);
  }
};

// DELETE: supprimer un article
export const DELETE: APIRoute = async ({ request }) => {
  try {
    if (!env.DB) {
      return json({ error: 'Database unavailable' }, 500);
    }

    const body = await request.json() as Record<string, unknown>;
    const id = validId(body.id);

    if (!id) {
      return json({ error: 'A valid article ID is required' }, 400);
    }

    const result = await env.DB.prepare(`
      DELETE FROM articles WHERE id = ?
    `).bind(id).run();

    if (!result.meta.changes) {
      return json({ error: 'Article not found' }, 404);
    }

    return json({ success: true });
  } catch (error) {
    console.error('DELETE articles error:', error);
    return json({ error: 'Could not delete article' }, 500);
  }
};
