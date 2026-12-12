// GHOST ARENA — Worker: sirve /public y las rutas dinámicas
//   GET  /api/status              estado del server (D1 por ghostdev_arenaweb, o FiveM directo)
//   GET  /api/discord             miembros / online del Discord
//   GET  /api/site.json           ranking real + paquetes (lo mezcla config.js)
//   GET  /api/me · /api/player/me sesión y estadísticas del jugador
//   *    /api/orders…             pedidos de tokens          (arena.js)
//   *    /api/admin/…             panel del staff            (arena.js)
//   POST /api/server/…            script ghostdev_arenaweb   (arena.js, header x-arena-key)
//   GET  /auth/discord/login · /auth/discord/callback · /auth/logout
import { json, status } from "./status.js";
import { handleDiscord } from "./discord.js";
import { handleArena, liveFromDb } from "./arena.js";

const ARENA = /^\/api\/(server\/|admin\/|orders|player\/|site\.json$|packs$)/;

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const p = url.pathname;
    try {
      if (p === "/api/status") {
        if (request.method !== "GET") return json({ error: "method_not_allowed" }, 405);
        const live = await liveFromDb(env).catch(() => null);
        if (live) return json(live);
        return status(env);
      }
      if (ARENA.test(p)) {
        const r = await handleArena(request, env, url, ctx);
        return r || json({ error: "not_found" }, 404);
      }
      if (p.startsWith("/auth/") || p === "/api/me" || p === "/api/discord" || p === "/api/auth-check") {
        const r = await handleDiscord(request, env, url);
        return r || json({ error: "not_found" }, 404);
      }
    } catch (e) {
      console.error(e);
      return json({ ok: false, error: "error_interno" }, 500);
    }
    return env.ASSETS.fetch(request);
  }
};
