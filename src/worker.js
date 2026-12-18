import { MongoClient } from 'mongodb';

const hash = async s => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
const same = async (a, b) => { const [x, y] = await Promise.all([hash(a), hash(b)]); return x.reduce((d, v, i) => d | (v ^ y[i]), 0) === 0; };
const reply = (body, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

export default {
  async fetch(req, env) {
    if (new URL(req.url).pathname !== '/api/data') return env.ASSETS.fetch(req);
    let code = '';
    try { code = decodeURIComponent(req.headers.get('x-code') || ''); } catch {}
    const admin = !!env.ADMIN_PASSWORD && !!code && await same(code, env.ADMIN_PASSWORD);
    // Sans secret VIEWER_PASSWORD, la consultation est ouverte à toute personne ayant le lien.
    const viewer = env.VIEWER_PASSWORD ? !!code && await same(code, env.VIEWER_PASSWORD) : true;
    if (code && !admin) await new Promise(r => setTimeout(r, 1000));
    if (!admin && !viewer) return reply({ error: code ? 'Code incorrect' : 'Code requis' }, 401);
    if (req.method !== 'GET' && !admin) return reply({ error: 'Réservé à l’administrateur' }, 403);
    if (!['GET', 'PUT', 'DELETE'].includes(req.method)) return reply({ error: 'Méthode refusée' }, 405);

    let text;
    if (req.method === 'PUT') {
      text = await req.text();
      try { const d = JSON.parse(text); if (!Array.isArray(d.D) || !Array.isArray(d.C)) throw 0; }
      catch { return reply({ error: 'Données invalides' }, 400); }
    }
    let client;
    try {
      client = new MongoClient(env.MONGODB_URI, { maxPoolSize: 1, serverSelectionTimeoutMS: 8000 });
      const col = client.db('budget_rfc').collection('data');
      if (req.method === 'GET') {
        const doc = await col.findOne({ _id: 'budget' });
        return reply({ admin, data: doc ? JSON.parse(doc.json) : null });
      }
      if (req.method === 'PUT') await col.replaceOne({ _id: 'budget' }, { json: text }, { upsert: true });
      else await col.deleteOne({ _id: 'budget' });
      return reply({ ok: true });
    } catch (e) {
      console.error(e);
      return reply({ error: 'Base de données inaccessible' }, 502);
    } finally {
      await client?.close();
    }
  },
};
