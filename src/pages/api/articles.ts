import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';

export const prerender = false;

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'public, max-age=300',
    },
  });

export const GET: APIRoute = async () => {
  try {
    if (!env.DB) {
      return json(
        { success: false, error: 'Database unavailable.' },
        500
      );
    }

    const result = await env.DB.prepare(`
      SELECT
        id,
        title,
        slug,
        excerpt,
        cover_image_url,
        seo_title,
        meta_description,
        published_at
      FROM articles
      WHERE
        type = 'compare'
        AND is_published = 1
      ORDER BY published_at DESC, id DESC
    `).all();

    return json({
      success: true,
      articles: result.results ?? [],
    });

  } catch (error) {
    console.error(error);

    return json(
      {
        success: false,
        error: 'Could not load comparison articles.',
      },
      500
    );
  }
};
