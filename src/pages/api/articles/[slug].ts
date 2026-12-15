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

export const GET: APIRoute = async ({ params }) => {
  try {
    if (!env.DB) {
      return json(
        { success: false, error: 'Database unavailable.' },
        500
      );
    }

    const slug = params.slug;

    if (!slug) {
      return json(
        { success: false, error: 'Missing slug.' },
        400
      );
    }

    const article = await env.DB.prepare(`
      SELECT
        id,
        title,
        slug,
        excerpt,
        content,
        cover_image_url,
        seo_title,
        meta_description,
        published_at
      FROM articles
      WHERE
        slug = ?
        AND type = 'compare'
        AND is_published = 1
      LIMIT 1
    `)
      .bind(slug)
      .first();

    if (!article) {
      return json(
        {
          success: false,
          error: 'Article not found.',
        },
        404
      );
    }

    return json({
      success: true,
      article,
    });

  } catch (error) {
    console.error(error);

    return json(
      {
        success: false,
        error: 'Could not load article.',
      },
      500
    );
  }
};
