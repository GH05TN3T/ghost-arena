// Discord: login OAuth2 + stats del servidor por la invitación.
// Variables:
//   DISCORD_CLIENT_ID      (var)     ID de la app de Discord
//   DISCORD_CLIENT_SECRET  (secret)  Client Secret de la app  →  wrangler secret put DISCORD_CLIENT_SECRET
//   SESSION_SECRET         (secret, opcional) firma la cookie; si falta se deriva de DISCORD_CLIENT_SECRET
//   DISCORD_INVITE         (var)     código de invitación, ej. "Z2peH6mtKV"
//   DISCORD_REDIRECT_URI   (opcional) por defecto https://<dominio>/auth/discord/callback
import { json } from "./status.js";
import { sign, verify, getCookie, cookie, randomId } from "./session.js";

const API = "https://discord.com/api/v10";
const SESSION = "ga_session";
const STATE = "ga_oauth";
const DAYS30 = 60 * 60 * 24 * 30;
// Clave para firmar la sesión: SESSION_SECRET o, si no está, una derivada del Client Secret
export const sessionKey = (env) =>
  env.SESSION_SECRET || (env.DISCORD_CLIENT_SECRET ? `ghost-arena-session:${env.DISCORD_CLIENT_SECRET}` : "");

const redirect = (to, headers = []) => {
  const h = new Headers({ location: to, "cache-control": "no-store" });
  for (const c of headers) h.append("set-cookie", c);
  return new Response(null, { status: 302, headers: h });
};
const isLocal = (url) => url.hostname === "localhost" || url.hostname === "127.0.0.1";
const redirectUri = (env, url) => env.DISCORD_REDIRECT_URI || `${url.origin}/auth/discord/callback`;
const safeNext = (n) => (typeof n === "string" && n.startsWith("/") && !n.startsWith("//") ? n : "/perfil");

export function avatarUrl(u) {
  if (u.avatar) return `https://cdn.discordapp.com/avatars/${u.id}/${u.avatar}.${u.avatar.startsWith("a_") ? "gif" : "png"}?size=128`;
  let idx = 0;
  try { idx = Number((BigInt(u.id) >> 22n) % 6n); } catch {}
  return `https://cdn.discordapp.com/embed/avatars/${idx}.png`;
}

/* ---------- stats del servidor (por invitación) ---------- */
export async function guildInfo(env) {
  if (!env.DISCORD_INVITE) return null;
  const url = `${API}/invites/${encodeURIComponent(env.DISCORD_INVITE)}?with_counts=true`;
  const r = await fetch(url, { headers: { "user-agent": "GhostArena (arena.ghostdev.store, 1.0)" }, cf: { cacheTtl: 120, cacheEverything: true } });
  if (!r.ok) throw new Error("invite " + r.status);
  const d = await r.json();
  const g = d.guild || {};
  return {
    id: g.id,
    name: g.name,
    icon: g.icon ? `https://cdn.discordapp.com/icons/${g.id}/${g.icon}.png?size=128` : null,
    members: d.approximate_member_count ?? null,
    online: d.approximate_presence_count ?? null,
    invite: `https://discord.gg/${env.DISCORD_INVITE}`
  };
}

async function stats(env) {
  try {
    const g = await guildInfo(env);
    if (!g) return json({ error: "not_configured" });
    return new Response(JSON.stringify(g), { headers: { "content-type": "application/json; charset=utf-8", "cache-control": "public, max-age=60" } });
  } catch {
    return json({ error: "unreachable", invite: env.DISCORD_INVITE ? `https://discord.gg/${env.DISCORD_INVITE}` : null });
  }
}

/* ---------- login ---------- */
function login(request, env, url) {
  if (!env.DISCORD_CLIENT_ID || !env.DISCORD_CLIENT_SECRET || !sessionKey(env)) return redirect("/perfil?error=no_configurado");
  const state = randomId();
  const next = safeNext(url.searchParams.get("next"));
  const auth = new URL("https://discord.com/oauth2/authorize");
  auth.search = new URLSearchParams({
    client_id: env.DISCORD_CLIENT_ID,
    response_type: "code",
    redirect_uri: redirectUri(env, url),
    scope: "identify guilds.members.read",
    state
  });
  return redirect(auth.toString(), [cookie(STATE, `${state}|${next}`, { maxAge: 600, secure: !isLocal(url) })]);
}

// Guarda el último fallo de login en D1 (settings.last_login_error) para poder revisarlo
async function logFail(env, step, detail) {
  try {
    console.error("[login]", step, detail);
    if (env.DB) await env.DB.prepare("INSERT INTO settings (key, value, updated) VALUES ('last_login_error', ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated = excluded.updated")
      .bind(JSON.stringify({ step, detail: String(detail).slice(0, 400) }), Date.now()).run();
  } catch {}
}
const fail = async (env, step, detail, clear, code = step) => {
  await logFail(env, step, detail);
  return redirect(`/perfil?error=${code}&d=${encodeURIComponent(String(detail).slice(0, 80))}`, [clear]);
};

