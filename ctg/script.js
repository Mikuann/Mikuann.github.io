// CTG · site : animations, démos de statut, liste des jeux. Sans dépendance.
(function () {
  "use strict";

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const GAMES = window.CTG_GAMES || [];
  const COUNTS = window.CTG_COUNTS || {};
  const byId = Object.fromEntries(GAMES.map((g) => [g.id, g]));
  const iconOf = (id, size) => { const g = byId[id]; return g && g.i ? (size ? g.i.replace("size=64", "size=" + size) : g.i) : ""; };
  // Traduction : les pages en/, es/, de/, pt/ définissent window.CTG_I18N (texte français -> traduction).
  const T = (s, ...a) => String((window.CTG_I18N && window.CTG_I18N[s]) || s).replace(/\{(\d)\}/g, (_, i) => a[i]);
  const LOCALE = document.documentElement.lang || "fr";
  // Liste compacte (data/games*.js) : icône « appli/empreinte », texte par défaut du niveau omis, mention « à l'étude » codée.
  const DEF = {
    ecran: "Nom, icône et durée. Statut détaillé par lecture d'écran en préparation.",
    propre: "Le jeu affiche déjà son propre statut détaillé sur Discord : CTG le laisse faire.",
    base: "Nom et icône officiels, durée de la session, heures de jeu Steam. Avec l'option Statut Steam, ce que le jeu partage sur Steam.",
  };
  const SOON = ["", "Suivi détaillé à l'étude : source repérée, à tester.", "Lecture d'écran envisagée."];
  GAMES.forEach((g) => {
    if (g.i && g.i.indexOf("http") !== 0) g.i = "https://cdn.discordapp.com/app-icons/" + g.i + ".png?size=64";
    if (!g.s && DEF[g.l]) g.s = T(DEF[g.l]);
    if (typeof g.w === "number") g.w = T(SOON[g.w]);
  });
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  // Logo CTG à côté des jeux certifiés ; « Certifié CTG » au survol.
  const ROOT = document.documentElement.dataset.root || "";
  const MARK = window.CTG_MARK || ROOT + "assets/ctg-mark.svg";   // le guide hors ligne fournit le logo intégré
  const CERT = '<span class="tip" data-tip="' + esc(T("Certifié CTG")) + '" tabindex="0"><img class="cert" src="' + esc(MARK) + '" alt="' + esc(T("Certifié CTG")) + '" width="18" height="18"></span>';

  // ---------------------------------------------------------------- en-tête
  const top = $(".top");
  const onScroll = () => top && top.classList.toggle("scrolled", window.scrollY > 8);
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
  const menuBtn = $(".menu-btn");
  if (menuBtn) {
    menuBtn.addEventListener("click", () => {
      const open = document.body.classList.toggle("menu-open");
      menuBtn.setAttribute("aria-expanded", String(open));
    });
    $$("#nav a").forEach((a) => a.addEventListener("click", () => { document.body.classList.remove("menu-open"); menuBtn.setAttribute("aria-expanded", "false"); }));
  }

  // ---------------------------------------------------------------- compteurs
  const counts = { total: COUNTS.total, cert: COUNTS.cert, detail: COUNTS.detail, screen: (COUNTS.ecran || 0) + 1, base: COUNTS.base, propre: COUNTS.propre };
  $$("[data-count]").forEach((el) => { const v = counts[el.dataset.count]; if (v != null) { el.textContent = v; el.dataset.target = v; } });
  $$("[data-bar]").forEach((el) => { const v = counts[el.dataset.bar] || 0; el.style.setProperty("--w", Math.max(4, Math.sqrt(v / (counts.total || 1)) * 100) + "%"); });
  function countUp(root) {
    $$(".level-num[data-target]", root).forEach((el) => {
      const end = Number(el.dataset.target), t0 = performance.now(), dur = 1200;
      const step = (t) => { const p = Math.min(1, (t - t0) / dur); el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    });
  }

  // ---------------------------------------------------------------- apparition au défilement
  const io = "IntersectionObserver" in window ? new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add("in");
      if (e.target.id === "levels") countUp(e.target);
      io.unobserve(e.target);
    });
  }, { threshold: 0.15, rootMargin: "0px 0px -40px 0px" }) : null;
  $$(".reveal, .steps, .levels").forEach((el) => io ? io.observe(el) : el.classList.add("in"));

  // ---------------------------------------------------------------- titre mot par mot
  $$("[data-words]").forEach((h) => {
    let i = 0;
    const walk = (node) => {
      Array.from(node.childNodes).forEach((n) => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
            const s = document.createElement("span"); s.className = "w"; s.style.setProperty("--i", i++); s.textContent = part; frag.appendChild(s);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1) walk(n);
      });
    };
    walk(h);
  });

  // ---------------------------------------------------------------- projecteur qui suit la souris
  document.addEventListener("pointermove", (e) => {
    const card = e.target.closest && e.target.closest(".spot");
    if (!card) return;
    const r = card.getBoundingClientRect();
    card.style.setProperty("--mx", e.clientX - r.left + "px");
    card.style.setProperty("--my", e.clientY - r.top + "px");
  }, { passive: true });

  // ---------------------------------------------------------------- icônes des jeux
  $$("[data-game]").forEach((card) => {
    const g = byId[card.dataset.game]; if (!g) return;
    const img = $("img", card); if (img && g.i) { img.src = g.i.replace("size=64", "size=128"); img.loading = "lazy"; }
    const h = $("h3", card); if (h && g.l === "cert") h.insertAdjacentHTML("beforeend", CERT);
  });
  $$("img[data-icon]").forEach((img) => { const u = iconOf(img.dataset.icon, 256); if (u) img.src = u; });
  $$(".dc-small").forEach((s) => { s.style.backgroundImage = "url(" + MARK + ")"; });

  // ---------------------------------------------------------------- compteur de profils (serveur des comptes)
  const pc = $("#profile-count"), API = document.documentElement.dataset.api || "";
  if (pc && API && API.indexOf("A_REMPLIR") < 0) {
    fetch(API.replace(/\/$/, "") + "/public/stats").then((r) => (r.ok ? r.json() : null)).then((j) => {
      const n = j && j.profiles;
      if (!n || n < 1) return;
      pc.textContent = n === 1 ? T("1 joueur a déjà un profil CTG") : T("{0} joueurs ont déjà un profil CTG", n.toLocaleString(LOCALE));
      pc.hidden = false;
    }).catch(() => {});
  }

  // ---------------------------------------------------------------- défilé des jeux
  const mq1 = $("#mq1"), mq2 = $("#mq2");
  if (mq1 && mq2 && GAMES.length) {
    const pick = GAMES.filter((g) => g.i && g.l !== "propre").slice(0, 48);
    const chip = (g) => '<span class="mchip"><img src="' + esc(g.i) + '" alt="" width="28" height="28" loading="lazy">' + esc(g.n) + (g.l === "cert" ? '<img class="cert" src="' + MARK + '" alt="' + T("Certifié CTG") + '" width="15" height="15">' : "") + "</span>";
    const fill = (el, list) => { const html = list.map(chip).join(""); el.innerHTML = html + html; };
    fill(mq1, pick.filter((_, i) => i % 2 === 0));
    fill(mq2, pick.filter((_, i) => i % 2 === 1));
  }

  // ---------------------------------------------------------------- chronos et cartes Discord
  function clock(sec) {
    sec = Math.max(0, Math.floor(sec));
    const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
    return (h > 0 ? h + ":" + String(m).padStart(2, "0") : String(m)) + ":" + String(s).padStart(2, "0");
  }
  function makeCard(root) {
    const el = (role) => root.querySelector('[data-role="' + role + '"]');
    let timer = null, shownAt = 0;
    function render(state) {
      const lines = root.querySelector(".dc-lines");
      if (lines) { lines.classList.remove("fade"); void lines.offsetWidth; lines.classList.add("fade"); }
      if (state.game && el("game")) el("game").textContent = state.game;
      if (state.id && el("art")) el("art").src = iconOf(state.id, 256);
      el("l1").textContent = T(state.l1);
      el("l2").textContent = state.l2 ? T(state.l2) : "";
      el("l2").hidden = !state.l2;
      if (el("hover")) { el("hover").textContent = state.hover ? T("Au survol de l'image : {0}", T(state.hover)) : ""; el("hover").hidden = !state.hover; }
      shownAt = Date.now();
      const t = el("time");
      clearInterval(timer);
      if (state.up == null && state.down == null) { t.hidden = true; return; }
      t.hidden = false;
      const tick = () => {
        const gone = (Date.now() - shownAt) / 1000;
        t.textContent = state.up != null ? T("{0} écoulées", clock(state.up + gone)) : T("{0} restantes", clock(state.down - gone));
      };
      tick();
      timer = setInterval(tick, 1000);
    }
    return { render };
  }
  const select = (buttons, index, attr) => buttons.forEach((b, i) => b.setAttribute(attr, i === index ? "true" : "false"));

  // Hero : cinq jeux à la suite, et le journal de CTG qui défile.
  const HERO = [
    { id: "lol", game: "League of Legends", l1: "Classée Solo/Duo · Ahri", l2: "Bronze II · 45 LP · 7/2/9", up: 18 * 60 + 42,
      log: [["Partie trouvée", "LoL"], ["Sélection · Ahri", "LoL"], ["En partie · 7/2/9", "LoL"]] },
    { id: "valorant", game: "VALORANT", l1: "Compétition · Haven", l2: "Jett · Or 2 · 9 – 7", up: 27 * 60 + 10,
      log: [["Agent verrouillé · Jett", "VAL"], ["Manche 17 · 9 – 7", "VAL"]] },
    { id: "cs2", game: "Counter-Strike 2", l1: "Compétitif · Mirage", l2: "8 – 5 · Manche 14 · 17/9/4", up: 31 * 60 + 2,
      log: [["Carte · Mirage", "CS2"], ["Score 8 – 5", "CS2"]] },
    { id: "vrchat", game: "VRChat", l1: "The Black Cat", l2: "Instance publique · 38 joueurs", up: 64 * 60 + 9,
      log: [["Monde · The Black Cat", "VRC"], ["Avatar changé", "VRC"]] },
    { id: "arcraiders", game: "ARC Raiders", l1: "En raid · Port spatial", l2: "Kit perso · En duo", down: 24 * 60 + 18,
      log: [["Recherche · Port spatial", "ARC"], ["Minuteur lu · 24:18", "ARC"], ["Escouade · duo", "ARC"]] },
  ];
  const heroRoot = $("#hero-card"), feed = $("#feed");
  if (heroRoot) {
    const card = makeCard(heroRoot);
    const dots = $$("[data-hero]", heroRoot);
    let current = HERO.length - 1, paused = false, auto = null;
    const now = () => new Date().toLocaleTimeString(LOCALE, { hour: "2-digit", minute: "2-digit", second: "2-digit" });
    function log(text, tag) {
      if (!feed) return;
      const li = document.createElement("li");
      li.innerHTML = "<span>" + now() + "</span><b><span class=\"ok\">" + tag + "</span> " + esc(T(text)) + "</b>";
      feed.appendChild(li);
      while (feed.children.length > 6) feed.removeChild(feed.firstChild);
    }
    const show = (i, quiet) => {
      current = i; card.render(HERO[i]); select(dots, i, "aria-selected");
      if (!quiet) HERO[i].log.forEach((l, k) => setTimeout(() => log(l[0], l[1]), k * 650));
    };
    dots.forEach((d) => d.addEventListener("click", () => { show(Number(d.dataset.hero)); restart(); }));
    heroRoot.addEventListener("mouseenter", () => { paused = true; });
    heroRoot.addEventListener("mouseleave", () => { paused = false; });
    function restart() {
      clearInterval(auto);
      auto = setInterval(() => { if (!paused && !document.hidden) show((current + 1) % HERO.length); }, 5200);
    }
    log("Discord connecté", "CTG");
    show(current);
    restart();
  }

  // Inclinaison légère de la carte avec la souris.
  const stage = $(".stage"), tilt = $("#tilt");
  if (stage && tilt && !reduceMotion && window.matchMedia("(pointer: fine)").matches) {
    stage.addEventListener("pointermove", (e) => {
      const r = stage.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      tilt.style.transform = "rotateY(" + (x * 8).toFixed(2) + "deg) rotateX(" + (-y * 6).toFixed(2) + "deg)";
    });
    stage.addEventListener("pointerleave", () => { tilt.style.transform = ""; });
  }

  // ARC Raiders : les moments d'un raid, et le minuteur de l'écran simulé.
  const ARC = [
    { l1: "À Speranza", l2: "Prochain raid : Port spatial", up: 72 * 60 + 40, hover: "3 raids cette session" },
    { l1: "Recherche de partie · Port spatial", l2: "Kit perso · En duo", up: 42, hover: "Port spatial · Cessez-le-feu" },
    { l1: "Chargement · Port spatial", l2: "Kit perso · En duo", hover: "Port spatial" },
    { l1: "En raid · Port spatial", l2: "Kit perso · En duo · Cessez-le-feu", down: 24 * 60 + 18, hover: "Port spatial · Zone : Conduites de carburant" },
    { l1: "Retour de Port spatial", l2: "Raid de 24 min · 4 raids cette session", hover: "1 h 34 en raid cette session" },
  ];
  const arcRoot = $("#arc-card");
  if (arcRoot) {
    const card = makeCard(arcRoot);
    const tabs = $$("[data-arc]");
    const show = (i) => { card.render(ARC[i]); select(tabs, i, "aria-selected"); };
    tabs.forEach((t) => t.addEventListener("click", () => show(Number(t.dataset.arc))));
    show(3);
    const hud = $("#hud-timer"), t0 = Date.now();
    if (hud) setInterval(() => { hud.textContent = clock(24 * 60 + 18 - (Date.now() - t0) / 1000); }, 1000);
  }

  // Styles du statut.
  const STYLES = {
    full: { l1: "Classée Solo/Duo · Ahri", l2: "Bronze II · 45 LP · 7/2/9", up: 18 * 60 + 42 },
    simple: { l1: "En partie · Ahri", up: 18 * 60 + 42 },
    discreet: { l1: "En jeu" },
    hidden: { l1: "Classée Solo/Duo · Ahri", l2: "Bronze II · 45 LP · 7/2/9" },
    custom: { l1: "Ahri Arcana en mid", l2: "7/2/9 · viens voir la game", up: 18 * 60 + 42 },
  };
  const styleRoot = $("#style-card");
  if (styleRoot) {
    const card = makeCard(styleRoot);
    const radios = $$("[data-style]");
    const msg = $("#hidden-msg");
    const show = (key) => {
      card.render(STYLES[key]);
      radios.forEach((r) => r.setAttribute("aria-checked", r.dataset.style === key ? "true" : "false"));
      styleRoot.classList.toggle("is-hidden", key === "hidden");
      msg.hidden = key !== "hidden";
    };
    radios.forEach((r) => r.addEventListener("click", () => show(r.dataset.style)));
    show("full");
  }

  // ---------------------------------------------------------------- page « Jeux »
  const list = $("#glist");
  if (list) {
    const LEVEL = {
      cert: ['<span class="tag">' + T("Certifié") + "</span>", 0],
      detail: ['<span class="tag tag-cyan">' + T("Suivi détaillé") + "</span>", 1],
      ecran: ['<span class="tag tag-amber">' + T("Lecture d'écran") + "</span>", 2],
      propre: ['<span class="tag tag-violet">' + T("Statut du jeu") + "</span>", 3],
      base: ['<span class="tag tag-grey">' + T("Reconnu") + "</span>", 4],
    };
    const input = $("#q"), sort = $("#sort"), countEl = $("#count"), more = $("#more");
    const filters = $$("[data-filter]");
    let filter = "all", shown = 60;
    const fold = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
    filters.forEach((b) => {
      const n = b.dataset.filter === "all" ? GAMES.length : GAMES.filter((g) => g.l === b.dataset.filter || (b.dataset.filter === "ecran" && g.id === "arcraiders")).length;
      const span = $("span", b); if (span) span.textContent = n;
      b.addEventListener("click", () => { filter = b.dataset.filter; shown = 60; filters.forEach((x) => x.setAttribute("aria-pressed", String(x === b))); render(); });
    });
    // Moments et variables personnalisables du jeu (repliés, pour garder la liste lisible).
    const custom = (g) => {
      if (!g.m && !g.v) return "";
      const n = (g.m ? g.m.length : 0);
      const sum = n > 1 ? T("{0} moments personnalisables", n) : T("Personnalisable");
      return '<details class="gcustom"><summary>' + esc(sum) + "</summary>" +
        (g.m ? '<p><b>' + T("Moments") + "</b> " + g.m.map(esc).join(" · ") + "</p>" : "") +
        (g.v ? '<p><b>' + T("Variables") + '</b> <span class="vars">' + g.v.map((v) => "<code>{" + esc(v) + "}</code>").join(" ") + "</span></p>" : "") + "</details>";
    };
    const row = (g) => {
      const img = g.i ? '<img src="' + esc(g.i) + '" alt="" width="44" height="44" loading="lazy">' : '<span class="ph">' + esc(g.n.replace(/[^A-Za-z0-9]/g, "").slice(0, 2).toUpperCase()) + "</span>";
      return '<article class="spot grow">' + img + "<div><h3>" + esc(g.n) + (g.l === "cert" ? CERT : "") + LEVEL[g.l][0] + "</h3><p>" + esc(g.s) + "</p>" + (g.w ? '<p class="soon">' + esc(g.w) + "</p>" : "") + custom(g) + "</div></article>";
    };
    function render() {
      const q = fold(input.value.trim());
      let items = GAMES.filter((g) => (filter === "all" || g.l === filter || (filter === "ecran" && g.id === "arcraiders")) && (!q || fold(g.n).includes(q)));
      if (sort.value === "az") items = items.slice().sort((a, b) => a.n.localeCompare(b.n, LOCALE));
      else if (sort.value === "level") items = items.slice().sort((a, b) => LEVEL[a.l][1] - LEVEL[b.l][1] || a.o - b.o);
      countEl.textContent = items.length > 1 ? T("{0} jeux", items.length) : T("{0} jeu", items.length);
      list.innerHTML = items.length ? items.slice(0, shown).map(row).join("") : '<p class="empty">' + T("Aucun jeu trouvé. Dans l'appli, « Associer un programme ouvert » ajoute n'importe quel jeu.") + "</p>";
      more.hidden = items.length <= shown;
      more.textContent = T("Afficher plus ({0} restants)", items.length - shown);
    }
    input.addEventListener("input", () => { shown = 60; render(); });
    sort.addEventListener("change", render);
    more.addEventListener("click", () => { shown += 120; render(); });
    const params = new URLSearchParams(location.search);
    if (params.get("q")) input.value = params.get("q");
    render();
  }

  // Sommaire qui suit la lecture (pages de documentation).
  const docLinks = $$(".doc-nav a[href^='#']");
  if (docLinks.length && io) {
    const spy = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) docLinks.forEach((a) => a.classList.toggle("on", a.getAttribute("href") === "#" + e.target.id)); });
    }, { rootMargin: "-30% 0px -60% 0px" });
    docLinks.forEach((a) => { const t = $(a.getAttribute("href")); if (t) spy.observe(t); });
  }
})();
