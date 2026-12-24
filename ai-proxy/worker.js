// PlateScan built-in AI proxy (Cloudflare Worker, free plan).
// Keeps your Gemini key secret: the app never sees it. Only signed-in PlateScan users can use it.
// Settings (Worker → Settings → Variables and secrets):
//   GEMINI_KEY   (secret)  your Gemini API key, from a Google project WITHOUT billing so it can never cost money
//   FB_PROJECT   (text)    your Firebase project ID, e.g. platescan-12345
//   ORIGIN       (text)    https://platescan.github.io
//   PER_HOUR     (text, optional) messages per user per hour, default 30
const MODELS = ['gemini-3.8-flash', 'gemini-flash-latest', 'gemini-3.5-flash-lite', 'gemini-flash-lite-latest'];
const JWK_URL = 'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com';
let jwks = null, jwksAt = 0;
const hits = new Map(); // best-effort per-user hourly limit (per Worker instance)

const b64u = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), c => c.charCodeAt(0));
async function verify(token, project) {
  const [h, p, sig] = (token || '').split('.');
  if (!sig) throw 'bad token';
  const head = JSON.parse(new TextDecoder().decode(b64u(h))), body = JSON.parse(new TextDecoder().decode(b64u(p)));
  const now = Date.now() / 1000;
  if (head.alg !== 'RS256' || body.aud !== project || body.iss !== 'https://securetoken.google.com/' + project || !(body.exp > now) || !(body.iat < now + 60) || !body.sub) throw 'bad claims';
  if (!jwks || Date.now() - jwksAt > 3600e3) { jwks = (await (await fetch(JWK_URL)).json()).keys; jwksAt = Date.now(); }
  const jwk = jwks.find(k => k.kid === head.kid);
  if (!jwk) throw 'unknown key';
  const key = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
  const ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, b64u(sig), new TextEncoder().encode(h + '.' + p));
  if (!ok) throw 'bad signature';
  return body.sub;
}

export default {
  async fetch(req, env) {
    const origin = req.headers.get('Origin') || '';
    const allow = (env.ORIGIN || 'https://platescan.github.io').split(',').map(s => s.trim());
    const cors = { 'Access-Control-Allow-Origin': allow.includes(origin) ? origin : allow[0], 'Access-Control-Allow-Headers': 'Content-Type, Authorization', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Expose-Headers': 'X-PS-Search', 'Vary': 'Origin' };
    const out = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
    if (req.method !== 'POST') return out({ ok: true, msg: 'PlateScan AI proxy is running' });
    if (!allow.includes(origin)) return out({ error: { message: 'origin not allowed' } }, 403);
    let uid;
    try { uid = await verify((req.headers.get('Authorization') || '').replace(/^Bearer /, ''), env.FB_PROJECT); }
    catch (e) { return out({ error: { message: 'sign in required' } }, 401); }
    const lim = +env.PER_HOUR || 30, now = Date.now(), h = (hits.get(uid) || []).filter(t => now - t < 3600e3);
    if (h.length >= lim) return out({ error: { message: 'hourly limit reached' } }, 429);
    h.push(now); hits.set(uid, h);
    let b; try { b = await req.json(); } catch (e) { return out({ error: { message: 'bad json' } }, 400); }
    const model = MODELS.includes(b.model) ? b.model : MODELS[0];
    const clip = (t, n) => String(t || '').slice(0, n);
    const contents = (Array.isArray(b.contents) ? b.contents : []).slice(-14).map(c => ({ role: c.role === 'model' ? 'model' : 'user', parts: [{ text: clip(c.parts && c.parts[0] && c.parts[0].text, 4000) }] }));
    if (!contents.length) return out({ error: { message: 'empty' } }, 400);
    // v25.16: search:true lets Gemini look things up on Google (restaurant menus and nutrition). long:true allows a longer answer (a whole menu).
    const search = b.search === true, long = b.long === true;
    const call = (m, withSearch) => fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': env.GEMINI_KEY },
      body: JSON.stringify({ systemInstruction: { parts: [{ text: clip(b.system, 24000) }] }, contents, ...(withSearch ? { tools: [{ google_search: {} }] } : {}), generationConfig: { temperature: search ? .2 : .8, maxOutputTokens: long ? 4000 : 1400 } })
    });
    // best model first; if it's busy or out of free quota, fall back to the lighter ones
    const order = [model, ...MODELS.filter(m => m !== model)];
    let r, txt = '', searched = search;
    for (const m of order) {
      r = await call(m, search);
      txt = await r.text();
      if (![404, 429, 500, 503].includes(r.status)) break;
    }
    // web search not allowed on this key (or its free quota is used up): answer without it and tell the app
    if (search && !r.ok) { searched = false; for (const m of order) { r = await call(m, false); txt = await r.text(); if (![404, 429, 500, 503].includes(r.status)) break; } }
    return new Response(txt, { status: r.status, headers: { ...cors, 'Content-Type': 'application/json', 'X-PS-Search': searched ? 'on' : 'off' } });
  }
};
