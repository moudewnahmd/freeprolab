
import { defineMiddleware } from 'astro:middleware';
import { env } from 'cloudflare:workers';

export const onRequest = defineMiddleware(async (context, next) => {
  const pathname = new URL(context.request.url).pathname;

  const isAdminPage =
    pathname === '/deboo' || pathname.startsWith('/deboo/');

  const isAdminApi =
    pathname === '/api/deboo' || pathname.startsWith('/api/deboo/');

  if (!isAdminPage && !isAdminApi) {
    return next();
  }

  // Les routes de connexion restent accessibles sans session.
  if (
    pathname === '/deboo/login' ||
    pathname === '/api/deboo/login'
  ) {
    return next();
  }

  const unauthorized = () => {
    if (isAdminApi) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        {
          status: 401,
          headers: {
            'Content-Type': 'application/json'
          }
        }
      );
    }

    return context.redirect('/deboo/login');
  };

  try {
    const token = context.cookies.get('admin_session')?.value;

    if (!token || !/^[a-f0-9]{64}$/.test(token)) {
      return unauthorized();
    }

    if (!env.DB) {
      console.error('D1 database binding is missing');
      return unauthorized();
    }

    const hashBuffer = await crypto.subtle.digest(
      'SHA-256',
      new TextEncoder().encode(token)
    );

    const tokenHash = Array.from(new Uint8Array(hashBuffer))
      .map(byte => byte.toString(16).padStart(2, '0'))
      .join('');

    const session = await env.DB.prepare(`
      SELECT id
      FROM sessions
      WHERE token_hash = ?
      AND expires_at > datetime('now')
      LIMIT 1
    `)
      .bind(tokenHash)
      .first();

    if (!session) {
      return unauthorized();
    }

    return next();

  } catch (error) {
    console.error('Admin middleware error:', error);
    return unauthorized();
  }
});
