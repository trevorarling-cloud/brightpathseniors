// Shared by every page: phone menu, the email form, smooth scrolling, and scroll animations.
// Without JavaScript, or with reduced motion on, every page still shows all of its content.
(function () {
  document.documentElement.classList.add("js");

  // Old links and bookmarks end in .html. The live site also answers without it, so show the short address.
  if (location.protocol === "https:" && /\.html$/.test(location.pathname)) {
    history.replaceState(null, "", location.pathname.replace(/(index)?\.html$/, "") + location.search + location.hash);
  }

  // The header picks up a shadow once the page has scrolled.
  var header = document.querySelector(".site-header");
  if (header) {
    var shade = function () { header.classList.toggle("is-scrolled", window.scrollY > 8); };
    shade();
    window.addEventListener("scroll", shade, { passive: true });
  }

  var toggle = document.querySelector(".menu-toggle");
  var nav = document.querySelector(".site-nav");
  if (toggle && nav) {
    toggle.hidden = false;
    nav.classList.add("is-collapsible");
    toggle.addEventListener("click", function () {
      var open = toggle.getAttribute("aria-expanded") !== "true";
      toggle.setAttribute("aria-expanded", open);
      nav.classList.toggle("is-open", open);
      toggle.textContent = open ? "Close" : "Menu";
      document.documentElement.style.overflow = open ? "hidden" : "";
    });
    document.addEventListener("keydown", function (event) {
      if (event.key !== "Escape" || toggle.getAttribute("aria-expanded") !== "true") return;
      toggle.click();
      toggle.focus();
    });
  }

  // Workshop request: turns the form into an email. The visitor sends it.
  var letter = document.querySelector(".letter");
  if (letter) {
    letter.addEventListener("submit", function (event) {
      event.preventDefault();
      var say = function (name, blank) { return letter.elements[name].value.trim() || blank; };
      var packets = Array.from(letter.querySelectorAll("[name=packet]:checked")).map(function (box) { return box.value; });
      var body = "Hello BrightPath Seniors,\n\nWe would like to host a free workshop.\n\n" +
        "Community, center or library: " + say("venue", "") + "\n" +
        "Contact person: " + say("who", "") + "\n" +
        "Dates that could work: " + say("dates", "not sure yet") + "\n" +
        "About how many people: " + say("people", "not sure yet") + "\n" +
        "Packets: " + (packets.join(", ") || "not sure yet") + "\n" +
        "Anything else: " + say("other", "no") + "\n\nThank you.";
      window.location.href = letter.getAttribute("action") + "?subject=" + encodeURIComponent("Free workshop at " + say("venue", "our center")) + "&body=" + encodeURIComponent(body);
    });
  }

  // The phone is drawn at the real 393 x 852 point screen size; scale it to the room it has.
  var fit = document.querySelector(".phone-fit");
  if (fit) {
    var size = function () {
      var across = window.innerWidth > 1000 ? window.innerWidth * 0.4 : window.innerWidth - 48;
      var note = document.querySelector(".phone-note");
      var room = Math.min(window.innerHeight - 84 - 64 - (note ? note.offsetHeight + 20 : 0), across * 876 / 417);
      fit.style.setProperty("--s", Math.min(1, room / 876).toFixed(3));
    };
    size();
    window.addEventListener("resize", size);
  }

  // The text thread: the page ships with every message shown, so it reads without JavaScript or motion.
  // With motion on, it plays like Messages: a typing bubble before each incoming text, then the clues light up, and it repeats.
  var scene = document.querySelector("[data-call]");
  if (scene && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    var thread = scene.querySelector(".lines");
    var typing = thread.querySelector(".typing");
    var lines = thread.querySelectorAll(".line");
    scene.setAttribute("data-call", "ring");
    thread.classList.add("is-playing");
    // Plays the thread, holds the highlights for 2 seconds, then starts over.
    var run = function () {
      scene.setAttribute("data-call", "ring");
      lines.forEach(function (line) { line.classList.remove("is-shown"); });
      var at = 500;
      lines.forEach(function (line) {
        if (line.classList.contains("line-them")) {
          setTimeout(function () { thread.appendChild(typing); thread.classList.add("is-typing"); }, at);
          at += 900;
        }
        setTimeout(function () { thread.classList.remove("is-typing"); line.classList.add("is-shown"); }, at);
        at += line.classList.contains("line-them") ? 650 : 900;
      });
      setTimeout(function () { scene.setAttribute("data-call", "end"); }, at);
      setTimeout(run, at + 2000);
    };
    var play = new IntersectionObserver(function (entries) {
      if (!entries[0].isIntersecting) return;
      play.disconnect();
      run();
    }, { threshold: 0.5 });
    play.observe(scene.querySelector(".call"));
  }

  if (!window.gsap || !window.ScrollTrigger || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  gsap.registerPlugin(ScrollTrigger);

  // Smooths mouse-wheel scrolling only. Touch scrolling stays native.
  if (window.Lenis) {
    var lenis = new Lenis({ lerp: 0.14, anchors: true });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add(function (time) { lenis.raf(time * 1000); });
    gsap.ticker.lagSmoothing(0);
    window.siteLenis = lenis;
  }

  // Headings rise out of their own line, once.
  function rise(titles, options) {
    if (!window.SplitText) return;
    gsap.registerPlugin(SplitText);
    var split = SplitText.create(titles, { type: "words", mask: "words" });
    // Room below the line so letters like p and g are not cut off.
    gsap.set(split.masks, { paddingBottom: "0.2em", marginBottom: "-0.2em" });
    gsap.from(split.words, Object.assign({
      yPercent: 125, duration: 0.8, ease: "power4.out", stagger: 0.04,
      onComplete: function () { split.revert(); }
    }, options));
  }
  document.querySelectorAll("h1").forEach(function (title) { rise(title, { delay: 0.1 }); });
  document.querySelectorAll("[data-rise]").forEach(function (title) {
    rise(title, { scrollTrigger: { trigger: title, start: "top 88%", once: true } });
  });

  // Blocks rise in as they enter the screen, once.
  var blocks = gsap.utils.toArray("[data-reveal]");
  if (blocks.length) {
    gsap.set(blocks, { opacity: 0, y: 20 });
    ScrollTrigger.batch(blocks, {
      start: "top 90%",
      once: true,
      onEnter: function (batch) {
        gsap.to(batch, { opacity: 1, y: 0, duration: 0.6, ease: "power3.out", stagger: 0.07, overwrite: true });
      }
    });
    // Keyboard users can reach a link before it has scrolled in.
    document.addEventListener("focusin", function (event) {
      var block = event.target.closest("[data-reveal]");
      if (block) gsap.set(block, { opacity: 1, y: 0, overwrite: true });
    });
  }

  // The bright path: a gold line that draws itself as you scroll, lighting each stop it reaches.
  function path(line, stops, options) {
    stops.forEach(function (stop) { stop.classList.add("is-waiting"); });
    gsap.fromTo(line, { "--drawn": 0 }, {
      "--drawn": 1,
      ease: "none",
      scrollTrigger: Object.assign({
        scrub: 0.4,
        onUpdate: function (self) {
          stops.forEach(function (stop, i) { stop.classList.toggle("is-waiting", self.progress < options.at(i, stops.length)); });
        }
      }, options.scroll)
    });
  }
  document.querySelectorAll("[data-path]").forEach(function (list) {
    path(list.querySelector(".path-line"), list.querySelectorAll(".path-stop"), {
      at: function (i, n) { return i / (n - 1) - 0.02; },
      scroll: { trigger: list, start: "top 62%", end: "bottom 62%" }
    });
  });
  document.querySelectorAll("[data-stop]").forEach(function (list) {
    path(list, list.querySelectorAll("li"), {
      at: function (i, n) { return i / n + 0.03; },
      scroll: { trigger: list, start: "top 78%", end: "top 24%" }
    });
  });

  // The closing line of the story lights up word by word.
  if (window.SplitText) {
    gsap.registerPlugin(SplitText);
    gsap.utils.toArray("[data-light]").forEach(function (text) {
      gsap.from(SplitText.create(text, { type: "words" }).words, {
        opacity: 0.45,
        ease: "none",
        stagger: 0.1,
        scrollTrigger: { trigger: text, start: "top 85%", end: "bottom 65%", scrub: 0.4 }
      });
    });
  }

  // The hero photo drifts up a little slower than the page.
  var backdrop = document.querySelector(".hero-photo"); // the img itself runs the CSS entrance, so the drift moves its frame
  if (backdrop) {
    gsap.to(backdrop, { yPercent: -8, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });
  }

  // The chart: bars grow from zero, then their amounts appear.
  var bars = document.querySelector("[data-bars]");
  if (bars) {
    gsap.timeline({ scrollTrigger: { trigger: bars.querySelector(".bar-plot"), start: "top 60%", once: true } })
      .from(bars.querySelectorAll(".bar i"), { scaleY: 0, duration: 1.1, ease: "power3.inOut", stagger: 0.25 })
      .from(bars.querySelectorAll(".bar b"), { opacity: 0, duration: 0.4, stagger: 0.25 }, 0.8);
  }
  var tens = document.querySelector("[data-tens]");
  if (tens) {
    gsap.from(tens.querySelectorAll(".on"), { backgroundColor: "#ffffff", borderColor: "#13243f", duration: 0.25, stagger: 0.22, scrollTrigger: { trigger: tens, start: "top 70%", once: true } });
  }

  // The amount in the story counts up once.
  var sum = document.querySelector("[data-count]");
  if (sum) {
    var total = { n: 0 };
    gsap.to(total, {
      n: Number(sum.getAttribute("data-count")), duration: 1.4, ease: "power2.out",
      onUpdate: function () { sum.textContent = "$" + Math.round(total.n).toLocaleString("en-US") + (sum.getAttribute("data-suffix") || ""); },
      scrollTrigger: { trigger: sum, start: "top 80%", once: true }
    });
  }

  // Portraits step up from the bottom edge.
  if (document.querySelector(".member-photo")) {
    gsap.from(".member-photo img", { yPercent: 100, duration: 0.9, ease: "power4.out", stagger: 0.08, scrollTrigger: { trigger: ".team", start: "top 85%", once: true } });
  }

  // Fonts change line lengths, so measure again once they arrive.
  if (document.fonts) document.fonts.ready.then(function () { ScrollTrigger.refresh(); });
})();

// Scam cards on the Workshops page: mark each one as it scrolls into view so CSS can raise it and draw its icon.
(function () {
  var cards = document.querySelectorAll(".scam-card");
  if (!cards.length || !("IntersectionObserver" in window)) {
    cards.forEach(function (card) { card.classList.add("is-in"); });
    return;
  }
  var seen = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-in");
      seen.unobserve(entry.target);
    });
  }, { threshold: 0.25 });
  cards.forEach(function (card) { seen.observe(card); });
})();
