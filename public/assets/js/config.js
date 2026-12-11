/* ============================================================
   GHOST ARENA — configuración del sitio
   Edita este archivo para cambiar textos, links y datos.
   Cuando el backend del server (ghostdev_pvp) exponga la API,
   pon apiBase y los rankings/eventos se cargan solos.
   ============================================================ */
window.ARENA = {
  brand: "GHOST ARENA",
  tagline: "Aquí nadie descansa en paz.",

  // Logo: versión amarilla de la arena o la flor original rosa de GhostDev
  //   "/assets/img/logo-arena.webp"   |   "/assets/img/logo-ghostdev.webp"
  logo: "/assets/img/logo-arena.webp",

  // Comando de conexión FiveM (sin "connect ")
  connect: "play.ghostdev.store",
  // Link directo cfx (opcional). Si lo pones, el botón Jugar usa este.
  cfxJoin: "",

  discord: "https://discord.gg/Z2peH6mtKV",
  socials: {
    discord: "https://discord.gg/Z2peH6mtKV",
    tiktok: "https://www.tiktok.com/@ghostnetx",
    x: "",
    twitch: "",
    instagram: "",
    youtube: ""
  },

  // Zona horaria que se muestra en el calendario
  timezone: "America/Santo_Domingo",
  timezoneLabel: "Hora RD (GMT-4)",

  // Si es true, se muestra el sello DEMO sobre rankings y comunidad
  demo: true,

  // Base de la API del server. Vacío = usa los datos de este archivo.
  // Ej: "https://api.ghostdev.store/arena"
  apiBase: "",

  owners: "GhostDev",
  dev: "GhostDev · ghostdev.store",

  season: { name: "Temporada 01 — Génesis", ends: "2027-02-28T23:59:00-04:00", prizePool: "10.000 COINS" },

  modes: [
    { id: "5v5", label: "Hopouts 5v5" },
    { id: "duo", label: "Dúo" },
    { id: "duel", label: "Duelo 1v1" },
    { id: "koth", label: "Rey de la Colina" },
    { id: "clans", label: "Clanes" }
  ],

  ranks: [
    { id: "hierro", label: "Hierro", min: 0, color: "#6b6b6b" },
    { id: "bronce", label: "Bronce", min: 800, color: "#9a6a3c" },
    { id: "plata", label: "Plata", min: 1000, color: "#c9c9c9" },
    { id: "oro", label: "Oro", min: 1200, color: "#c8a02a" },
    { id: "platino", label: "Platino", min: 1350, color: "#8fd3cf" },
    { id: "diamante", label: "Diamante", min: 1500, color: "#9db8ff" },
    { id: "espectro", label: "Espectro", min: 1650, color: "#ffffff" }
  ],

  // ---- DATOS DE EJEMPLO (se reemplazan con apiBase) ----
  leaderboard: {
    "5v5": [
      { name: "Phantom", clan: "GHST", country: "do", mmr: 1712, kd: 1.41, wr: 71, matches: 388 },
      { name: "N0ctis", clan: "VOID", country: "mx", mmr: 1654, kd: 1.33, wr: 66, matches: 412 },
      { name: "Kaizer", clan: "GHST", country: "co", mmr: 1601, kd: 1.29, wr: 63, matches: 297 },
      { name: "Lúgubre", clan: "CRPT", country: "ar", mmr: 1577, kd: 1.22, wr: 61, matches: 350 },
      { name: "Sombra", clan: "VOID", country: "do", mmr: 1540, kd: 1.19, wr: 60, matches: 281 },
      { name: "Ecto", clan: "", country: "pr", mmr: 1498, kd: 1.15, wr: 58, matches: 233 },
      { name: "Wraith", clan: "CRPT", country: "ve", mmr: 1466, kd: 1.12, wr: 57, matches: 319 },
      { name: "Banshee", clan: "HNT", country: "cl", mmr: 1430, kd: 1.08, wr: 55, matches: 204 }
    ],
    "duo": [
      { name: "Kaizer & Ecto", clan: "GHST", country: "co", mmr: 1620, kd: 1.31, wr: 64, matches: 150 },
      { name: "N0ctis & Sombra", clan: "VOID", country: "mx", mmr: 1588, kd: 1.27, wr: 62, matches: 171 },
      { name: "Wraith & Lúgubre", clan: "CRPT", country: "ar", mmr: 1511, kd: 1.18, wr: 59, matches: 133 }
    ],
    "duel": [
      { name: "Phantom", clan: "GHST", country: "do", mmr: 1760, kd: 1.62, wr: 74, matches: 520 },
      { name: "Banshee", clan: "HNT", country: "cl", mmr: 1602, kd: 1.38, wr: 65, matches: 402 },
      { name: "Wraith", clan: "CRPT", country: "ve", mmr: 1555, kd: 1.24, wr: 61, matches: 366 }
    ],
    "koth": [
      { name: "Sombra", clan: "VOID", country: "do", mmr: 1590, kd: 1.21, wr: 60, matches: 140 },
      { name: "Ecto", clan: "", country: "pr", mmr: 1504, kd: 1.12, wr: 57, matches: 98 }
    ],
    "clans": [
      { name: "GHST · Ghost Squad", clan: "GHST", country: "do", mmr: 1688, kd: 1.30, wr: 68, matches: 96 },
      { name: "VOID · Vacío", clan: "VOID", country: "mx", mmr: 1612, kd: 1.24, wr: 63, matches: 88 },
      { name: "CRPT · Cripta", clan: "CRPT", country: "ar", mmr: 1540, kd: 1.17, wr: 59, matches: 81 }
    ]
  },

  live: { matches: 0, players: 0, clanOfWeek: "GHST" },

  events: {
    featured: {
      title: "COPA ESPECTRO",
      subtitle: "Torneo 5v5 de apertura",
      slots: 16, registered: 9,
      date: "Por confirmar",
      prize: "5.000 COINS + rol exclusivo",
      href: "/eventos"
    },
    week: [
      { day: "Lun", title: "Duelos 1v1 abiertos", time: "21:00" },
      { day: "Mar", title: "Noche de Dúos", time: "21:00" },
      { day: "Mié", title: "Rey de la Colina", time: "22:00" },
      { day: "Jue", title: "Scrims de clanes", time: "21:30" },
      { day: "Vie", title: "Hopouts 5v5 ranked x2 MMR", time: "20:00" },
      { day: "Sáb", title: "Torneo semanal", time: "19:00" },
      { day: "Dom", title: "Premiación y fama", time: "18:00" }
    ]
  },

  store: {
    intro: "Compras coins con el bot de Discord y las canjeas en el server. Sin Tebex, sin vueltas.",
    // A dónde manda el botón "Comprar con el bot" (canal de la tienda o la invitación)
    // Ej. canal: "https://discord.com/channels/<ID_SERVER>/<ID_CANAL>"
    buyUrl: "https://discord.gg/Z2peH6mtKV",
    botCommand: "/comprar",
    botChannel: "#tienda",
    products: [
      { id: "coins", name: "Coins", price: "desde 5 USD", desc: "La moneda de la arena. Todo lo demás se paga con esto.", tag: "Base" },
      { id: "vip", name: "VIP", price: "15 USD / mes", desc: "Cola prioritaria, tag dorado y skins de arma VIP.", tag: "Popular" },
      { id: "vip-plus", name: "Espectro VIP", price: "40 USD / mes", desc: "Todo VIP + ropa exclusiva, banner animado y x1.25 coins por partida.", tag: "Top" },
      { id: "clan", name: "Clan VIP", price: "30 USD / mes", desc: "Tag de clan con color, banner del clan y lobby privado para scrims.", tag: "Clanes" }
    ]
  },

  community: {
    clan: { tag: "GHST", name: "Ghost Squad", rp: 1688, wr: 68, members: "12/15",
      featured: [ { name: "Phantom", rank: "espectro" }, { name: "Kaizer", rank: "diamante" }, { name: "Ecto", rank: "platino" } ] },
    news: [
      { v: "1.0.0", date: "2026-12-11", title: "Abre GHOST ARENA", body: "Lobby nuevo, rangos con MMR, Hopouts 5v5, Dúo, Duelo y Rey de la Colina. Primera temporada en marcha." },
      { v: "0.9.0", date: "2026-12-01", title: "Beta cerrada", body: "Pruebas del HUD de partida, matchmaking y anti-cheat con la comunidad." }
    ]
  },

  rules: [
    ["Cero cheats", "Cualquier menú, macro o programa externo es ban permanente. Puede haber PC check en cualquier momento."],
    ["Respeto", "Trash talk sí, odio no. Racismo, amenazas o doxeo es ban."],
    ["Nada de abusar bugs", "Si encuentras uno, repórtalo en Discord. Si lo abusas, pierdes la temporada."],
    ["Una cuenta por persona", "Smurfs y boosting se sancionan en ambas cuentas."],
    ["Clanes limpios", "El clan responde por sus miembros en torneos oficiales."],
    ["Decisiones de staff", "Se apelan por ticket en Discord, nunca en el server."]
  ]
};
