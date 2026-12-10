// CTG · site : animations, démos de statut, liste des jeux. Sans dépendance.
(function () {
  "use strict";

  const html = document.documentElement;
  const reduceQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  const reduceMotion = reduceQuery.matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const GAMES = window.CTG_GAMES || [];
  const COUNTS = window.CTG_COUNTS || {};
  const byId = Object.fromEntries(GAMES.map((g) => [g.id, g]));
  const iconOf = (id, size) => { const g = byId[id]; return g && g.i ? (size ? g.i.replace("size=64", "size=" + size) : g.i) : ""; };
  // Traduction : les pages en/, es/, de/, pt/ définissent window.CTG_I18N (texte français -> traduction).
  const T = (s, ...a) => String((window.CTG_I18N && window.CTG_I18N[s]) || s).replace(/\{(\d)\}/g, (_, i) => a[i]);
  const LOCALE = html.lang || "fr";
  // Liste compacte (data/games*.js) : icône « appli/empreinte », texte par défaut du niveau omis, mention « à l'étude » codée.
  const DEF = {
    ecran: "Nom, icône et durée. Statut détaillé par lecture d'écran en préparation.",
    propre: "Le jeu affiche déjà son propre statut détaillé sur Discord : CTG le laisse faire.",
    base: "Nom et icône officiels, durée de la session, heures de jeu Steam. Avec l'option Statut Steam, ce que le jeu partage sur Steam.",
  };
  const SOON = ["", "Suivi détaillé à l'étude : source repérée, à tester.", "Lecture d'écran envisagée."];
  GAMES.forEach((g) => {
    // WebP : même image, transparence comprise, environ 5 fois plus légère que le PNG.
    if (g.i && g.i.indexOf("http") !== 0) g.i = "https://cdn.discordapp.com/app-icons/" + g.i + ".webp?size=64";
    if (!g.s && DEF[g.l]) g.s = T(DEF[g.l]);
    if (typeof g.w === "number") g.w = T(SOON[g.w]);
  });
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  // Icône nette sans surpoids : taille « base » sur écran standard, double sur écran haute densité.
  const art = (img, id, base) => { const u = iconOf(id, base); if (!u) return; img.srcset = u + " 1x, " + iconOf(id, base * 2) + " 2x"; img.src = u; };

  // Logo CTG à côté des jeux certifiés ; « Certifié CTG » au survol.
  // Pas d'arrêt clavier : le texte alternatif de l'image dit déjà « Certifié CTG », l'infobulle ne sert qu'à la souris.
  const ROOT = html.dataset.root || "";
  const MARK = window.CTG_MARK || ROOT + "assets/ctg-mark.svg";   // le guide hors ligne fournit le logo intégré
  const CERT = '<span class="tip" data-tip="' + esc(T("Certifié CTG")) + '"><img class="cert" src="' + esc(MARK) + '" alt="' + esc(T("Certifié CTG")) + '" width="18" height="18"></span>';

  // ---------------------------------------------------------------- en-tête
  const top = $(".top");
  const onScroll = () => top && top.classList.toggle("scrolled", window.scrollY > 8);
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
  const menuBtn = $(".menu-btn"), nav = $("#nav");
  const menuOpen = () => document.body.classList.contains("menu-open");
  function closeMenu(focusButton) {
    if (!menuBtn || !menuOpen()) return;
    document.body.classList.remove("menu-open");
    menuBtn.setAttribute("aria-expanded", "false");
    if (focusButton) menuBtn.focus();
  }
  if (menuBtn) {
    menuBtn.addEventListener("click", () => {
      const open = document.body.classList.toggle("menu-open");
      menuBtn.setAttribute("aria-expanded", String(open));
      // Le menu s'affiche sous le bouton mais vient avant lui dans la page : on y place le focus.
      const first = open && nav && $("a", nav);
      if (first) first.focus();
    });
    $$("#nav a").forEach((a) => a.addEventListener("click", () => closeMenu(false)));
  }
  // Menu et choix de la langue : se ferment d'un clic à côté ou avec Échap.
  document.addEventListener("click", (e) => {
    const t = e.target;
    $$("details.lang[open]").forEach((d) => { if (!d.contains(t)) d.open = false; });
    if (menuBtn && menuOpen() && !(nav && nav.contains(t)) && !menuBtn.contains(t)) closeMenu(false);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape" && e.key !== "Esc") return;
    const a = document.activeElement;
    $$("details.lang[open]").forEach((d) => {
      const inside = d.contains(a);
      d.open = false;
      const s = inside && $("summary", d); if (s) s.focus();
    });
    if (menuOpen()) closeMenu(!!a && ((nav && nav.contains(a)) || a === menuBtn));
    if ($(".tip:hover")) html.classList.add("tip-hide");   // infobulle « Certifié CTG » : Échap la ferme
  });
  document.addEventListener("pointerover", (e) => {
    if (html.classList.contains("tip-hide") && !(e.target.closest && e.target.closest(".tip"))) html.classList.remove("tip-hide");
  }, { passive: true });

  // ---------------------------------------------------------------- compteurs
  const counts = { total: COUNTS.total, cert: COUNTS.cert, detail: COUNTS.detail, screen: (COUNTS.ecran || 0) + 1, base: COUNTS.base, propre: COUNTS.propre };
  // Nombres au format de la langue (« 1 051 » en français, « 1,051 » en anglais).
  $$("[data-count]").forEach((el) => { const v = counts[el.dataset.count]; if (v != null) { el.textContent = v.toLocaleString(LOCALE); el.dataset.target = v; } });
  $$("[data-bar]").forEach((el) => { const v = counts[el.dataset.bar] || 0; el.style.setProperty("--w", Math.max(4, Math.sqrt(v / (counts.total || 1)) * 100) + "%"); });
  function countUp(root) {
    $$(".level-num[data-target]", root).forEach((el) => {
      const end = Number(el.dataset.target), t0 = performance.now(), dur = 1200;
      const step = (t) => { const p = Math.min(1, (t - t0) / dur); el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3))).toLocaleString(LOCALE); if (p < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    });
  }

  // ---------------------------------------------------------------- apparition au défilement
  // Seuil 0 : un bloc apparaît dès son premier pixel visible, quelle que soit sa hauteur
  // (avec un seuil en pourcentage, un long texte légal ne s'affichait jamais sur un petit écran ou en zoom 400 %).
  const io = "IntersectionObserver" in window ? new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add("in");
      if (e.target.id === "levels") countUp(e.target);
      io.unobserve(e.target);
    });
  }, { threshold: 0, rootMargin: "0px 0px -40px 0px" }) : null;
  $$(".reveal, .steps, .levels").forEach((el) => io ? io.observe(el) : el.classList.add("in"));

  // ---------------------------------------------------------------- titre mot par mot (accueil)
  // Seulement si la page n'est pas encore affichée : sinon le titre déjà lu disparaîtrait pour rejouer son entrée.
  const painted = !!(window.performance && performance.getEntriesByType && performance.getEntriesByType("paint").length);
  if (!painted) $$(".hero [data-words]").forEach((h) => {
    let i = 0;
    const walk = (node) => {
      Array.from(node.childNodes).forEach((n) => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
            // Coupé aussi après les tirets (« Discord- » + « Status, ») : un mot composé peut encore passer à la ligne.
            part.split(/(?<=-)/).forEach((bit) => {
              const s = document.createElement("span"); s.className = "w"; s.style.setProperty("--i", i++); s.textContent = bit; frag.appendChild(s);
            });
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
    const img = $("img", card); if (img && g.i) { img.loading = "lazy"; art(img, g.id, 64); }
    const h = $("h3", card); if (h && g.l === "cert") h.insertAdjacentHTML("beforeend", CERT);
  });
  $$("img[data-icon]").forEach((img) => art(img, img.dataset.icon, 128));
  $$(".dc-small").forEach((s) => { s.style.backgroundImage = "url(" + MARK + ")"; });

  // ---------------------------------------------------------------- compteur de profils (serveur des comptes)
  const pc = $("#profile-count"), API = html.dataset.api || "";
  if (pc && API && API.indexOf("A_REMPLIR") < 0) {
    fetch(API.replace(/\/$/, "") + "/public/stats").then((r) => (r.ok ? r.json() : null)).then((j) => {
      // Le serveur compte les comptes CTG (chaque connexion Discord). Affiché seulement à partir de 25 : « 1 joueur » ferait fuir.
      const n = j && j.profiles;
      if (!n || n < 25) return;
      pc.textContent = T("{0} joueurs ont déjà un compte CTG", n.toLocaleString(LOCALE));
      pc.hidden = false;
    }).catch(() => {});
  }

  // ---------------------------------------------------------------- animations : pause, hors écran, onglet caché
  // Les boucles s'arrêtent quand on ne les voit pas (hors écran, onglet caché). Le bouton « Mettre en pause
  // les animations » les fige toutes ; avec le réglage « Animations réduites » de Windows, elles partent figées.
  const motion = { paused: reduceMotion, epoch: 0, subs: [] };
  const toggles = [];
  const notify = () => motion.subs.forEach((f) => f());
  const offScreen = (el) => el.classList.contains("off");
  const vis = io ? new IntersectionObserver((entries) => {
    entries.forEach((e) => e.target.classList.toggle("off", !e.isIntersecting));
    notify();
  }) : null;
  if (vis) $$(".live-pill, .marquee, .screen, .mock, .orbit-sat, #hero-card, #arc-card, #style-card").forEach((el) => vis.observe(el));
  document.addEventListener("visibilitychange", notify);
  html.classList.toggle("paused", motion.paused);
  function setPaused(p) {
    motion.paused = p;
    html.classList.toggle("paused", p);
    toggles.forEach(drawToggle);
    notify();
  }
  if (reduceQuery.addEventListener) reduceQuery.addEventListener("change", (e) => setPaused(e.matches));
  // Bouton pause (WCAG 2.2.2) : même libellé, état « enfoncé » quand tout est figé.
  const ICON_PAUSE = '<svg viewBox="0 0 12 12" focusable="false"><rect x="2" y="1.5" width="3" height="9" rx="1"/><rect x="7" y="1.5" width="3" height="9" rx="1"/></svg>';
  const ICON_PLAY = '<svg viewBox="0 0 12 12" focusable="false"><path d="M3 1.5v9l7.5-4.5z"/></svg>';
  function drawToggle(b) {
    b.setAttribute("aria-pressed", String(motion.paused));
    b.firstChild.innerHTML = motion.paused ? ICON_PLAY : ICON_PAUSE;
  }
  function addToggle(where, position, withText) {
    const b = document.createElement("button"), label = T("Mettre en pause les animations");
    b.type = "button";
    b.className = "motion-toggle" + (withText ? " motion-toggle-text" : "");
    b.innerHTML = '<span class="mt-ico" aria-hidden="true"></span>' + (withText ? "<span>" + esc(label) + "</span>" : "");
    if (!withText) { b.setAttribute("aria-label", label); b.title = label; }
    b.addEventListener("click", () => { motion.epoch++; setPaused(!motion.paused); });
    where.insertAdjacentElement(position, b);
    toggles.push(b);
    drawToggle(b);
  }

  // Satellite de l'orbite : animation CSS, figée par html.paused ou .off (voir style.css).

  // ---------------------------------------------------------------- défilé des jeux
  const mq1 = $("#mq1"), mq2 = $("#mq2");
  if (mq1 && mq2 && GAMES.length) {
    const pick = GAMES.filter((g) => g.i && g.l !== "propre").slice(0, 48);
    // La 2e copie (qui sert à boucler sans à-coup) est cachée aux lecteurs d'écran.
    const chip = (g, copy) => '<span class="mchip"' + (copy ? ' aria-hidden="true"' : "") + '><img src="' + esc(g.i) + '" alt="" width="28" height="28" loading="lazy">' + esc(g.n) + (g.l === "cert" ? '<img class="cert" src="' + esc(MARK) + '" alt="' + esc(T("Certifié CTG")) + '" width="15" height="15">' : "") + "</span>";
    const fill = (el, list) => { el.innerHTML = list.map((g) => chip(g)).join("") + list.map((g) => chip(g, true)).join(""); };
    fill(mq1, pick.filter((_, i) => i % 2 === 0));
    fill(mq2, pick.filter((_, i) => i % 2 === 1));
    const band = mq1.closest(".marquee");
    if (band && band.hasAttribute("aria-label") && !band.hasAttribute("role")) band.setAttribute("role", "group");   // un nom n'est permis que sur un élément qui a un rôle
  }

  // ---------------------------------------------------------------- chronos et cartes Discord
  function clock(sec) {
    sec = Math.max(0, Math.floor(sec));
    const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
    return (h > 0 ? h + ":" + String(m).padStart(2, "0") : String(m)) + ":" + String(s).padStart(2, "0");
  }
  // Les cartes changent toutes les secondes : elles ne sont pas lues en direct. Une zone invisible annonce
  // seulement l'exemple que la personne vient de choisir.
  const cards = $$("#hero-card, #arc-card, #style-card");
  let liveBox = $("#demo-live");
  if (cards.length) {
    cards.forEach((c) => c.removeAttribute("aria-live"));
    if (!liveBox) { liveBox = document.createElement("p"); liveBox.id = "demo-live"; liveBox.className = "sr-only"; liveBox.setAttribute("aria-live", "polite"); document.body.appendChild(liveBox); }
  }
  function announce(box, extra) {
    if (!liveBox) return;
    const parts = extra && !extra.hidden ? [extra.textContent.trim()]
      : $$(".dc-lines > :not([data-role='time'])", box).filter((n) => !n.hidden && n.textContent.trim()).map((n) => n.textContent.trim());
    liveBox.textContent = parts.join(" · ");
  }
  function makeCard(box) {
    const el = (role) => box.querySelector('[data-role="' + role + '"]');
    let timer = null, tick = null;
    const live = () => !motion.paused && !document.hidden && !offScreen(box);
    motion.subs.push(() => { if (tick && live()) tick(); });
    function render(state) {
      const lines = box.querySelector(".dc-lines");
      if (lines) { lines.classList.remove("fade"); void lines.offsetWidth; lines.classList.add("fade"); }
      if (state.game && el("game")) el("game").textContent = state.game;
      if (state.id && el("art")) art(el("art"), state.id, 128);
      el("l1").textContent = T(state.l1);
      el("l2").textContent = state.l2 ? T(state.l2) : "";
      el("l2").hidden = !state.l2;
      if (el("hover")) { el("hover").textContent = state.hover ? T("Au survol de l'image : {0}", T(state.hover)) : ""; el("hover").hidden = !state.hover; }
      const shownAt = Date.now();
      const t = el("time");
      clearInterval(timer);
      tick = null;
      if (state.up == null && state.down == null) { t.hidden = true; return; }
      t.hidden = false;
      tick = () => {
        const gone = (Date.now() - shownAt) / 1000;
        t.textContent = state.up != null ? T("{0} écoulées", clock(state.up + gone)) : T("{0} restantes", clock(state.down - gone));
      };
      tick();
      timer = setInterval(() => { if (live()) tick(); }, 1000);   // rien à faire hors écran, onglet caché ou en pause
    }
    return { render };
  }
  // Exemples à choisir : simples boutons enfoncés / relâchés (pas d'onglets, il n'y a pas de panneau associé).
  function asButtons(buttons) {
    const group = buttons[0] && buttons[0].parentElement;
    if (group && /^(tablist|radiogroup)$/.test(group.getAttribute("role") || "")) group.setAttribute("role", "group");
    buttons.forEach((b) => { if (b.getAttribute("role") === "tab") b.removeAttribute("role"); b.removeAttribute("aria-selected"); });
  }
  const select = (buttons, index) => buttons.forEach((b, i) => b.setAttribute("aria-pressed", i === index ? "true" : "false"));
  const arrowIndex = (key, i, n) => key === "ArrowRight" || key === "ArrowDown" ? (i + 1) % n : key === "ArrowLeft" || key === "ArrowUp" ? (i + n - 1) % n : key === "Home" ? 0 : key === "End" ? n - 1 : -1;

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
    asButtons(dots);
    // chosenAt : un exemple choisi à la main arrête le défilement automatique, jusqu'au prochain appui sur le bouton pause.
    let current = HERO.length - 1, hovered = false, focused = false, chosenAt = -1;
    const now = () => new Date().toLocaleTimeString(LOCALE, { hour: "2-digit", minute: "2-digit", second: "2-digit" });
    function log(text, tag) {
      if (!feed) return;
      const li = document.createElement("li");
      li.innerHTML = "<span>" + now() + "</span><b><span class=\"ok\">" + tag + "</span> " + esc(T(text)) + "</b>";
      feed.appendChild(li);
      while (feed.children.length > 6) feed.removeChild(feed.firstChild);
    }
    const show = (i, quiet) => {
      current = i; card.render(HERO[i]); select(dots, i);
      if (!quiet) HERO[i].log.forEach((l, k) => setTimeout(() => log(l[0], l[1]), k * 650));
    };
    dots.forEach((d) => d.addEventListener("click", () => { chosenAt = motion.epoch; show(Number(d.dataset.hero)); announce(heroRoot); }));
    heroRoot.addEventListener("mouseenter", () => { hovered = true; });
    heroRoot.addEventListener("mouseleave", () => { hovered = false; });
    // Le bouton pause est dans la carte mais ne compte pas : après un clic dessus il garde le focus, et
    // le défilement ne reprendrait jamais.
    const holdsFocus = (el) => !!el && heroRoot.contains(el) && !el.closest(".motion-toggle");
    heroRoot.addEventListener("focusin", (e) => { focused = holdsFocus(e.target); });
    heroRoot.addEventListener("focusout", (e) => { focused = holdsFocus(e.relatedTarget); });
    setInterval(() => {
      if (motion.paused || hovered || focused || document.hidden || offScreen(heroRoot) || chosenAt === motion.epoch) return;
      show((current + 1) % HERO.length);
    }, 5200);
    log("Discord connecté", "CTG");
    show(current);
    addToggle(heroRoot, "beforeend", false);
  }
  // Guide : les maquettes animées ont leur propre bouton pause, sous la note qui les présente.
  const mockNote = !heroRoot && $(".mock") && $(".page-hero .small");
  if (mockNote) addToggle(mockNote, "afterend", true);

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
    asButtons(tabs);
    const show = (i) => { card.render(ARC[i]); select(tabs, i); };
    tabs.forEach((t) => t.addEventListener("click", () => { show(Number(t.dataset.arc)); announce(arcRoot); }));
    show(3);
    const hud = $("#hud-timer"), screen = hud && hud.closest(".screen"), t0 = Date.now();
    if (hud) {
      const live = () => !motion.paused && !document.hidden && !(screen && offScreen(screen));
      const draw = () => { if (live()) hud.textContent = clock(24 * 60 + 18 - (Date.now() - t0) / 1000); };
      setInterval(draw, 1000);
      motion.subs.push(draw);
    }
  }

  // Styles du statut : vrais boutons radio (flèches pour changer, une seule tabulation pour le groupe).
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
      radios.forEach((r) => { const on = r.dataset.style === key; r.setAttribute("aria-checked", on ? "true" : "false"); r.tabIndex = on ? 0 : -1; });
      styleRoot.classList.toggle("is-hidden", key === "hidden");
      if (msg) msg.hidden = key !== "hidden";
    };
    radios.forEach((r, i) => {
      r.addEventListener("click", () => { show(r.dataset.style); announce(styleRoot, msg); });
      r.addEventListener("keydown", (e) => {
        const j = arrowIndex(e.key, i, radios.length);
        if (j < 0) return;
        e.preventDefault();
        radios[j].focus();
        radios[j].click();
      });
    });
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
    let filter = "all", shown = 60, items = [];
    // Recherche tolérante : sans accents, majuscules, tirets ni apostrophes (« counter strike », « baldurs gate »),
    // et par initiales (« lol », « cs2 », « gta »).
    const plain = (s) => String(s).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/['’]/g, "");
    const fold = (s) => plain(s).replace(/[^\p{L}\p{N}]+/gu, "");
    const initials = (s) => plain(s).split(/[^\p{L}\p{N}]+/u).filter(Boolean).map((w) => (/^\p{N}+$/u.test(w) ? w : w[0])).join("");
    const KEY = new Map(GAMES.map((g) => [g, [fold(g.n), initials(g.n)]]));
    const matches = (g, q) => { const k = KEY.get(g); return k[0].includes(q) || (q.length > 1 && k[1].startsWith(q)); };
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
      return '<article class="spot grow">' + img + "<div><h3>" + esc(g.n) + (g.l === "cert" ? CERT : "") + LEVEL[g.l][0] + "</h3><p>" + esc(g.s || "") + "</p>" + (g.w ? '<p class="soon">' + esc(g.w) + "</p>" : "") + custom(g) + "</div></article>";
    };
    function updateMore() {
      more.hidden = items.length <= shown;
      more.textContent = T("Afficher plus ({0} restants)", items.length - shown);
    }
    function render() {
      const q = fold(input.value.trim());
      items = GAMES.filter((g) => (filter === "all" || g.l === filter || (filter === "ecran" && g.id === "arcraiders")) && (!q || matches(g, q)));
      if (sort.value === "az") items = items.slice().sort((a, b) => a.n.localeCompare(b.n, LOCALE));
      else if (sort.value === "level") items = items.slice().sort((a, b) => LEVEL[a.l][1] - LEVEL[b.l][1] || a.o - b.o);
      countEl.textContent = items.length > 1 ? T("{0} jeux", items.length.toLocaleString(LOCALE)) : T("{0} jeu", items.length);
      list.innerHTML = items.length ? items.slice(0, shown).map(row).join("") : '<p class="empty">' + T("Aucun jeu trouvé. Dans l'appli, « Associer un programme ouvert » ajoute n'importe quel jeu.") + "</p>";
      updateMore();
    }
    input.addEventListener("input", () => { shown = 60; render(); });
    sort.addEventListener("change", render);
    // « Afficher plus » ajoute seulement les nouvelles lignes (les détails déjà ouverts le restent),
    // puis place le focus sur la première : le bouton peut disparaître à la dernière page.
    more.addEventListener("click", () => {
      const from = shown;
      shown += 120;
      list.insertAdjacentHTML("beforeend", items.slice(from, shown).map(row).join(""));
      updateMore();
      const first = list.children[from];
      if (first) {
        first.tabIndex = -1;
        first.focus({ preventScroll: true });
        if (first.getBoundingClientRect().bottom > window.innerHeight) first.scrollIntoView({ block: "nearest" });
      }
    });
    // Hauteur réelle de la barre de recherche collante : le focus clavier ne doit pas passer dessous.
    const bar = $(".toolbar");
    if (bar) {
      const setH = () => html.style.setProperty("--tbh", bar.offsetHeight + "px");
      setH();
      if ("ResizeObserver" in window) new ResizeObserver(setH).observe(bar); else window.addEventListener("resize", setH, { passive: true });
    }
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

  // Impression : tout le texte visible, réponses de la FAQ et détails des jeux ouverts.
  let reopened = [];
  window.addEventListener("beforeprint", () => {
    $$(".reveal").forEach((el) => el.classList.add("in"));
    reopened = $$("details:not([open]):not(.lang)");
    reopened.forEach((d) => { d.open = true; });
  });
  window.addEventListener("afterprint", () => { reopened.forEach((d) => { d.open = false; }); reopened = []; });
})();
