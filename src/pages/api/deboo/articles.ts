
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

const MAX_BODY_SIZE = 1024 * 1024;

type ArticleInput = {
  id?: number | string;
  title?: string;
  type?: string;
  software_id?: number | string | null;
  excerpt?: string;
  content?: string;
  cover_image_url?: string;
  seo_title?: string;
  meta_description?: string;
  is_published?: boolean | number | string;
};

type ArticleValues = {
  title: string;
  type: string;
  softwareId: number | null;
  excerpt: string;
  content: string;
  coverImage: string;
  seoTitle: string;
  metaDescription: string;
  isPublished: boolean;
};

type ValidationResult =
  | { ok: false; error: string }
  | { ok: true; value: ArticleValues };

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

function error(message: string, status = 400): Response {
  return json({ success: false, error: message }, status);
}

function getDatabase() {
  if (!env.DB) {
    throw new Error('D1 database binding is missing.');
  }

  return env.DB;
}

function slugify(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 180) || 'article';
}

function cleanString(value: unknown, maxLength: number): string {
  if (typeof value !== 'string') {
    return '';
  }

  return value.trim().slice(0, maxLength);
}

function parsePublished(value: unknown): boolean {
  return (
    value === true ||
    value === 1 ||
    value === '1' ||
    value === 'true'
  );
}

function parseSoftwareId(
  value: unknown
): number | null | undefined {
  if (value === '' || value === null || value === undefined) {
    return null;
  }

  const id = Number(value);

  if (!Number.isSafeInteger(id) || id <= 0) {
    return undefined;
  }

  return id;
}

function validImageUrl(value: string): boolean {
  if (!value) {
    return true;
  }

  try {
    const url = new URL(value);

    return (
      url.protocol === 'https:' &&
      Boolean(url.hostname)
    );
  } catch {
    return false;
  }
}

async function parseBody(
  request: Request
): Promise<ArticleInput | null> {
  const contentType = request.headers.get('content-type') || '';

  if (!contentType.toLowerCase().includes('application/json')) {
    return null;
  }

  const declaredLength = Number(
    request.headers.get('content-length') || 0
  );

  if (declaredLength > MAX_BODY_SIZE) {
    return null;
  }

  const bodyText = await request.text();

  if (bodyText.length > MAX_BODY_SIZE) {
    return null;
  }

  try {
    const data: unknown = JSON.parse(bodyText);

    if (
      !data ||
      typeof data !== 'object' ||
      Array.isArray(data)
    ) {
      return null;
    }

    return data as ArticleInput;
  } catch {
    return null;
  }
}

function validateOrigin(request: Request): boolean {
  const origin = request.headers.get('origin');

  if (!origin) {
    return false;
  }

  try {
    return new URL(origin).origin === new URL(request.url).origin;
  } catch {
    return false;
  }
}

async function validateSoftware(
  softwareId: number | null
): Promise<boolean> {
  if (softwareId === null) {
    return true;
  }

  const db = getDatabase();

  const software = await db.prepare(
    'SELECT id FROM software WHERE id = ? LIMIT 1'
  )
    .bind(softwareId)
    .first();

  return Boolean(software);
}

async function createUniqueSlug(
  title: string,
  excludeId?: number
): Promise<string> {
  const db = getDatabase();
  const base = slugify(title);

  for (let attempt = 0; attempt < 100; attempt++) {
    const candidate = attempt === 0
      ? base
      : `${base}-${attempt + 1}`;

    const existing = excludeId
      ? await db.prepare(
          'SELECT id FROM articles WHERE slug = ? AND id != ? LIMIT 1'
        ).bind(candidate, excludeId).first()
      : await db.prepare(
          'SELECT id FROM articles WHERE slug = ? LIMIT 1'
        ).bind(candidate).first();

    if (!existing) {
      return candidate;
    }
  }

  return `${base}-${crypto.randomUUID().slice(0, 8)}`;
}

function validateArticle(data: ArticleInput): ValidationResult {
  const title = cleanString(data.title, 250);
  const type = cleanString(data.type, 40);

  if (!title) {
    return {
      ok: false,
      error: 'Article title is required.',
    };
  }

  if (
    !ARTICLE_TYPES.includes(
      type as typeof ARTICLE_TYPES[number]
    )
  ) {
    return {
      ok: false,
      error: 'Invalid article type.',
    };
  }

  const softwareId = parseSoftwareId(data.software_id);

  if (softwareId === undefined) {
    return {
      ok: false,
      error: 'Invalid related software.',
    };
  }

  const coverImage = cleanString(
    data.cover_image_url,
    2000
  );

  if (!validImageUrl(coverImage)) {
    return {
      ok: false,
      error: 'Cover image must use a valid HTTPS URL.',
    };
  }

  return {
    ok: true,
    value: {
      title,
      type,
      softwareId,
      excerpt: cleanString(data.excerpt, 500),
      content: typeof data.content === 'string'
        ? data.content.slice(0, 500000)
        : '',
      coverImage,
      seoTitle: cleanString(data.seo_title, 250),
      metaDescription: cleanString(
        data.meta_description,
        320
      ),
      isPublished: parsePublished(data.is_published),
    },
  };
}

