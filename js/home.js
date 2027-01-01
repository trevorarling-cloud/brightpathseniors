(function () {
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var animate = !!window.gsap && !reduce;

  // The hero photo zooms in on load (CSS). Zoom it in again when the hero comes back into view or the page is shown again.
  var heroImg = document.querySelector(".hero:not(.hero-page) .hero-photo img");
  if (heroImg && !reduce && heroImg.animate) {
    var zoomed = "scale(1.06)";
    var away = false;
    var hold = function (transform) {
      heroImg.animate([{ transform: transform }, { transform: transform }], { duration: 1, fill: "forwards" });
    };
    var rezoom = function () {
      heroImg.animate([{ transform: "none" }, { transform: zoomed }], { duration: 2600, easing: "cubic-bezier(.16, 1, .3, 1)", fill: "forwards" });
    };
    new IntersectionObserver(function (entries) {
      if (!entries[0].isIntersecting) { away = true; hold("none"); }
      else if (away) { away = false; rezoom(); }
    }).observe(heroImg.closest(".hero"));
    window.addEventListener("pageshow", function (event) { if (event.persisted) rezoom(); });
    document.addEventListener("visibilitychange", function () { if (!document.hidden && !away) rezoom(); });
  }

  // The intro video loads from YouTube only after someone presses play.
  var video = document.querySelector("[data-video]");
  if (video) video.addEventListener("click", function () {
    var host = "https://www.youtube-nocookie.com";
    var frame = document.createElement("iframe");
    frame.src = host + "/embed/" + video.dataset.video + "?autoplay=1&rel=0&playsinline=1&enablejsapi=1&origin=" + encodeURIComponent(location.origin);
    frame.title = "What we do, a video about BrightPath Seniors";
    frame.allow = "autoplay; encrypted-media; fullscreen; picture-in-picture";
    frame.allowFullscreen = true;
    frame.referrerPolicy = "strict-origin-when-cross-origin";
    var send = function (message) { frame.contentWindow.postMessage(JSON.stringify(message), host); };
    // YouTube has no setting for captions off, so unload them once, when the video starts. The CC button still works.
    var onMessage = function (event) {
      if (event.source !== frame.contentWindow || event.origin !== host) return;
      var data;
      try { data = JSON.parse(event.data); } catch (error) { return; }
      var state = data.event === "onStateChange" ? data.info : data.info && data.info.playerState;
      if (state !== 1) return;
      window.removeEventListener("message", onMessage);
      send({ event: "command", func: "unloadModule", args: ["captions"] });
    };
    window.addEventListener("message", onMessage);
    frame.addEventListener("load", function () { send({ event: "listening", id: 1 }); });
    video.replaceWith(frame);
    frame.focus();
  });

  function whenSeen(el, fn) {
    var io = new IntersectionObserver(function (entries) {
      if (!entries[0].isIntersecting) return;
      io.disconnect();
      fn();
    }, { threshold: 0.6 });
    io.observe(el);
  }

  // Shows the arrow, moves it onto a target, and presses it once.
  function pointAt(cursor, target, press) {
    var home = cursor.offsetParent.getBoundingClientRect();
    var box = target.getBoundingClientRect();
    var x = box.left - home.left + box.width / 2;
    var y = box.top - home.top + box.height / 2;
    return gsap.timeline()
      .set(cursor, { x: x + 90, y: y - 90, scale: 1 })
      .to(cursor, { autoAlpha: 1, duration: 0.3 })
      .to(cursor, { x: x, y: y, duration: 0.9, ease: "power2.inOut" })
      .to(cursor, { scale: 0.85, duration: 0.12, yoyo: true, repeat: 1 })
      .call(press)
      .to(cursor, { autoAlpha: 0, duration: 0.3 });
  }

  /* ---------- Take-home packet ---------- */
  (function () {
    var booklet = document.querySelector(".booklet");
    if (!booklet) return;
    var reader = booklet.querySelector(".reader");
    var sheetA = booklet.querySelector(".sheet-a");
    var sheetB = booklet.querySelector(".sheet-b");
    var backButton = booklet.querySelector('[data-turn="back"]');
    var nextButton = booklet.querySelector('[data-turn="next"]');
    var status = booklet.querySelector(".turn-status");
    var langButtons = document.querySelectorAll(".lang-pick button");
    var notes = document.querySelectorAll(".note");
    var alts = {
      1: "cover, Scam Safety Guide",
      2: "page 2, rules and warning signs",
      3: "page 3, 4 common scams",
      4: "back page, emergency phone numbers"
    };

    // a and b: how far each sheet has turned, 0 to 1. x: sideways shift in page widths.
    // 0.4514 is the distance from the middle of the rings to the middle of a page.
    var HALF = 0.4514;
    var wide = [
      { v: { a: 0, b: 0, x: -HALF }, pages: [1], label: "Cover" },
      { v: { a: 1, b: 0, x: 0 }, pages: [2, 3], label: "Pages 2 and 3" },
      { v: { a: 1, b: 1, x: HALF }, pages: [4], label: "Back page" }
    ];
    var narrow = [
      wide[0],
      { v: { a: 1, b: 0, x: HALF }, pages: [2], label: "Page 2" },
      { v: { a: 1, b: 0, x: -HALF }, pages: [3], label: "Page 3" },
      wide[2]
    ];
    var phone = window.matchMedia("(max-width: 600px)");
    var stops = phone.matches ? narrow : wide;
    var now = { a: 0, b: 0, x: -HALF };
    var index = 0;
    var direction = 0;
    var tween = null;
    var scroller = null; // set while page scrolling drives the packet
    var goal = 0;

    // Three metal rings, drawn in page image pixels. Each is a circle seen from the front:
    // the front half lies over the pages, the back half behind them.
    var RING = 27; // from the middle of the ring to a hole
    // Polished metal: a soft shadow, then bands from dark edge to bright highlight. Color, width, up or down.
    var STROKES = [
      ["rgba(19,36,63,.07)", 14, 4], ["rgba(19,36,63,.09)", 11, 3.5], ["rgba(19,36,63,.1)", 8, 3],
      ["#39404b", 10.5, 0], ["url(#ring-steel)", 9, 0], ["#5c6674", 1.8, 1.6], ["#f3f6f9", 1.3, 3.2], ["url(#ring-shine)", 3, -2.1]
    ];
    var STEEL = '<linearGradient id="ring-steel" gradientUnits="userSpaceOnUse" x1="943" x2="1005"><stop stop-color="#6d7785"/><stop offset=".22" stop-color="#c3cad4"/><stop offset=".5" stop-color="#e3e8ee"/><stop offset=".78" stop-color="#b4bcc8"/><stop offset="1" stop-color="#6d7785"/></linearGradient>' +
      '<linearGradient id="ring-shine" gradientUnits="userSpaceOnUse" x1="943" x2="1005"><stop offset=".06" stop-color="#fff" stop-opacity=".25"/><stop offset=".4" stop-color="#fff"/><stop offset=".62" stop-color="#fff"/><stop offset=".94" stop-color="#fff" stop-opacity=".25"/></linearGradient>';
    function ringLayer(name) {
      var ns = "http://www.w3.org/2000/svg";
      var svg = document.createElementNS(ns, "svg");
      svg.setAttribute("class", "rings " + name);
      svg.setAttribute("viewBox", "0 0 1948 1220");
      svg.setAttribute("aria-hidden", "true");
      if (name === "rings-back") svg.innerHTML = STEEL; // both layers use these colors
      var paths = STROKES.map(function (stroke) {
        var path = document.createElementNS(ns, "path");
        path.setAttribute("stroke", stroke[0]);
        path.setAttribute("stroke-width", stroke[1]);
        path.setAttribute("transform", "translate(0 " + stroke[2] + ")");
        svg.appendChild(path);
        return path;
      });
      reader.appendChild(svg);
      return paths;
    }
    var ringsBack = ringLayer("rings-back");
    var ringsFront = ringLayer("rings-front");
    function drawRings(paths, from, to) {
      var depth = 2400 * 1948 / (reader.offsetWidth || 1000); // the CSS perspective, in image pixels
      var d = [157, 610, 1066].map(function (y) {
        var points = [];
        for (var i = 0; i <= 16; i++) {
          var angle = (from + (to - from) * i / 16) * Math.PI;
          var near = depth / (depth - RING * Math.sin(angle));
          points.push((974 + RING * Math.cos(angle) * near).toFixed(1) + " " + (610 + (y - 610) * near).toFixed(1));
        }
        return "M" + points.join("L");
      }).join("");
      paths.forEach(function (path) { path.setAttribute("d", d); });
    }

    function render() {
      // A turning page hides the part of the rings underneath it.
      var turn = now.b > 0 ? now.b : now.a;
      if (turn < 0.5) drawRings(ringsFront, turn, 1);
      else drawRings(ringsFront, 0, turn);
      var bendA = Math.sin(Math.PI * now.a);
      var bendB = Math.sin(Math.PI * now.b);
      reader.style.transform = "translateX(calc(var(--page) * " + now.x + "))";
      sheetA.style.transform = "rotateY(" + -180 * now.a + "deg)";
      sheetB.style.transform = "rotateY(" + -180 * now.b + "deg)";
      sheetB.style.zIndex = now.b > 0 ? 2 : 0;
      sheetA.style.visibility = now.b === 1 ? "hidden" : "visible";
      sheetB.style.visibility = now.a === 0 ? "hidden" : "visible";
      sheetA.style.setProperty("--shade", Math.max(bendA, bendB * 0.6).toFixed(3));
      sheetB.style.setProperty("--shade", Math.max(bendB, bendA * 0.6).toFixed(3));
    }

    function describe() {
      var pages = stops[index].pages;
      var last = index === stops.length - 1;
      notes.forEach(function (note) {
        note.classList.toggle("is-open", pages.indexOf(Number(note.getAttribute("data-page"))) >= 0);
      });
      booklet.querySelectorAll(".leaf-face").forEach(function (face) {
        face.setAttribute("aria-hidden", pages.indexOf(Number(face.getAttribute("data-face"))) < 0);
      });
      status.textContent = stops[index].label;
      backButton.setAttribute("aria-disabled", index === 0);
      nextButton.textContent = last ? "Back to cover" : "Next page";
    }

    function go(target) {
      if (target < 0 || target >= stops.length || target === index) return;
      var step = target > index ? 1 : -1;
      var path = [];
      // A second press in the same direction finishes the current turn first.
      if (tween && tween.isActive() && step === direction) path.push(stops[index]);
      for (var i = index + step; i !== target + step; i += step) path.push(stops[i]);
      index = target;
      direction = step;
      describe();
      if (!animate) {
        Object.assign(now, stops[index].v);
        render();
        return;
      }
      if (tween) tween.kill();
      tween = gsap.to(now, {
        keyframes: path.map(function (stop) {
          return Object.assign({ duration: path.length > 1 ? 0.65 : 0.95, ease: "power2.inOut" }, stop.v);
        }),
        onUpdate: render
      });
    }

    // While scrolling drives the packet, a button scrolls to the matching spot.
    function turnTo(target) {
      if (!scroller) { go(target); return; }
      if (target < 0 || target >= stops.length) return;
      goal = target;
      var trigger = scroller.scrollTrigger;
      var y = trigger.start + (trigger.end - trigger.start) * (REST[target] / scroller.duration());
      if (window.siteLenis) siteLenis.scrollTo(y, { duration: 1.3, onComplete: function () { goal = index; } });
      else window.scrollTo({ top: y, behavior: "smooth" });
    }
    function here() { return scroller ? goal : index; }
    function forward() { turnTo(here() === stops.length - 1 ? 0 : here() + 1); }
    function back() { turnTo(here() - 1); }

    backButton.addEventListener("click", function () { back(); });
    nextButton.addEventListener("click", function () { forward(); });
    reader.addEventListener("click", function () { forward(); });
    booklet.addEventListener("keydown", function (event) {
      if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
      event.preventDefault();
      if (event.key === "ArrowLeft") back();
      else turnTo(here() + 1);
    });

    document.querySelectorAll("[data-goto]").forEach(function (button) {
      button.addEventListener("click", function () {
        var page = Number(button.getAttribute("data-goto"));
        turnTo(stops.findIndex(function (stop) { return stop.pages.indexOf(page) >= 0; }));
      });
    });

    langButtons.forEach(function (button) {
      button.addEventListener("click", function () {
        var name = button.getAttribute("data-lang");
        langButtons.forEach(function (other) {
          other.setAttribute("aria-pressed", other === button);
        });
        reader.setAttribute("aria-label", name + " packet");
        reader.querySelectorAll("img[data-page]").forEach(function (img) {
          var page = img.getAttribute("data-page");
          img.src = "images/packets/" + name.toLowerCase() + "/BrightPath_" + name + "_Packet_Page_" + page + ".png?v=55";
          if (img.alt) img.alt = name + " packet " + alts[page];
        });
      });
    });

    phone.addEventListener("change", function () {
      if (tween) tween.kill();
      stops = phone.matches ? narrow : wide;
      index = 0;
      Object.assign(now, stops[0].v);
      describe();
      render();
    });

    drawRings(ringsBack, 1, 2);
    describe();
    render();

  })();

  /* ---------- Spot the scam: three messages, one at a time ---------- */
  (function () {
    var root = document.getElementById("spot");
    if (!root) return;
    var cursor = root.querySelector(".guide-cursor");
    var incoming = root.querySelector(".incoming");
    var safeView = root.querySelector(".safe-view");
    var messageView = root.querySelector(".thread-scam");
    var choices = root.querySelectorAll(".choice");
    var verdict = root.querySelector(".verdict-line");
    var reasons = root.querySelector(".reasons");
    var again = root.querySelector(".again");
    var count = root.querySelector(".round");
    var lookFor = root.querySelector(".look-for");
    var timers = [];
    var demo = null;
    var round = 0;
    var score = 0;

    // [word] marks a clue. The number after the bar ties it to a reason.
    var rounds = [
      {
        scam: true, from: "[+1 (202) 555-0187|0]",
        text: "[USPS|0]: Your package is [on hold|1] because of an incomplete address. [Update it|2] [within 12 hours|1]: [usps-redelivery-help.com|3]",
        reasons: [
          "It says USPS, but it comes from a number you don't know.",
          "It rushes you. It says the package is on hold and to act within 12 hours.",
          "It tells you to update it with a link.",
          "That link is not a real USPS address. Don't click it."
        ]
      },
      {
        scam: false, from: "Town Library",
        text: "Hello, this is the library. The book you asked for is [ready to pick up|1]. We are open [until 5 today|1].",
        reasons: [
          "It does not ask for money, a password or a code.",
          "It is about something you asked for, and it has no link to click.",
          "Still not sure? Call the library on a number you already have."
        ]
      },
      {
        scam: true, from: "[+1 (202) 555-0143|0]",
        text: "[Grandpa, it's me.|0] I lost my phone and I need $800 [right now|1]. Please [send gift cards|2] and [don't tell Mom|3].",
        reasons: [
          "It says it's family, but it comes from a new number.",
          "It rushes you so you don't stop to think.",
          "It asks for gift cards. Never pay anyone that way.",
          "It asks you to keep a secret. Call your family on the number you have saved."
        ]
      }
    ];

    function later(fn, ms) { timers.push(window.setTimeout(fn, ms)); }

    function stop() {
      timers.forEach(window.clearTimeout);
      timers = [];
      if (demo) demo.kill();
      demo = null;
      if (window.gsap) gsap.set(cursor, { autoAlpha: 0 });
    }

    function marked(text) {
      return text.replace(/\[(.+?)\|(\d)\]/g, '<span class="mark" data-mark="$2">$1</span>');
    }
    function plain(text) { return text.replace(/\[(.+?)\|\d\]/g, "$1"); }

    function openThread() {
      incoming.hidden = true;
      safeView.hidden = true;
      messageView.hidden = false;
    }

    function showReason(text, i) {
      var li = document.createElement("li");
      li.textContent = text;
      reasons.append(li);
      messageView.querySelectorAll('[data-mark="' + i + '"]').forEach(function (mark) { mark.classList.add("is-found"); });
    }

    function answer(button) {
      if (verdict.textContent) return;
      stop();
      openThread();
      var current = rounds[round];
      var right = (button.getAttribute("data-choice") === "scam") === current.scam;
      if (right) score += 1;
      choices.forEach(function (choice) {
        choice.setAttribute("aria-pressed", choice === button);
        choice.setAttribute("aria-disabled", "true");
      });
      root.classList.add(current.scam ? "is-scam" : "is-safe");
      verdict.textContent = (right ? "Right. " : "Not quite. ") + (current.scam ? "This is a scam." : "This one is fine.");
      current.reasons.forEach(function (text, i) {
        if (reduce) showReason(text, i);
        else later(function () { showReason(text, i); }, 500 + i * 1000);
      });
      var last = round === rounds.length - 1;
      again.textContent = last ? "Start over" : "Next message";
      again.hidden = false;
      lookFor.hidden = true;
      if (last) count.textContent = "You got " + score + " of " + rounds.length;
    }

    function play() {
      stop();
      var current = rounds[round];
      root.classList.remove("is-scam", "is-safe");
      messageView.classList.toggle("is-friendly", !current.scam);
      messageView.querySelector(".ios-contact strong").innerHTML = marked(current.from);
      messageView.querySelector(".scam-body").innerHTML = marked(current.text);
      incoming.querySelector("b").textContent = plain(current.from);
      incoming.querySelector(".ios-banner-text").textContent = plain(current.text);
      count.textContent = "Message " + (round + 1) + " of " + rounds.length;
      safeView.hidden = false;
      messageView.hidden = true;
      incoming.hidden = true;
      again.hidden = true;
      verdict.textContent = "";
      reasons.replaceChildren();
      lookFor.hidden = false;
      choices.forEach(function (choice) {
        choice.setAttribute("aria-pressed", "false");
        choice.setAttribute("aria-disabled", "false");
      });
      later(function () {
        incoming.hidden = false;
        if (animate) later(function () { demo = pointAt(cursor, incoming, openThread); }, 1200);
      }, reduce ? 0 : 600);
    }

    incoming.addEventListener("click", function (event) {
      stop();
      openThread();
      if (event.detail === 0) choices[0].focus();
    });
    choices.forEach(function (button) {
      button.addEventListener("click", function () { answer(button); });
    });
    again.addEventListener("click", function () {
      round = (round + 1) % rounds.length;
      if (round === 0) score = 0;
      play();
      choices[0].focus({ preventScroll: true });
    });

    whenSeen(root.querySelector(".phone-ui"), function () {
      if (verdict.textContent === "") play();
    });
  })();
})();
