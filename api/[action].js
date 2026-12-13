import { randomUUID } from 'node:crypto';
import { store } from '../lib/store.js';
import { checkClaim, checkJoin, night, toISO } from '../public/logic.js';

const publicView = all => Object.fromEntries(Object.entries(all).map(([k, c]) => [k, { ...c, donors: (c.donors ?? []).map(({ name, group }) => ({ name, group })) }]));

export default async function handler(req, res) {
  const send = (code, body) => { res.statusCode = code; res.setHeader('Content-Type', 'application/json'); res.setHeader('Cache-Control', 'no-store'); res.end(JSON.stringify(body)); };
  try {
    if (!store) return send(503, { error: 'Sign-ups are not connected yet.' });
    const action = req.query.action, b = req.body && typeof req.body === 'object' ? req.body : {};
    if (action === 'nights' && req.method === 'GET') return send(200, publicView(await store.all()));
    if (req.method !== 'POST') return send(405, { error: 'Not allowed.' });
    if (action === 'claim') {
      const c = checkClaim(b); if (c.error) return send(400, c);
      if (!await store.claim(b.night, c.value)) return send(409, { error: 'Another masjid just took this night. Pick another one.' });
      return send(200, publicView(await store.all()));
    }
    if (action === 'join') {
      const c = checkJoin(b, toISO(new Date(Date.now() + 5 * 3600000))); if (c.error) return send(400, c);
      const t = (await store.all())[b.night];
      if (!t) return send(404, { error: 'No masjid has taken this night yet.' });
      if ((t.donors ?? []).length >= t.goal) return send(409, { error: 'This night is full. Pick one that still needs people.' });
      const id = randomUUID(); await store.join(b.night, { id, ...c.value });
      return send(200, { id, nights: publicView(await store.all()) });
    }
    if (action === 'leave') {
      if (!night(b.night) || typeof b.id !== 'string' || !await store.leave(b.night, b.id)) return send(404, { error: 'That sign-up was already removed.' });
      return send(200, publicView(await store.all()));
    }
    send(404, { error: 'Not found.' });
  } catch (e) { console.error(e); send(500, { error: 'Something broke while saving. Try again in a minute.' }); }
}
