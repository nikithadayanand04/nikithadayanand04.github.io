/* Nikitha Dayanand — interactions. No dependencies. */
(() => {
  "use strict";

  const root = document.documentElement;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const cfg = window.SITE_CONFIG || {};

  /* ---------------------------------------------------------------
     1. Config-driven links (never render a broken link)
  --------------------------------------------------------------- */
  const valid = (v) => typeof v === "string" && v.trim() !== "";

  $$("[data-config]").forEach((a) => {
    const key = a.dataset.config;
    const value = cfg[key];
    const li = a.closest("li");
    if (!valid(value)) { if (li && key !== "github") li.hidden = true; return; }
    if (key === "email") {
      a.href = "mailto:" + value.trim();
      const label = $(".clink__email", a);
      if (label) label.textContent = value.trim();
    } else {
      a.href = value.trim();
    }
    if (li) li.hidden = false;
  });

  $$("[data-repo-key]").forEach((slot) => {
    const url = (cfg.repos || {})[slot.dataset.repoKey];
    if (!valid(url)) return;
    const a = document.createElement("a");
    a.className = slot.className;
    a.href = url.trim();
    a.target = "_blank";
    a.rel = "noopener";
    while (slot.firstChild) a.appendChild(slot.firstChild);
    const label = $(".mono", a);
    if (label) label.textContent = "Repo ↗";
    slot.replaceWith(a);
  });

  /* ---------------------------------------------------------------
     2. Intro curtain — a counter from 0.0000 to 1.0000
  --------------------------------------------------------------- */
  const curtain = $(".curtain");
  const seen = sessionStorage.getItem("nd-intro") === "1";

  /* Typed greeting: "Hi, I'm Nikitha Dayanand" */
  const typeInto = (el, delay = 0, speed = 55) => {
    if (!el) return;
    const text = el.dataset.text || el.textContent;
    if (reduce) { el.textContent = text; return; }
    el.textContent = "";
    let i = 0;
    const step = () => {
      el.textContent = text.slice(0, ++i);
      if (i < text.length) setTimeout(step, speed + (text[i - 1] === "," ? 220 : 0));
    };
    setTimeout(step, delay);
  };
  const heroType = $(".hero__hello .type");
  if (heroType && !reduce) heroType.textContent = "";

  const reveal = () => {
    root.classList.add("is-ready");
    typeInto(heroType, 900);
    setTimeout(() => root.classList.add("is-done"), 1300);
    requestAnimationFrame(drawLines);
  };

  if (!curtain || reduce || seen) {
    root.classList.add("is-ready", "is-done");
    typeInto(heroType, 700);
    requestAnimationFrame(drawLines);
  } else {
    const count = $(".curtain__count", curtain);
    const bar = $(".curtain__bar i", curtain);
    typeInto($(".curtain__mark .type", curtain), 150, 50);
    const total = 1900;
    const t0 = performance.now();
    const tick = (now) => {
      const p = Math.min(1, (now - t0) / total);
      const e = 1 - Math.pow(1 - p, 3);
      count.textContent = e.toFixed(4);
      bar.style.transform = `scaleX(${e})`;
      if (p < 1) requestAnimationFrame(tick);
      else { sessionStorage.setItem("nd-intro", "1"); setTimeout(reveal, 250); }
    };
    requestAnimationFrame(tick);
  }

  /* ---------------------------------------------------------------
     3. Hero: dashed connectors between the plates (echo of Pl. 05)
  --------------------------------------------------------------- */
  const hero = $(".hero");
  const svg = $(".hero__lines");
  const NS = "http://www.w3.org/2000/svg";

  function drawLines() {
    if (!svg || !hero || getComputedStyle(svg).display === "none") return;
    const h = hero.getBoundingClientRect();
    const pts = [];
    const anchor = (el, fx, fy) => {
      const r = el.getBoundingClientRect();
      return { x: r.left - h.left + r.width * fx, y: r.top - h.top + r.height * fy };
    };
    const tag = $(".hero__tag");
    const orchid = $(".hfig--orchid img");
    if (!tag || !orchid) return;
    pts.push({ ...anchor(tag, 1.02, 0.3), label: "" });
    pts.push({ ...anchor(orchid, 0.12, 0.82), label: "0.2857" });
    pts.push({ ...anchor(orchid, 0.42, 0.6), label: "0.5714" });
    pts.push({ ...anchor(orchid, 0.9, 0.12), label: "1.0000" });

    svg.setAttribute("viewBox", `0 0 ${h.width} ${h.height}`);
    svg.textContent = "";
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1];
      const mx = (a.x + b.x) / 2;
      const path = document.createElementNS(NS, "path");
      path.setAttribute("d", `M${a.x},${a.y} C${mx},${a.y} ${mx},${b.y} ${b.x},${b.y}`);
      svg.appendChild(path);
    }
    pts.forEach((p) => {
      const c = document.createElementNS(NS, "circle");
      c.setAttribute("cx", p.x); c.setAttribute("cy", p.y); c.setAttribute("r", 2);
      svg.appendChild(c);
      if (p.label) {
        const t = document.createElementNS(NS, "text");
        t.setAttribute("x", p.x + 8); t.setAttribute("y", p.y - 8);
        t.textContent = p.label;
        svg.appendChild(t);
      }
    });
  }

  let resizeT;
  window.addEventListener("resize", () => {
    clearTimeout(resizeT);
    resizeT = setTimeout(drawLines, 150);
  });

  /* Pointer readout — the "Index" value follows the cursor */
  const readout = $(".hero__readout");
  if (hero && readout && !reduce) {
    hero.addEventListener("pointermove", (e) => {
      const r = hero.getBoundingClientRect();
      const v = ((e.clientX - r.left) / r.width) * ((e.clientY - r.top) / r.height);
      readout.textContent = Math.max(0, Math.min(1, v)).toFixed(4);
    });
  }

  /* ---------------------------------------------------------------
     4. Scroll: tone switching, reveals, parallax, nav state
  --------------------------------------------------------------- */
  const sections = $$("main > section[data-tone]");
  const navLinks = $$(".nav__list a");
  const nav = $(".nav");
  const metaTheme = $('meta[name="theme-color"]');

  const toneIO = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      const tone = en.target.dataset.tone;
      root.dataset.tone = tone;
      if (metaTheme) metaTheme.content = tone === "light" ? "#f4f2ee" : "#030303";
      const id = en.target.id;
      navLinks.forEach((a) => a.classList.toggle("is-active", id && a.getAttribute("href") === "#" + id));
    });
  }, { rootMargin: "-45% 0px -55% 0px" });
  sections.forEach((s) => toneIO.observe(s));

  const revealIO = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (en.isIntersecting) { en.target.classList.add("is-in"); revealIO.unobserve(en.target); }
    });
  }, { rootMargin: "0px 0px -10% 0px", threshold: 0.08 });
  $$(".reveal, .reveal-img, .section__head").forEach((el) => revealIO.observe(el));

  const parallax = reduce ? [] : $$("[data-speed]");
  let lastY = window.scrollY;
  let ticking = false;

  const onScroll = () => {
    const y = window.scrollY;
    const vh = window.innerHeight;
    parallax.forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.bottom < -200 || r.top > vh + 200) return;
      const offset = (r.top + r.height / 2 - vh / 2) * parseFloat(el.dataset.speed);
      el.style.transform = `translate3d(0, ${offset.toFixed(1)}px, 0)`;
    });
    if (nav) {
      nav.classList.toggle("is-scrolled", y > 40);
      nav.classList.toggle("is-hidden", y > lastY && y > vh * 0.9 && !nav.contains(document.activeElement));
    }
    if (y < vh) drawLines();
    lastY = y;
    ticking = false;
  };
  window.addEventListener("scroll", () => {
    if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
  }, { passive: true });
  onScroll();

  /* ---------------------------------------------------------------
     5. Technical index — tap to open on touch devices
  --------------------------------------------------------------- */
  $$(".titem").forEach((item) => {
    const toggle = () => item.classList.toggle("is-open");
    item.addEventListener("click", toggle);
    item.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(); }
    });
  });

})();