/* =====================================================
   GET - List all articles
===================================================== */

export const GET = async () => {
  try {
    const db = getDatabase();

    const result = await db.prepare(`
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
      ORDER BY a.created_at DESC, a.id DESC
    `).all();

    return json({
      success: true,
      articles: result.results ?? [],
    });
  } catch (err) {
    console.error('Articles GET error:', err);
    return error('Could not load articles.', 500);
  }
};

/* =====================================================
   POST - Create an article
===================================================== */

export const POST = async ({
  request,
}: {
  request: Request;
}) => {
  try {
    if (!validateOrigin(request)) {
      return error('Invalid request origin.', 403);
    }

    const data = await parseBody(request);

    if (!data) {
      return error(
        'Invalid JSON request or request too large.'
      );
    }

    const validation = validateArticle(data);

    if (!validation.ok) {
      return error(validation.error);
    }

    const article = validation.value;

    if (!(await validateSoftware(article.softwareId))) {
      return error('Selected software does not exist.');
    }

    const db = getDatabase();
    const slug = await createUniqueSlug(article.title);

    const result = await db.prepare(`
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
      article.type,
      article.softwareId,
      article.title,
      slug,
      article.excerpt,
      article.content,
      article.coverImage,
      article.seoTitle,
      article.metaDescription,
      article.isPublished ? 1 : 0,
      article.isPublished ? 1 : 0
    ).run();

    const id = result.meta.last_row_id;

    const created = await db.prepare(`
      SELECT * FROM articles
      WHERE id = ?
      LIMIT 1
    `).bind(id).first();

    return json({
      success: true,
      message: 'Article created successfully.',
      article: created,
    }, 201);
  } catch (err) {
    console.error('Articles POST error:', err);
    return error('Could not create article.', 500);
  }
};

/* =====================================================
   PUT - Update an article
===================================================== */

export const PUT = async ({
  request,
}: {
  request: Request;
}) => {
  try {
    if (!validateOrigin(request)) {
      return error('Invalid request origin.', 403);
    }

    const data = await parseBody(request);

    if (!data) {
      return error(
        'Invalid JSON request or request too large.'
      );
    }

    const id = Number(data.id);

    if (!Number.isSafeInteger(id) || id <= 0) {
      return error('Valid article ID is required.');
    }

    const validation = validateArticle(data);

    if (!validation.ok) {
      return error(validation.error);
    }

    const article = validation.value;
    const db = getDatabase();

    const existing = await db.prepare(`
      SELECT id, is_published, published_at
      FROM articles
      WHERE id = ?
      LIMIT 1
    `).bind(id).first<{
      id: number;
      is_published: number;
      published_at: string | null;
    }>();

    if (!existing) {
      return error('Article not found.', 404);
    }

    if (!(await validateSoftware(article.softwareId))) {
      return error('Selected software does not exist.');
    }

    const slug = await createUniqueSlug(article.title, id);

    await db.prepare(`
      UPDATE articles
      SET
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
          WHEN ? = 1
            THEN COALESCE(published_at, datetime('now'))
          ELSE NULL
        END,
        updated_at = datetime('now')
      WHERE id = ?
    `).bind(
      article.type,
      article.softwareId,
      article.title,
      slug,
      article.excerpt,
      article.content,
      article.coverImage,
      article.seoTitle,
      article.metaDescription,
      article.isPublished ? 1 : 0,
      article.isPublished ? 1 : 0,
      id
    ).run();

    const updated = await db.prepare(`
      SELECT * FROM articles
      WHERE id = ?
      LIMIT 1
    `).bind(id).first();

    return json({
      success: true,
      message: 'Article updated successfully.',
      article: updated,
    });
  } catch (err) {
    console.error('Articles PUT error:', err);
    return error('Could not update article.', 500);
  }
};

/* =====================================================
   DELETE - Delete an article
===================================================== */

export const DELETE = async ({
  request,
}: {
  request: Request;
}) => {
  try {
    if (!validateOrigin(request)) {
      return error('Invalid request origin.', 403);
    }

    const data = await parseBody(request);

    if (!data) {
      return error('Invalid JSON request.');
    }

    const id = Number(data.id);

    if (!Number.isSafeInteger(id) || id <= 0) {
      return error('Valid article ID is required.');
    }

    const db = getDatabase();

    const existing = await db.prepare(
      'SELECT id FROM articles WHERE id = ? LIMIT 1'
    ).bind(id).first();

    if (!existing) {
      return error('Article not found.', 404);
    }

    await db.prepare(
      'DELETE FROM articles WHERE id = ?'
    ).bind(id).run();

    return json({
      success: true,
      message: 'Article deleted successfully.',
    });
  } catch (err) {
    console.error('Articles DELETE error:', err);
    return error('Could not delete article.', 500);
  }
};
