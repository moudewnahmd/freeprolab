
import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';

export const prerender = false;

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });

function slugify(value: string) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function optionalText(value: unknown) {
  return typeof value === 'string' && value.trim()
    ? value.trim()
    : null;
}

function optionalNumber(value: unknown) {
  if (value === '' || value === null || value === undefined) return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function optionalId(value: unknown) {
  if (value === '' || value === null || value === undefined) return null;
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
}

function booleanValue(value: unknown) {
  return value === true || value === 1 || value === '1' || value === 'true'
    ? 1
    : 0;
}

// A software cannot be featured unless it is published.
function publicationFlags(body: Record<string, unknown>) {
  const isPublished = booleanValue(body.is_published);
  const isFeatured = isPublished === 1
    ? booleanValue(body.is_featured)
    : 0;

  return {
    is_published: isPublished,
    is_featured: isFeatured,
  };
}

async function uniqueSlug(name: string, excludeId?: number) {
  const base = slugify(name) || 'software';
  let slug = base;
  let suffix = 2;

  while (true) {
    const existing = await env.DB.prepare(
      `SELECT id FROM software WHERE slug = ? AND (? IS NULL OR id != ?) LIMIT 1`
    )
      .bind(slug, excludeId ?? null, excludeId ?? null)
      .first();

    if (!existing) return slug;

    slug = `${base}-${suffix}`;
    suffix++;
  }
}

export const GET: APIRoute = async () => {
  try {
    if (!env.DB) return json({ error: 'Database unavailable' }, 500);

    const result = await env.DB.prepare(`
      SELECT
        s.id,
        s.name,
        s.slug,
        s.logo_url,
        s.cover_image_url,
        s.official_url,
        s.affiliate_url,
        s.short_description,
        s.description,
        s.category_id,
        s.pricing,
        s.rating,
        s.is_featured,
        s.is_published,
        s.created_at,
        s.updated_at,
        c.name AS category_name
      FROM software s
      LEFT JOIN categories c ON c.id = s.category_id
      ORDER BY s.created_at DESC
    `).all();

    return json({ software: result.results ?? [] });
  } catch (error) {
    console.error('GET software error:', error);
    return json({ error: 'Could not load software' }, 500);
  }
};

export const POST: APIRoute = async ({ request }) => {
  try {
    if (!env.DB) return json({ error: 'Database unavailable' }, 500);

    const body = await request.json() as Record<string, unknown>;
    const name = optionalText(body.name);

    if (!name) {
      return json({ error: 'Software name is required' }, 400);
    }

    const categoryId = optionalId(body.category_id);

    if (categoryId) {
      const category = await env.DB.prepare(
        'SELECT id FROM categories WHERE id = ? LIMIT 1'
      ).bind(categoryId).first();

      if (!category) {
        return json({ error: 'Invalid category' }, 400);
      }
    }

    const slug = await uniqueSlug(name);
    const flags = publicationFlags(body);

    const result = await env.DB.prepare(`
      INSERT INTO software (
        name, slug, logo_url, cover_image_url,
        official_url, affiliate_url, short_description,
        description, category_id, pricing, rating,
        is_featured, is_published, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
    `).bind(
      name,
      slug,
      optionalText(body.logo_url),
      optionalText(body.cover_image_url),
      optionalText(body.official_url),
      optionalText(body.affiliate_url),
      optionalText(body.short_description),
      optionalText(body.description),
      categoryId,
      optionalText(body.pricing),
      optionalNumber(body.rating),
      flags.is_featured,
      flags.is_published
    ).run();

    return json({
      success: true,
      id: result.meta.last_row_id,
      slug,
      is_published: flags.is_published,
      is_featured: flags.is_featured,
    }, 201);
  } catch (error) {
    console.error('POST software error:', error);
    return json({ error: 'Could not create software' }, 500);
  }
};

export const PUT: APIRoute = async ({ request }) => {
  try {
    if (!env.DB) return json({ error: 'Database unavailable' }, 500);

    const body = await request.json() as Record<string, unknown>;
    const id = optionalId(body.id);
    const name = optionalText(body.name);

    if (!id || !name) {
      return json({
        error: 'A valid ID and software name are required',
      }, 400);
    }

    const current = await env.DB.prepare(
      'SELECT id FROM software WHERE id = ? LIMIT 1'
    ).bind(id).first();

    if (!current) {
      return json({ error: 'Software not found' }, 404);
    }

    const categoryId = optionalId(body.category_id);

    if (categoryId) {
      const category = await env.DB.prepare(
        'SELECT id FROM categories WHERE id = ? LIMIT 1'
      ).bind(categoryId).first();

      if (!category) {
        return json({ error: 'Invalid category' }, 400);
      }
    }

    const slug = await uniqueSlug(name, id);
    const flags = publicationFlags(body);

    await env.DB.prepare(`
      UPDATE software SET
        name = ?,
        slug = ?,
        logo_url = ?,
        cover_image_url = ?,
        official_url = ?,
        affiliate_url = ?,
        short_description = ?,
        description = ?,
        category_id = ?,
        pricing = ?,
        rating = ?,
        is_featured = ?,
        is_published = ?,
        updated_at = datetime('now')
      WHERE id = ?
    `).bind(
      name,
      slug,
      optionalText(body.logo_url),
      optionalText(body.cover_image_url),
      optionalText(body.official_url),
      optionalText(body.affiliate_url),
      optionalText(body.short_description),
      optionalText(body.description),
      categoryId,
      optionalText(body.pricing),
      optionalNumber(body.rating),
      flags.is_featured,
      flags.is_published,
      id
    ).run();

    return json({
      success: true,
      id,
      slug,
      is_published: flags.is_published,
      is_featured: flags.is_featured,
    });
  } catch (error) {
    console.error('PUT software error:', error);
    return json({ error: 'Could not update software' }, 500);
  }
};

export const DELETE: APIRoute = async ({ request }) => {
  try {
    if (!env.DB) return json({ error: 'Database unavailable' }, 500);

    const body = await request.json() as Record<string, unknown>;
    const id = optionalId(body.id);

    if (!id) {
      return json({ error: 'A valid software ID is required' }, 400);
    }

    const result = await env.DB.prepare(
      'DELETE FROM software WHERE id = ?'
    ).bind(id).run();

    if (!result.meta.changes) {
      return json({ error: 'Software not found' }, 404);
    }

    return json({ success: true });
  } catch (error) {
    console.error('DELETE software error:', error);
    return json({ error: 'Could not delete software' }, 500);
  }
};
