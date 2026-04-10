(function () {
  "use strict";

  if (!window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);

  const prefersReduced =
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isTouch = "ontouchstart" in window || navigator.maxTouchPoints > 0;
  if (isTouch) document.body.classList.add("is-touch");

  /* ---------- Lenis ---------- */
  let lenis = null;
  if (!prefersReduced && window.Lenis) {
    lenis = new Lenis({
      duration: 1.35,
      easing: function (t) {
        return Math.min(1, 1.001 - Math.pow(2, -10 * t));
      },
      smoothWheel: true,
      wheelMultiplier: 0.85,
      touchMultiplier: 1.6,
      lerp: 0.075,
    });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add(function (time) {
      lenis.raf(time * 1000);
    });
    gsap.ticker.lagSmoothing(0);
    ScrollTrigger.scrollerProxy(document.documentElement, {
      scrollTop(value) {
        if (arguments.length) lenis.scrollTo(value, { immediate: true });
        return lenis.scroll;
      },
      getBoundingClientRect() {
        return {
          top: 0,
          left: 0,
          width: window.innerWidth,
          height: window.innerHeight,
        };
      },
    });
  }

  const q = gsap.utils.selector(document);

  /* ---------- Loader ---------- */
  const loader = document.getElementById("loader");
  const loaderFill = loader && loader.querySelector(".loader__fill");
  const pageEnter = document.getElementById("pageEnter");
  const enterPanels = pageEnter
    ? [pageEnter.querySelector(".page-transition__panel--a"), pageEnter.querySelector(".page-transition__panel--b")]
    : [];
  const fromCase = sessionStorage.getItem("aura-enter");
  if (fromCase) sessionStorage.removeItem("aura-enter");

  if (pageEnter) {
    if (fromCase) pageEnter.classList.add("is-on");
    else gsap.set(pageEnter, { display: "none" });
  }

  function runEnterFromCase() {
    if (!pageEnter || !fromCase) return gsap.timeline();
    if (prefersReduced) {
      return gsap.timeline().set(pageEnter, { display: "none" });
    }
    const tl = gsap.timeline();
    tl.set(enterPanels, { yPercent: 0 })
      .to(enterPanels[1], { yPercent: -100, duration: 0.85, ease: "power4.inOut" }, 0.05)
      .to(enterPanels[0], { yPercent: -100, duration: 0.95, ease: "power4.inOut" }, 0)
      .set(pageEnter, { display: "none" });
    return tl;
  }

  function hideLoader() {
    if (!loader) return;
    const tl = gsap.timeline({ defaults: { ease: "power3.inOut" } });
    tl.to(loaderFill, { width: "100%", duration: 0.9 })
      .to(loaderFill, { scaleX: 0, transformOrigin: "right", duration: 0.45 }, "-=0.15")
      .to(
        loader,
        {
          yPercent: -100,
          duration: 1,
          ease: "power4.inOut",
        },
        "-=0.2"
      )
      .set(loader, { display: "none" });
    return tl;
  }

  /* ---------- Split chars ---------- */
  function splitChars(el) {
    const text = el.textContent.trim();
    el.textContent = "";
    const words = text.split(" ");
    words.forEach(function (word, wi) {
      const wordSpan = document.createElement("span");
      wordSpan.className = "split-word";
      wordSpan.style.display = "inline-block";
      wordSpan.style.overflow = "hidden";
      wordSpan.style.verticalAlign = "top";
      for (let i = 0; i < word.length; i++) {
        const c = document.createElement("span");
        c.className = "split-char";
        c.textContent = word[i];
        c.style.display = "inline-block";
        wordSpan.appendChild(c);
      }
      el.appendChild(wordSpan);
      if (wi < words.length - 1) el.appendChild(document.createTextNode(" "));
    });
    return el.querySelectorAll(".split-char");
  }

  q("[data-reveal='chars']").forEach(function (line) {
    splitChars(line);
  });

  /* ---------- Cursor ---------- */
  const cursor = document.getElementById("cursor");
  let cx = window.innerWidth / 2;
  let cy = window.innerHeight / 2;
  let tx = cx;
  let ty = cy;
  let rafId = null;

  if (cursor && !isTouch) {
    const ring = cursor.querySelector(".cursor__ring");
    const dot = cursor.querySelector(".cursor__dot");

    window.addEventListener(
      "mousemove",
      function (e) {
        tx = e.clientX;
        ty = e.clientY;
      },
      { passive: true }
    );

    function loop() {
      cx += (tx - cx) * 0.18;
      cy += (ty - cy) * 0.18;
      gsap.set(dot, { x: tx, y: ty });
      gsap.set(ring, { x: cx, y: cy });
      rafId = requestAnimationFrame(loop);
    }
    loop();

    document.querySelectorAll("[data-cursor='link']").forEach(function (el) {
      el.addEventListener("mouseenter", function () {
        cursor.classList.add("is-hover");
      });
      el.addEventListener("mouseleave", function () {
        cursor.classList.remove("is-hover");
      });
    });
    document.querySelectorAll("[data-cursor='view']").forEach(function (el) {
      el.addEventListener("mouseenter", function () {
        cursor.classList.add("is-view");
      });
      el.addEventListener("mouseleave", function () {
        cursor.classList.remove("is-view");
      });
    });
  }

  /* ---------- Page transition ---------- */
  const pageTransition = document.getElementById("pageTransition");
  const transitionWord = document.getElementById("transitionWord");
  const panels = pageTransition
    ? [pageTransition.querySelector(".page-transition__panel--a"), pageTransition.querySelector(".page-transition__panel--b")]
    : [];

  function navigateWithTransition(href, title) {
    if (!pageTransition || prefersReduced) {
      window.location.href = href;
      return;
    }
    if (transitionWord && title) transitionWord.textContent = title;
    pageTransition.classList.add("is-active");
    const tl = gsap.timeline({
      onComplete: function () {
        window.location.href = href;
      },
    });
    tl.set(panels, { yPercent: 100 })
      .set(transitionWord, { opacity: 0, scale: 0.92, y: 40 })
      .to(panels[0], { yPercent: 0, duration: 0.65, ease: "power4.inOut" }, 0)
      .to(panels[1], { yPercent: 0, duration: 0.75, ease: "power3.inOut" }, 0.08)
      .to(transitionWord, { opacity: 1, scale: 1, y: 0, duration: 0.55, ease: "power3.out" }, 0.15)
      .to({}, { duration: 0.15 });
  }

  document.querySelectorAll("[data-page-link]").forEach(function (a) {
    a.addEventListener("click", function (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      const href = a.getAttribute("href");
      const title = a.getAttribute("data-title") || "CASE";
      sessionStorage.setItem("aura-enter", "1");
      navigateWithTransition(href, title);
    });
  });

  /* ---------- Hero parallax (mouse) ---------- */
  const heroBg = document.querySelector(".hero__bg");
  const heroMedias = document.querySelectorAll(".hero__media[data-parallax]");

  if (!prefersReduced && heroBg) {
    window.addEventListener(
      "mousemove",
      function (e) {
        const nx = (e.clientX / window.innerWidth - 0.5) * 2;
        const ny = (e.clientY / window.innerHeight - 0.5) * 2;
        gsap.to(heroBg, {
          x: nx * 18,
          y: ny * 14,
          duration: 1.2,
          ease: "power3.out",
        });
        heroMedias.forEach(function (media) {
          const d = parseFloat(media.getAttribute("data-parallax")) || 0.2;
          gsap.to(media, {
            x: nx * 22 * d,
            y: ny * 18 * d,
            duration: 1.35,
            ease: "power3.out",
          });
        });
      },
      { passive: true }
    );
  }

  /* ---------- Tilt project frames ---------- */
  q("[data-tilt]").forEach(function (frame) {
    if (prefersReduced || isTouch) return;
    const img = frame.querySelector(".hero__media img");
    frame.addEventListener("mousemove", function (e) {
      const r = frame.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - 0.5;
      const py = (e.clientY - r.top) / r.height - 0.5;
      gsap.to(frame, {
        rotateY: px * 10,
        rotateX: -py * 8,
        duration: 0.6,
        ease: "power3.out",
        transformPerspective: 900,
      });
      if (img)
        gsap.to(img, {
          scale: 1.06,
          x: px * 8,
          y: py * 6,
          duration: 0.6,
          ease: "power3.out",
        });
    });
    frame.addEventListener("mouseleave", function () {
      gsap.to(frame, { rotateY: 0, rotateX: 0, duration: 0.9, ease: "power3.out" });
      if (img) gsap.to(img, { scale: 1.08, x: 0, y: 0, duration: 0.9, ease: "power3.out" });
    });
  });

  /* ---------- Magnetic brand ---------- */
  const brand = document.querySelector(".header__brand");
  if (brand && !isTouch) {
    brand.addEventListener("mousemove", function (e) {
      const r = brand.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2);
      const dy = e.clientY - (r.top + r.height / 2);
      gsap.to(brand, { x: dx * 0.25, y: dy * 0.25, duration: 0.4, ease: "power3.out" });
    });
    brand.addEventListener("mouseleave", function () {
      gsap.to(brand, { x: 0, y: 0, duration: 0.6, ease: "power3.out" });
    });
  }

  /* ---------- ScrollTrigger: hero chars ---------- */
  const heroChars = q(".hero .split-char");
  if (heroChars.length) {
    gsap.set(heroChars, { yPercent: 110, rotate: 3 });
    ScrollTrigger.create({
      trigger: ".hero",
      start: "top 88%",
      once: true,
      onEnter: function () {
        gsap.to(heroChars, {
          yPercent: 0,
          rotate: 0,
          duration: 1.15,
          stagger: 0.02,
          ease: "power4.out",
        });
      },
    });
  }

  /* ---------- Reveals ---------- */
  q("[data-reveal='line']").forEach(function (el) {
    gsap.set(el, { opacity: 0, y: 28 });
    ScrollTrigger.create({
      trigger: el,
      start: "top 90%",
      once: true,
      onEnter: function () {
        gsap.to(el, { opacity: 1, y: 0, duration: 1, ease: "power3.out" });
      },
    });
  });

  q("[data-reveal='fade']").forEach(function (el) {
    gsap.set(el, { opacity: 0, y: 16 });
    ScrollTrigger.create({
      trigger: el,
      start: "top 92%",
      once: true,
      onEnter: function () {
        gsap.to(el, { opacity: 1, y: 0, duration: 0.9, ease: "power2.out" });
      },
    });
  });

  q("[data-reveal='block']").forEach(function (el) {
    gsap.set(el, { opacity: 0, y: 24 });
    ScrollTrigger.create({
      trigger: el,
      start: "top 88%",
      once: true,
      onEnter: function () {
        gsap.to(el, { opacity: 1, y: 0, duration: 1, ease: "power3.out" });
      },
    });
  });

  /* ---------- Project scroll parallax + zoom ---------- */
  q("[data-parallax-scroll]").forEach(function (inner) {
    const img = inner.querySelector("img");
    gsap.fromTo(
      inner,
      { yPercent: -4 },
      {
        yPercent: 4,
        ease: "none",
        scrollTrigger: {
          trigger: inner.closest(".project__visual"),
          start: "top bottom",
          end: "bottom top",
          scrub: 1.2,
        },
      }
    );
    if (img) {
      gsap.fromTo(
        img,
        { scale: 1.12 },
        {
          scale: 1.02,
          ease: "none",
          scrollTrigger: {
            trigger: inner.closest(".project__visual"),
            start: "top bottom",
            end: "bottom top",
            scrub: 1.2,
          },
        }
      );
    }
  });

  /* ---------- Intro timeline ---------- */
  const introTl = gsap.timeline();
  if (fromCase) {
    introTl.add(runEnterFromCase());
  }
  if (loader && loaderFill) {
    introTl.add(hideLoader(), fromCase ? "-=0.4" : 0);
  }
  introTl.from(
    ".header > *",
    { y: -20, opacity: 0, duration: 0.8, stagger: 0.06, ease: "power3.out" },
    loader ? "-=0.4" : 0
  );

  if (!heroChars.length) {
    introTl.from(
      ".hero__line",
      { yPercent: 100, duration: 1, stagger: 0.08, ease: "power4.out" },
      "-=0.5"
    );
  }

  introTl.from(
    ".hero__eyebrow, .hero__meta p, .hero__cta",
    { opacity: 0, y: 20, duration: 0.8, stagger: 0.08, ease: "power3.out" },
    "-=0.6"
  );

  introTl.from(
    ".hero__frame",
    {
      y: 80,
      opacity: 0,
      rotateZ: function (i) {
        return i === 0 ? 8 : i === 2 ? -8 : 0;
      },
      duration: 1.2,
      stagger: 0.12,
      ease: "power4.out",
    },
    "-=0.9"
  );

  ScrollTrigger.refresh();

  window.addEventListener(
    "resize",
    function () {
      ScrollTrigger.refresh();
      if (lenis) lenis.resize();
    },
    { passive: true }
  );
})();
