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
  var fit = document.querySelector(".phone-side");
  if (fit) {
    var size = function () {
      var across = window.innerWidth > 1120 ? window.innerWidth * 0.26 : window.innerWidth - 48;
      var note = document.querySelector(".phone-note");
      var room = Math.min(window.innerHeight - 84 - 64 - (note ? note.offsetHeight + 20 : 0), across * 876 / 417);
      // Beside the phone, the notes run into each other below .56.
      fit.style.setProperty("--s", Math.min(1, Math.max(window.innerWidth < 760 ? 0 : 0.56, room / 876)).toFixed(3));
    };
    size();
    window.addEventListener("resize", size);
  }

  // The text thread: the page ships with every message shown, so it reads without JavaScript or motion.
  // With motion on, it plays like Messages: a typing bubble grows and fades into
  // each incoming text, replies are typed on the keyboard and fly up from the box, each scam text is flagged as it arrives, and it repeats.
  var scene = document.querySelector("[data-call]");
  if (scene && scene.animate && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    var thread = scene.querySelector(".lines");
    var typing = thread.querySelector(".typing");
    var lines = thread.querySelectorAll(".line");
    var receipt = thread.querySelector("small");
    var box = scene.querySelector(".ios-input");
    var draft = box.querySelector("em");
    var hint = draft.textContent;
    var icon = function (path) { return '<svg viewBox="0 0 24 24"><path d="' + path + '"/></svg>'; };
    var mic = icon("M12 3a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zM6 11a6 6 0 0 0 12 0M12 17v4M9 21h6");
    var globe = icon("M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c-5 5-5 13 0 18M12 3c5 5 5 13 0 18");
    // ^ is shift, < is delete, = opens more symbols.
    var layouts = { letters: ["qwertyuiop", "asdfghjkl", "^zxcvbnm<"], symbols: ["1234567890", "-/:;()$&@\"", "=.,?!'<"] };
    var special = {
      "^": '<b class="is-wide is-shift">' + icon("M12 4 4 12.5h4.5V19h7v-6.5H20z") + "</b>",
      "<": '<b class="is-wide">' + icon("M8 5h12a1.5 1.5 0 0 1 1.5 1.5v11A1.5 1.5 0 0 1 20 19H8l-5.5-7zM11 9.5l5 5M16 9.5l-5 5") + "</b>",
      "=": '<b class="is-wide">#+=</b>'
    };
    var keys = document.createElement("div");
    keys.className = "ios-keys";
    keys.setAttribute("aria-hidden", "true");
    keys.innerHTML = '<div class="ios-words"><span></span><span></span><span></span></div><div class="ios-board"></div><div class="ios-under">' + globe + mic + "</div>";
    scene.querySelector(".call").appendChild(keys);
    var words = keys.querySelectorAll(".ios-words span");
    var board = keys.querySelector(".ios-board");
    var layOut = function (name) {
      if (board.getAttribute("data-layout") === name) return;
      board.setAttribute("data-layout", name);
      board.innerHTML = layouts[name].map(function (row, r) {
        return '<div class="ios-row">' + row.split("").map(function (key) {
          return special[key] || '<b class="is-letter' + (name === "symbols" && r === 2 ? " is-mark" : "") + '" data-key="' + (key === '"' ? "&quot;" : key === "&" ? "&amp;" : key) + '">' + (key === "&" ? "&amp;" : key) + "</b>";
        }).join("") + "</div>";
      }).join("") + '<div class="ios-row"><b class="is-wide is-switch">' + (name === "letters" ? "123" : "ABC") + '</b><b class="is-wide">' + icon("M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM8.5 14a4 4 0 0 0 7 0M9 9.5v.5M15 9.5v.5") + '</b><b class="is-space" data-key=" "></b><b class="is-wide is-return">' + icon("M20 6v6H5M9 8l-4 4 4 4") + "</b></div>";
    };
    layOut("letters");
    var lift = keys.offsetHeight - 37; // the box ends 45px above the screen's edge and should sit 8px above the keys
    scene.style.setProperty("--lift", lift + "px");
    var suggest = function (list) { words.forEach(function (word, i) { word.textContent = list[i] || ""; }); };
    var press = async function (key) {
      key.classList.add("is-down");
      await wait(50);
      key.classList.remove("is-down");
    };

    var glide = { duration: 380, easing: "cubic-bezier(.25, .9, .3, 1)" };
    scene.setAttribute("data-call", "ring");
    thread.classList.add("is-playing");

    var wait = function (ms) { return new Promise(function (done) { setTimeout(done, ms); }); };
    var down = function (y) { return "translateY(" + y + "px)"; };
    var scams = Array.from(thread.querySelectorAll(".line-them"));
    var notes = scene.querySelectorAll(".tells li");
    // Makes a change to the thread, then slides everything already on screen from where it was to where it is now.
    var slide = function (change) {
      var items = Array.from(thread.children).filter(function (item) { return item !== typing && item.offsetHeight; });
      var tops = items.map(function (item) { return item.offsetTop; });
      change();
      items.forEach(function (item, i) {
        var moved = tops[i] - item.offsetTop;
        if (moved) item.animate([{ transform: down(moved) }, { transform: "none" }], glide);
      });
      // Keeps each note level with its text (12 is the phone's frame).
      scams.forEach(function (line, i) {
        if (line.offsetHeight) notes[i].style.setProperty("--y", 12 + line.offsetTop + line.querySelector("p").offsetHeight / 2 + "px");
      });
    };

    var receive = async function (line) {
      slide(function () { thread.appendChild(typing); typing.classList.add("is-on"); });
      typing.animate([{ opacity: 0, transform: "scale(.3)" }, { opacity: 1, transform: "none" }], { duration: 300, easing: "ease-out" });
      await wait(700);
      var from = typing.offsetTop;
      slide(function () { typing.style.position = "absolute"; line.classList.add("is-shown"); });
      var top = line.offsetTop;
      typing.style.top = top + "px";
      line.animate([{ opacity: 0, transform: down(from - top) }, { opacity: 1, offset: 0.5 }, { opacity: 1, transform: "none" }], glide);
      await typing.animate([{ opacity: 1, transform: down(from - top) }, { opacity: 0, transform: down((from - top) / 4) }], { duration: 190 }).finished;
      typing.classList.remove("is-on");
      typing.style.position = typing.style.top = "";
      await wait(350);
      slide(function () { line.classList.add("is-flagged"); });
      notes[scams.indexOf(line)].classList.add("is-flagged");
      await wait(1200);
    };

    var send = async function (line) {
      var text = line.querySelector("p").textContent;
      layOut("letters");
      keys.classList.add("is-caps");
      suggest(["I", "The", "I’m"]);
      scene.classList.add("has-keys");
      await wait(450);
      for (var n = 0; n < text.length; n++) {
        var letter = text[n];
        if (letter === "?") {
          await press(board.querySelector(".is-switch"));
          layOut("symbols");
          await wait(70);
        }
        var key = press(board.querySelector('[data-key="' + letter.toLowerCase() + '"]'));
        box.classList.add("is-writing");
        draft.textContent = text.slice(0, n + 1);
        var typed = draft.textContent.split(" ").pop();
        suggest(typed ? ["“" + typed + "”", text.split(" ")[draft.textContent.split(" ").length - 1].replace("?", "")] : []);
        await key;
        keys.classList.remove("is-caps");
        await wait(15);
      }
      await wait(200);
      box.classList.remove("is-writing");
      draft.textContent = hint;
      layOut("letters");
      keys.classList.add("is-caps");
      suggest(["I", "The", "I’m"]);
      slide(function () { receipt.hidden = true; line.classList.add("is-shown"); });
      line.animate([{ opacity: 0.4, transform: down(box.offsetTop - lift - line.offsetTop) + " scale(1.12)" }, { opacity: 1, offset: 0.4 }, { opacity: 1, transform: "none" }], glide);
      await wait(450);
      slide(function () { line.appendChild(receipt); receipt.hidden = false; });
      receipt.animate([{ opacity: 0, transform: "scale(.5)" }, { opacity: 1, transform: "none" }], glide);
      await wait(250);
      scene.classList.remove("has-keys");
      await wait(400);
    };

    // Plays the thread, holds the end long enough to read the notes, then starts over.
    var run = async function () {
      for (;;) {
        scene.setAttribute("data-call", "ring");
        receipt.hidden = true;
        lines.forEach(function (line) { line.classList.remove("is-shown", "is-flagged"); });
        notes.forEach(function (note) { note.classList.remove("is-flagged"); });
        await wait(400);
        for (var i = 0; i < lines.length; i++) await (lines[i].classList.contains("line-them") ? receive : send)(lines[i]);
        scene.setAttribute("data-call", "end");
        await wait(6000);
        await thread.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 250 }).finished;
      }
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