async function callback(request, env, url) {
  const secure = !isLocal(url);
  const clearState = cookie(STATE, "", { maxAge: 0, secure });
  const [saved, next] = (getCookie(request, STATE) || "").split("|");
  const code = url.searchParams.get("code");
  const derr = url.searchParams.get("error");
  if (derr) return fail(env, "discord_error", `${derr}: ${url.searchParams.get("error_description") || ""}`, clearState, derr === "access_denied" ? "cancelado" : "discord");
  if (!code) return fail(env, "sin_code", "Discord no devolvió code", clearState, "estado_invalido");
  if (!saved) return fail(env, "sin_cookie_estado", "la cookie ga_oauth no llegó (¿bloqueo de cookies o dominio distinto?)", clearState, "estado_invalido");
  if (saved !== url.searchParams.get("state")) return fail(env, "estado_distinto", "state no coincide", clearState, "estado_invalido");

  try {
    const tr = await fetch(`${API}/oauth2/token`, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: env.DISCORD_CLIENT_ID,
        client_secret: env.DISCORD_CLIENT_SECRET,
        grant_type: "authorization_code",
        code,
        redirect_uri: redirectUri(env, url)
      })
    });
    if (!tr.ok) return fail(env, "token", `HTTP ${tr.status} ${(await tr.text().catch(() => "")).slice(0, 200)}`, clearState);
    const tok = await tr.json();
    const auth = { authorization: `${tok.token_type || "Bearer"} ${tok.access_token}` };

    const ur = await fetch(`${API}/users/@me`, { headers: auth });
    if (!ur.ok) return fail(env, "usuario", `HTTP ${ur.status}`, clearState);
    const u = await ur.json();

    // ¿Está en el Discord de GHOST ARENA?
    let member = null;
    try {
      const g = await guildInfo(env);
      if (g?.id) {
        const mr = await fetch(`${API}/users/@me/guilds/${g.id}/member`, { headers: auth });
        if (mr.ok) { const m = await mr.json(); member = { nick: m.nick || null, joined: m.joined_at || null, roles: (m.roles || []).length }; }
        else member = false;
      }
    } catch {}

    const session = {
      id: u.id,
      username: u.username,
      name: u.global_name || u.username,
      avatar: avatarUrl(u),
      member,
      exp: Date.now() + DAYS30 * 1000
    };
    const token = await sign(session, sessionKey(env));
    return redirect(safeNext(next), [clearState, cookie(SESSION, token, { maxAge: DAYS30, secure })]);
  } catch (e) {
    return fail(env, "excepcion", e?.message || e, clearState, "discord");
  }
}

export async function currentUser(request, env) {
  const s = await verify(getCookie(request, SESSION), sessionKey(env));
  if (!s) return null;
  const { exp, ...user } = s;
  return user;
}

async function me(request, env) {
  const s = await verify(getCookie(request, SESSION), sessionKey(env));
  const h = { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" };
  if (!s) return new Response(JSON.stringify({ user: null }), { status: 401, headers: h });
  const { exp, ...user } = s;
  return new Response(JSON.stringify({ user }), { headers: h });
}

function logout(url) {
  return redirect("/", [cookie(SESSION, "", { maxAge: 0, secure: !isLocal(url) })]);
}

/* ---------- router ---------- */
export async function handleDiscord(request, env, url) {
  const p = url.pathname;
  if (request.method !== "GET" && !(p === "/auth/logout" && request.method === "POST")) return json({ error: "method_not_allowed" }, 405);
  if (p === "/auth/discord/login") return login(request, env, url);
  if (p === "/auth/discord/callback") return callback(request, env, url);
  if (p === "/auth/logout") return logout(url);
  if (p === "/api/me") return me(request, env);
  if (p === "/api/discord") return stats(env);
  if (p === "/api/auth-check") return json({
    DISCORD_CLIENT_ID: Boolean(env.DISCORD_CLIENT_ID),
    DISCORD_CLIENT_SECRET: Boolean(env.DISCORD_CLIENT_SECRET),
    SESSION: env.SESSION_SECRET ? "SESSION_SECRET" : env.DISCORD_CLIENT_SECRET ? "derivada del Client Secret" : false,
    redirect_uri: redirectUri(env, url),
    listo: Boolean(env.DISCORD_CLIENT_ID && env.DISCORD_CLIENT_SECRET && sessionKey(env)),
    // Conexión con el server (ghostdev_arenaweb)
    ARENA_SERVER_KEY: Boolean(env.ARENA_SERVER_KEY),
    ADMIN_DISCORD_IDS: String(env.ADMIN_DISCORD_IDS || "").split(/[\s,]+/).filter(Boolean).length,
    BASE_DE_DATOS: Boolean(env.DB)
  });
  return null;
}
