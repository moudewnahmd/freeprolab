
import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';

export const prerender = false;

// Adresse principale du site
const SITE_URL = 'https://freeprolab.moudewnahmd.workers.dev';

type SitemapItem = {
  loc: string;
  lastmod?: string | null;
};

// Pages publiques fixes
const staticPages = [
  '/',
  '/about',
  '/contact',
  '/get-pro',
  '/alternatives',
  '/compare',
  '/best-sites',
  '/guides',
  '/news',
  '/privacy-policy',
  '/terms',
  '/cookie-policy',
  '/disclaimer',
  '/editorial-policy',
];

// Protection des caractères spéciaux XML
function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

// Formater une date valide pour le sitemap
function formatDate(value: string | null): string | null {
  if (!value) return null;

  const date = new Date(value.replace(' ', 'T'));

  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return date.toISOString();
}

// Récupérer les articles publiés depuis la base D1
async function getPublishedPages(): Promise<SitemapItem[]> {
  const pages: SitemapItem[] = [];

  const articleTypes = [
    'alternatives',
    'compare',
    'best-sites',
    'guides',
    'news',
  ];

  // Articles publiés des différentes rubriques
  for (const type of articleTypes) {
    const result = await env.DB.prepare(`
      SELECT slug, updated_at, published_at
      FROM articles
      WHERE type = ? AND is_published = 1
    `)
      .bind(type)
      .all<{
        slug: string;
        updated_at: string | null;
        published_at: string | null;
      }>();

    for (const article of result.results ?? []) {
      if (!article.slug) continue;

      pages.push({
        loc: `${SITE_URL}/${type}/${encodeURIComponent(article.slug)}`,
        lastmod: formatDate(
          article.updated_at || article.published_at
        ),
      });
    }
  }

  return pages;
}

// Récupérer les pages Get Pro associées aux logiciels publiés
async function getPublishedGetProPages(): Promise<SitemapItem[]> {
  const result = await env.DB.prepare(`
    SELECT
      s.slug,
      a.updated_at,
      a.published_at
    FROM software s
    INNER JOIN articles a ON a.software_id = s.id
    WHERE
      a.type = 'get-pro'
      AND a.is_published = 1
      AND s.slug IS NOT NULL
    GROUP BY s.id
    ORDER BY s.id DESC
  `).all<{
    slug: string;
    updated_at: string | null;
    published_at: string | null;
  }>();

  return (result.results ?? []).map((software) => ({
    loc: `${SITE_URL}/get-pro/${encodeURIComponent(software.slug)}-free`,
    lastmod: formatDate(
      software.updated_at || software.published_at
    ),
  }));
}

// Générer le sitemap XML
export const GET: APIRoute = async () => {
  try {
    const [articlePages, getProPages] = await Promise.all([
      getPublishedPages(),
      getPublishedGetProPages(),
    ]);

    const allPages: SitemapItem[] = [
      ...staticPages.map((path) => ({
        loc: `${SITE_URL}${path}`,
      })),
      ...articlePages,
      ...getProPages,
    ];

    // Éliminer les éventuels doublons
    const uniquePages = Array.from(
      new Map(allPages.map((page) => [page.loc, page])).values()
    );

    const urls = uniquePages
      .map((page) => {
        const lastmod = page.lastmod
          ? `<lastmod>${escapeXml(page.lastmod)}</lastmod>`
          : '';

        return `
  <url>
    <loc>${escapeXml(page.loc)}</loc>
    ${lastmod}
  </url>`;
      })
      .join('');

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>`;

    return new Response(xml, {
      status: 200,
      headers: {
        'Content-Type': 'application/xml; charset=utf-8',
        'Cache-Control': 'public, max-age=3600',
      },
    });
  } catch (error) {
    console.error('Sitemap generation error:', error);

    return new Response('Unable to generate sitemap.', {
      status: 500,
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
      },
    });
  }
};
