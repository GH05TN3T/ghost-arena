# GHOST ARENA — arena.ghostdev.store

Sitio web de GHOST ARENA (PvP competitivo en FiveM · GhostDev). HTML/CSS/JS sin build + una Cloudflare Pages Function para el estado del server.

## Estructura
```
public/                 ← assets estáticos que sirve el Worker
  perfil.html           perfil con Discord (avatar, ID, si está en el server)
  index.html            inicio (hero, top, eventos, tienda, comunidad, conectar)
  rankings.html eventos.html tienda.html como-jugar.html reglas.html estado.html comunidad.html 404.html
  assets/js/config.js   ★ TODOS los textos, links, precios, rangos, logo y datos — edita aquí
  assets/js/arena.js    render (header/footer/módulos)
  assets/css/arena.css  estilos (negro · blanco · amarillo oscuro)
  assets/img/logo-arena.webp   logo (flor GhostDev en amarillo); logo-ghostdev.webp = original rosa. Se elige en config.js → logo
  fonts/evogria.otf     ★ pon aquí la fuente Evogria
src/worker.js           router del Worker
src/status.js           GET /api/status (jugadores online)
src/discord.js          login Discord + stats del server
src/session.js          cookie firmada HMAC
wrangler.jsonc          config del Worker (dominio arena.ghostdev.store incluido)
```

## Deploy (Cloudflare Workers, igual que ghostdev-store)
1. Cloudflare → **Workers & Pages → Create → Import a repository** → `GH05TN3T/ghost-arena`.
2. Deja el build command vacío y el deploy command en `npx wrangler deploy`.
3. El dominio `arena.ghostdev.store` está en `wrangler.jsonc` (`custom_domain: true`), así que se conecta solo al desplegar.
   Si ya existe un registro DNS `arena` en ghostdev.store, bórralo antes del primer deploy o el deploy falla por conflicto.
4. **Settings → Variables and Secrets**: `FIVEM_ENDPOINT` = `http://<host>:30120` (subdominio en **DNS only / nube gris**; el Worker no puede pedir a una IP directa) o `FIVEM_CFX_CODE` = código de cfx.re/join.

Local: `npm i` y `npm run dev`.

## Discord (login, stats y tienda)
- Rutas: `/auth/discord/login`, `/auth/discord/callback`, `/auth/logout`, `/api/me`, `/api/discord`. Atajos: `/entrar`, `/salir`, `/discord`.
- Ya configurado en `wrangler.jsonc`: `DISCORD_CLIENT_ID` y `DISCORD_INVITE`.
- **Secretos que debes poner en Cloudflare** (Worker → Settings → Variables and Secrets → tipo *Secret*):
  - `DISCORD_CLIENT_SECRET` → Discord Developer Portal → tu app → OAuth2 → Client Secret
  - `SESSION_SECRET` → cualquier texto largo al azar (32+ caracteres)
- En Discord Developer Portal → OAuth2 → **Redirects** agrega: `https://arena.ghostdev.store/auth/discord/callback`
- La sesión va en una cookie firmada (30 días). No hace falta base de datos.
- Tienda: `store.buyUrl`, `store.botCommand` y `store.botChannel` en `config.js`.

## Script del server
El resource de FiveM está en `fivem/ghostdev_arenaweb` (ver su README).

## Conectar con ghostdev_pvp
Pon `apiBase` en `config.js`. El sitio pide `${apiBase}/site.json` y mezcla lo que devuelva (mismas claves que config: `leaderboard`, `live`, `events`, `community`). Al tener API, el sello DEMO desaparece solo.
