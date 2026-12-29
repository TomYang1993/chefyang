function reply(status) {
  return new Response(null, { status, headers: { 'Cache-Control': 'no-store' } });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname !== '/api/smartdock/feedback') return env.ASSETS.fetch(request);
    if (request.method !== 'POST') return reply(405);
    if (request.headers.get('Origin') !== url.origin) return reply(403);
    if (request.headers.get('Content-Type')?.split(';')[0].trim() !== 'application/json') {
      return reply(415);
    }
    const size = request.headers.get('Content-Length');
    if (!size) return reply(411);
    if (Number(size) > 16384) return reply(413);

    const { success } = await env.FEEDBACK_LIMIT.limit({
      key: request.headers.get('CF-Connecting-IP') || 'unknown',
    });
    if (!success) return reply(429);

    const data = await request.json().catch(() => null);
    const message = typeof data?.message === 'string' ? data.message.trim() : '';
    if (!message || message.length > 2000 || message.includes('\0')) return reply(400);
    if (data.email !== undefined && typeof data.email !== 'string') return reply(400);
    const email = data.email?.trim() || null;
    if (email && (email.length > 254 || !/^[^\x00-\x20\x7f@<>,;:"]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i.test(email))) {
      return reply(400);
    }

    await env.DB.prepare('INSERT INTO feedback (message, reply_email) VALUES (?, ?)')
      .bind(message, email).run();
    return reply(201);
  },
};
