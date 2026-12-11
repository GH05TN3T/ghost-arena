# GHOST ARENA — arena.ghostdev.store

Sitio web de GHOST ARENA (PvP competitivo en FiveM · GhostDev). HTML/CSS/JS sin build + una Cloudflare Pages Function para el estado del server.

## Estructura
```
public/                 ← lo que sirve Cloudflare Pages
  index.html            inicio (hero, top, eventos, tienda, comunidad, conectar)
  rankings.html eventos.html tienda.html como-jugar.html reglas.html estado.html comunidad.html 404.html
  assets/js/config.js   ★ TODOS los textos, links, precios, rangos y datos — edita aquí
  assets/js/arena.js    render (header/footer/módulos)
  assets/css/arena.css  estilos (negro · blanco · amarillo oscuro)
  assets/img/logo-arena.webp   logo (flor GhostDev en amarillo); logo-ghostdev.webp = original rosa. Se elige en config.js → logo
  fonts/evogria.otf     ★ pon aquí la fuente Evogria
functions/api/status.js  GET /api/status → jugadores online
```

## Deploy en Cloudflare Pages
1. Cloudflare → **Workers & Pages → Create → Pages → Connect to Git** → repo `GH05TN3T/ghost-arena`.
2. Framework preset: **None** · Build command: *(vacío)* · Output directory: `public`.
3. **Settings → Variables**: `FIVEM_ENDPOINT` = `http://<host>:30120` (un subdominio en **DNS only / nube gris**; Workers no puede pedir a una IP directa) o `FIVEM_CFX_CODE` = código de cfx.re/join.
4. **Custom domains → Set up a custom domain → `arena.ghostdev.store`**. Si ya existe un registro DNS `arena`, Cloudflare te pide reemplazarlo por el CNAME a `ghost-arena.pages.dev`: acepta.

## Conectar con ghostdev_pvp
Pon `apiBase` en `config.js`. El sitio pide `${apiBase}/site.json` y mezcla lo que devuelva (mismas claves que config: `leaderboard`, `live`, `events`, `community`). Al tener API, el sello DEMO desaparece solo.
