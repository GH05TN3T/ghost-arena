/* ============================================================
   GHOST ARENA — configuración del sitio
   Edita este archivo para cambiar textos, links y datos.
   Cuando el backend del server (ghostdev_pvp) exponga la API,
   los rankings y jugadores vienen del server por /api.
   ============================================================ */
window.ARENA = {
  brand: "GHOST ARENA",
  tagline: "Aquí nadie descansa en paz.",

  // Logo: versión amarilla de la arena o la flor original rosa de GhostDev
  //   "/assets/img/logo-arena.webp"   |   "/assets/img/logo-ghostdev.webp"
  logo: "/assets/img/logo-arena.webp",

  // Comando de conexión FiveM (sin "connect ")
  // Dirección real del server (IP:puerto o cfx.re/join/xxxx). Vacío = el botón Jugar lleva a "Cómo jugar".
  connect: "",
  // Link directo cfx (opcional). Si lo pones, el botón Jugar usa este.
  cfxJoin: "",

  discord: "https://discord.gg/Z2peH6mtKV",
  socials: {
    discord: "https://discord.gg/Z2peH6mtKV",
    tiktok: "https://www.tiktok.com/@gho5tn3tx",
    x: "",
    twitch: "",
    instagram: "",
    youtube: ""
  },

  // Zona horaria que se muestra en el calendario
  timezone: "America/Santo_Domingo",
  timezoneLabel: "Hora RD (GMT-4)",


  // Base de la API del server. Vacío = usa los datos de este archivo.
  // Ej: "https://api.ghostdev.store/arena"
  apiBase: "/api",

  owners: "GhostDev",
  dev: "GhostDev · ghostdev.store",

  season: { name: "Temporada 01 — Génesis", ends: "2027-02-28T23:59:00-04:00", prizePool: "10.000 COINS" },

  // Mismos modos que ghostdev_pvp (general = puntos totales)
  modes: [
    { id: "general", label: "General" },
    { id: "hopouts", label: "Hopouts 5v5" },
    { id: "duel", label: "Duelo 1v1" },
    { id: "crossfire", label: "Crossfire" },
    { id: "facecheck", label: "Facecheck" }
  ],

  // Mismos rangos que ghostdev_pvp (shared/ranks.lua) — min = puntos
  tiers: {
    bronze:   { label: "Bronce",   color: "#b0703c" },
    silver:   { label: "Plata",    color: "#cdd0d6" },
    gold:     { label: "Oro",      color: "#c8a02a" },
    platinum: { label: "Platino",  color: "#78d6cd" },
    diamond:  { label: "Diamante", color: "#96b6ff" },
    elite:    { label: "Élite",    color: "#e0433a" }
  },
  ranks: [
    { name: "Bronce 3", tier: "bronze", min: 0 },     { name: "Bronce 2", tier: "bronze", min: 100 },   { name: "Bronce 1", tier: "bronze", min: 200 },
    { name: "Plata 3", tier: "silver", min: 320 },    { name: "Plata 2", tier: "silver", min: 440 },    { name: "Plata 1", tier: "silver", min: 560 },
    { name: "Oro 3", tier: "gold", min: 700 },        { name: "Oro 2", tier: "gold", min: 850 },        { name: "Oro 1", tier: "gold", min: 1000 },
    { name: "Platino 3", tier: "platinum", min: 1180 }, { name: "Platino 2", tier: "platinum", min: 1360 }, { name: "Platino 1", tier: "platinum", min: 1540 },
    { name: "Diamante", tier: "diamond", min: 1750 }, { name: "Élite", tier: "elite", min: 2100 }
  ],

  // Ranking: lo manda el server (ghostdev_arenaweb) a /api/site.json. Aquí vacío a propósito.
  leaderboard: {},

  live: { matches: 0, players: 0 },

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
    // Paquetes de tokens (los reales vienen del Worker en /api/site.json)
    currency: "tokens",
    packs: [
      { id: "t500", tokens: 500, price: "5 USD" },
      { id: "t1100", tokens: 1100, price: "10 USD", bonus: "+10%" },
      { id: "t2400", tokens: 2400, price: "20 USD", bonus: "+20%" },
      { id: "t6500", tokens: 6500, price: "50 USD", bonus: "+30%", best: true }
    ],
    // Cómo se paga (se muestra al crear el pedido)
    payHow: "Abre un ticket en Discord con tu número de pedido y paga como siempre. Cuando el staff lo apruebe, los tokens te llegan solos al entrar al server.",
    // Sobres de VIP/clanes (se compran con el bot de Discord). tier = color del sobre
    products: [
      { id: "vip", name: "VIP", sub: "Acceso exclusivo", price: "15 USD / mes", desc: "Cola prioritaria, tag dorado y skins de arma VIP.", tier: "gold" },
      { id: "vip-plus", name: "Espectro VIP", short: "ESPECTRO", sub: "VIP+", price: "40 USD / mes", desc: "Todo VIP + ropa exclusiva, banner animado y x1.25 coins por partida.", tier: "diamond", tag: "Top" },
      { id: "clan", name: "Clan VIP", short: "CLANES", sub: "Acceso exclusivo", price: "30 USD / mes", desc: "Tag de clan con color, banner del clan y lobby privado para scrims.", tier: "platinum" }
    ]
  },

  community: {
    news: [
      { v: "1.0.0", date: "2026-12-11", title: "Abre GHOST ARENA", body: "Lobby nuevo, rangos por puntos, Hopouts 5v5, Duelo 1v1, Crossfire y Facecheck. Primera temporada en marcha." },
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
