/* Sakuralight-Pudding Theme for PuddingCMS (GPL-3.0, Zero Dependencies Vanilla ES2020) */
(function () {
  "use strict";
  const doc = document, root = doc.documentElement, body = doc.body;
  const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const sysDark = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;
  const txt = (k, fb) => body.getAttribute("data-t-" + k) || fb;
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch {} }
  };

  let tocItems = [], cardObserver = null, typedTimer = 0, sakuraRAF = 0;
  let pjaxCtrl = null, lastPath = location.pathname + location.search, lastFocus = null;
  let lbItems = [], lbIndex = -1, lbTimer = 0;
  let sakuraOn = body.getAttribute("data-sakura") !== "0";
  const savedSakura = store.get("sl:sakura");
  if (savedSakura === "0" || savedSakura === "1") sakuraOn = savedSakura === "1";

  const readBar = doc.getElementById("sl-read-progress");
  const pjaxBar = doc.getElementById("sl-pjax-bar");
  const backTop = doc.getElementById("sl-back-top");
  const header = doc.getElementById("sl-header");
  const navPill = doc.getElementById("sl-nav-pill");
  const navTitle = doc.getElementById("sl-nav-article-title");

  /* 3-State Color Mode (light / auto / dark) */
  function getThemePref() {
    const s = store.get("sl:theme");
    if (s === "light" || s === "dark" || s === "auto") return s;
    const attr = root.getAttribute("data-theme-pref");
    return attr === "light" || attr === "dark" || attr === "auto" ? attr : "auto";
  }
  function applyThemePref(pref) {
    const resolved = pref === "dark" || pref === "light" ? pref : (sysDark && sysDark.matches ? "dark" : "light");
    root.setAttribute("data-theme-pref", pref);
    root.setAttribute("data-theme", resolved);
  }
  if (sysDark) {
    const onSys = () => { if (getThemePref() === "auto") applyThemePref("auto"); };
    if (sysDark.addEventListener) sysDark.addEventListener("change", onSys);
    else if (sysDark.addListener) sysDark.addListener(onSys);
  }

  /* Scroll Lock Helper */
  function syncScrollLock() {
    const locked = Boolean(doc.querySelector(".search-modal.is-open, .mobile-drawer.is-open, .lightbox.is-open"));
    root.style.overflow = locked ? "hidden" : "";
  }

  function syncScroll() {
    const y = window.scrollY || root.scrollTop || 0;
    const h = Math.max(1, root.scrollHeight - window.innerHeight);
    const pct = Math.min(1, y / h);
    if (backTop) backTop.classList.toggle("is-visible", y > 240);
    if (readBar) {
      readBar.style.width = (pct * 100).toFixed(1) + "%";
      readBar.classList.toggle("is-active", y > 40);
    }
    if (header) {
      const hero = body.classList.contains("is-hero-page");
      header.classList.toggle("is-scrolled", !hero || y > 60);
    }
    if (navPill) {
      const hasTitle = navTitle && navTitle.textContent.trim() !== "";
      navPill.classList.toggle("is-swapped", hasTitle && y > 160);
    }
    syncTOC();
  }

  let scrollTick = false;
  window.addEventListener("scroll", () => {
    if (scrollTick) return;
    scrollTick = true;
    requestAnimationFrame(() => { syncScroll(); scrollTick = false; });
  }, { passive: true });
  if (backTop) backTop.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));

  /* Uptime & Localized Relative Time */
  function updateStatsAndUptime() {
    const startStr = body.getAttribute("data-start-date") || "";
    const startTs = startStr ? Date.parse(startStr + "T00:00:00Z") : NaN;
    if (!isNaN(startTs)) {
      const days = Math.max(1, Math.floor((Date.now() - startTs) / 86400000));
      const formatted = days.toLocaleString();
      const dayEl = doc.getElementById("sl-stat-days");
      if (dayEl) dayEl.textContent = formatted + " " + txt("days", "days");
      const upEl = doc.getElementById("sl-uptime");
      if (upEl) upEl.textContent = txt("uptime", "Uptime") + " " + formatted + " " + txt("days", "days");
    }
    const updEl = doc.getElementById("sl-stat-updated");
    if (updEl) {
      const iso = updEl.getAttribute("data-iso");
      const ts = iso ? Date.parse(iso) : NaN;
      if (!isNaN(ts)) {
        const diffMin = Math.max(0, Math.floor((Date.now() - ts) / 60000));
        if (diffMin < 60) updEl.textContent = Math.max(1, diffMin) + " " + txt("min-ago", "m ago");
        else if (diffMin < 1440) updEl.textContent = Math.floor(diffMin / 60) + " " + txt("hour-ago", "h ago");
        else if (diffMin < 43200) updEl.textContent = Math.floor(diffMin / 1440) + " " + txt("day-ago", "d ago");
        else updEl.textContent = iso.slice(0, 10);
      }
    }
  }

  /* Smooth Typewriter (starts with first visible word slice to avoid empty cursor bar) */
  function initTyped() {
    clearTimeout(typedTimer);
    const el = doc.getElementById("sl-typed");
    if (!el || reduced || body.getAttribute("data-typed") === "0") return;
    const full = el.getAttribute("data-text") || el.textContent || "";
    if (!full) return;
    let i = Math.min(full.length, 3);
    el.textContent = full.slice(0, i);
    if (i >= full.length) return;
    function tick() {
      i++;
      el.textContent = full.slice(0, i);
      if (i < full.length) typedTimer = setTimeout(tick, 44);
    }
    typedTimer = setTimeout(tick, 180);
  }

  /* Mobile Drawer */
  const drawer = doc.getElementById("sl-mobile-drawer");
  const setDrawer = (open) => {
    if (!drawer) return;
    if (open) lastFocus = doc.activeElement;
    drawer.classList.toggle("is-open", open);
    drawer.setAttribute("aria-hidden", String(!open));
    syncScrollLock();
    if (!open && lastFocus && lastFocus.focus) { try { lastFocus.focus(); } catch {} lastFocus = null; }
  };
  const menuOpen = doc.getElementById("sl-menu-open");
  if (menuOpen) menuOpen.addEventListener("click", () => setDrawer(true));
  doc.querySelectorAll("[data-close-drawer]").forEach((el) => el.addEventListener("click", () => setDrawer(false)));

  /* Live Search Modal */
  const searchModal = doc.getElementById("sl-search-modal");
  const searchInput = doc.getElementById("sl-search-input");
  const searchResults = doc.getElementById("sl-search-results");
  let searchTimer = 0;
  function setSearch(open) {
    if (!searchModal) return;
    if (open) lastFocus = doc.activeElement;
    searchModal.classList.toggle("is-open", open);
    searchModal.setAttribute("aria-hidden", String(!open));
    syncScrollLock();
    if (open && searchInput) setTimeout(() => searchInput.focus(), 60);
    else if (!open && lastFocus && lastFocus.focus) { try { lastFocus.focus(); } catch {} lastFocus = null; }
  }
  doc.addEventListener("click", (e) => {
    if (e.target.closest("[data-open-search]")) setSearch(true);
    if (e.target.closest("[data-close-search]")) setSearch(false);
    const sp = e.target.closest(".pudding-sc-spoiler");
    if (sp) sp.classList.toggle("is-revealed");
  });
  function clearEl(el) { while (el.firstChild) el.removeChild(el.firstChild); }
  function itemURL(it) {
    if (it.type === "page") return "/pages/" + it.slug;
    if (it.type === "post") return "/posts/" + it.slug;
    return "/content/" + it.type + "/" + it.slug;
  }
  function termHref(tm) {
    const tax = (tm && tm.taxonomy_slug) || "";
    if (tax === "tag") return "/tag/" + tm.slug;
    if (!tax || tax === "category") return "/category/" + tm.slug;
    return "/taxonomy/" + tax + "/" + tm.slug;
  }
  function renderSearchResults(items) {
    if (!searchResults) return;
    clearEl(searchResults);
    if (!items || !items.length) {
      const p = doc.createElement("p"); p.className = "search-hint"; p.textContent = txt("search-empty", "No matching articles found");
      searchResults.appendChild(p); return;
    }
    items.forEach((it) => {
      const a = doc.createElement("a"); a.className = "search-item"; a.href = itemURL(it); a.setAttribute("data-pjax", "true");
      const st = doc.createElement("strong"); st.textContent = it.title || it.slug;
      const sm = doc.createElement("small"); sm.textContent = (it.published_at || it.created_at || "").slice(0, 10) + " · " + (it.type || "post");
      a.append(st, sm);
      if (it.excerpt) { const p = doc.createElement("p"); p.textContent = it.excerpt; a.appendChild(p); }
      searchResults.appendChild(a);
    });
  }
  if (searchInput) {
    searchInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        const q = searchInput.value.trim();
        if (q) { e.preventDefault(); loadPJAX("/search?q=" + encodeURIComponent(q), true); }
      }
    });
    searchInput.addEventListener("input", () => {
      clearTimeout(searchTimer);
      const q = searchInput.value.trim();
      if (!q) { clearEl(searchResults); return; }
      searchTimer = setTimeout(() => {
        clearEl(searchResults);
        const hint = doc.createElement("p"); hint.className = "search-hint"; hint.textContent = txt("search-loading", "Searching...");
        searchResults.appendChild(hint);
        fetch("/api/v1/public/contents?keyword=" + encodeURIComponent(q) + "&page_size=8")
          .then((r) => r.json())
          .then((j) => renderSearchResults(j && j.data ? j.data : []))
          .catch(() => renderSearchResults([]));
      }, 250);
    });
  }

  /* Multi-Image Gallery Lightbox */
  const lb = doc.getElementById("sl-lightbox");
  const lbImg = doc.getElementById("sl-lightbox-img");
  const lbPrev = doc.getElementById("sl-lb-prev");
  const lbNext = doc.getElementById("sl-lb-next");
  const lbCap = doc.getElementById("sl-lb-caption");
  const lbCnt = doc.getElementById("sl-lb-counter");
  function showLightboxAt(idx) {
    if (!lb || !lbImg || !lbItems.length) return;
    lbIndex = ((idx % lbItems.length) + lbItems.length) % lbItems.length;
    const it = lbItems[lbIndex];
    clearTimeout(lbTimer);
    lbImg.src = it.src;
    lbImg.alt = it.alt || "";
    if (lbCap) lbCap.textContent = it.alt || "";
    const multi = lbItems.length > 1;
    if (lbPrev) lbPrev.hidden = !multi;
    if (lbNext) lbNext.hidden = !multi;
    if (lbCnt) { lbCnt.hidden = !multi; lbCnt.textContent = (lbIndex + 1) + " / " + lbItems.length; }
    if (!lb.classList.contains("is-open")) {
      lastFocus = doc.activeElement;
      lb.classList.add("is-open");
      lb.setAttribute("aria-hidden", "false");
      syncScrollLock();
    }
  }
  function closeLightbox() {
    if (!lb || !lbImg) return;
    clearTimeout(lbTimer);
    lb.classList.remove("is-open");
    lb.setAttribute("aria-hidden", "true");
    syncScrollLock();
    lbTimer = setTimeout(() => { if (!lb.classList.contains("is-open")) lbImg.removeAttribute("src"); }, 240);
    if (lastFocus && lastFocus.focus) { try { lastFocus.focus(); } catch {} lastFocus = null; }
  }
  if (lb) {
    lb.addEventListener("click", (e) => {
      if (e.target.closest("#sl-lb-prev")) { e.stopPropagation(); showLightboxAt(lbIndex - 1); return; }
      if (e.target.closest("#sl-lb-next")) { e.stopPropagation(); showLightboxAt(lbIndex + 1); return; }
      closeLightbox();
    });
  }

  /* Keyboard Shortcuts */
  doc.addEventListener("keydown", (e) => {
    const tag = (e.target && e.target.tagName) || "";
    const editing = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || (e.target && e.target.isContentEditable);
    if (e.key === "/" && !editing && searchModal && !searchModal.classList.contains("is-open")) { e.preventDefault(); setSearch(true); }
    else if (e.key === "Escape") { setSearch(false); setDrawer(false); closeLightbox(); setSkin(false); }
    else if (lb && lb.classList.contains("is-open")) {
      if (e.key === "ArrowLeft") showLightboxAt(lbIndex - 1);
      else if (e.key === "ArrowRight") showLightboxAt(lbIndex + 1);
    } else if (e.key === "Enter" && e.target && e.target.classList && e.target.classList.contains("pudding-sc-spoiler")) {
      e.target.classList.toggle("is-revealed");
    }
  });

  /* Detached 3-Panel Skin Menu */
  const skinToggle = doc.getElementById("sl-skin-toggle");
  const skinDrawer = doc.getElementById("sl-skin-drawer");
  const sakuraBtn = doc.getElementById("sl-sakura-toggle");
  function setSkin(open) {
    if (!skinDrawer || !skinToggle) return;
    skinDrawer.classList.toggle("is-open", open);
    skinDrawer.setAttribute("aria-hidden", String(!open));
    skinToggle.setAttribute("aria-expanded", String(open));
  }
  if (skinToggle) skinToggle.addEventListener("click", (e) => { e.stopPropagation(); setSkin(!skinDrawer.classList.contains("is-open")); });
  doc.addEventListener("click", (e) => { if (skinDrawer && skinDrawer.classList.contains("is-open") && !e.target.closest(".floating-tools")) setSkin(false); });
  function syncSkinUI() {
    const pref = getThemePref();
    doc.querySelectorAll("[data-set-mode]").forEach((b) => b.classList.toggle("is-active", b.getAttribute("data-set-mode") === pref));
    const curAccent = (store.get("sl:accent") || getComputedStyle(root).getPropertyValue("--sl-accent").trim()).toUpperCase();
    doc.querySelectorAll(".swatch").forEach((b) => b.classList.toggle("is-active", (b.getAttribute("data-accent") || "").toUpperCase() === curAccent));
    const curPat = body.getAttribute("data-pattern") || body.getAttribute("data-default-pattern") || "plain";
    doc.querySelectorAll("[data-set-pattern]").forEach((b) => b.classList.toggle("is-active", b.getAttribute("data-set-pattern") === curPat));
    const curFont = root.getAttribute("data-font") || "sans";
    doc.querySelectorAll("[data-set-font]").forEach((b) => b.classList.toggle("is-active", b.getAttribute("data-set-font") === curFont));
    if (sakuraBtn) sakuraBtn.setAttribute("aria-checked", String(sakuraOn));
  }
  doc.querySelectorAll("[data-set-mode]").forEach((b) => b.addEventListener("click", () => { const m = b.getAttribute("data-set-mode") || "auto"; applyThemePref(m); store.set("sl:theme", m); syncSkinUI(); }));
  doc.querySelectorAll(".swatch").forEach((b) => b.addEventListener("click", () => { const c = b.getAttribute("data-accent"); if (!c) return; root.style.setProperty("--sl-accent", c); store.set("sl:accent", c); syncSkinUI(); }));
  doc.querySelectorAll("[data-set-pattern]").forEach((b) => b.addEventListener("click", () => { const p = b.getAttribute("data-set-pattern") || "plain"; body.setAttribute("data-pattern", p); store.set("sl:pattern", p); syncSkinUI(); }));
  doc.querySelectorAll("[data-set-font]").forEach((b) => b.addEventListener("click", () => { const f = b.getAttribute("data-set-font") || "sans"; root.setAttribute("data-font", f); store.set("sl:font", f); syncSkinUI(); }));
  if (sakuraBtn) sakuraBtn.addEventListener("click", () => { sakuraOn = !sakuraOn; store.set("sl:sakura", sakuraOn ? "1" : "0"); syncSkinUI(); if (sakuraOn) startSakura(); else stopSakura(); });

  /* Canvas 2D Sakura Petals */
  const canvas = doc.getElementById("sl-sakura-canvas");
  let petals = [];
  function resizeCanvas() { if (canvas) { canvas.width = window.innerWidth; canvas.height = window.innerHeight; } }
  function initPetals() {
    petals = [];
    const mobile = window.innerWidth < 768;
    const n = mobile ? 9 : 18;
    for (let i = 0; i < n; i++) petals.push({ x: Math.random() * window.innerWidth, y: Math.random() * window.innerHeight, r: (mobile ? 3 : 4) + Math.random() * (mobile ? 2.8 : 4.2), vy: 0.50 + Math.random() * 0.80, vx: -0.28 + Math.random() * 0.56, a: Math.random() * Math.PI * 2, va: 0.01 + Math.random() * 0.02, sw: 0.35 + Math.random() * 0.8 });
  }
  function drawSakura() {
    if (!canvas || !sakuraOn || reduced || doc.hidden) return;
    const ctx = canvas.getContext("2d"); ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (let i = 0; i < petals.length; i++) {
      const p = petals[i]; p.a += p.va; p.y += p.vy; p.x += p.vx + Math.sin(p.a) * p.sw;
      if (p.y > canvas.height + 12) { p.y = -12; p.x = Math.random() * canvas.width; }
      if (p.x > canvas.width + 12) p.x = -12; if (p.x < -12) p.x = canvas.width + 12;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a);
      ctx.fillStyle = "rgba(255,183,206,0.70)"; ctx.beginPath(); ctx.ellipse(0, 0, p.r, p.r * 0.58, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }
    sakuraRAF = requestAnimationFrame(drawSakura);
  }
  function startSakura() { if (!canvas || !sakuraOn || reduced || sakuraRAF) return; resizeCanvas(); if (!petals.length) initPetals(); sakuraRAF = requestAnimationFrame(drawSakura); }
  function stopSakura() { if (sakuraRAF) { cancelAnimationFrame(sakuraRAF); sakuraRAF = 0; } if (canvas) canvas.getContext("2d").clearRect(0, 0, canvas.width, canvas.height); }
  window.addEventListener("resize", resizeCanvas, { passive: true });
  doc.addEventListener("visibilitychange", () => { if (doc.hidden) stopSakura(); else startSakura(); });

  /* Inline SVG Helper */
  const SVG_NS = "http://www.w3.org/2000/svg";
  function mkSvg(paths, fill) {
    const s = doc.createElementNS(SVG_NS, "svg");
    s.setAttribute("viewBox", "0 0 24 24");
    paths.forEach(([tag, attrs]) => {
      const el = doc.createElementNS(SVG_NS, tag);
      Object.keys(attrs).forEach((k) => el.setAttribute(k, attrs[k]));
      if (fill) { el.setAttribute("fill", "currentColor"); el.setAttribute("stroke", "none"); }
      s.appendChild(el);
    });
    return s;
  }
  const ICON_COPY = [["rect", { x: "9", y: "9", width: "11", height: "11", rx: "2" }], ["path", { d: "M5 15V5a2 2 0 0 1 2-2h10" }]];
  const ICON_CHECK = [["path", { d: "M5 13l4 4L19 7" }]];
  const ICON_CLOCK = [["circle", { cx: "12", cy: "12", r: "9" }], ["path", { d: "M12 7v5l3 2" }]];
  const ICON_SPARK = [["path", { d: "M12 3l1.7 4.7L18.5 9.5l-4.8 1.8L12 16l-1.7-4.7L5.5 9.5l4.8-1.8L12 3z" }]];
  const ICON_SAKURA = [["path", { d: "M12 2c1.8 2.2 2.4 4.9 1.6 7.2 2.3-1 5-.6 7.2 1.2-2 2.1-4.7 2.9-7.1 2.2 1.2 2.2 1.1 4.9-.5 7.4-2.2-1.7-3.3-4.3-2.9-6.8-2 1.5-4.7 1.8-7.3.6 1.3-2.5 3.6-4 6.1-4-1.8-1.8-2.6-4.4-1.7-7.1 2.6.9 4.5 2.9 5 5.4" }]];

  function fallbackCopy(text) {
    try {
      const ta = doc.createElement("textarea");
      ta.value = text; ta.style.cssText = "position:fixed;opacity:0;top:-999px";
      doc.body.appendChild(ta); ta.select();
      const ok = doc.execCommand("copy");
      doc.body.removeChild(ta);
      return ok;
    } catch { return false; }
  }

  /* macOS Code Blocks with Icon Copy & Chroma Line-Number Alignment */
  function enhanceCodeBlocks() {
    if (body.getAttribute("data-mac-bar") === "0") return;
    doc.querySelectorAll(".entry-content pre").forEach((pre) => {
      if (pre.closest(".sl-code-wrap")) return;
      const code = pre.querySelector("code");
      const m = code && code.className ? code.className.match(/language-([\w-]+)/) : null;
      const rawText = ((code || pre).textContent || "").replace(/\r?\n$/, "");
      const lineNodes = code ? code.querySelectorAll(".line") : [];
      const lineCount = lineNodes.length ? lineNodes.length : Math.max(1, rawText.split(/\r?\n/).length);
      const wrap = doc.createElement("div"); wrap.className = "sl-code-wrap";
      const bar = doc.createElement("div"); bar.className = "sl-code-bar";
      const dots = doc.createElement("span"); dots.className = "mac-dots"; dots.append(doc.createElement("i"), doc.createElement("i"), doc.createElement("i"));
      const lang = doc.createElement("span"); lang.className = "code-lang"; lang.textContent = m ? m[1] : "code";
      const btn = doc.createElement("button"); btn.type = "button"; btn.className = "code-copy";
      btn.setAttribute("aria-label", txt("copy", "Copy")); btn.title = txt("copy", "Copy");
      btn.appendChild(mkSvg(ICON_COPY));
      const setCopied = (ok) => {
        clearEl(btn); btn.appendChild(mkSvg(ok ? ICON_CHECK : ICON_COPY));
        btn.classList.toggle("is-copied", ok);
        btn.title = ok ? txt("copied", "Copied") : txt("copy-failed", "Copy failed");
        setTimeout(() => { clearEl(btn); btn.appendChild(mkSvg(ICON_COPY)); btn.classList.remove("is-copied"); btn.title = txt("copy", "Copy"); }, 1600);
      };
      btn.addEventListener("click", () => {
        if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(rawText).then(() => setCopied(true), () => setCopied(fallbackCopy(rawText)));
        else setCopied(fallbackCopy(rawText));
      });
      bar.append(dots, lang, btn);
      const codeBody = doc.createElement("div"); codeBody.className = "sl-code-body";
      const gutter = doc.createElement("pre"); gutter.className = "code-lines"; gutter.setAttribute("aria-hidden", "true");
      gutter.textContent = Array.from({ length: lineCount }, (_, idx) => idx + 1).join("\n");
      pre.parentNode.insertBefore(wrap, pre);
      codeBody.append(gutter, pre);
      wrap.append(bar, codeBody);
    });
  }

  function syncTOC() {
    if (!tocItems.length) return;
    let active = tocItems[0];
    for (let i = 0; i < tocItems.length; i++) {
      if (tocItems[i].h.getBoundingClientRect().top <= 116) active = tocItems[i];
      else break;
    }
    tocItems.forEach((it) => it.a.classList.toggle("is-active", it === active));
  }

  function initTOC() {
    tocItems = [];
    const links = doc.querySelectorAll(".sl-toc .toc-list a");
    links.forEach((a) => {
      const id = decodeURIComponent((a.getAttribute("href") || "").slice(1));
      const h = id && doc.getElementById(id);
      if (h) tocItems.push({ a, h });
    });
    syncTOC();
  }

  function observeCards() {
    if (cardObserver) { cardObserver.disconnect(); cardObserver = null; }
    const pending = doc.querySelectorAll(".sl-post-card:not(.is-revealed)");
    if (!pending.length) return;
    if (!("IntersectionObserver" in window)) { pending.forEach((c) => c.classList.add("is-revealed")); return; }
    cardObserver = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add("is-revealed"); cardObserver.unobserve(en.target); } });
    }, { threshold: 0.08 });
    pending.forEach((c) => cardObserver.observe(c));
  }

  /* SSR-Identical AJAX Post Card */
  function appendPostCard(list, it) {
    const art = doc.createElement("article"); art.className = "sl-post-card";
    const url = "/posts/" + it.slug;
    const media = doc.createElement("a"); media.className = "sl-post-media"; media.href = url; media.setAttribute("data-pjax", "true"); media.setAttribute("aria-label", it.title || "");
    if (it.cover_url) { const img = doc.createElement("img"); img.src = it.cover_url; img.alt = it.title || ""; img.loading = "lazy"; img.decoding = "async"; media.appendChild(img); }
    else { const ph = doc.createElement("div"); ph.className = "cover-placeholder"; ph.appendChild(mkSvg(ICON_SAKURA, true)); media.appendChild(ph); }
    const date = doc.createElement("div"); date.className = "post-date";
    date.appendChild(mkSvg(ICON_CLOCK));
    const ds = doc.createElement("span"); ds.textContent = txt("published", "Published") + " " + (it.published_at || it.created_at || "").slice(0, 10);
    date.appendChild(ds);
    if (it.pinned) { const pb = doc.createElement("span"); pb.className = "pin-badge"; pb.textContent = txt("pinned", "Pinned"); date.appendChild(pb); }
    const pills = doc.createElement("div"); pills.className = "post-meta-pills";
    if (it.terms && it.terms.length) it.terms.forEach((tm) => {
      const tl = doc.createElement("a"); tl.className = "meta-pill meta-term"; tl.href = termHref(tm); tl.setAttribute("data-pjax", "true"); tl.textContent = tm.name; pills.appendChild(tl);
    });
    const content = doc.createElement("div"); content.className = "sl-post-body";
    const h3 = doc.createElement("h3"); h3.className = "sl-post-title";
    const titleA = doc.createElement("a"); titleA.href = url; titleA.setAttribute("data-pjax", "true"); titleA.textContent = it.title || it.slug;
    h3.appendChild(titleA); content.appendChild(h3);
    if (body.getAttribute("data-show-excerpt") !== "0" && it.excerpt) {
      const ex = doc.createElement("p"); ex.className = "sl-post-excerpt";
      const badge = doc.createElement("span"); badge.className = "excerpt-badge";
      badge.appendChild(mkSvg(ICON_SPARK)); badge.appendChild(doc.createTextNode(txt("excerpt", "Excerpt")));
      ex.append(badge, doc.createTextNode(it.excerpt)); content.appendChild(ex);
    }
    const dots = doc.createElement("a"); dots.className = "post-more-dots"; dots.href = url; dots.setAttribute("data-pjax", "true");
    dots.append(doc.createElement("span"), doc.createElement("span"), doc.createElement("span"));
    content.appendChild(dots);
    art.append(media, date, pills, content);
    list.appendChild(art);
    observeCards();
  }

  function swapRandomCover(heroBg) {
    const api = heroBg.getAttribute("data-random-api");
    const imgEl = doc.getElementById("sl-hero-bg-img");
    if (!api || !imgEl) return;
    const url = api + (api.includes("?") ? "&" : "?") + "t=" + Date.now();
    const probe = new Image();
    probe.onload = () => { heroBg.style.opacity = "0.55"; setTimeout(() => { imgEl.src = url; heroBg.style.opacity = "1"; }, 120); };
    probe.src = url;
  }

  function initPage() {
    syncScroll();
    syncSkinUI();
    updateStatsAndUptime();
    initTyped();
    enhanceCodeBlocks();
    initTOC();
    observeCards();

    const down = doc.getElementById("sl-scroll-down");
    const target = doc.getElementById("content");
    if (down && target) down.addEventListener("click", () => target.scrollIntoView({ behavior: "smooth" }));
    const heroBg = doc.getElementById("sl-hero-bg");
    const nextCover = doc.getElementById("sl-next-cover");
    const prevCover = doc.getElementById("sl-prev-cover");
    if (nextCover && heroBg) nextCover.addEventListener("click", () => swapRandomCover(heroBg));
    if (prevCover && heroBg) prevCover.addEventListener("click", () => swapRandomCover(heroBg));
    const vid = doc.getElementById("sl-hero-video");
    const vtog = doc.getElementById("sl-video-toggle");
    const vmute = doc.getElementById("sl-video-mute");
    if (vid && vtog) vtog.addEventListener("click", () => { if (vid.paused) vid.play(); else vid.pause(); });
    if (vid && vmute) vmute.addEventListener("click", () => { vid.muted = !vid.muted; });

    const moreBtn = doc.getElementById("sl-load-more");
    const postList = doc.getElementById("sl-post-list");
    if (moreBtn && postList) moreBtn.addEventListener("click", () => {
      if (moreBtn.classList.contains("is-loading")) return;
      const next = parseInt(moreBtn.getAttribute("data-next-page"), 10) || 2;
      const total = parseInt(moreBtn.getAttribute("data-total-pages"), 10) || next;
      const ps = parseInt(moreBtn.getAttribute("data-page-size"), 10) || 10;
      const lbl = moreBtn.querySelector(".more-label");
      moreBtn.classList.add("is-loading");
      if (lbl) lbl.textContent = txt("loading", "Loading...");
      fetch("/api/v1/public/contents?type=post&page=" + next + "&page_size=" + ps)
        .then((r) => r.json())
        .then((j) => {
          const items = j && j.data ? j.data : [];
          items.forEach((it) => appendPostCard(postList, it));
          moreBtn.classList.remove("is-loading");
          if (next >= total || !items.length) { if (lbl) lbl.textContent = txt("no-more", "You reached the end"); moreBtn.disabled = true; }
          else { moreBtn.setAttribute("data-next-page", String(next + 1)); if (lbl) lbl.textContent = txt("load-more", "Older Posts"); }
        })
        .catch(() => { moreBtn.classList.remove("is-loading"); if (lbl) lbl.textContent = txt("load-more", "Older Posts"); });
    });

    lbItems = [];
    if (body.getAttribute("data-lightbox") !== "0") {
      doc.querySelectorAll(".entry-content img, .memoir-cover img").forEach((img) => {
        const idx = lbItems.length;
        lbItems.push({ src: img.currentSrc || img.src, alt: img.alt || "" });
        img.addEventListener("click", () => showLightboxAt(idx));
      });
    }

    const likeBtn = doc.getElementById("sl-like-btn");
    if (likeBtn) likeBtn.addEventListener("click", () => {
      const id = likeBtn.getAttribute("data-content-id"); if (!id) return;
      fetch("/api/v1/plugins/post-engagement/like/" + encodeURIComponent(id), { method: "POST" })
        .then((r) => r.json())
        .then((j) => {
          const likes = j && j.data ? j.data.likes : null;
          if (likes === null || likes === undefined) return;
          likeBtn.classList.add("is-liked", "is-pop");
          const c = doc.getElementById("sl-like-count"); if (c) c.textContent = String(likes);
          doc.querySelectorAll(".pudding-like-count").forEach((el) => { el.textContent = String(likes); });
          setTimeout(() => likeBtn.classList.remove("is-pop"), 400);
        }).catch(() => {});
    });

    const donateBtn = doc.getElementById("sl-donate-btn");
    const donatePop = doc.getElementById("sl-donate-pop");
    if (donateBtn && donatePop) donateBtn.addEventListener("click", () => {
      const open = donatePop.classList.toggle("is-open");
      donateBtn.setAttribute("aria-expanded", String(open));
      donatePop.setAttribute("aria-hidden", String(!open));
    });

    const postAfter = doc.getElementById("sl-post-after");
    const cmtToggle = doc.getElementById("sl-comments-toggle");
    if (cmtToggle && postAfter) {
      const setOpen = (open) => { postAfter.classList.toggle("comments-open", open); cmtToggle.setAttribute("aria-expanded", String(open)); };
      cmtToggle.addEventListener("click", () => setOpen(!postAfter.classList.contains("comments-open")));
      if (location.hash === "#comments") {
        setOpen(true);
        const cEl = doc.getElementById("comments");
        if (cEl) setTimeout(() => cEl.scrollIntoView({ behavior: "smooth" }), 60);
      }
    }

    doc.querySelectorAll(".archive-toggle").forEach((btn) => btn.addEventListener("click", () => {
      const open = btn.closest(".archive-node").classList.toggle("is-open");
      btn.setAttribute("aria-expanded", String(open));
    }));
    const toggleAll = doc.getElementById("sl-archive-toggle-all");
    if (toggleAll) toggleAll.addEventListener("click", () => {
      const nodes = doc.querySelectorAll(".archive-node");
      const anyClosed = Array.from(nodes).some((n) => !n.classList.contains("is-open"));
      nodes.forEach((n) => { n.classList.toggle("is-open", anyClosed); const b = n.querySelector(".archive-toggle"); if (b) b.setAttribute("aria-expanded", String(anyClosed)); });
    });

    doc.querySelectorAll(".bgm-progress").forEach((el) => {
      const p = parseFloat(el.getAttribute("data-progress")) || 0;
      const t = parseFloat(el.getAttribute("data-total")) || 0;
      const bar = el.querySelector(".bgm-bar span"); if (bar) bar.style.width = (t > 0 ? Math.min(100, Math.round((p / t) * 100)) : 0) + "%";
    });
    doc.querySelectorAll("[data-bgm-filter]").forEach((tab) => tab.addEventListener("click", () => {
      const f = tab.getAttribute("data-bgm-filter");
      doc.querySelectorAll("[data-bgm-filter]").forEach((b) => b.classList.toggle("is-active", b === tab));
      doc.querySelectorAll(".bgm-card").forEach((card) => { card.hidden = f !== "all" && card.getAttribute("data-status") !== f; });
    }));

    const curPath = location.pathname;
    doc.querySelectorAll(".nav-link").forEach((a) => a.classList.toggle("is-active", a.getAttribute("href") === curPath));
  }

  /* PJAX Engine (AbortController, body class / meta sync, hash-safe popstate, lifecycle events) */
  function runInlineScripts(container) {
    container.querySelectorAll("script").forEach((old) => {
      if (old.src) return;
      const s = doc.createElement("script"); s.textContent = old.textContent; old.parentNode.replaceChild(s, old);
    });
  }
  function loadPJAX(url, push) {
    setSearch(false); setDrawer(false);
    if (pjaxCtrl) pjaxCtrl.abort();
    pjaxCtrl = typeof AbortController !== "undefined" ? new AbortController() : null;
    if (pjaxBar) { pjaxBar.classList.remove("is-done"); pjaxBar.classList.add("is-loading"); }
    doc.dispatchEvent(new CustomEvent("sl:pjax:before", { detail: { url } }));
    fetch(url, { headers: { "X-PJAX": "true" }, signal: pjaxCtrl ? pjaxCtrl.signal : undefined })
      .then((res) => { if (!res.ok) throw new Error("HTTP " + res.status); return res.text(); })
      .then((html) => {
        const parsed = new DOMParser().parseFromString(html, "text/html");
        const nextMain = parsed.getElementById("pjax-container");
        const curMain = doc.getElementById("pjax-container");
        if (!nextMain || !curMain) { location.href = url; return; }
        curMain.innerHTML = nextMain.innerHTML;
        curMain.setAttribute("data-page", nextMain.getAttribute("data-page") || "inner");
        const nt = parsed.querySelector("title"); if (nt) doc.title = nt.textContent;
        const bcTpl = parsed.getElementById("sl-pjax-body-class");
        const isHero = bcTpl ? bcTpl.content.textContent.trim().includes("is-hero-page") : false;
        body.classList.toggle("is-hero-page", isHero);
        const mdTpl = parsed.getElementById("sl-pjax-meta-desc");
        const metaDesc = doc.querySelector('meta[name="description"]');
        if (metaDesc && mdTpl) metaDesc.setAttribute("content", mdTpl.content.textContent.trim());
        const navTpl = parsed.getElementById("sl-pjax-nav-title");
        if (navTitle) navTitle.textContent = navTpl ? navTpl.content.textContent.trim() : "";
        if (push) history.pushState({ pjax: true }, "", url);
        lastPath = location.pathname + location.search;
        runInlineScripts(curMain);
        initPage();
        if (!location.hash) window.scrollTo({ top: 0, behavior: "instant" });
        if (pjaxBar) { pjaxBar.classList.remove("is-loading"); pjaxBar.classList.add("is-done"); setTimeout(() => pjaxBar.classList.remove("is-done"), 260); }
        doc.dispatchEvent(new CustomEvent("sl:pjax:after", { detail: { url } }));
      })
      .catch((err) => {
        if (err && err.name === "AbortError") return;
        if (pjaxBar) pjaxBar.classList.remove("is-loading");
        location.href = url;
      });
  }

  doc.addEventListener("click", (e) => {
    const a = e.target.closest("a[data-pjax='true']");
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target === "_blank" || a.origin !== location.origin) return;
    e.preventDefault(); loadPJAX(a.href, true);
  });
  window.addEventListener("popstate", () => {
    const cur = location.pathname + location.search;
    if (cur === lastPath) return;
    loadPJAX(location.href, false);
  });

  initPage();
  startSakura();
})();
