// GHOST ARENA — Worker: sirve /public (assets) y GET /api/status
// Variables (Worker → Settings → Variables and Secrets):
//   FIVEM_ENDPOINT  ej. "http://fivem.ghostdev.store:30120"  (registro DNS gris / solo DNS, NO IP directa)
//   FIVEM_CFX_CODE  ej. "abc123" (código de cfx.re/join) — alternativa si no hay endpoint
//   ARENA_MATCHES_URL (opcional) URL que devuelve { matches: n } desde ghostdev_pvp
const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "public, max-age=20", "access-control-allow-origin": "*" }
  });

async function get(url, ms = 4000) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), ms);
  try {
    const r = await fetch(url, { signal: ctrl.signal, headers: { "user-agent": "GhostArena-Status/1.0" }, cf: { cacheTtl: 20 } });
    if (!r.ok) throw new Error("HTTP " + r.status);
    return await r.json();
  } finally { clearTimeout(t); }
}

async function status(env) {
  const out = { online: false, players: 0, max: 0, hostname: "GHOST ARENA", matches: null, updated: new Date().toISOString() };
  try {
    if (env.FIVEM_ENDPOINT) {
      const base = env.FIVEM_ENDPOINT.replace(/\/$/, "");
      const d = await get(base + "/dynamic.json");
      out.online = true;
      out.players = Number(d.clients) || 0;
      out.max = Number(d.sv_maxclients) || 0;
      out.hostname = String(d.hostname || out.hostname).replace(/\^\d/g, "");
    } else if (env.FIVEM_CFX_CODE) {
      const d = await get("https://servers-frontend.fivem.net/api/servers/single/" + encodeURIComponent(env.FIVEM_CFX_CODE));
      const s = d.Data || d.data || {};
      out.online = true;
      out.players = Number(s.clients) || 0;
      out.max = Number(s.sv_maxclients ?? s.svMaxclients) || 0;
      out.hostname = String(s.hostname || out.hostname).replace(/\^\d/g, "");
    } else {
      return json({ ...out, error: "not_configured" });
    }
  } catch (e) {
    return json({ ...out, error: "unreachable" });
  }
  if (env.ARENA_MATCHES_URL) {
    try { out.matches = Number((await get(env.ARENA_MATCHES_URL, 2500)).matches) || 0; } catch {}
  }
  return json(out);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/status") {
      if (request.method !== "GET") return json({ error: "method_not_allowed" }, 405);
      return status(env);
    }
    return env.ASSETS.fetch(request);
  }
};
