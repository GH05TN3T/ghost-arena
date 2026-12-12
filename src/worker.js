// GHOST ARENA — Worker: sirve /public y las rutas dinámicas
//   GET /api/status              estado del server FiveM       (status.js)
//   GET /api/discord             miembros / online del Discord (discord.js)
//   GET /api/me                  usuario logueado
//   GET /auth/discord/login      login con Discord
//   GET /auth/discord/callback   vuelta de Discord
//   GET /auth/logout             cerrar sesión
import { json, status } from "./status.js";
import { handleDiscord } from "./discord.js";

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const p = url.pathname;

    if (p === "/api/status") {
      if (request.method !== "GET") return json({ error: "method_not_allowed" }, 405);
      return status(env);
    }
    if (p.startsWith("/auth/") || p === "/api/me" || p === "/api/discord" || p === "/api/auth-check") {
      const r = await handleDiscord(request, env, url);
      if (r) return r;
      return json({ error: "not_found" }, 404);
    }
    return env.ASSETS.fetch(request);
  }
};
