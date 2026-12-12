// GHOST ARENA — datos reales: sync con el server FiveM, ranking, pedidos de tokens y panel admin.
// Bindings / variables:
//   DB                  D1 "ghost-arena" (wrangler.jsonc)
//   ARENA_SERVER_KEY    (secret) misma clave que Config.ApiKey en ghostdev_arenaweb
//   ADMIN_DISCORD_IDS   (var) IDs de Discord del staff, separados por coma
//   DISCORD_WEBHOOK_URL (secret, opcional) canal del staff para avisar pedidos nuevos
import { currentUser } from "./discord.js";

// Paquetes de tokens. El id es lo que guarda el pedido; tokens es lo que entrega el server.
export const PACKS = [
  { id: "t500", tokens: 500, price: "5 USD" },
  { id: "t1100", tokens: 1100, price: "10 USD", bonus: "+10%" },
  { id: "t2400", tokens: 2400, price: "20 USD", bonus: "+20%" },
  { id: "t6500", tokens: 6500, price: "50 USD", bonus: "+30%", best: true }
];
const MODES = ["hopouts", "duel", "crossfire", "facecheck"];
const MAX_PENDING = 3;
const now = () => Date.now();

const out = (data, status = 200, cache = "no-store") =>
  new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": cache } });
const bad = (error, status = 400) => out({ ok: false, error }, status);
const int = (v, max = 1e9) => Math.max(0, Math.min(max, Math.floor(Number(v) || 0)));
const str = (v, n = 64) => String(v ?? "").replace(/[\u0000-\u001f]/g, "").slice(0, n);
const discordId = (v) => (/^\d{15,22}$/.test(String(v ?? "").replace(/^discord:/, "")) ? String(v).replace(/^discord:/, "") : null);

function safeEqual(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}
const isServer = (request, env) => Boolean(env.ARENA_SERVER_KEY) && safeEqual(request.headers.get("x-arena-key") || "", env.ARENA_SERVER_KEY);
const admins = (env) => String(env.ADMIN_DISCORD_IDS || "").split(/[\s,]+/).filter(Boolean);
const sameOrigin = (request, url) => {
  const o = request.headers.get("origin");
  return !o || o === url.origin;
};
async function body(request, limit = 512 * 1024) {
  const len = Number(request.headers.get("content-length") || 0);
  if (len > limit) throw new Error("too_large");
  const t = await request.text();
  if (t.length > limit) throw new Error("too_large");
  return t ? JSON.parse(t) : {};
}

/* ============================================================
   SERVER (ghostdev_arenaweb) — header x-arena-key
   ============================================================ */
async function approvedOrders(env) {
  const r = await env.DB.prepare(
    "SELECT id, discord, tokens, pack FROM orders WHERE status = 'approved' ORDER BY id LIMIT 50"
  ).all();
  return r.results || [];
}

async function serverSync(request, env) {
  let d;
  try { d = await body(request); } catch { return bad("json_invalido"); }
  const t = now(), stmts = [];
  if (d.live) {
    stmts.push(env.DB.prepare(
      "UPDATE live SET online = 1, players = ?, max = ?, in_match = ?, hostname = ?, updated = ? WHERE id = 1"
    ).bind(int(d.live.players, 4096), int(d.live.max, 4096), int(d.live.inMatch, 4096), str(d.live.hostname, 120), t));
  }
  const players = Array.isArray(d.players) ? d.players.slice(0, 1000) : [];
  for (const p of players) {
    const id = str(p.identifier, 80);
    if (!id) continue;
    const modes = {};
    for (const m of MODES) {
      const x = p.modes?.[m];
      if (x) modes[m] = { points: int(x.points), wins: int(x.wins), losses: int(x.losses), kills: int(x.kills), deaths: int(x.deaths), matches: int(x.matches) };
    }
    stmts.push(env.DB.prepare(
      `INSERT INTO players (identifier, discord, name, points, xp, kills, deaths, wins, losses, matches, best_streak, modes, updated)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(identifier) DO UPDATE SET
         discord = COALESCE(excluded.discord, players.discord), name = excluded.name, points = excluded.points, xp = excluded.xp,
         kills = excluded.kills, deaths = excluded.deaths, wins = excluded.wins, losses = excluded.losses, matches = excluded.matches,
         best_streak = excluded.best_streak, modes = excluded.modes, updated = excluded.updated`
    ).bind(id, discordId(p.discord), str(p.name, 64), int(p.points), int(p.xp), int(p.kills), int(p.deaths), int(p.wins),
      int(p.losses), int(p.matches), int(p.best_streak), JSON.stringify(modes), t));
  }
  for (let i = 0; i < stmts.length; i += 90) await env.DB.batch(stmts.slice(i, i + 90));
  return out({ ok: true, saved: players.length, deliveries: await approvedOrders(env) });
}

