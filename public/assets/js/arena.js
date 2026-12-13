/* GHOST ARENA — render del sitio (sin build, sin dependencias) */
(() => {
  const A = window.ARENA;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const nf = (n, d = 0) => Number(n).toLocaleString("es-DO", { minimumFractionDigits: d, maximumFractionDigits: d });
  const flag = (cc) => cc ? cc.toUpperCase().replace(/./g, (c) => String.fromCodePoint(127397 + c.charCodeAt(0))) : "";
  const rankFor = (pts) => [...A.ranks].reverse().find((r) => (pts || 0) >= r.min) || A.ranks[0];
  // Emblema 3D: la flor del tier girando con glare. size: sm (filas) · md · lg · xl
  const rankIcon = (tier, size = "sm") => {
    const t = A.tiers[tier] || A.tiers.bronze, img = `/assets/img/ranks/${tier}.webp`;
    return `<span class="rk rk-${size}" style="--c:${t.color};--img:url('${img}')" aria-hidden="true"><span class="rk-spin">
      <img src="${img}" alt="" class="rk-b2"><img src="${img}" alt="" class="rk-b1"><img src="${img}" alt="" class="rk-f"><i class="rk-glare"></i></span></span>`;
  };
  const rankBadge = (r, size = "sm") => `<span class="rank rank-${size}" style="--c:${(A.tiers[r.tier] || {}).color}">${rankIcon(r.tier, size)}<span>${esc(r.name)}${(A.tiers[r.tier] || {}).star ? " ★" : ""}</span></span>`;
  const empty = (title, text) => `<div class="card empty"><img src="${esc(A.logo)}" alt="" class="empty-logo"><h3 class="display">${title}</h3><p class="mute">${text}</p></div>`;
  const top = (mode = "general") => (A.leaderboard[mode] || []).slice().sort((a, b) => b.points - a.points);
  if (A.logo) document.documentElement.style.setProperty("--logo", `url("${A.logo}")`);
  const api = async (path, opts = {}) => {
    const r = await fetch(path, { credentials: "same-origin", cache: "no-store", ...opts, headers: { "content-type": "application/json", ...(opts.headers || {}) } });
    let d = {}; try { d = await r.json(); } catch {}
    return { status: r.status, ...d };
  };
  // Token = la misma flor 3D de los rangos (oro) girando con glare
  const coin = (size = 34, delay = 0) => {
    const img = "/assets/img/ranks/gold.webp", d = `animation-delay:-${delay}s`;
    return `<span class="rk tok" style="--s:${size}px;--c:#c8a02a;--img:url('${img}')" aria-hidden="true"><span class="rk-spin" style="${d}">
      <img src="${img}" alt="" class="rk-b2"><img src="${img}" alt="" class="rk-b1"><img src="${img}" alt="" class="rk-f"><i class="rk-glare" style="${d}"></i></span></span>`;
  };
  // Sobre colgante (blíster) con la marca GHOST ARENA
  const sobre = ({ title, unit = "", sub = "", tier = "gold", badge = "", name, price, action, i = 0, art = "", sideL = "", sideR = "" }) => {
    const img = `/assets/img/ranks/${tier}.webp`, col = (A.tiers[tier] || A.tiers.gold).color;
    return `<article class="hang" style="--c:${col};--d:${i}">
      <div class="sob" tabindex="0">
        <div class="sob-tab"><img src="${esc(A.logo)}" alt=""><b class="display">GHOST</b><span class="sob-hole"></span><small>ACCESO<br>EXCLUSIVO</small></div>
        <div class="sob-body">
          <span class="sob-wm display" aria-hidden="true">GHOST</span>
          <span class="sob-side">${esc(sideR || `GHOST ARENA · T01 · ${String(name).toUpperCase()}`)}</span>
          ${sideL ? `<span class="sob-side sob-side-l">${esc(sideL)}</span>` : ""}
          <div class="sob-art"><i class="sob-rays"></i>
            ${art || `<span class="rk tok" style="--s:96px;--c:${col};--img:url('${img}')" aria-hidden="true"><span class="rk-spin" style="animation-delay:-${i * 0.8}s"><img src="${img}" alt="" class="rk-b2"><img src="${img}" alt="" class="rk-b1"><img src="${img}" alt="" class="rk-f"><i class="rk-glare" style="animation-delay:-${i * 0.8}s"></i></span></span>`}
            ${badge ? `<span class="sob-badge display">${esc(badge)}</span>` : ""}
          </div>
          <div class="sob-title display">${esc(title)}${unit ? `<small>${esc(unit)}</small>` : ""}</div>
          <div class="sob-sub">${esc(sub)}</div>
          <div class="sob-foot"><span>GHOSTDEV</span><span>ARENA.GHOSTDEV.STORE</span><span>T01</span></div>
          <i class="sob-sheen"></i>
        </div>
      </div>
      <div class="sob-info"><b class="display">${esc(name)}</b><span class="mono">${esc(price)}</span>${action}</div>
    </article>`;
  };
  const ago = (t) => { const m = Math.round((Date.now() - t) / 60000); return m < 1 ? "ahora" : m < 60 ? `hace ${m} min` : m < 1440 ? `hace ${Math.round(m / 60)} h` : new Date(t).toLocaleDateString("es-DO"); };
  const STATUS = { pending: ["Pendiente", "st-wait"], approved: ["Aprobado · por entregar", "st-ok"], delivered: ["Entregado", "st-done"], rejected: ["Rechazado", "st-bad"], failed: ["Falló la entrega", "st-bad"], cancelled: ["Cancelado", "st-off"] };
  const statusTag = (st) => `<span class="st ${(STATUS[st] || [])[1] || ""}">${esc((STATUS[st] || [st])[0])}</span>`;
  const ORDER_ERR = { sin_sesion: "Entra con Discord para comprar.", demasiados_pendientes: "Ya tienes 3 pedidos pendientes. Espera a que el staff los revise.", paquete_invalido: "Ese paquete no existe.", sin_base_de_datos: "La tienda no está disponible ahora mismo." };
  const joinUrl = () => A.cfxJoin || (A.connect ? `fivem://connect/${A.connect}` : "/como-jugar");

  function avatar(name, lg, url) {
    if (url) return `<span class="ava ava-img${lg ? " lg" : ""}"><img src="${esc(url)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.parentNode.classList.add('ava-err');this.remove()"><b>${esc(String(name).replace(/[^\p{L}\p{N}]/gu, "").slice(0, 2).toUpperCase())}</b></span>`;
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
      Comunidad: [["Destacados", "/comunidad#destacados"], ["Novedades", "/comunidad#novedades"], ["Discord", A.discord]],
      Servidor: [["Cómo jugar", "/como-jugar"], ["Reglas", "/reglas"], ["Estado", "/estado"], ["Tienda", "/tienda"]],
      GhostDev: [["ghostdev.store", "https://ghostdev.store"], ["Soporte", A.discord]]
    };
    ftr.outerHTML = `<section class="connect"><div class="wrap">
        <div><div class="sec-num">Conéctate</div><h2 class="display">Entra a la arena</h2>
          ${A.connect ? `<div class="cmd"><code id="cmd">connect ${esc(A.connect)}</code><button data-copy="connect ${esc(A.connect)}">Copiar</button></div>` : `<p class="note" style="margin-top:18px">La dirección del server se da en el Discord.</p>`}
          <p class="note">Primero entra al Discord: el server usa lista de acceso. En PC abre FiveM, pulsa F8 y pega el comando.</p>
          <p class="dc-line" data-dc-line hidden></p></div>
        <div class="hero-cta"><a class="btn btn-gold" href="${esc(joinUrl())}">Jugar ahora</a><a class="btn btn-ghost" href="${esc(A.discord)}" target="_blank" rel="noopener">Discord</a></div>
      </div></section>
      <footer class="ftr"><div class="wrap">
        <div class="ftr-top">
          <div class="brand"><a class="logo" href="/"><img src="${esc(A.logo)}" data-logo alt="">GHOST <b>ARENA</b></a><p>PvP competitivo en FiveM. Temporadas, rangos por puntos, torneos semanales y premios en coins.</p>${socials()}</div>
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
        const list = (A.leaderboard[mode] || []).slice().sort((a, b) => b.points - a.points);
        const label = A.modes.find((m) => m.id === mode)?.label || mode;
        const c = list[0];
        $(".lb", el).innerHTML = c ? `
          <div class="card champ">
            <div><div class="mode">${esc(label)} · #1 de la temporada</div>
              <div class="who">${avatar(c.name, true, c.avatar)}<div><div class="name display">${esc(c.name)}</div><div class="clan">${c.clan ? "[" + esc(c.clan) + "] " : ""}${flag(c.country)}</div></div></div>
              ${rankBadge(rankFor(c.points), "lg")}</div>
            <div><div class="stats"><div><strong>${nf(c.points)}</strong>Puntos</div><div><strong>${nf(c.kd, 2)}</strong>K/D</div><div><strong>${c.wr}%</strong>Victorias</div><div><strong>${nf(c.matches)}</strong>Partidas</div></div>
              <p class="prize">Si la temporada terminara hoy se lleva <b>${esc(A.season.prizePool)}</b>.</p></div>
          </div>
          <div class="card rows">${list.slice(0, 8).map((p, i) => `
            <div class="row"><span class="pos">${String(i + 1).padStart(2, "0")}</span>${avatar(p.name, false, p.avatar)}
              <span class="n">${esc(p.name)}${p.clan ? `<small>[${esc(p.clan)}]</small>` : ""}</span>
              <span class="flag">${flag(p.country)}</span>${rankIcon(rankFor(p.points).tier)}<span class="mmr">${nf(p.points)}</span></div>`).join("")}
            <div style="padding:16px 14px 10px"><a class="link-arrow" href="/rankings?modo=${encodeURIComponent(mode)}">Ranking completo ${esc(label)}</a></div>
          </div>` : empty("Nadie ha jugado aún", `Cuando se jueguen partidas de ${esc(label)} en el server, el top aparece aquí solo.`);
      };
      $(".tabs", el).innerHTML = A.modes.map((m, i) => `<button class="tab" role="tab" aria-selected="${i === 0}" data-mode="${m.id}">${esc(m.label)}</button>`).join("");
      $(".tabs", el).addEventListener("click", (e) => {
        const t = e.target.closest(".tab"); if (!t) return;
        $$(".tab", el).forEach((x) => x.setAttribute("aria-selected", x === t)); render(t.dataset.mode);
      });
      render(A.modes[0].id);
      $(".live", el).innerHTML = `
        <div class="card"><span class="k">Jugando ahora</span><span class="v" data-live="matches">${A.live.matches}</span></div>
        <div class="card"><span class="k">Jugadores online</span><span class="v" data-live="players">—</span></div>
        <div class="card"><span class="k">#1 de la temporada</span><span class="v gold" style="font-size:24px;text-align:right">${esc(top()[0]?.name || "—")}</span></div>`;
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
      el.innerHTML = `<div class="shelf" style="--n:${A.store.products.length}"><div class="shelf-bg" aria-hidden="true"><b>VIP · CLANES</b><i></i></div>${A.store.products.map((p, i) => sobre({
        title: p.short || p.name, sub: p.sub || "", tier: p.tier || "gold", badge: p.tag || "", name: p.name, price: p.price, i,
        action: `<a class="btn btn-ghost btn-sm" href="${esc(A.store.buyUrl || A.discord)}" target="_blank" rel="noopener" title="${esc(p.desc || "")}">Comprar</a>`
      })).join("")}</div>` + (A.store.botCommand ? `<p class="bot-note">En Discord usa <code>${esc(A.store.botCommand)}</code>${A.store.botChannel ? ` en <b>${esc(A.store.botChannel)}</b>` : ""}, paga y el staff lo activa en tu cuenta.</p>` : "");
    },

    community(el) {
      const t3 = top().slice(0, 3);
      el.innerHTML = `
        <div class="card clan" id="destacados"><span class="eyebrow">Top de la temporada</span>
          ${t3.length ? `<div class="podium">${t3.map((p, i) => { const r = rankFor(p.points); return `<div class="pod pod-${i + 1}">
            <span class="pod-n display">${i + 1}</span>${p.avatar ? avatar(p.name, false, p.avatar) : ""}${rankIcon(r.tier, "md")}
            <b>${esc(p.name)}</b><span class="mono" style="color:${A.tiers[r.tier].color};font-size:11px;letter-spacing:.1em;text-transform:uppercase">${esc(r.name)}</span>
            <span class="mute mono" style="font-size:12px">${nf(p.points)} pts · ${p.wr}% V</span></div>`; }).join("")}</div>
            <a class="link-arrow" href="/rankings" style="margin-top:22px">Ranking completo</a>`
          : `<p class="mute" style="margin-top:18px">Todavía no hay partidas registradas. Los mejores jugadores del server aparecen aquí en cuanto empiecen a jugar.</p>`}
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
        const list = (A.leaderboard[mode] || []).slice().sort((a, b) => b.points - a.points);
        body.innerHTML = list.map((p, i) => `<tr><td class="pos">${String(i + 1).padStart(2, "0")}</td>
          <td><div style="display:flex;align-items:center;gap:12px">${avatar(p.name, false, p.avatar)}<div><b>${esc(p.name)}</b><div class="mono mute" style="font-size:11px">${p.clan ? "[" + esc(p.clan) + "]" : ""} ${flag(p.country)}</div></div></div></td>
          <td class="hide-sm">${rankBadge(rankFor(p.points))}</td><td class="num">${nf(p.points)}</td><td class="num hide-sm">${nf(p.kd, 2)}</td><td class="num hide-sm">${p.wr}%</td><td class="num hide-sm">${nf(p.matches)}</td></tr>`).join("")
          || `<tr><td colspan="7" class="mute" style="padding:28px 16px">Aún no hay partidas registradas en este modo. El ranking se llena solo desde el server.</td></tr>`;
      };
      tabs.addEventListener("click", (e) => { const t = e.target.closest(".tab"); if (!t) return; $$(".tab", el).forEach((x) => x.setAttribute("aria-selected", x === t)); render(t.dataset.mode); history.replaceState(null, "", "?modo=" + t.dataset.mode); });
      render(start);
    },

    ranks(el) {
      el.innerHTML = Object.entries(A.tiers).map(([id, t]) => {
        const r = A.ranks.find((x) => x.tier === id);
        return `<div class="card rk-card${t.star ? " star" : ""}" style="--c:${t.color}">
          <span class="rk-n mono">${String(t.n).padStart(2, "0")}</span>${t.star ? `<span class="rk-star">★</span>` : ""}
          ${rankIcon(id, "lg")}<b class="display" style="color:${t.color}">${esc(t.label)}</b>
          <span class="rk-desc">${esc(t.desc || "")}</span><span class="mmr">${r ? nf(r.min) + "+ MMR" : ""}</span></div>`;
      }).join("");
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
        el.innerHTML = `<div class="card prof-empty">${err ? `<p class="alert">${esc(ERR[err] || "Error al iniciar sesión.")}${new URLSearchParams(location.search).get("d") ? `<br><small class="mono">Detalle: ${esc(new URLSearchParams(location.search).get("d"))}</small>` : ""}</p>` : ""}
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
          <div class="card prof-box">${m === null || m === undefined ? `<span class="ok-dot" style="background:var(--gold);box-shadow:0 0 14px var(--gold)"></span><h3>Discord</h3><p class="mute">No se pudo comprobar ahora si estás en el server. Vuelve a cargar en un momento.</p>` : m ? `<span class="ok-dot"></span><h3>Estás en el Discord</h3><p class="mute">${m.nick ? `Apodo: <b>${esc(m.nick)}</b> · ` : ""}${m.roles} rol${m.roles === 1 ? "" : "es"}${m.joined ? ` · desde ${new Date(m.joined).toLocaleDateString("es-DO")}` : ""}</p>`
            : `<span class="ok-dot off"></span><h3>No estás en el Discord</h3><p class="mute">Únete para entrar a la lista de acceso del server.</p><a class="btn btn-gold btn-sm" href="${esc(A.discord)}" target="_blank" rel="noopener">Unirme</a>`}</div>
          <div class="card prof-box"><h3>Tokens</h3><p class="mute">Compra paquetes en la web; el staff aprueba y te llegan al entrar al server.</p><a class="btn btn-ghost btn-sm" href="/tienda">Comprar tokens</a></div>
          <div class="card prof-box" id="prof-rank"><h3>Rango</h3><p class="mute">Cargando…</p></div>
        </div>
        <div id="prof-stats"></div>
        <div id="pedidos"></div>`;
      const d = await api("/api/player/me");
      const s = d.stats, rb = $("#prof-rank", el);
      if (!s) {
        rb.innerHTML = `<h3>Sin partidas aún</h3><p class="mute">Juega una partida en GHOST ARENA con este Discord abierto y tus estadísticas aparecen aquí.</p>`;
      } else {
        const r = rankFor(s.points), next = A.ranks[A.ranks.indexOf(r) + 1];
        const pct = next ? Math.round(((s.points - r.min) / (next.min - r.min)) * 100) : 100;
        rb.innerHTML = `<div class="prof-rk">${rankIcon(r.tier, "md")}<div><h3 style="color:${A.tiers[r.tier].color}">${esc(r.name)}</h3><p class="mute">${nf(s.points)} pts · #${nf(s.position)}</p></div></div>
          <div class="ev-bar" style="width:100%"><i style="width:${pct}%"></i></div><p class="mute" style="font-size:12px">${next ? `${nf(next.min - s.points)} pts para ${esc(next.name)}` : "Rango máximo"}</p>`;
        const modes = A.modes.filter((m) => m.id !== "general" && s.modes?.[m.id]);
        $("#prof-stats", el).innerHTML = `<div class="card prof-stats"><div class="stats" style="grid-template-columns:repeat(6,minmax(0,1fr))">
            <div><strong>${nf(s.points)}</strong>Puntos</div><div><strong>${nf(s.kd, 2)}</strong>K/D</div><div><strong>${s.wr}%</strong>Victorias</div>
            <div><strong>${nf(s.matches)}</strong>Partidas</div><div><strong>${nf(s.kills)}</strong>Kills</div><div><strong>${nf(s.best_streak)}</strong>Mejor racha</div></div>
          ${modes.length ? `<div class="prof-modes">${modes.map((m) => { const x = s.modes[m.id]; return `<div><span class="mono mute">${esc(m.label)}</span><b>${nf(x.points)} pts</b><span class="mute">${x.wins}V · ${x.losses}D · ${nf(x.kills)} kills</span></div>`; }).join("")}</div>` : ""}</div>`;
      }
      const ords = d.orders || [];
      $("#pedidos", el).innerHTML = `<div class="sec-head" style="margin:56px 0 20px"><div><div class="sec-num">Tus pedidos</div><h2 class="display" style="font-size:clamp(32px,4vw,52px)">Tokens</h2></div><a class="link-arrow" href="/tienda">Comprar más</a></div>
        <div class="card" style="overflow:auto"><table class="table"><thead><tr><th>#</th><th>Paquete</th><th>Estado</th><th class="hide-sm">Fecha</th><th></th></tr></thead><tbody>
        ${ords.map((o) => `<tr><td class="num">#${o.id}</td><td><b>${nf(o.tokens)}</b> <span class="mute">· ${esc(o.price)}</span></td><td>${statusTag(o.status)}${o.note ? `<div class="mute" style="font-size:12px">${esc(o.note)}</div>` : ""}</td>
          <td class="mono mute hide-sm" style="font-size:12px">${ago(o.created)}</td><td>${o.status === "pending" ? `<button class="btn btn-ghost btn-sm" data-cancel="${o.id}">Cancelar</button>` : ""}</td></tr>`).join("")
          || `<tr><td colspan="5" class="mute" style="padding:24px 16px">Aún no has comprado tokens.</td></tr>`}
        </tbody></table></div>`;
      el.onclick = async (e) => {
        const b = e.target.closest("[data-cancel]"); if (!b) return;
        b.disabled = true; await api(`/api/orders/${b.dataset.cancel}/cancel`, { method: "POST" }); mods.profile(el);
      };
    },

    packs(el) {
      const P = A.store.packs || [];
      const TIERS = ["silver", "platinum", "diamond", "gold"], RAR = ["Común", "Raro", "Épico", "Legendario"];
      el.innerHTML = `<div class="shelf" style="--n:${P.length}"><div class="shelf-bg" aria-hidden="true"><b>GHOST ARENA</b><i></i></div>${P.map((p, i) => sobre({
        title: "TOKENS", unit: "Moneda virtual", sub: `${nf(p.tokens)} · ${RAR[Math.min(i, 3)]}`, tier: TIERS[Math.min(i, 3)], badge: p.bonus || "",
        name: `${nf(p.tokens)} tokens`, price: p.price, i,
        sideL: "Sube de rango · Desbloquea más", sideR: "Moneda oficial de la arena",
        art: `<span class="coins"><img class="coins-stack" src="/assets/img/coins/stack-${Math.min(i, 3) + 1}.webp" alt="">
          <span class="coin-fly" style="animation-delay:-${i * 0.7}s"><img src="/assets/img/coins/face-${TIERS[Math.min(i, 3)]}.webp" alt=""></span>
          <i class="spark s1"></i><i class="spark s2"></i><i class="spark s3"></i></span>`,
        action: `<button class="btn ${p.best ? "btn-gold" : "btn-ghost"} btn-sm" data-buy="${esc(p.id)}">Comprar</button>`
      })).join("")}</div><div class="pack-msg" id="pack-msg" hidden></div>`;
      el.addEventListener("click", async (e) => {
        const b = e.target.closest("[data-buy]"); if (!b) return;
        const me = await getMe();
        if (!me) { location.href = "/auth/discord/login?next=" + encodeURIComponent(location.pathname); return; }
        b.disabled = true; b.textContent = "Creando…";
        const r = await api("/api/orders", { method: "POST", body: JSON.stringify({ pack: b.dataset.buy }) });
        b.disabled = false; b.textContent = "Comprar";
        const msg = $("#pack-msg", el); msg.hidden = false;
        if (r.ok) {
          msg.className = "pack-msg ok";
          msg.innerHTML = `<b>Pedido #${r.order.id} creado</b> · ${nf(r.order.tokens)} ${esc(A.store.currency)} por ${esc(r.order.price)}.<br>${esc(A.store.payHow)}
            <div class="hero-cta" style="margin-top:14px"><a class="btn btn-gold btn-sm" href="${esc(A.store.buyUrl || A.discord)}" target="_blank" rel="noopener">Abrir ticket en Discord</a><a class="btn btn-ghost btn-sm" href="/perfil#pedidos">Ver mis pedidos</a></div>`;
        } else {
          msg.className = "pack-msg err"; msg.textContent = ORDER_ERR[r.error] || "No se pudo crear el pedido. Intenta de nuevo.";
        }
        msg.scrollIntoView({ behavior: "smooth", block: "nearest" });
      });
    },

    async admin(el) {
      const me = await getMe();
      if (!me) { el.innerHTML = `<div class="card prof-empty"><h2 class="display">Panel del staff</h2><p class="mute">Entra con tu Discord de staff.</p><a class="btn btn-gold" href="/auth/discord/login?next=/admin">${ICONS.discord} Entrar con Discord</a></div>`; return; }
      const who = await api("/api/admin/me");
      if (!who.admin) {
        el.innerHTML = `<div class="card prof-empty"><h2 class="display">Sin acceso</h2><p class="mute">Tu cuenta no está en la lista del staff. Para darte acceso, pon tu ID en la variable <code>ADMIN_DISCORD_IDS</code> del Worker en Cloudflare.</p>
          <div class="cmd"><code class="noprompt">${esc(who.id || me.id)}</code><button data-copy="${esc(who.id || me.id)}">Copiar ID</button></div></div>`;
        return;
      }
      let st = "pending";
      el.innerHTML = `<div id="adm-dc"></div><div id="adm-orders"></div>`;
      const box = $("#adm-orders", el), dc = $("#adm-dc", el);
      const DCERR = { falta_bot_token: "Falta el secreto DISCORD_BOT_TOKEN en Cloudflare.", falta_canal: "Falta DISCORD_STORE_CHANNEL." };
      const loadDc = async (msg) => {
        const d = await api("/api/admin/discord");
        dc.innerHTML = `<div class="card adm-dc"><div class="adm-dc-l"><img src="/assets/img/discord-logo.gif" alt="" width="64" height="64">
            <div><h3 class="display">Tienda en Discord</h3>
            <p class="mute">${d.message ? `Publicado en el canal <code>${esc(d.channel)}</code> · actualizado ${ago(d.updated)}` : `Canal <code>${esc(d.channel || "—")}</code> · aún no publicado`}</p>
            ${!d.bot ? `<p class="mute" style="margin-top:6px">Para publicar: 1) en Discord Developer Portal → tu app → <b>Bot</b> → Reset Token y guárdalo en Cloudflare como secreto <code>DISCORD_BOT_TOKEN</code>. 2) <a class="gold" href="${esc(d.invite || "#")}" target="_blank" rel="noopener">Invita el bot a tu server</a>.</p>` : ""}
            ${msg ? `<p class="${msg.ok ? "gold" : "alert"}" style="margin-top:8px">${esc(msg.text)}</p>` : ""}</div></div>
          <button class="btn btn-gold" data-dc-pub ${d.bot ? "" : "disabled"}>${d.message ? "Actualizar embed" : "Publicar en Discord"}</button></div>`;
      };
      dc.addEventListener("click", async (e) => {
        const b = e.target.closest("[data-dc-pub]"); if (!b) return;
        b.disabled = true; b.textContent = "Publicando…";
        const r = await api("/api/admin/discord/store", { method: "POST" });
        loadDc(r.ok ? { ok: true, text: `Embed ${r.action} en Discord.` } : { ok: false, text: DCERR[r.error] || r.error || "No se pudo publicar." });
      });
      loadDc();
      const TABS = [["pending", "Pendientes"], ["approved", "Por entregar"], ["failed", "Fallidos"], ["delivered", "Entregados"], ["rejected", "Rechazados"], ["all", "Todos"]];
      const load = async () => {
        const d = await api("/api/admin/orders?status=" + st);
        const c = d.counts || {};
        box.innerHTML = `<div class="tabs" role="tablist">${TABS.map(([k, l]) => `<button class="tab" aria-selected="${k === st}" data-st="${k}">${l}${c[k] ? ` · ${c[k]}` : ""}</button>`).join("")}</div>
          <div class="card" style="overflow:auto"><table class="table adm"><thead><tr><th>#</th><th>Jugador</th><th>Tokens</th><th>Precio</th><th>Estado</th><th>Fecha</th><th></th></tr></thead><tbody>
          ${(d.orders || []).map((o) => `<tr><td class="num">#${o.id}</td>
            <td><b>${esc(o.discord_name || "—")}</b><div class="mono mute" style="font-size:11px">${esc(o.discord)}</div></td>
            <td class="num">${nf(o.tokens)}</td><td class="num">${esc(o.price)}</td><td>${statusTag(o.status)}${o.note ? `<div class="mute" style="font-size:12px;margin-top:4px">${esc(o.note)}</div>` : ""}</td>
            <td class="mono mute" style="font-size:12px">${ago(o.created)}</td>
            <td class="adm-act">${o.status === "pending" ? `<button class="btn btn-gold btn-sm" data-act="approve" data-id="${o.id}">Aprobar</button><button class="btn btn-ghost btn-sm" data-act="reject" data-id="${o.id}">Rechazar</button>`
              : o.status === "failed" ? `<button class="btn btn-gold btn-sm" data-act="retry" data-id="${o.id}">Reintentar</button><button class="btn btn-ghost btn-sm" data-act="reject" data-id="${o.id}">Rechazar</button>` : ""}</td></tr>`).join("")
            || `<tr><td colspan="7" class="mute" style="padding:28px 16px">No hay pedidos aquí.</td></tr>`}
          </tbody></table></div><p class="mute" style="margin-top:14px;font-size:13px">Se actualiza cada 20 s. Los aprobados se entregan solos cuando el jugador está conectado.</p>`;
      };
      box.addEventListener("click", async (e) => {
        const t = e.target.closest("[data-st]"); if (t) { st = t.dataset.st; return load(); }
        const b = e.target.closest("[data-act]"); if (!b) return;
        let note = "";
        if (b.dataset.act === "reject") { note = window.prompt ? (prompt("Motivo (opcional):") ?? null) : ""; if (note === null) return; }
        b.disabled = true;
        await api(`/api/admin/orders/${b.dataset.id}`, { method: "POST", body: JSON.stringify({ action: b.dataset.act, note }) });
        load();
      });
      await load();
      setInterval(() => { if (!document.hidden && !box.querySelector("button:disabled")) load(); }, 20000);
    },

    bento(el) {
      const lb = top(), c = lb[0], r = c ? rankFor(c.points) : null, f = A.events.featured;
      const fav = (n) => A.ranks.find((x) => x.tier === n);
      el.innerHTML = `
        <a class="card b-champ rv" href="/rankings" style="--i:0">
          <div class="b-label">#1 de la temporada</div>
          ${c ? `<div class="rkwrap">${rankIcon(r.tier, "xl")}</div>
            <div class="who">${avatar(c.name, true, c.avatar)}<div><div class="nm">${esc(c.name)}</div><div class="mono" style="color:${A.tiers[r.tier].color};font-size:12px;letter-spacing:.14em;margin-top:6px">${esc(r.name.toUpperCase())}${A.tiers[r.tier].star ? " ★" : ""}</div></div></div>
            <div class="mini"><div><b data-count="${c.points}">${nf(c.points)}</b>Puntos</div><div><b>${c.wr}%</b>Victorias</div><div><b data-count="${c.matches}">${nf(c.matches)}</b>Partidas</div></div>`
          : `<div class="nm" style="font-family:var(--display);font-size:40px;color:#fff">Sin campeón aún</div><p class="mute">Cuando se jueguen partidas, aquí aparece el #1.</p>`}
        </a>
        <div class="card b-live rv" style="--i:1">
          <div class="b-label"><span class="dot"></span>Servidor en vivo</div>
          <div class="b-big"><span data-live="players" data-count>${A.live.players ?? "—"}</span><small>/ <span data-live="max">${A.live.max || 48}</span></small></div>
          <div class="meter"><i data-live="meter"></i></div>
          <div class="mute" style="font-size:13px"><b data-live="matches" style="color:#fff">${A.live.matches ?? 0}</b> jugando partida ahora mismo</div>
        </div>
        <a class="card b-dc rv" href="${esc(A.discord)}" target="_blank" rel="noopener" style="--i:2">
          <div class="b-label">Discord</div>
          <div style="display:flex;align-items:center;gap:14px"><span class="dc-av" data-dc="icon">${ICONS.discord}</span><div><b style="font-size:16px" data-dc="name">GHOST ARENA</b><div class="mute" style="font-size:12.5px"><span data-dc="members">—</span> miembros</div></div></div>
          <div class="mute" style="font-size:13px;margin-top:auto"><span style="color:var(--ok)">●</span> <b data-dc="online" style="color:#fff">—</b> en línea</div>
        </a>
        <a class="card b-ev rv" href="/eventos" style="--i:3">
          <div class="b-label">Próximo torneo</div>
          <div class="ev-t">${esc(f.title)}</div><div class="mute" style="font-size:13.5px">${esc(f.subtitle)} · ${esc(f.prize)}</div>
          <div class="meter" style="margin-top:auto"><i style="--w:${Math.round((f.registered / f.slots) * 100)}%"></i></div>
          <div class="mono mute" style="font-size:11px;letter-spacing:.12em">${f.registered}/${f.slots} EQUIPOS · ${esc(f.date).toUpperCase()}</div>
        </a>
        <a class="card b-shop rv" href="/tienda" style="--i:4">
          <div class="b-label">Tienda</div>
          <div class="b-big" style="font-size:44px">TOKENS</div><div class="mute" style="font-size:13px">desde <b style="color:var(--gold2)">${esc((A.store.packs[0] || {}).price || "")}</b></div>
          <img class="stack" src="/assets/img/coins/stack-4.webp" alt="">
        </a>
        <a class="card b-ranks rv" href="/rankings#rangos" style="--i:5">
          <div class="b-label">10 rangos · Bronze → Leyenda</div>
          <div class="rk-row">${["bronze", "gold", "diamond", "master", "elite", "legend"].map((t, k) => `<span class="lbl" style="color:${A.tiers[t].color}">${rankIcon(t, k === 5 ? "lg" : "md")}${esc(A.tiers[t].label)}</span>`).join("")}</div>
        </a>
        <div class="card b-play rv" style="--i:6">
          <div class="b-label">Cómo entrar</div>
          <ol><li>Únete al Discord y verifícate</li><li>Abre FiveM y conéctate al server</li><li>Escribe <code>/pvp</code> y entra a la cola</li></ol>
          <a class="btn btn-gold btn-sm" href="/como-jugar" style="margin-top:auto;align-self:flex-start">Guía completa</a>
        </div>`;
      const meter = () => {
        const m = $('[data-live="meter"]', el); if (m) m.style.setProperty("--w", `${Math.min(100, ((A.live.players || 0) / (A.live.max || 48)) * 100)}%`);
        const mx = $('[data-live="max"]', el); if (mx && A.live.max) mx.textContent = A.live.max;
      };
      meter(); document.addEventListener("arena:status", meter);
    },

    "status-big"(el) {
      el.innerHTML = `<div class="card"><span class="mono mute">ESTADO</span><div class="v" data-live="state">—</div></div>
        <div class="card"><span class="mono mute">JUGADORES</span><div class="v" data-live="players">—</div></div>
        <div class="card"><span class="mono mute">EN PARTIDA AHORA</span><div class="v" data-live="matches">${A.live.matches}</div></div>`;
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
      $$('[data-dc="icon"]').forEach((x) => { if (g.icon) { x.innerHTML = `<img src="${esc(g.icon)}" alt="">`; x.classList.add("has-img"); } });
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

  /* ---------- logo grande: inclinación 3D con el ratón ---------- */
  function heroLogo() {
    const hero = $(".hero"), mark = hero && $(".hero-mark", hero);
    if (!mark) return;
    hero.addEventListener("pointermove", (e) => {
      const r = hero.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      mark.style.setProperty("--hy", (x * 28).toFixed(1) + "deg");
      mark.style.setProperty("--hx", (y * -22).toFixed(1) + "deg");
    });
    hero.addEventListener("pointerleave", () => { mark.style.setProperty("--hx", "0deg"); mark.style.setProperty("--hy", "0deg"); });
  }

  /* ---------- efectos premium ---------- */
  function countTo(el, n) {
    n = Number(n); if (!isFinite(n)) { el.textContent = "—"; return; }
    const from = Number(String(el.textContent).replace(/[^\d]/g, "")) || 0, t0 = performance.now(), d = 1100;
    const step = (t) => { const k = Math.min(1, (t - t0) / d), e = 1 - Math.pow(1 - k, 3); el.textContent = nf(Math.round(from + (n - from) * e)); if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }
  function splitText(h) {
    if (h.dataset.splitDone) return; h.dataset.splitDone = 1;
    let i = 0;
    const wrap = (html) => `<span class="w"><span style="--wi:${i++}">${html}</span></span>`;
    h.innerHTML = [...h.childNodes].map((n) => n.nodeType === 3
      ? n.textContent.split(/(\s+)/).map((w) => (/^\s+$/.test(w) || !w ? w : wrap(esc(w)))).join("")
      : wrap(n.outerHTML)).join("");
  }
  function effects() {
    // barra de progreso + header al hacer scroll
    const bar = document.createElement("div"); bar.className = "progress"; document.body.appendChild(bar);
    const hdr = $(".hdr");
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - innerHeight;
      bar.style.setProperty("--p", max > 0 ? (scrollY / max).toFixed(4) : 0);
      hdr?.classList.toggle("scrolled", scrollY > 30);
    };
    addEventListener("scroll", onScroll, { passive: true }); onScroll();
    // foco dorado que sigue al ratón en las tarjetas
    document.addEventListener("pointermove", (e) => {
      const c = e.target.closest?.(".card"); if (!c) return;
      const r = c.getBoundingClientRect();
      c.style.setProperty("--mx", `${e.clientX - r.left}px`); c.style.setProperty("--my", `${e.clientY - r.top}px`);
    }, { passive: true });
    // títulos que se revelan palabra a palabra
    $$(".split").forEach((h) => { splitText(h); io.observe(h); });
    // contadores
    const cio = new IntersectionObserver((es) => es.forEach((e) => {
      if (!e.isIntersecting) return; cio.unobserve(e.target);
      const v = e.target.dataset.count; if (v) { e.target.textContent = "0"; countTo(e.target, v); }
    }), { threshold: 0.4 });
    $$("[data-count]").forEach((x) => cio.observe(x));
    if (!document.startViewTransition) document.documentElement.classList.add("page-enter");
  }

  async function boot() {
    // Si apiBase está configurado, el server devuelve un JSON con las mismas
    // claves que config.js (leaderboard, live, events, community...) y se mezcla aquí.
    if (A.apiBase) {
      try {
        const r = await fetch(A.apiBase.replace(/\/$/, "") + "/site.json", { cache: "no-store" });
        if (r.ok) {
          const d = await r.json();
          if (d.leaderboard) A.leaderboard = d.leaderboard;
          if (d.live) A.live = { ...A.live, ...d.live, matches: d.live.inMatch ?? A.live.matches };
          if (d.packs?.length) A.store.packs = d.packs;
        }
      } catch (e) { console.warn("[ARENA] API no disponible, usando datos locales", e); }
    }
    $$("[data-module]").forEach((el) => mods[el.dataset.module]?.(el));
    $$("img[data-logo]").forEach((i) => (i.src = A.logo));
    account();
    discordStats();
    tapes();
    heroLogo();
    $$(".rv").forEach((x) => io.observe(x));
    effects();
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
      $$('[data-live="players"]').forEach((x) => countTo(x, s.online ? s.players : 0));
      A.live = { ...A.live, players: s.online ? s.players : 0, max: s.max || A.live.max, online: s.online };
      document.dispatchEvent(new CustomEvent("arena:status", { detail: s }));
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
