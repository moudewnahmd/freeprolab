
import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';

export const prerender = false;

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });

const comparisonFields = [
  'pricing_details',
  'free_plan',
  'core_features',
  'advanced_features',
  'ai_features',
  'ease_of_use',
  'performance',
  'output_quality',
  'templates_resources',
  'collaboration',
  'integrations',
  'compatibility',
  'security_privacy',
  'support_documentation',
  'pros',
  'cons',
  'best_for',
  'unique_strengths',
  'sources',
  'verified_at',
] as const;

function optionalId(value: unknown) {
  if (value === '' || value === null || value === undefined) {
    return null;
  }

  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
}

function optionalText(value: unknown) {
  return typeof value === 'string' && value.trim()
    ? value.trim()
    : null;
}

// Return all registered software and their comparison information.
export const GET: APIRoute = async () => {
  try {
    if (!env.DB) {
      return json({ error: 'Database unavailable' }, 500);
    }

    const result = await env.DB.prepare(`
      SELECT
        s.id,
        s.name,
        s.slug,
        s.logo_url,
        s.category_id,
        s.is_published,
        c.name AS category_name,
        sc.pricing_details,
        sc.free_plan,
        sc.core_features,
        sc.advanced_features,
        sc.ai_features,
        sc.ease_of_use,
        sc.performance,
        sc.output_quality,
        sc.templates_resources,
        sc.collaboration,
        sc.integrations,
        sc.compatibility,
        sc.security_privacy,
        sc.support_documentation,
        sc.pros,
        sc.cons,
        sc.best_for,
        sc.unique_strengths,
        sc.sources,
        sc.verified_at,
        sc.updated_at AS comparison_updated_at
      FROM software s
      LEFT JOIN categories c
        ON c.id = s.category_id
      LEFT JOIN software_comparison sc
        ON sc.software_id = s.id
      ORDER BY s.name ASC
    `).all();

    return json({
      success: true,
      software: result.results ?? [],
    });
  } catch (error) {
    console.error('GET comparison error:', error);
    return json({ error: 'Could not load comparison data' }, 500);
  }
};

// Create or update a software comparison record.
export const POST: APIRoute = async ({ request }) => {
  try {
    if (!env.DB) {
      return json({ error: 'Database unavailable' }, 500);
    }

    const body = await request.json() as Record<string, unknown>;
    const softwareId = optionalId(body.software_id);

    if (!softwareId) {
      return json({ error: 'A valid software ID is required' }, 400);
    }

    const software = await env.DB.prepare(
      'SELECT id FROM software WHERE id = ? LIMIT 1'
    ).bind(softwareId).first();

    if (!software) {
      return json({ error: 'Software not found' }, 404);
    }

    const values = comparisonFields.map((field) =>
      optionalText(body[field])
    );

    const columns = comparisonFields.join(', ');
    const placeholders = comparisonFields.map(() => '?').join(', ');

    const updates = comparisonFields
      .map((field) => `${field} = excluded.${field}`)
      .join(', ');

    await env.DB.prepare(`
      INSERT INTO software_comparison (
        software_id,
        ${columns},
        created_at,
        updated_at
      )
      VALUES (
        ?,
        ${placeholders},
        datetime('now'),
        datetime('now')
      )
      ON CONFLICT(software_id) DO UPDATE SET
        ${updates},
        updated_at = datetime('now')
    `).bind(softwareId, ...values).run();

    return json({
      success: true,
      software_id: softwareId,
      message: 'Comparison information saved successfully',
    });
  } catch (error) {
    console.error('POST comparison error:', error);
    return json({ error: 'Could not save comparison information' }, 500);
  }
};
