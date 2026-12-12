/* GHOST ARENA — render del sitio (sin build, sin dependencias) */
(() => {
  const A = window.ARENA;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const nf = (n, d = 0) => Number(n).toLocaleString("es-DO", { minimumFractionDigits: d, maximumFractionDigits: d });
  const flag = (cc) => cc ? cc.toUpperCase().replace(/./g, (c) => String.fromCodePoint(127397 + c.charCodeAt(0))) : "";
  const rankFor = (mmr) => [...A.ranks].reverse().find((r) => mmr >= r.min) || A.ranks[0];
  const rankBadge = (r, big) => `<span class="rank${big ? " big" : ""}" style="--c:${r.color}"><i></i>${esc(r.label)}</span>`;
  const demo = () => (A.demo ? `<span class="demo-tag">DEMO</span>` : "");
  if (A.logo) document.documentElement.style.setProperty("--logo", `url("${A.logo}")`);
  const joinUrl = () => A.cfxJoin || `fivem://connect/${A.connect}`;

  function avatar(name, lg) {
    let h = 0; for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    const shades = ["#f4f2ec", "#c8a02a", "#d9d5ca", "#a8a397", "#e2bd4a"];
    const init = name.replace(/[^\p{L}\p{N}]/gu, "").slice(0, 2).toUpperCase();
    return `<span class="ava${lg ? " lg" : ""}" style="background:${shades[h % shades.length]}">${esc(init)}</span>`;
  }

  const ICONS = {
    discord: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M20.3 4.4A19.8 19.8 0 0 0 15.4 3l-.6 1.3a18.3 18.3 0 0 0-5.6 0L8.6 3a19.7 19.7 0 0 0-4.9 1.5C.6 9.1-.3 13.6.1 18a19.9 19.9 0 0 0 6 3l1.3-2a13 13 0 0 1-2-1l.5-.4a14.2 14.2 0 0 0 12.2 0l.5.4-2 1 1.3 2a19.8 19.8 0 0 0 6-3c.5-5.1-.9-9.6-3.6-13.6ZM8 15.3c-1.2 0-2.2-1.1-2.2-2.4S6.8 10.5 8 10.5s2.2 1.1 2.2 2.4-1 2.4-2.2 2.4Zm8 0c-1.2 0-2.2-1.1-2.2-2.4s1-2.4 2.2-2.4 2.2 1.1 2.2 2.4-1 2.4-2.2 2.4Z"/></svg>',
    tiktok: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M16.6 2h-3.3v13.4a2.9 2.9 0 1 1-2-2.8V9.2a6.3 6.3 0 1 0 5.3 6.2V8.7a7.9 7.9 0 0 0 4.4 1.4V6.8a4.5 4.5 0 0 1-4.4-4.8Z"/></svg>',
    x: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M17.8 3h3.1l-6.8 7.8L22 21h-6.2l-4.9-6.4L5.3 21H2.2l7.3-8.3L2 3h6.4l4.4 5.8L17.8 3Zm-1.1 16.2h1.7L7.4 4.7H5.6l11.1 14.5Z"/></svg>',
    twitch: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M4 2 2.5 6v14h5v3h3l3-3h4l5-5V2H4Zm16 12-3 3h-4.5l-3 3v-3H5.5V4H20v10Zm-3.5-6.5h-2v6h2v-6Zm-5 0h-2v6h2v-6Z"/></svg>',
    instagram: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor"/></svg>',
    youtube: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M23 7.2a3 3 0 0 0-2.1-2.1C19 4.6 12 4.6 12 4.6s-7 0-8.9.5A3 3 0 0 0 1 7.2 31 31 0 0 0 .5 12a31 31 0 0 0 .5 4.8 3 3 0 0 0 2.1 2.1c1.9.5 8.9.5 8.9.5s7 0 8.9-.5a3 3 0 0 0 2.1-2.1 31 31 0 0 0 .5-4.8 31 31 0 0 0-.5-4.8ZM9.7 15V9l5.8 3-5.8 3Z"/></svg>'
  };
  const socials = () => `<div class="socials">${Object.entries(A.socials).filter(([, u]) => u)
    .map(([k, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener" aria-label="${k}">${ICONS[k]}</a>`).join("")}</div>`;

  /* ---------- header ---------- */
  const NAV = [["Competir", "/rankings"], ["Eventos", "/eventos"], ["Comunidad", "/comunidad"], ["Jugar", "/como-jugar"], ["Tienda", "/tienda"], ["Perfil", "/perfil"]];
  const hdr = $("#site-header");
  if (hdr) {
    hdr.outerHTML = `<a class="skip" href="#main">Saltar al contenido</a>
    <header class="hdr"><div class="wrap">
      <a class="logo" href="/" aria-label="${esc(A.brand)} inicio"><img src="${esc(A.logo)}" data-logo alt="">GHOST <b>ARENA</b></a>
      <nav class="nav" id="nav">${NAV.map(([l, h]) => `<a href="${h}"${location.pathname.replace(/\.html$/, "").replace(/\/$/, "") === h ? ' aria-current="page"' : ""}>${l}</a>`).join("")}</nav>
      <a class="status" href="/estado" id="srv-status" title="Estado del servidor"><i></i><span>consultando…</span></a>
      <a class="acct" id="acct" href="/auth/discord/login?next=${encodeURIComponent(location.pathname)}">${ICONS.discord}<span>Entrar</span></a>
      <a class="btn btn-gold btn-sm" href="${esc(joinUrl())}">Jugar</a>
      <button class="burger" aria-label="Menú" aria-controls="nav" aria-expanded="false"><span></span><span></span><span></span></button>
    </div></header>`;
    const b = $(".burger");
    b.addEventListener("click", () => { const o = $("#nav").classList.toggle("open"); b.setAttribute("aria-expanded", o); });
  }

  /* ---------- connect + footer ---------- */
  const ftr = $("#site-footer");
  if (ftr) {
    const cols = {
      Competir: [["Rankings", "/rankings"], ["Rangos", "/rankings#rangos"], ["Temporada", "/rankings#temporada"], ["Eventos", "/eventos"]],
      Comunidad: [["Clanes", "/comunidad#clanes"], ["Novedades", "/comunidad#novedades"], ["Discord", A.discord]],
      Servidor: [["Cómo jugar", "/como-jugar"], ["Reglas", "/reglas"], ["Estado", "/estado"], ["Tienda", "/tienda"]],
      GhostDev: [["ghostdev.store", "https://ghostdev.store"], ["Soporte", A.discord]]
    };
    ftr.outerHTML = `<section class="connect"><div class="wrap">
        <div><div class="sec-num">Conéctate</div><h2 class="display">Entra a la arena</h2>
          <div class="cmd"><code id="cmd">connect ${esc(A.connect)}</code><button data-copy="connect ${esc(A.connect)}">Copiar</button></div>
          <p class="note">Primero entra al Discord: el server usa lista de acceso. En PC abre FiveM, pulsa F8 y pega el comando.</p>
          <p class="dc-line" data-dc-line hidden></p></div>
        <div class="hero-cta"><a class="btn btn-gold" href="${esc(joinUrl())}">Jugar ahora</a><a class="btn btn-ghost" href="${esc(A.discord)}" target="_blank" rel="noopener">Discord</a></div>
      </div></section>
      <footer class="ftr"><div class="wrap">
        <div class="ftr-top">
          <div class="brand"><a class="logo" href="/"><img src="${esc(A.logo)}" data-logo alt="">GHOST <b>ARENA</b></a><p>PvP competitivo en FiveM. Temporadas, rangos por MMR, torneos semanales y premios en coins.</p>${socials()}</div>
          ${Object.entries(cols).map(([t, ls]) => `<div><h5>${t}</h5><ul>${ls.map(([l, h]) => `<li><a href="${esc(h)}"${/^https?:/.test(h) ? ' target="_blank" rel="noopener"' : ""}>${l}</a></li>`).join("")}</ul></div>`).join("")}
        </div>
        <div class="big-word">Ghost Arena</div>
        <div class="ftr-bot"><span>© ${new Date().getFullYear()} GHOST ARENA · Hecho por ${esc(A.dev)}</span><span>Servidor de comunidad. No afiliado a Rockstar Games ni Take-Two Interactive.</span></div>
      </div></footer><div class="toast" id="toast"></div>`;
  }

  /* ---------- modules ---------- */
  const mods = {
    leaderboard(el) {
      const render = (mode) => {
        const list = (A.leaderboard[mode] || []).slice().sort((a, b) => b.mmr - a.mmr);
        const label = A.modes.find((m) => m.id === mode)?.label || mode;
        const c = list[0];
        $(".lb", el).innerHTML = c ? `
          <div class="card champ">
            <div><div class="mode">${esc(label)} · #1 de la temporada${demo()}</div>
              <div class="who">${avatar(c.name, true)}<div><div class="name display">${esc(c.name)}</div><div class="clan">${c.clan ? "[" + esc(c.clan) + "] " : ""}${flag(c.country)}</div></div></div>
              ${rankBadge(rankFor(c.mmr), true)}</div>
            <div><div class="stats"><div><strong>${nf(c.mmr)}</strong>MMR</div><div><strong>${nf(c.kd, 2)}</strong>K/D</div><div><strong>${c.wr}%</strong>Victorias</div><div><strong>${nf(c.matches)}</strong>Partidas</div></div>
              <p class="prize">Si la temporada terminara hoy se lleva <b>${esc(A.season.prizePool)}</b>.</p></div>
          </div>
          <div class="card rows">${list.slice(0, 8).map((p, i) => `
            <div class="row"><span class="pos">${String(i + 1).padStart(2, "0")}</span>${avatar(p.name)}
              <span class="n">${esc(p.name)}${p.clan ? `<small>[${esc(p.clan)}]</small>` : ""}</span>
              <span class="flag">${flag(p.country)}</span><span class="mmr">${nf(p.mmr)}</span></div>`).join("")}
            <div style="padding:16px 14px 10px"><a class="link-arrow" href="/rankings?modo=${encodeURIComponent(mode)}">Ranking completo ${esc(label)}</a></div>
          </div>` : `<div class="card" style="padding:40px">Sin datos aún.</div>`;
      };
      $(".tabs", el).innerHTML = A.modes.map((m, i) => `<button class="tab" role="tab" aria-selected="${i === 0}" data-mode="${m.id}">${esc(m.label)}</button>`).join("");
      $(".tabs", el).addEventListener("click", (e) => {
        const t = e.target.closest(".tab"); if (!t) return;
        $$(".tab", el).forEach((x) => x.setAttribute("aria-selected", x === t)); render(t.dataset.mode);
      });
      render(A.modes[0].id);
      $(".live", el).innerHTML = `
        <div class="card"><span class="k">Partidas en curso</span><span class="v" data-live="matches">${A.live.matches}</span></div>
        <div class="card"><span class="k">Jugadores online</span><span class="v" data-live="players">—</span></div>
        <div class="card"><span class="k">Clan de la semana</span><span class="v gold">${esc(A.live.clanOfWeek)}</span></div>`;
    },

    events(el) {
      const f = A.events.featured;
      const today = (new Date().getDay() + 6) % 7; // lunes = 0
      el.innerHTML = `
        <a class="card ev-main" href="${esc(f.href)}">
          <div><span class="eyebrow">Torneo destacado</span><h3 class="display">${esc(f.title)}</h3><p class="mute">${esc(f.subtitle)}</p></div>
          <div><div class="ev-facts"><div>Inscritos<b>${f.registered}/${f.slots}</b></div><div>Fecha<b>${esc(f.date)}</b></div><div>Premio<b>${esc(f.prize)}</b></div></div>
            <div class="ev-bar"><i style="width:${Math.round((f.registered / f.slots) * 100)}%"></i></div></div>
        </a>
        <div class="card cal"><div class="cal-head">Esta semana · ${esc(A.timezoneLabel)}</div>
          ${A.events.week.map((d, i) => `<div class="cal-row${i === today ? " today" : ""}"><span class="d">${d.day}</span><span>${esc(d.title)}</span><span class="t">${d.time}</span></div>`).join("")}
        </div>`;
    },

    store(el) {
      el.innerHTML = A.store.products.map((p) => `
        <article class="card prod"><span class="tag">${esc(p.tag)}</span>
          <div class="env"><img src="${esc(A.logo)}" data-logo alt=""></div>
          <h3>${esc(p.name)}</h3><div class="price">${esc(p.price)}</div><p>${esc(p.desc)}</p>
          <a class="btn btn-ghost btn-sm" href="${esc(A.store.buyUrl || A.discord)}" target="_blank" rel="noopener">Comprar con el bot</a>
        </article>`).join("") + (A.store.botCommand ? `<p class="bot-note">En Discord usa <code>${esc(A.store.botCommand)}</code>${A.store.botChannel ? ` en <b>${esc(A.store.botChannel)}</b>` : ""}, paga y el staff aprueba. Las coins llegan a tu cuenta vinculada con Discord.</p>` : "");
    },

    community(el) {
      const c = A.community.clan;
      el.innerHTML = `
        <div class="card clan" id="clanes"><span class="eyebrow">Clan de la semana${demo()}</span>
          <div style="display:flex;align-items:flex-end;flex-wrap:wrap;gap:6px 18px;margin:18px 0 8px"><span class="tagbig">${esc(c.tag)}</span><span class="display" style="font-size:28px">${esc(c.name)}</span></div>
          <div class="stats" style="grid-template-columns:repeat(3,1fr)"><div><strong>${nf(c.rp)}</strong>Clan RP</div><div><strong>${c.wr}%</strong>Victorias</div><div><strong>${esc(c.members)}</strong>Miembros</div></div>
          <div class="members">${c.featured.map((m) => `<div class="card">${avatar(m.name)}<b>${esc(m.name)}</b>${rankBadge(A.ranks.find((r) => r.id === m.rank) || A.ranks[0])}</div>`).join("")}</div>
        </div>
        <div class="card news" id="novedades">${A.community.news.map((n) => `
          <a href="/comunidad#v${esc(n.v)}"><div class="meta"><b>v${esc(n.v)}</b><span>${new Date(n.date + "T12:00").toLocaleDateString("es-DO", { day: "2-digit", month: "2-digit", year: "numeric" })}</span></div>
          <h4>${esc(n.title)}</h4><p>${esc(n.body)}</p></a>`).join("")}</div>`;
    },

    "rankings-table"(el) {
      const tabs = $(".tabs", el), body = $("tbody", el);
      const start = new URLSearchParams(location.search).get("modo") || A.modes[0].id;
      tabs.innerHTML = A.modes.map((m) => `<button class="tab" role="tab" aria-selected="${m.id === start}" data-mode="${m.id}">${esc(m.label)}</button>`).join("");
      const render = (mode) => {
        const list = (A.leaderboard[mode] || []).slice().sort((a, b) => b.mmr - a.mmr);
        body.innerHTML = list.map((p, i) => `<tr><td class="pos">${String(i + 1).padStart(2, "0")}</td>
          <td><div style="display:flex;align-items:center;gap:12px">${avatar(p.name)}<div><b>${esc(p.name)}</b><div class="mono mute" style="font-size:11px">${p.clan ? "[" + esc(p.clan) + "]" : ""} ${flag(p.country)}</div></div></div></td>
          <td class="hide-sm">${rankBadge(rankFor(p.mmr))}</td><td class="num">${nf(p.mmr)}</td><td class="num hide-sm">${nf(p.kd, 2)}</td><td class="num hide-sm">${p.wr}%</td><td class="num hide-sm">${nf(p.matches)}</td></tr>`).join("")
          || `<tr><td colspan="7" class="mute">Sin datos aún.</td></tr>`;
      };
      tabs.addEventListener("click", (e) => { const t = e.target.closest(".tab"); if (!t) return; $$(".tab", el).forEach((x) => x.setAttribute("aria-selected", x === t)); render(t.dataset.mode); history.replaceState(null, "", "?modo=" + t.dataset.mode); });
      render(start);
    },

    ranks(el) {
      el.innerHTML = A.ranks.map((r) => `<div class="card">${rankBadge(r, true)}<span class="mmr">${nf(r.min)}+ MMR</span></div>`).join("");
    },

    countdown(el) {
      const end = new Date(A.season.ends).getTime();
      el.insertAdjacentHTML("beforebegin", `<p class="mute">${esc(A.season.name)} · Premio total <b class="gold">${esc(A.season.prizePool)}</b></p>`);
      const tick = () => {
        let s = Math.max(0, Math.floor((end - Date.now()) / 1000));
        const d = Math.floor(s / 86400); s %= 86400; const h = Math.floor(s / 3600); s %= 3600; const m = Math.floor(s / 60); s %= 60;
        el.innerHTML = [[d, "días"], [h, "horas"], [m, "min"], [s, "seg"]].map(([v, l]) => `<div><b>${String(v).padStart(2, "0")}</b>${l}</div>`).join("");
      };
      tick(); setInterval(tick, 1000);
    },

    rules(el) {
      el.innerHTML = A.rules.map(([t, d], i) => `<div class="card rule"><span class="n">${String(i + 1).padStart(2, "0")}</span><div><h3>${esc(t)}</h3><p>${esc(d)}</p></div></div>`).join("");
    },

    news(el) {
      el.innerHTML = A.community.news.map((n) => `<article class="card" id="v${esc(n.v)}" style="padding:30px;margin-bottom:20px">
        <div class="mono mute" style="font-size:12px;letter-spacing:.12em">v${esc(n.v)} · ${esc(n.date)}</div>
        <h3 class="display" style="font-size:32px;margin:10px 0">${esc(n.title)}</h3><p class="mute">${esc(n.body)}</p></article>`).join("");
    },

    discord(el) {
      el.innerHTML = `<div class="card dc">
        <div class="dc-id"><span class="dc-icon" data-dc="icon">${ICONS.discord}</span>
          <div><span class="eyebrow">Discord oficial</span><div class="display dc-name" data-dc="name">GHOST ARENA</div></div></div>
        <div class="dc-stats"><div><strong data-dc="members">—</strong>Miembros</div><div><strong data-dc="online"><i></i>—</strong>En línea</div></div>
        <div class="hero-cta" style="margin:0"><a class="btn btn-gold" data-dc="invite" href="${esc(A.discord)}" target="_blank" rel="noopener">Unirme al Discord</a></div>
      </div>`;
    },

    async profile(el) {
      const err = new URLSearchParams(location.search).get("error");
      const ERR = { cancelado: "Cancelaste el inicio de sesión.", estado_invalido: "La sesión caducó, vuelve a intentarlo.", token: "Discord no aceptó el login. Revisa el Client Secret y la Redirect URI.", usuario: "No se pudo leer tu usuario de Discord.", discord: "Discord no respondió, intenta de nuevo.", no_configurado: "El login con Discord aún no está configurado en el servidor (revisa /api/auth-check)." };
      const me = await getMe();
      if (!me) {
        el.innerHTML = `<div class="card prof-empty">${err ? `<p class="alert">${esc(ERR[err] || "Error al iniciar sesión.")}</p>` : ""}
          <span class="dc-icon big">${ICONS.discord}</span>
          <h2 class="display">Entra con Discord</h2>
          <p class="mute">Tu cuenta de Discord es tu cuenta de la arena: perfil, compras con el bot y acceso al server.</p>
          <a class="btn btn-gold" href="/auth/discord/login?next=/perfil">${ICONS.discord} Entrar con Discord</a></div>`;
        return;
      }
      const m = me.member;
      el.innerHTML = `<div class="card prof">
          <img class="prof-ava" src="${esc(me.avatar)}" alt="" width="112" height="112">
          <div class="prof-main"><span class="eyebrow">Tu perfil</span>
            <h2 class="display">${esc(me.name)}</h2><div class="mono mute">@${esc(me.username)}</div>
            <div class="cmd" style="max-width:420px"><code class="noprompt">ID ${esc(me.id)}</code><button data-copy="${esc(me.id)}">Copiar ID</button></div>
          </div>
          <a class="btn btn-ghost btn-sm" href="/auth/logout">Cerrar sesión</a>
        </div>
        <div class="prof-grid">
          <div class="card prof-box">${m ? `<span class="ok-dot"></span><h3>Estás en el Discord</h3><p class="mute">${m.nick ? `Apodo: <b>${esc(m.nick)}</b> · ` : ""}${m.roles} rol${m.roles === 1 ? "" : "es"}${m.joined ? ` · desde ${new Date(m.joined).toLocaleDateString("es-DO")}` : ""}</p>`
            : `<span class="ok-dot off"></span><h3>No estás en el Discord</h3><p class="mute">Únete para entrar a la lista de acceso del server.</p><a class="btn btn-gold btn-sm" href="${esc(A.discord)}" target="_blank" rel="noopener">Unirme</a>`}</div>
          <div class="card prof-box"><h3>Coins y tienda</h3><p class="mute">Compra con el bot en Discord${A.store.botCommand ? ` (<code>${esc(A.store.botCommand)}</code>)` : ""}. Todo se asocia a esta cuenta.</p><a class="btn btn-ghost btn-sm" href="/tienda">Ir a la tienda</a></div>
          <div class="card prof-box"><h3>Estadísticas</h3><p class="mute">Tu MMR, rango y partidas aparecerán aquí cuando ghostdev_pvp conecte con la web.</p></div>
        </div>`;
    },

    "status-big"(el) {
      el.innerHTML = `<div class="card"><span class="mono mute">ESTADO</span><div class="v" data-live="state">—</div></div>
        <div class="card"><span class="mono mute">JUGADORES</span><div class="v" data-live="players">—</div></div>
        <div class="card"><span class="mono mute">PARTIDAS EN CURSO</span><div class="v" data-live="matches">${A.live.matches}</div></div>`;
    }
  };
  /* ---------- Discord: sesión y stats ---------- */
  let mePromise;
  function getMe() {
    mePromise ||= fetch("/api/me", { cache: "no-store", credentials: "same-origin" })
      .then((r) => (r.ok ? r.json() : { user: null })).then((d) => d.user).catch(() => null);
    return mePromise;
  }
  async function account() {
    const a = $("#acct"); if (!a) return;
    const me = await getMe(); if (!me) return;
    a.href = "/perfil"; a.classList.add("in");
    a.innerHTML = `<img src="${esc(me.avatar)}" alt="" width="26" height="26"><span>${esc(me.name)}</span>`;
  }
  async function discordStats() {
    const want = $$("[data-dc],[data-dc-line]");
    if (!want.length) return;
    try {
      const r = await fetch("/api/discord"); if (!r.ok) throw 0;
      const g = await r.json(); if (g.error) throw 0;
      $$('[data-dc="name"]').forEach((x) => g.name && (x.textContent = g.name));
      $$('[data-dc="members"]').forEach((x) => (x.textContent = g.members != null ? nf(g.members) : "—"));
      $$('[data-dc="online"]').forEach((x) => (x.innerHTML = `<i></i>${g.online != null ? nf(g.online) : "—"}`));
      $$('[data-dc="icon"]').forEach((x) => g.icon && (x.innerHTML = `<img src="${esc(g.icon)}" alt="">`));
      $$('[data-dc="invite"]').forEach((x) => g.invite && (x.href = g.invite));
      $$("[data-dc-line]").forEach((x) => { if (g.members != null) { x.hidden = false; x.innerHTML = `${ICONS.discord}<b>${nf(g.members)}</b> miembros · <b class="on">${nf(g.online ?? 0)}</b> en línea en el Discord`; } });
    } catch { /* sin stats: se queda el botón de invitación */ }
  }


  /* ---------- cintas 3D: movimiento continuo + scroll + ratón ---------- */
  function tapes() {
    const zone = $(".tapes"); if (!zone) return;
    const tracks = $$(".marquee", zone).map((m) => {
      const unit = m.innerHTML;
      m.innerHTML = unit;
      while (m.scrollWidth < innerWidth * 1.6) m.innerHTML += unit;
      m.innerHTML += m.innerHTML; // dos mitades iguales → bucle sin saltos
      return { m, x: 0, half: m.scrollWidth / 2, dir: Number(m.dataset.dir) || -1, speed: Number(m.dataset.speed) || 1 };
    });
    let vel = 0, lastY = scrollY, visible = true, last = performance.now(), mx = 0, my = 0, rx = 0, ry = 0;
    new IntersectionObserver(([e]) => (visible = e.isIntersecting)).observe(zone);
    addEventListener("resize", () => tracks.forEach((t) => (t.half = t.m.scrollWidth / 2)));
    zone.addEventListener("pointermove", (e) => {
      const r = zone.getBoundingClientRect();
      mx = (e.clientX - r.left) / r.width - 0.5; my = (e.clientY - r.top) / r.height - 0.5;
    });
    zone.addEventListener("pointerleave", () => (mx = my = 0));
    const frame = (now) => {
      const dt = Math.min(64, now - last) / 16.67; last = now;
      const dy = scrollY - lastY; lastY = scrollY;
      vel = vel * 0.92 + dy * 0.35;                       // inercia del scroll
      if (visible) {
        const boost = Math.max(-14, Math.min(14, vel));
        for (const t of tracks) {
          t.x += (t.dir * 1.1 * t.speed + t.dir * Math.abs(boost) * 0.8 * Math.sign(boost || 1)) * dt;
          if (t.x <= -t.half) t.x += t.half; else if (t.x > 0) t.x -= t.half;
          t.m.style.transform = `translate3d(${t.x.toFixed(2)}px,0,0)`;
        }
        rx += (my * -14 - rx) * 0.08; ry += (mx * 10 - ry) * 0.08;   // inclinación con el ratón
        zone.style.setProperty("--rx", rx.toFixed(2) + "deg");
        zone.style.setProperty("--ry", ry.toFixed(2) + "deg");
        zone.style.setProperty("--k", (boost * 0.18).toFixed(2) + "deg"); // se tuercen al hacer scroll
      }
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }

  async function boot() {
    // Si apiBase está configurado, el server devuelve un JSON con las mismas
    // claves que config.js (leaderboard, live, events, community...) y se mezcla aquí.
    if (A.apiBase) {
      try {
        const r = await fetch(A.apiBase.replace(/\/$/, "") + "/site.json", { cache: "no-store" });
        if (r.ok) { Object.assign(A, await r.json()); A.demo = false; }
      } catch (e) { console.warn("[ARENA] API no disponible, usando datos locales", e); }
    }
    $$("[data-module]").forEach((el) => mods[el.dataset.module]?.(el));
    $$("img[data-logo]").forEach((i) => (i.src = A.logo));
    account();
    discordStats();
    tapes();
    $$(".rv").forEach((x) => io.observe(x));
    status();
  }

  /* ---------- copy ---------- */
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-copy]"); if (!b) return;
    navigator.clipboard?.writeText(b.dataset.copy).then(() => {
      const t = $("#toast"); if (!t) return; t.textContent = "Comando copiado"; t.classList.add("show"); setTimeout(() => t.classList.remove("show"), 1600);
    });
  });

  /* ---------- live server status (Cloudflare Function /api/status) ---------- */
  async function status() {
    const pill = $("#srv-status");
    try {
      const r = await fetch("/api/status", { cache: "no-store" });
      if (!r.ok) throw 0;
      const s = await r.json();
      if (pill) { pill.className = "status " + (s.online ? "on" : "off"); $("span", pill).textContent = s.online ? `${s.players}/${s.max} en línea` : "offline"; }
      $$('[data-live="players"]').forEach((x) => (x.textContent = s.online ? s.players : "0"));
      $$('[data-live="state"]').forEach((x) => { x.textContent = s.online ? "Online" : "Offline"; x.style.color = s.online ? "var(--ok)" : "var(--red)"; });
      if (s.matches != null) $$('[data-live="matches"]').forEach((x) => (x.textContent = s.matches));
    } catch {
      if (pill) { pill.className = "status"; $("span", pill).textContent = "estado no disponible"; }
      $$('[data-live="state"]').forEach((x) => (x.textContent = "Sin datos"));
    }
  }
  setInterval(status, 30000);

  /* ---------- reveal on scroll ---------- */
  const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && (e.target.classList.add("in"), io.unobserve(e.target))), { threshold: 0.12 });
  boot();
})();
