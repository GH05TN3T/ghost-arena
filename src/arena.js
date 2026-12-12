// GHOST ARENA — datos reales: sync con el server FiveM, ranking, pedidos de tokens y panel admin.
// Bindings / variables:
//   DB                  D1 "ghost-arena" (wrangler.jsonc)
//   ARENA_SERVER_KEY    (secret) misma clave que Config.ApiKey en ghostdev_arenaweb
//   ADMIN_DISCORD_IDS   (var) IDs de Discord del staff, separados por coma
//   DISCORD_WEBHOOK_URL (secret, opcional) canal del staff para avisar pedidos nuevos
//   DISCORD_BOT_TOKEN   (secret) bot de la app de Discord, para publicar el panel de la tienda
//   DISCORD_STORE_CHANNEL (var) canal donde va el embed de la tienda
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
  if (d.diag && typeof d.diag === "object") {
    stmts.push(env.DB.prepare("INSERT INTO settings (key, value, updated) VALUES ('server_diag', ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated = excluded.updated")
      .bind(JSON.stringify(d.diag).slice(0, 2000), t));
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
const defaultAvatar = (id) => { let i = 0; try { i = Number((BigInt(id) >> 22n) % 6n); } catch {} return `https://cdn.discordapp.com/embed/avatars/${i}.png`; };
const shapePlayer = (r) => ({
  name: r.name || "Jugador",
  avatar: r.avatar || (r.discord ? defaultAvatar(r.discord) : null),
  points: r.points, kills: r.kills, deaths: r.deaths, matches: r.matches,
  kd: r.deaths ? Math.round((r.kills / r.deaths) * 100) / 100 : r.kills,
  wr: r.wins + r.losses ? Math.round((r.wins * 100) / (r.wins + r.losses)) : 0,
  clan: "", country: ""
});

// Avatares de Discord: se piden con el bot y se guardan 24 h en discord_users
const AVA_TTL = 24 * 60 * 60 * 1000;
export async function saveDiscordUser(env, id, username, avatar) {
  try {
    await env.DB.prepare("INSERT INTO discord_users (id, username, avatar, updated) VALUES (?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET username = excluded.username, avatar = excluded.avatar, updated = excluded.updated")
      .bind(id, str(username, 64), str(avatar, 200), now()).run();
  } catch {}
}
async function refreshAvatars(env, ids) {
  if (!env.DISCORD_BOT_TOKEN || !ids.length) return;
  for (const id of ids.slice(0, 8)) {
    try {
      const r = await fetch(`https://discord.com/api/v10/users/${id}`, { headers: { authorization: `Bot ${env.DISCORD_BOT_TOKEN}` } });
      if (r.status === 429) break;
      if (!r.ok) { await saveDiscordUser(env, id, "", ""); continue; }
      const u = await r.json();
      const url = u.avatar ? `https://cdn.discordapp.com/avatars/${u.id}/${u.avatar}.${u.avatar.startsWith("a_") ? "gif" : "png"}?size=128` : "";
      await saveDiscordUser(env, id, u.global_name || u.username, url);
    } catch {}
  }
}

const PLAYER_COLS = "p.name, p.discord, d.avatar, d.updated AS ava_upd";
async function site(env, ctx) {
  const top = await env.DB.prepare(
    `SELECT ${PLAYER_COLS}, p.points, p.kills, p.deaths, p.wins, p.losses, p.matches, p.modes
     FROM players p LEFT JOIN discord_users d ON d.id = p.discord
     WHERE p.matches > 0 ORDER BY p.points DESC, p.wins DESC LIMIT 500`
  ).all();
  const res = { packs: PACKS };
  // Puntos generales: los del server; si vienen en 0, el mejor MMR de sus modos
  const list = (top.results || []).map((r) => {
    let best = 0;
    try { for (const m of Object.values(JSON.parse(r.modes || "{}"))) best = Math.max(best, Number(m.points) || 0); } catch {}
    return { ...r, points: r.points > 0 ? r.points : best };
  }).sort((a, b) => b.points - a.points || b.wins - a.wins || (b.kills / (b.deaths || 1)) - (a.kills / (a.deaths || 1))).slice(0, 50);
  if (list.length) {
    const leaderboard = { general: list.map(shapePlayer) };
    for (const m of MODES) {
      const r = await env.DB.prepare(
        `SELECT ${PLAYER_COLS}, json_extract(p.modes, '$.${m}.points') AS points, json_extract(p.modes, '$.${m}.kills') AS kills,
                json_extract(p.modes, '$.${m}.deaths') AS deaths, json_extract(p.modes, '$.${m}.wins') AS wins,
                json_extract(p.modes, '$.${m}.losses') AS losses, json_extract(p.modes, '$.${m}.matches') AS matches
         FROM players p LEFT JOIN discord_users d ON d.id = p.discord
         WHERE json_extract(p.modes, '$.${m}.matches') > 0 ORDER BY points DESC LIMIT 50`
      ).all();
      leaderboard[m] = (r.results || []).map(shapePlayer);
    }
    res.leaderboard = leaderboard;
    res.demo = false;
    // Avatares que faltan o tienen más de 24 h: se actualizan en segundo plano
    const stale = [...new Set(list.filter((r) => r.discord && (!r.ava_upd || now() - r.ava_upd > AVA_TTL)).map((r) => r.discord))];
    if (stale.length) { const job = refreshAvatars(env, stale); if (ctx?.waitUntil) ctx.waitUntil(job); else await job; }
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
   PANEL DE LA TIENDA EN DISCORD (embed con logo y botones)
   ============================================================ */
const IMG_V = "1";
const BOT_PERMS = 1024 + 2048 + 16384; // ver canal + enviar mensajes + insertar enlaces
const botInvite = (env) => `https://discord.com/oauth2/authorize?client_id=${env.DISCORD_CLIENT_ID}&scope=bot&permissions=${BOT_PERMS}`;

export function storePanel(origin) {
  const fmt = (n) => n.toLocaleString("es-DO");
  return {
    embeds: [{
      title: "TIENDA · GHOST ARENA",
      url: `${origin}/tienda`,
      color: 0xc8a02a,
      description: "Recarga **tokens** con tu Discord en la web.\nEl staff aprueba el pago y te llegan **solos** al entrar al server.\n\u200b",
      thumbnail: { url: `${origin}/assets/img/discord-logo.gif?v=${IMG_V}` },
      image: { url: `${origin}/assets/img/discord-tienda.gif?v=${IMG_V}` },
      fields: [
        ...PACKS.map((p) => ({
          name: `${p.best ? "★ " : ""}${fmt(p.tokens)} tokens${p.bonus ? `  ·  ${p.bonus}` : ""}`,
          value: `\`${p.price}\``,
          inline: true
        })),
        { name: "\u200b", value: "**Cómo comprar**\n`1` Entra en la web con Discord\n`2` Elige tu paquete y abre ticket con tu número de pedido\n`3` Al aprobarse, se entregan solos en el server" }
      ],
      footer: { text: "arena.ghostdev.store", icon_url: `${origin}/assets/img/favicon.png` }
    }],
    components: [{
      type: 1,
      components: [
        { type: 2, style: 5, label: "Comprar tokens", url: `${origin}/tienda` },
        { type: 2, style: 5, label: "Mi perfil", url: `${origin}/perfil` },
        { type: 2, style: 5, label: "Rankings", url: `${origin}/rankings` }
      ]
    }],
    allowed_mentions: { parse: [] }
  };
}

const DISCORD_ERR = {
  401: "El token del bot no es válido (DISCORD_BOT_TOKEN).",
  403: "El bot no puede escribir en ese canal: invítalo al server y dale permiso de Ver canal, Enviar mensajes e Insertar enlaces.",
  404: "Discord no encuentra ese canal (revisa DISCORD_STORE_CHANNEL)."
};

async function discordStatus(env) {
  const row = await env.DB.prepare("SELECT value, updated FROM settings WHERE key = 'store_message'").first().catch(() => null);
  return {
    ok: true,
    bot: Boolean(env.DISCORD_BOT_TOKEN),
    channel: env.DISCORD_STORE_CHANNEL || null,
    message: row?.value || null,
    updated: row?.updated || null,
    invite: env.DISCORD_CLIENT_ID ? botInvite(env) : null
  };
}

async function publishStore(env, origin) {
  if (!env.DISCORD_BOT_TOKEN) return bad("falta_bot_token");
  if (!env.DISCORD_STORE_CHANNEL) return bad("falta_canal");
  const ch = env.DISCORD_STORE_CHANNEL;
  const headers = { authorization: `Bot ${env.DISCORD_BOT_TOKEN}`, "content-type": "application/json" };
  const payload = JSON.stringify(storePanel(origin));
  const row = await env.DB.prepare("SELECT value FROM settings WHERE key = 'store_message'").first().catch(() => null);
  let r, action = "publicado";
  if (row?.value) {
    r = await fetch(`https://discord.com/api/v10/channels/${ch}/messages/${row.value}`, { method: "PATCH", headers, body: payload });
    action = "actualizado";
    if (r.status === 404) { r = null; action = "publicado"; } // lo borraron: se publica de nuevo
  }
  if (!r) r = await fetch(`https://discord.com/api/v10/channels/${ch}/messages`, { method: "POST", headers, body: payload });
  if (!r.ok) {
    const detail = await r.text().catch(() => "");
    return out({ ok: false, error: DISCORD_ERR[r.status] || `Discord respondió ${r.status}`, detail: detail.slice(0, 300), invite: botInvite(env) }, 502);
  }
  const msg = await r.json();
  await env.DB.prepare("INSERT INTO settings (key, value, updated) VALUES ('store_message', ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated = excluded.updated")
    .bind(msg.id, now()).run();
  return out({ ok: true, action, message: msg.id, url: `https://discord.com/channels/${msg.guild_id || "@me"}/${ch}/${msg.id}` });
}

/* ============================================================
   ROUTER
   ============================================================ */
export async function handleArena(request, env, url, ctx) {
  const p = url.pathname, method = request.method;
  if (!env.DB) return bad("sin_base_de_datos", 503);

  // --- server FiveM
  if (p.startsWith("/api/server/")) {
    if (!isServer(request, env)) {
      // Registra el intento para poder diagnosticar (sin guardar la clave)
      const got = request.headers.get("x-arena-key") || "";
      try {
        await env.DB.prepare("INSERT INTO settings (key, value, updated) VALUES ('last_server_401', ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated = excluded.updated")
          .bind(JSON.stringify({ path: p, key_enviada: got ? `${got.length} caracteres` : "ninguna", key_worker: env.ARENA_SERVER_KEY ? `${env.ARENA_SERVER_KEY.length} caracteres` : "falta", ip: request.headers.get("cf-connecting-ip") ? "sí" : "" }), now()).run();
      } catch {}
      return bad("no_autorizado", 401);
    }
    try {
      await env.DB.prepare("INSERT INTO settings (key, value, updated) VALUES ('last_server_call', ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated = excluded.updated").bind(p, now()).run();
    } catch {}
    if (p === "/api/server/sync" && method === "POST") return serverSync(request, env);
    if (p === "/api/server/delivered" && method === "POST") return serverDelivered(request, env);
    if (p === "/api/server/deliveries" && method === "GET") return out({ ok: true, deliveries: await approvedOrders(env) });
    if (p === "/api/server/offline" && method === "POST") return serverOffline(env);
    return bad("no_encontrado", 404);
  }

  // --- público
  if (p === "/api/site.json" && method === "GET") return site(env, ctx);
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
    if (p === "/api/admin/discord" && method === "GET") return out(await discordStatus(env));
    if (p === "/api/admin/discord/store" && method === "POST") return publishStore(env, url.origin);
    m = p.match(/^\/api\/admin\/orders\/(\d+)$/);
    if (m && method === "POST") return adminReview(request, env, user, Number(m[1]));
  }
  return null;
}
