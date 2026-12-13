
import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';

export const prerender = false;

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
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

function cleanText(value: unknown, maxLength: number) {
  if (typeof value !== 'string') return null;

  const cleaned = value.trim();
  if (!cleaned) return null;

  return cleaned.slice(0, maxLength);
}

function validId(value: unknown) {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
}

async function uniqueSlug(name: string, excludeId?: number) {
  const base = slugify(name) || 'category';
  let slug = base;
  let suffix = 2;

  while (true) {
    const existing = await env.DB.prepare(`
      SELECT id
      FROM categories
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

// GET: afficher toutes les catégories
export const GET: APIRoute = async () => {
  try {
    if (!env.DB) {
      return json({ error: 'Database unavailable' }, 500);
    }

    const result = await env.DB.prepare(`
      SELECT
        c.id,
        c.name,
        c.slug,
        c.description,
        c.created_at,
        c.updated_at,
        COUNT(s.id) AS software_count
      FROM categories c
      LEFT JOIN software s ON s.category_id = c.id
      GROUP BY c.id
      ORDER BY c.name COLLATE NOCASE ASC
    `).all();

    return json({
      categories: result.results ?? [],
    });
  } catch (error) {
    console.error('GET categories error:', error);
    return json({ error: 'Could not load categories' }, 500);
  }
};

// POST: créer une catégorie
export const POST: APIRoute = async ({ request }) => {
  try {
    if (!env.DB) {
      return json({ error: 'Database unavailable' }, 500);
    }

    const body = await request.json() as Record<string, unknown>;
    const name = cleanText(body.name, 120);
    const description = cleanText(body.description, 500);

    if (!name) {
      return json({ error: 'Category name is required' }, 400);
    }

    const slug = await uniqueSlug(name);

    const result = await env.DB.prepare(`
      INSERT INTO categories (
        name,
        slug,
        description,
        created_at,
        updated_at
      )
      VALUES (?, ?, ?, datetime('now'), datetime('now'))
    `)
      .bind(name, slug, description)
      .run();

    return json({
      success: true,
      id: result.meta.last_row_id,
      slug,
    }, 201);
  } catch (error) {
    console.error('POST categories error:', error);
    return json({ error: 'Could not create category' }, 500);
  }
};

// PUT: modifier une catégorie
export const PUT: APIRoute = async ({ request }) => {
  try {
    if (!env.DB) {
      return json({ error: 'Database unavailable' }, 500);
    }

    const body = await request.json() as Record<string, unknown>;
    const id = validId(body.id);
    const name = cleanText(body.name, 120);
    const description = cleanText(body.description, 500);

    if (!id || !name) {
      return json({
        error: 'A valid ID and category name are required',
      }, 400);
    }

    const current = await env.DB.prepare(`
      SELECT id FROM categories WHERE id = ? LIMIT 1
    `)
      .bind(id)
      .first();

    if (!current) {
      return json({ error: 'Category not found' }, 404);
    }

    const slug = await uniqueSlug(name, id);

    await env.DB.prepare(`
      UPDATE categories
      SET
        name = ?,
        slug = ?,
        description = ?,
        updated_at = datetime('now')
      WHERE id = ?
    `)
      .bind(name, slug, description, id)
      .run();

    return json({
      success: true,
      id,
      slug,
    });
  } catch (error) {
    console.error('PUT categories error:', error);
    return json({ error: 'Could not update category' }, 500);
  }
};

// DELETE: supprimer une catégorie non utilisée
export const DELETE: APIRoute = async ({ request }) => {
  try {
    if (!env.DB) {
      return json({ error: 'Database unavailable' }, 500);
    }

    const body = await request.json() as Record<string, unknown>;
    const id = validId(body.id);

    if (!id) {
      return json({ error: 'A valid category ID is required' }, 400);
    }

    const current = await env.DB.prepare(`
      SELECT id FROM categories WHERE id = ? LIMIT 1
    `)
      .bind(id)
      .first();

    if (!current) {
      return json({ error: 'Category not found' }, 404);
    }

    const usage = await env.DB.prepare(`
      SELECT COUNT(*) AS total
      FROM software
      WHERE category_id = ?
    `)
      .bind(id)
      .first<{ total: number }>();

    const softwareCount = Number(usage?.total ?? 0);

    if (softwareCount > 0) {
      return json({
        error: 'This category is still assigned to software.',
        software_count: softwareCount,
      }, 409);
    }

    await env.DB.prepare(`
      DELETE FROM categories WHERE id = ?
    `)
      .bind(id)
      .run();

    return json({ success: true });
  } catch (error) {
    console.error('DELETE categories error:', error);
    return json({ error: 'Could not delete category' }, 500);
  }
};
