/* Sakuralight-Pudding Theme for PuddingCMS (GPL-3.0, Zero Dependencies Vanilla ES2020) */
(function () {
  "use strict";
  const doc = document, root = doc.documentElement, body = doc.body;
  const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const txt = (k, fb) => body.getAttribute("data-t-" + k) || fb;
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch {} }
  };

  let tocObserver = null;
  let cardObserver = null;
  let typedTimer = 0;
  let sakuraRAF = 0;
  let sakuraOn = body.getAttribute("data-sakura") !== "0";
  const savedSakura = store.get("sl:sakura");
  if (savedSakura === "0" || savedSakura === "1") sakuraOn = savedSakura === "1";

  const readBar = doc.getElementById("sl-read-progress");
  const backTop = doc.getElementById("sl-back-top");
  const navPill = doc.getElementById("sl-nav-pill");
  const navTitle = doc.getElementById("sl-nav-article-title");

  function syncScroll() {
    const y = window.scrollY || root.scrollTop || 0;
    const h = Math.max(1, root.scrollHeight - window.innerHeight);
    const pct = Math.min(1, y / h);
    if (backTop) backTop.classList.toggle("is-visible", y > 240);
    if (readBar) readBar.style.width = (pct * 100).toFixed(1) + "%";
    // Scroll-swap: article title replaces nav links when scrolled
    if (navPill) {
      const hasTitle = navTitle && navTitle.textContent.trim() !== "";
      navPill.classList.toggle("is-swapped", hasTitle && y > 160);
    }
  }

  let scrollTick = false;
  window.addEventListener("scroll", () => {
    if (scrollTick) return;
    scrollTick = true;
    requestAnimationFrame(() => { syncScroll(); scrollTick = false; });
  }, { passive: true });
  if (backTop) backTop.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));

  /* Live Site Uptime & Relative Update Time */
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
        if (diffMin < 60) updEl.textContent = Math.max(1, diffMin) + "m ago";
        else if (diffMin < 1440) updEl.textContent = Math.floor(diffMin / 60) + "h ago";
        else if (diffMin < 43200) updEl.textContent = Math.floor(diffMin / 1440) + "d ago";
        else updEl.textContent = iso.slice(0, 10);
      }
    }
  }

  /* Typewriter Subtitle Effect */
  function initTyped() {
    clearTimeout(typedTimer);
    const el = doc.getElementById("sl-typed");
    if (!el || reduced || body.getAttribute("data-typed") === "0") return;
    const full = el.getAttribute("data-text") || el.textContent || "";
    if (!full) return;
    let i = 0;
    el.textContent = "";
    function tick() {
      i++;
      el.textContent = full.slice(0, i);
      if (i < full.length) typedTimer = setTimeout(tick, 48);
    }
    typedTimer = setTimeout(tick, 220);
  }

  /* Mobile Drawer */
  const drawer = doc.getElementById("sl-mobile-drawer");
  const setDrawer = (open) => {
    if (!drawer) return;
    drawer.classList.toggle("is-open", open);
    drawer.setAttribute("aria-hidden", String(!open));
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
    searchModal.classList.toggle("is-open", open);
    searchModal.setAttribute("aria-hidden", String(!open));
    if (open && searchInput) setTimeout(() => searchInput.focus(), 60);
  }
  doc.addEventListener("click", (e) => {
    if (e.target.closest("[data-open-search]")) setSearch(true);
    if (e.target.closest("[data-close-search]")) setSearch(false);
  });
  function clearEl(el) { while (el.firstChild) el.removeChild(el.firstChild); }
  function itemURL(it) {
    if (it.type === "page") return "/pages/" + it.slug;
    if (it.type === "post") return "/posts/" + it.slug;
    return "/content/" + it.type + "/" + it.slug;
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

  /* Lightbox */
  const lb = doc.getElementById("sl-lightbox");
  const lbImg = doc.getElementById("sl-lightbox-img");
  let lbTimer = 0;
  function setLightbox(src, alt) {
    if (!lb || !lbImg) return;
    clearTimeout(lbTimer);
    if (src) { lbImg.src = src; lbImg.alt = alt || ""; lb.classList.add("is-open"); lb.setAttribute("aria-hidden", "false"); }
    else { lb.classList.remove("is-open"); lb.setAttribute("aria-hidden", "true"); lbTimer = setTimeout(() => { if (!lb.classList.contains("is-open")) lbImg.removeAttribute("src"); }, 240); }
  }
  if (lb) lb.addEventListener("click", () => setLightbox(""));

  /* Keyboard Shortcuts */
  doc.addEventListener("keydown", (e) => {
    const tag = (e.target && e.target.tagName) || "";
    const editing = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || (e.target && e.target.isContentEditable);
    if (e.key === "/" && !editing && searchModal && !searchModal.classList.contains("is-open")) { e.preventDefault(); setSearch(true); }
    else if (e.key === "Escape") { setSearch(false); setDrawer(false); setLightbox(""); setSkin(false); }
  });

  /* Horizontal 3-Panel Skin Menu */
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
    const curMode = root.getAttribute("data-theme") || "light";
    doc.querySelectorAll("[data-set-mode]").forEach((b) => b.classList.toggle("is-active", b.getAttribute("data-set-mode") === curMode));
    const curAccent = (store.get("sl:accent") || getComputedStyle(root).getPropertyValue("--sl-accent").trim()).toUpperCase();
    doc.querySelectorAll(".swatch").forEach((b) => b.classList.toggle("is-active", (b.getAttribute("data-accent") || "").toUpperCase() === curAccent));
    const curPat = body.getAttribute("data-pattern") || body.getAttribute("data-default-pattern") || "plain";
    doc.querySelectorAll("[data-set-pattern]").forEach((b) => b.classList.toggle("is-active", b.getAttribute("data-set-pattern") === curPat));
    const curFont = root.getAttribute("data-font") || "sans";
    doc.querySelectorAll("[data-set-font]").forEach((b) => b.classList.toggle("is-active", b.getAttribute("data-set-font") === curFont));
    if (sakuraBtn) sakuraBtn.setAttribute("aria-checked", String(sakuraOn));
  }
  doc.querySelectorAll("[data-set-mode]").forEach((b) => b.addEventListener("click", () => { const m = b.getAttribute("data-set-mode") || "light"; root.setAttribute("data-theme", m); store.set("sl:theme", m); syncSkinUI(); }));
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
    for (let i = 0; i < 18; i++) petals.push({ x: Math.random() * window.innerWidth, y: Math.random() * window.innerHeight, r: 4 + Math.random() * 4.5, vy: 0.55 + Math.random() * 0.9, vx: -0.3 + Math.random() * 0.6, a: Math.random() * Math.PI * 2, va: 0.01 + Math.random() * 0.02, sw: 0.4 + Math.random() * 0.9 });
  }
  function drawSakura() {
    if (!canvas || !sakuraOn || reduced || doc.hidden) return;
    const ctx = canvas.getContext("2d"); ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (let i = 0; i < petals.length; i++) {
      const p = petals[i]; p.a += p.va; p.y += p.vy; p.x += p.vx + Math.sin(p.a) * p.sw;
      if (p.y > canvas.height + 12) { p.y = -12; p.x = Math.random() * canvas.width; }
      if (p.x > canvas.width + 12) p.x = -12; if (p.x < -12) p.x = canvas.width + 12;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a);
      ctx.fillStyle = "rgba(255,183,206,0.72)"; ctx.beginPath(); ctx.ellipse(0, 0, p.r, p.r * 0.58, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }
    sakuraRAF = requestAnimationFrame(drawSakura);
  }
  function startSakura() { if (!canvas || !sakuraOn || reduced || sakuraRAF) return; resizeCanvas(); if (!petals.length) initPetals(); sakuraRAF = requestAnimationFrame(drawSakura); }
  function stopSakura() { if (sakuraRAF) { cancelAnimationFrame(sakuraRAF); sakuraRAF = 0; } if (canvas) canvas.getContext("2d").clearRect(0, 0, canvas.width, canvas.height); }
  window.addEventListener("resize", resizeCanvas, { passive: true });
  doc.addEventListener("visibilitychange", () => { if (doc.hidden) stopSakura(); else startSakura(); });

  /* macOS Code Blocks with Traffic Lights, Centered Language & Line Numbers */
  function enhanceCodeBlocks() {
    if (body.getAttribute("data-mac-bar") === "0") return;
    doc.querySelectorAll(".entry-content pre").forEach((pre) => {
      if (pre.closest(".sl-code-wrap")) return;
      const code = pre.querySelector("code");
      const m = code && code.className ? code.className.match(/language-([\w-]+)/) : null;
      const rawText = ((code || pre).textContent || "").replace(/\r?\n$/, "");
      const lineCount = Math.max(1, rawText.split(/\r?\n/).length);
      const wrap = doc.createElement("div"); wrap.className = "sl-code-wrap";
      const bar = doc.createElement("div"); bar.className = "sl-code-bar";
      const dots = doc.createElement("span"); dots.className = "mac-dots"; dots.append(doc.createElement("i"), doc.createElement("i"), doc.createElement("i"));
      const lang = doc.createElement("span"); lang.className = "code-lang"; lang.textContent = m ? m[1] : "code";
      const btn = doc.createElement("button"); btn.type = "button"; btn.className = "code-copy"; btn.textContent = txt("copy", "Copy");
      btn.addEventListener("click", () => {
        if (navigator.clipboard) navigator.clipboard.writeText(rawText).catch(() => {});
        btn.textContent = txt("copied", "Copied");
        setTimeout(() => { btn.textContent = txt("copy", "Copy"); }, 1600);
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

  function initTOC() {
    if (tocObserver) { tocObserver.disconnect(); tocObserver = null; }
    const links = doc.querySelectorAll(".sl-toc .toc-list a");
    if (!links.length || !("IntersectionObserver" in window)) return;
    const byId = {}, targets = [];
    links.forEach((a) => {
      const id = decodeURIComponent((a.getAttribute("href") || "").slice(1));
      const h = id && doc.getElementById(id);
      if (h) { byId[id] = a; targets.push(h); }
    });
    if (!targets.length) return;
    tocObserver = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) { links.forEach((a) => a.classList.remove("is-active")); if (byId[en.target.id]) byId[en.target.id].classList.add("is-active"); }
      });
    }, { rootMargin: "-76px 0px -65% 0px", threshold: 0.1 });
    targets.forEach((t) => tocObserver.observe(t));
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

  function appendPostCard(list, it) {
    const art = doc.createElement("article"); art.className = "sl-post-card";
    const url = "/posts/" + it.slug;
    const media = doc.createElement("a"); media.className = "sl-post-media"; media.href = url; media.setAttribute("data-pjax", "true"); media.setAttribute("aria-label", it.title || "");
    if (it.cover_url) { const img = doc.createElement("img"); img.src = it.cover_url; img.alt = it.title || ""; img.loading = "lazy"; img.decoding = "async"; media.appendChild(img); }
    else { const ph = doc.createElement("div"); ph.className = "cover-placeholder"; media.appendChild(ph); }
    const date = doc.createElement("div"); date.className = "post-date";
    date.textContent = txt("published", "Published") + " " + (it.published_at || it.created_at || "").slice(0, 10);
    if (it.pinned) { const pb = doc.createElement("span"); pb.className = "pin-badge"; pb.textContent = txt("pinned", "Pinned"); date.appendChild(pb); }
    const pills = doc.createElement("div"); pills.className = "post-meta-pills";
    if (it.terms && it.terms.length) it.terms.forEach((tm) => {
      const tl = doc.createElement("a"); tl.className = "meta-pill meta-term"; tl.href = "/category/" + tm.slug; tl.setAttribute("data-pjax", "true"); tl.textContent = tm.name; pills.appendChild(tl);
    });
    const content = doc.createElement("div"); content.className = "sl-post-body";
    const h3 = doc.createElement("h3"); h3.className = "sl-post-title";
    const titleA = doc.createElement("a"); titleA.href = url; titleA.setAttribute("data-pjax", "true"); titleA.textContent = it.title || it.slug;
    h3.appendChild(titleA); content.appendChild(h3);
    if (it.excerpt) {
      const ex = doc.createElement("p"); ex.className = "sl-post-excerpt";
      const badge = doc.createElement("span"); badge.className = "excerpt-badge"; badge.textContent = txt("excerpt", "Excerpt");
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
    if (!api) return;
    const url = api + (api.includes("?") ? "&" : "?") + "t=" + Date.now();
    const img = new Image();
    img.onload = () => { heroBg.style.opacity = "0.55"; setTimeout(() => { heroBg.style.backgroundImage = "url('" + url + "')"; heroBg.style.opacity = "1"; }, 120); };
    img.src = url;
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

    if (body.getAttribute("data-lightbox") !== "0") {
      doc.querySelectorAll(".entry-content img, .memoir-cover img").forEach((img) => img.addEventListener("click", () => setLightbox(img.currentSrc || img.src, img.alt)));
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

    const cmtToggle = doc.getElementById("sl-comments-toggle");
    const cmtPanel = doc.getElementById("sl-comments-panel");
    if (cmtToggle && cmtPanel) cmtToggle.addEventListener("click", () => {
      const open = cmtPanel.classList.toggle("is-open");
      cmtToggle.setAttribute("aria-expanded", String(open));
    });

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

  /* PJAX Navigation (with scroll-swap article title sync) */
  function runInlineScripts(container) {
    container.querySelectorAll("script").forEach((old) => {
      if (old.src) return;
      const s = doc.createElement("script"); s.textContent = old.textContent; old.parentNode.replaceChild(s, old);
    });
  }
  function loadPJAX(url, push) {
    setSearch(false); setDrawer(false);
    fetch(url, { headers: { "X-PJAX": "true" } })
      .then((res) => { if (!res.ok) throw new Error("HTTP " + res.status); return res.text(); })
      .then((html) => {
        const parsed = new DOMParser().parseFromString(html, "text/html");
        const nextMain = parsed.getElementById("pjax-container");
        const curMain = doc.getElementById("pjax-container");
        if (!nextMain || !curMain) { location.href = url; return; }
        curMain.innerHTML = nextMain.innerHTML;
        curMain.setAttribute("data-page", nextMain.getAttribute("data-page") || "inner");
        const nt = parsed.querySelector("title"); if (nt) doc.title = nt.textContent;
        const pjaxNavTpl = parsed.getElementById("sl-pjax-nav-title");
        if (navTitle) navTitle.textContent = pjaxNavTpl ? pjaxNavTpl.textContent.trim() : "";
        if (push) history.pushState({ pjax: true }, "", url);
        runInlineScripts(curMain);
        initPage();
        window.scrollTo({ top: 0, behavior: "instant" });
      })
      .catch(() => { location.href = url; });
  }

  doc.addEventListener("click", (e) => {
    const a = e.target.closest("a[data-pjax='true']");
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target === "_blank" || a.origin !== location.origin) return;
    e.preventDefault(); loadPJAX(a.href, true);
  });
  window.addEventListener("popstate", () => loadPJAX(location.href, false));

  initPage();
  startSakura();
})();
