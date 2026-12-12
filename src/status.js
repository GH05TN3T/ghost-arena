// GET /api/status — estado del server FiveM
// Variables (Worker → Settings → Variables and Secrets):
//   FIVEM_HOST      ej. "135.26.200.41:30120"  IP:puerto del server (se consulta por socket TCP)
//   FIVEM_ENDPOINT  ej. "http://fivem.ghostdev.store:30120"  (registro DNS gris / solo DNS, NO IP directa)
//   FIVEM_CFX_CODE  ej. "abc123" (código de cfx.re/join) — alternativa si no hay endpoint
//   ARENA_MATCHES_URL (opcional) URL que devuelve { matches: n } desde ghostdev_pvp
export const json = (data, status = 200) =>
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

import { socketGet } from "./rawhttp.js";

export async function status(env) {
  const out = { online: false, players: 0, max: 0, hostname: "GHOST ARENA", matches: null, updated: new Date().toISOString() };
  try {
    if (env.FIVEM_HOST) {
      // Si FIVEM_HOST no trae puerto se prueba 30120 y luego 80
      const hp = String(env.FIVEM_HOST);
      const tries = /:\d+$/.test(hp) ? [hp] : [`${hp}:30120`, `${hp}:80`];
      let r, last;
      for (const t of tries) {
        try { r = await socketGet(t, "/dynamic.json", 3500); if (r.status === 200) break; last = new Error(`${t} → HTTP ${r.status}`); r = null; }
        catch (e) { last = e; r = null; }
      }
      if (!r) throw last;
      const d = JSON.parse(r.body);
      out.online = true;
      out.players = Number(d.clients) || 0;
      out.max = Number(d.sv_maxclients) || 0;
      out.hostname = String(d.hostname || out.hostname).replace(/\^\d/g, "");
    } else if (env.FIVEM_ENDPOINT) {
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
    const how = env.FIVEM_HOST ? `FIVEM_HOST (${env.FIVEM_HOST})` : env.FIVEM_ENDPOINT ? (/^https?:\/\/\d+\.\d+\.\d+\.\d+/.test(env.FIVEM_ENDPOINT) ? "FIVEM_ENDPOINT con IP directa (Cloudflare no lo permite)" : "FIVEM_ENDPOINT") : "FIVEM_CFX_CODE";
    try {
      if (env.DB) await env.DB.prepare("INSERT INTO settings (key, value, updated) VALUES ('last_status_error', ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated = excluded.updated")
        .bind(JSON.stringify({ via: how, error: String(e?.message || e).slice(0, 200) }), Date.now()).run();
    } catch {}
    return json({ ...out, error: "unreachable", via: how });
  }
  if (env.ARENA_MATCHES_URL) {
    try { out.matches = Number((await get(env.ARENA_MATCHES_URL, 2500)).matches) || 0; } catch {}
  }
  return json(out);
}

