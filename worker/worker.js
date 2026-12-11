/* Arabictj Worker (Cloudflare): субтитрҳои YouTube ва AI
   Маҳфилҳо (Settings → Variables):
     ANTHROPIC_API_KEY  — калиди API (Secret)
     ALLOWED_ORIGIN     — масалан https://ussoma.github.io  (ихтиёрӣ, барои ҳифзи калид)
   Binding (Settings → Bindings → Workers AI): ном  AI   — барои субтитрҳои аудио (Whisper, ройгон то ҳадди муайян) */
const MODELS={quick:'claude-haiku-5-5',default:'claude-sonnet-5-5',complex:'claude-sonnet-5-5'};
export default {
  async fetch(req, env) {
    const origin = req.headers.get('Origin') || '';
    const allow = env.ALLOWED_ORIGIN ? (origin === env.ALLOWED_ORIGIN ? origin : '') : '*';
    const cors = { 'Access-Control-Allow-Origin': allow || 'null', 'Access-Control-Allow-Methods': 'GET,POST,OPTIONS', 'Access-Control-Allow-Headers': 'content-type' };
    const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...cors, 'content-type': 'application/json; charset=utf-8' } });
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
    if (env.ALLOWED_ORIGIN && origin && origin !== env.ALLOWED_ORIGIN) return json({ error: 'origin' }, 403);
    const url = new URL(req.url);
    try {
      if (url.pathname === '/ping') return json({ ok: true, ai: !!env.ANTHROPIC_API_KEY, whisper: !!env.AI });
      if (url.pathname === '/transcribe' && req.method === 'POST') {
        if (!env.AI) return json({ error: 'Workers AI (binding AI) нест' }, 500);
        const bytes = new Uint8Array(await req.arrayBuffer());
        if (bytes.length > 8 * 1024 * 1024) return json({ error: 'қисм калон аст' }, 413);
        let b64 = '';
        for (let i = 0; i < bytes.length; i += 0x8000) b64 += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
        b64 = btoa(b64);
        let out;
        try { out = await env.AI.run('@cf/openai/whisper-large-v3-turbo', { audio: b64, language: 'ar', task: 'transcribe', vad_filter: true }); }
        catch (e) { out = await env.AI.run('@cf/openai/whisper', { audio: [...bytes] }); }
        const segments = (out.segments || []).map(s => ({ start: s.start, end: s.end, text: s.text }));
        return json({ text: out.text || '', segments });
      }
      if (url.pathname === '/captions') return json(await captions(url.searchParams.get('v'), url.searchParams.get('lang') || 'ar'));
      if (url.pathname === '/ai' && req.method === 'POST') {
        if (!env.ANTHROPIC_API_KEY) return json({ error: 'ANTHROPIC_API_KEY нест' }, 500);
        const body = await req.json();
        const messages = (body.messages || []).slice(-20).map(m => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: String(m.content).slice(0, 20000) }));
        const r = await fetch('https://api.anthropic.com/v1/messages', {
          method: 'POST',
          headers: { 'x-api-key': env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
          body: JSON.stringify({ model: MODELS[body.tier] || MODELS.default, max_tokens: 4096, messages })
        });
        const j = await r.json();
        if (!r.ok) return json({ error: j.error?.message || 'AI error' }, r.status);
        return json({ text: (j.content || []).filter(c => c.type === 'text').map(c => c.text).join('') });
      }
      return json({ error: 'not found' }, 404);
    } catch (e) { return json({ error: String(e.message || e) }, 500); }
  }
};
async function captions(v, lang) {
  if (!/^[\w-]{11}$/.test(v || '')) throw new Error('id нодуруст');
  const page = await fetch(`https://www.youtube.com/watch?v=${v}&hl=${lang}`, { headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36', 'Accept-Language': lang + ',en;q=0.8' } });
  const html = await page.text();
  const m = html.match(/"captionTracks":(\[.*?\])\s*,\s*"audioTracks"/) || html.match(/"captionTracks":(\[.*?\])/);
  if (!m) return { subs: [], error: 'субтитр нест' };
  const tracks = JSON.parse(m[1]);
  let t = tracks.find(x => x.languageCode === lang && x.kind !== 'asr') || tracks.find(x => x.languageCode === lang) || tracks.find(x => x.languageCode?.startsWith(lang));
  let translated = false, src;
  if (t) src = t.baseUrl; else { src = tracks[0].baseUrl + '&tlang=' + lang; translated = true; t = tracks[0]; }
  const r = await fetch(src + '&fmt=json3');
  const j = await r.json();
  const subs = (j.events || []).filter(e => e.segs).map(e => ({ s: e.tStartMs / 1000, e: (e.tStartMs + (e.dDurationMs || 2000)) / 1000, t: e.segs.map(s => s.utf8).join('').replace(/\n/g, ' ').trim() })).filter(x => x.t);
  return { subs, lang: t.languageCode, auto: t.kind === 'asr', translated };
}
