
import type { APIRoute } from 'astro';

export const POST: APIRoute = async ({ request, locals }) => {
  try {
    const runtime = (locals as any).runtime;
    const env = runtime?.env;

    if (!env?.DB || !env?.ADMIN_PASSWORD) {
      return new Response('Server configuration error', {
        status: 500
      });
    }

    const formData = await request.formData();
    const password = formData.get('password');

    if (typeof password !== 'string') {
      return new Response('Invalid request', { status: 400 });
    }

    const expected = new TextEncoder().encode(env.ADMIN_PASSWORD);
    const received = new TextEncoder().encode(password);

    let difference = expected.length ^ received.length;
    const maxLength = Math.max(expected.length, received.length);

    for (let i = 0; i < maxLength; i++) {
      difference |=
        (expected[i] ?? 0) ^ (received[i] ?? 0);
    }

    if (difference !== 0) {
      return new Response('Invalid password', { status: 401 });
    }

    const random = new Uint8Array(32);
    crypto.getRandomValues(random);

    const token = Array.from(random)
      .map(byte => byte.toString(16).padStart(2, '0'))
      .join('');

    const hashBuffer = await crypto.subtle.digest(
      'SHA-256',
      new TextEncoder().encode(token)
    );

    const tokenHash = Array.from(new Uint8Array(hashBuffer))
      .map(byte => byte.toString(16).padStart(2, '0'))
      .join('');

    await env.DB.prepare(`
      INSERT INTO sessions (token_hash, expires_at)
      VALUES (?, datetime('now', '+7 days'))
    `).bind(tokenHash).run();

    return new Response(null, {
      status: 303,
      headers: {
        'Location': '/deboo',
        'Set-Cookie':
          `admin_session=${token}; HttpOnly; Secure; SameSite=Strict; Path=/deboo; Max-Age=604800`
      }
    });

  } catch (error) {
    console.error('Admin login error:', error);

    return new Response('Internal server error', {
      status: 500
    });
  }
};
