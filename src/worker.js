import { MongoClient } from 'mongodb';

const enc = new TextEncoder(), dec = new TextDecoder();
const b64u = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64u = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const reply = (body, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
const wait = ms => new Promise(r => setTimeout(r, ms));
const digest = async s => new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(s)));
const same = async (a, b) => { const [x, y] = await Promise.all([digest(a), digest(b)]); return x.reduce((d, v, i) => d | (v ^ y[i]), 0) === 0; };
const hmacKey = env => crypto.subtle.importKey('raw', enc.encode('session:' + env.ADMIN_PASSWORD), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
const sign = async (env, c) => { const p = b64u(enc.encode(JSON.stringify(c))); return p + '.' + b64u(await crypto.subtle.sign('HMAC', await hmacKey(env), enc.encode(p))); };
async function verify(env, tok) {
  try {
    const [p, s] = tok.split('.');
    if (!await crypto.subtle.verify('HMAC', await hmacKey(env), unb64u(s), enc.encode(p))) return null;
    const c = JSON.parse(dec.decode(unb64u(p)));
    return c.x > Date.now() ? c : null;
  } catch { return null; }
}
async function pinHash(pin, salt) {
  const k = await crypto.subtle.importKey('raw', enc.encode(pin), 'PBKDF2', false, ['deriveBits']);
  return b64u(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: unb64u(salt), iterations: 100000 }, k, 256));
}

export default {
  async fetch(req, env) {
    const path = new URL(req.url).pathname;
    if (!path.startsWith('/api/')) return env.ASSETS.fetch(req);
    if (!env.ADMIN_PASSWORD || !env.MONGODB_URI) return reply({ error: 'Configuration incomplète' }, 500);
    const text = req.method === 'GET' ? '' : await req.text();
    let body = {}; try { body = JSON.parse(text) || {}; } catch {}
    const claims = await verify(env, (req.headers.get('authorization') || '').slice(7));
    const admin = claims?.r === 'admin';
    let client;
    try {
      // Connexion administrateur : aucune base nécessaire
      if (path === '/api/login' && body.code !== undefined) {
        if (!await same(String(body.code), env.ADMIN_PASSWORD)) { await wait(1000); return reply({ error: 'Code administrateur incorrect' }, 401); }
        return reply({ token: await sign(env, { r: 'admin', x: Date.now() + 12 * 36e5 }) });
      }
      client = new MongoClient(env.MONGODB_URI, { maxPoolSize: 1, serverSelectionTimeoutMS: 8000 });
      const db = client.db('budget_rfc'), users = db.collection('users'), data = db.collection('data');
      const mail = String(body.email || '').trim().toLowerCase();

      if (path === '/api/request' && req.method === 'POST') {
        const dom = (env.ALLOWED_DOMAIN || '').toLowerCase();
        if (!/^[^\s@<>"']+@[^\s@<>"']+\.[a-z]{2,}$/.test(mail) || (dom && !mail.endsWith('@' + dom))) return reply({ error: dom ? `Utilisez votre adresse @${dom}.` : 'Adresse e-mail invalide.' }, 400);
        if (!/^\d{5}$/.test(String(body.pin))) return reply({ error: 'Le PIN doit contenir 5 chiffres.' }, 400);
        const u = await users.findOne({ _id: mail });
        if (u && u.status === 'pending') return reply({ message: 'Demande déjà envoyée, en attente de validation.' });
        if (u && u.status === 'accepted') return reply({ message: 'Accès déjà accepté : connectez-vous avec votre PIN.' });
        const salt = b64u(crypto.getRandomValues(new Uint8Array(16)));
        await users.replaceOne({ _id: mail }, { salt, pin: await pinHash(String(body.pin), salt), status: 'pending', at: Date.now(), fails: 0, lockUntil: 0 }, { upsert: true });
        return reply({ message: 'Demande envoyée. Vous aurez accès dès que l’administrateur l’aura acceptée.' });
      }
      if (path === '/api/login' && req.method === 'POST') {
        const u = await users.findOne({ _id: mail });
        if (u?.lockUntil > Date.now()) return reply({ error: 'Trop d’essais. Réessayez dans quelques minutes.' }, 429);
        if (!u || !await same(await pinHash(String(body.pin || ''), u.salt), u.pin)) {
          await wait(1000);
          if (u) { const f = (u.fails || 0) + 1; await users.updateOne({ _id: mail }, { $set: f >= 5 ? { fails: 0, lockUntil: Date.now() + 9e5 } : { fails: f } }); }
          return reply({ error: 'Adresse ou PIN incorrect.' }, 401);
        }
        if (u.status === 'pending') return reply({ error: 'Votre demande est en attente de validation.' }, 403);
        if (u.status !== 'accepted') return reply({ error: 'Votre demande a été refusée.' }, 403);
        await users.updateOne({ _id: mail }, { $set: { fails: 0 } });
        return reply({ token: await sign(env, { r: 'user', e: mail, x: Date.now() + 12 * 36e5 }) });
      }

      if (!claims) return reply({ error: 'Connexion requise' }, 401);
      if (path === '/api/data' && req.method === 'GET') {
        const d = await data.findOne({ _id: 'budget' });
        return reply({ admin, data: d ? JSON.parse(d.json) : null });
      }
      if (!admin) return reply({ error: 'Réservé à l’administrateur' }, 403);
      if (path === '/api/data' && req.method === 'PUT') {
        if (!Array.isArray(body.D) || !Array.isArray(body.C)) return reply({ error: 'Données invalides' }, 400);
        await data.replaceOne({ _id: 'budget' }, { json: text }, { upsert: true });
        return reply({ ok: true });
      }
      if (path === '/api/data' && req.method === 'DELETE') { await data.deleteOne({ _id: 'budget' }); return reply({ ok: true }); }
      if (path === '/api/users' && req.method === 'GET') {
        const all = await users.find({}).sort({ at: -1 }).limit(500).toArray();
        return reply({ users: all.map(u => ({ email: u._id, status: u.status, at: u.at })) });
      }
      if (path === '/api/decide' && req.method === 'POST' && ['accept', 'refuse'].includes(body.action)) {
        await users.updateOne({ _id: mail }, { $set: { status: body.action === 'accept' ? 'accepted' : 'refused', fails: 0, lockUntil: 0 } });
        return reply({ ok: true });
      }
      return reply({ error: 'Requête inconnue' }, 404);
    } catch (e) {
      console.error(e);
      return reply({ error: 'Base de données inaccessible' }, 502);
    } finally {
      await client?.close();
    }
  },
};