async function serverDelivered(request, env) {
  let d;
  try { d = await body(request, 16 * 1024); } catch { return bad("json_invalido"); }
  const id = int(d.id);
  const status = d.status === "delivered" ? "delivered" : d.status === "failed" ? "failed" : null;
  if (!id || !status) return bad("datos_invalidos");
  const r = await env.DB.prepare(
    "UPDATE orders SET status = ?, delivered = ?, delivered_to = ?, note = CASE WHEN ? = '' THEN note ELSE ? END WHERE id = ? AND status = 'approved'"
  ).bind(status, now(), str(d.to, 80), str(d.note, 200), str(d.note, 200), id).run();
  return out({ ok: (r.meta?.changes || 0) > 0 });
}

async function serverOffline(env) {
  await env.DB.prepare("UPDATE live SET online = 0, players = 0, in_match = 0, updated = ? WHERE id = 1").bind(now()).run();
  return out({ ok: true });
}

/* ============================================================
   PÚBLICO — /api/site.json (lo mezcla config.js)
   ============================================================ */
const shapePlayer = (r) => ({
  name: r.name || "Jugador",
  points: r.points, kills: r.kills, deaths: r.deaths, matches: r.matches,
  kd: r.deaths ? Math.round((r.kills / r.deaths) * 100) / 100 : r.kills,
  wr: r.wins + r.losses ? Math.round((r.wins * 100) / (r.wins + r.losses)) : 0,
  clan: "", country: ""
});

async function site(env) {
  const top = await env.DB.prepare(
    "SELECT name, points, kills, deaths, wins, losses, matches FROM players WHERE matches > 0 ORDER BY points DESC, wins DESC LIMIT 50"
  ).all();
  const res = { packs: PACKS };
  const list = top.results || [];
  if (list.length) {
    const leaderboard = { general: list.map(shapePlayer) };
    for (const m of MODES) {
      const r = await env.DB.prepare(
        `SELECT name, json_extract(modes, '$.${m}.points') AS points, json_extract(modes, '$.${m}.kills') AS kills,
                json_extract(modes, '$.${m}.deaths') AS deaths, json_extract(modes, '$.${m}.wins') AS wins,
                json_extract(modes, '$.${m}.losses') AS losses, json_extract(modes, '$.${m}.matches') AS matches
         FROM players WHERE json_extract(modes, '$.${m}.matches') > 0 ORDER BY points DESC LIMIT 50`
      ).all();
      leaderboard[m] = (r.results || []).map(shapePlayer);
    }
    res.leaderboard = leaderboard;
    res.demo = false;
  }
  const live = await env.DB.prepare("SELECT * FROM live WHERE id = 1").first();
  if (live && now() - live.updated < 3 * 60 * 1000) {
    res.live = { players: live.online ? live.players : 0, max: live.max, inMatch: live.in_match, online: Boolean(live.online) };
  }
  return out(res, 200, "public, max-age=30");
}

export async function liveFromDb(env) {
  if (!env.DB) return null;
  const live = await env.DB.prepare("SELECT * FROM live WHERE id = 1").first();
  if (!live || now() - live.updated > 3 * 60 * 1000) return null;
  return { online: Boolean(live.online), players: live.players, max: live.max, hostname: live.hostname || "GHOST ARENA", matches: live.in_match };
}

/* ============================================================
   USUARIO (sesión Discord)
   ============================================================ */
async function myStats(env, user) {
  const r = await env.DB.prepare("SELECT * FROM players WHERE discord = ? ORDER BY updated DESC LIMIT 1").bind(user.id).first();
  if (!r) return null;
  const pos = await env.DB.prepare("SELECT COUNT(*) AS n FROM players WHERE points > ?").bind(r.points).first();
  let modes = {};
  try { modes = JSON.parse(r.modes || "{}"); } catch {}
  return { ...shapePlayer(r), wins: r.wins, losses: r.losses, xp: r.xp, best_streak: r.best_streak, position: (pos?.n || 0) + 1, modes };
}

async function myOrders(env, user) {
  const r = await env.DB.prepare(
    "SELECT id, pack, tokens, price, status, note, created, reviewed, delivered FROM orders WHERE discord = ? ORDER BY id DESC LIMIT 20"
  ).bind(user.id).all();
  return r.results || [];
}

async function notify(env, order, user) {
  if (!env.DISCORD_WEBHOOK_URL) return;
  try {
    await fetch(env.DISCORD_WEBHOOK_URL, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        username: "GHOST ARENA",
        embeds: [{
          title: `Pedido #${order.id} · ${order.tokens.toLocaleString("es-DO")} tokens`,
          description: `<@${user.id}> (${user.name}) pidió **${order.tokens} tokens** por **${order.price}**.\nApruébalo en https://arena.ghostdev.store/admin`,
          color: 0xc8a02a
        }],
        allowed_mentions: { parse: [] }
      })
    });
  } catch {}
}

