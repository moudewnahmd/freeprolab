import type { APIRoute } from 'astro';

export const GET: APIRoute = async ({ locals }) => {
  const result = await locals.runtime.env.DB
    .prepare("SELECT name FROM sqlite_master WHERE type='table'")
    .all();

  return new Response(JSON.stringify(result));
};
