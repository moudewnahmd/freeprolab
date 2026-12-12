
import { defineMiddleware } from 'astro:middleware';

export const onRequest = defineMiddleware(async (context, next) => {
  const { pathname } = context.url;

  const isAdminPage =
    pathname === '/deboo' || pathname.startsWith('/deboo/');

  const isAdminApi =
    pathname.startsWith('/api/deboo/');

  // Les pages et API de connexion restent accessibles.
  if (
    pathname === '/deboo/login' ||
    pathname === '/api/deboo/login'
  ) {
    return next();
  }

  // Les autres pages publiques ne sont pas concernées.
  if (!isAdminPage && !isAdminApi) {
    return next();
  }

  const cookie = context.request.headers.get('cookie') || '';
  const match = cookie.match(/(?:^|;\s*)admin_session=([a-f0-9]{64})(?:;|$)/);
  const token = match?.[1];

  if (!token) {
    if (isAdminApi) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        {
          status: 401,
          headers: { 'Content-Type': 'application/json' }
        }
      );
    }

    return context.redirect('/deboo/login');
  }

  try {
    const runtime = (context.locals as any).runtime;
    const db = runtime?.env?.DB;

    if (!db) {
      throw new Error('Database unavailable');
    }

    const hashBuffer = await crypto.subtle.digest(
      'SHA-256',
      new TextEncoder().encode(token)
    );

    const tokenHash = Array.from(new Uint8Array(hashBuffer))
      .map(byte => byte.toString(16).padStart(2, '0'))
      .join('');

    const session = await db.prepare(`
      SELECT id
      FROM sessions
      WHERE token_hash = ?
      AND expires_at > datetime('now')
      LIMIT 1
    `).bind(tokenHash).first();

    if (!session) {
      throw new Error('Invalid session');
    }

    return next();

  } catch (error) {
    console.error('Admin session verification failed:', error);

    if (isAdminApi) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        {
          status: 401,
          headers: { 'Content-Type': 'application/json' }
        }
      );
    }

    return context.redirect('/deboo/login');
  }
});