async function createOrder(request, env, user) {
  let d;
  try { d = await body(request, 4096); } catch { return bad("json_invalido"); }
  const pack = PACKS.find((p) => p.id === d.pack);
  if (!pack) return bad("paquete_invalido");
  const pending = await env.DB.prepare("SELECT COUNT(*) AS n FROM orders WHERE discord = ? AND status = 'pending'").bind(user.id).first();
  if ((pending?.n || 0) >= MAX_PENDING) return bad("demasiados_pendientes", 429);
  const t = now();
  const r = await env.DB.prepare(
    "INSERT INTO orders (discord, discord_name, pack, tokens, price, status, created) VALUES (?, ?, ?, ?, ?, 'pending', ?) RETURNING id"
  ).bind(user.id, str(user.name, 64), pack.id, pack.tokens, pack.price, t).first();
  const order = { id: r.id, pack: pack.id, tokens: pack.tokens, price: pack.price, status: "pending", created: t };
  await notify(env, order, user);
  return out({ ok: true, order });
}

async function cancelOrder(env, user, id) {
  const r = await env.DB.prepare("UPDATE orders SET status = 'cancelled', reviewed = ? WHERE id = ? AND discord = ? AND status = 'pending'")
    .bind(now(), id, user.id).run();
  return out({ ok: (r.meta?.changes || 0) > 0 });
}

/* ============================================================
   ADMIN (staff por ID de Discord)
   ============================================================ */
async function adminList(env, url) {
  const st = url.searchParams.get("status") || "pending";
  const valid = ["pending", "approved", "delivered", "rejected", "failed", "cancelled", "all"];
  if (!valid.includes(st)) return bad("estado_invalido");
  const q = st === "all"
    ? env.DB.prepare("SELECT * FROM orders ORDER BY id DESC LIMIT 200")
    : env.DB.prepare("SELECT * FROM orders WHERE status = ? ORDER BY id DESC LIMIT 200").bind(st);
  const counts = await env.DB.prepare("SELECT status, COUNT(*) AS n FROM orders GROUP BY status").all();
  return out({ ok: true, orders: (await q.all()).results || [], counts: Object.fromEntries((counts.results || []).map((c) => [c.status, c.n])) });
}

async function adminReview(request, env, user, id) {
  let d;
  try { d = await body(request, 4096); } catch { return bad("json_invalido"); }
  const map = { approve: ["approved", ["pending", "failed"]], reject: ["rejected", ["pending", "failed"]], retry: ["approved", ["failed"]] };
  const m = map[d.action];
  if (!m) return bad("accion_invalida");
  const r = await env.DB.prepare(
    `UPDATE orders SET status = ?, reviewed_by = ?, reviewed = ?, note = ? WHERE id = ? AND status IN (${m[1].map(() => "?").join(",")})`
  ).bind(m[0], user.id, now(), str(d.note, 200), id, ...m[1]).run();
  return out({ ok: (r.meta?.changes || 0) > 0 });
}

/* ============================================================
   ROUTER
   ============================================================ */
export async function handleArena(request, env, url) {
  const p = url.pathname, method = request.method;
  if (!env.DB) return bad("sin_base_de_datos", 503);

  // --- server FiveM
  if (p.startsWith("/api/server/")) {
    if (!isServer(request, env)) return bad("no_autorizado", 401);
    if (p === "/api/server/sync" && method === "POST") return serverSync(request, env);
    if (p === "/api/server/delivered" && method === "POST") return serverDelivered(request, env);
    if (p === "/api/server/deliveries" && method === "GET") return out({ ok: true, deliveries: await approvedOrders(env) });
    if (p === "/api/server/offline" && method === "POST") return serverOffline(env);
    return bad("no_encontrado", 404);
  }

  // --- público
  if (p === "/api/site.json" && method === "GET") return site(env);
  if (p === "/api/packs" && method === "GET") return out({ packs: PACKS }, 200, "public, max-age=300");

  // --- con sesión
  const user = await currentUser(request, env);
  if (method !== "GET" && !sameOrigin(request, url)) return bad("origen_invalido", 403);

  if (p === "/api/player/me" && method === "GET") {
    if (!user) return bad("sin_sesion", 401);
    return out({ ok: true, stats: await myStats(env, user), orders: await myOrders(env, user) });
  }
  if (p === "/api/orders") {
    if (!user) return bad("sin_sesion", 401);
    if (method === "POST") return createOrder(request, env, user);
    if (method === "GET") return out({ ok: true, orders: await myOrders(env, user) });
  }
  let m = p.match(/^\/api\/orders\/(\d+)\/cancel$/);
  if (m && method === "POST") {
    if (!user) return bad("sin_sesion", 401);
    return cancelOrder(env, user, Number(m[1]));
  }

  if (p.startsWith("/api/admin/")) {
    if (!user) return bad("sin_sesion", 401);
    const isAdmin = admins(env).includes(user.id);
    if (p === "/api/admin/me") return out({ ok: true, admin: isAdmin, id: user.id });
    if (!isAdmin) return bad("no_eres_staff", 403);
    if (p === "/api/admin/orders" && method === "GET") return adminList(env, url);
    m = p.match(/^\/api\/admin\/orders\/(\d+)$/);
    if (m && method === "POST") return adminReview(request, env, user, Number(m[1]));
  }
  return null;
}
