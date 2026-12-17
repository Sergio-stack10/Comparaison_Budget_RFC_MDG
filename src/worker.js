// Accès vérifié par le jeton Cloudflare Access : sans lui, aucune donnée ne sort.
const b64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const json = s => JSON.parse(new TextDecoder().decode(b64(s)));
async function email(req, env) {
  try {
    const [h, p, sig] = req.headers.get('cf-access-jwt-assertion').split('.');
    const { kid } = json(h), c = json(p);
    const { keys } = await (await fetch(env.TEAM_DOMAIN + '/cdn-cgi/access/certs')).json();
    const algo = { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' };
    const key = await crypto.subtle.importKey('jwk', keys.find(k => k.kid === kid), algo, false, ['verify']);
    const ok = await crypto.subtle.verify(algo, key, b64(sig), new TextEncoder().encode(h + '.' + p));
    return ok && c.iss === env.TEAM_DOMAIN && [].concat(c.aud).includes(env.POLICY_AUD) && c.exp * 1000 > Date.now()
      ? String(c.email).toLowerCase() : null;
  } catch { return null; }
}
const reply = (body, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
export default {
  async fetch(req, env) {
    if (new URL(req.url).pathname !== '/api/data') return env.ASSETS.fetch(req);
    const user = await email(req, env);
    if (!user) return reply({ error: 'Accès refusé' }, 401);
    const admin = user === env.ADMIN_EMAIL.toLowerCase();
    if (req.method === 'GET') return reply({ admin, data: await env.DATA.get('budget', 'json') });
    if (!admin || req.headers.get('origin') !== new URL(req.url).origin) return reply({ error: 'Réservé à l’administrateur' }, 403);
    if (req.method === 'DELETE') { await env.DATA.delete('budget'); return reply({ ok: true }); }
    if (req.method !== 'PUT') return reply({ error: 'Méthode refusée' }, 405);
    const text = await req.text();
    try { const d = JSON.parse(text); if (!Array.isArray(d.D) || !Array.isArray(d.C)) throw 0; }
    catch { return reply({ error: 'Données invalides' }, 400); }
    await env.DATA.put('budget', text);
    return reply({ ok: true });
  },
};
