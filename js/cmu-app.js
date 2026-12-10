/* Carnegie Mellon Web Kilt: behaviors for the kit's components. Load it after
   the template's scripts, at the end of <body>. Each behavior hooks onto a
   data-cmu-* attribute and works on markup added later too. */
(function () {
  "use strict";

  // Copy button: <button class="Button Button--filled" type="button" data-cmu-copy="#id">.
  // Copies the target's text, says "Copied" on the button for two seconds
  // and tells screen readers. On a page in another language, give the words
  // in data-cmu-copied ("Copiado") and data-cmu-copy-press ("Pulsa"), which
  // goes before the keys to press. Without the clipboard (an http page, an old
  // browser) it selects the text and asks for the keyboard instead. The icon
  // version (button.cmu-Copy, named by aria-label and title) shows a check
  // and puts the message in its label and tooltip instead. A text button's
  // words change in place, in the text it already has, so a framework that
  // renders the label keeps its hold on it.
  var status;
  function announce(text) {
    // When the page's body was replaced (as Turbo does), use the one in the
    // new body, which a cached page brings back, or add one
    if (!status || !status.isConnected) {
      status = document.querySelector("[data-cmu-announce]");
      if (!status) {
        status = document.createElement("p");
        status.className = "sr-only";
        status.setAttribute("aria-live", "polite");
        status.setAttribute("data-cmu-announce", "");
        document.body.appendChild(status);
      }
    }
    status.textContent = "";
    setTimeout(function () {
      status.textContent = text;
    }, 50);
  }
  function selectText(el) {
    if (el.select) return el.select();
    var range = document.createRange();
    range.selectNodeContents(el);
    var sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(range);
  }
  // The button's own words: its first text that isn't just space
  function buttonText(button) {
    var walk = document.createTreeWalker(button, NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) if (walk.currentNode.nodeValue.trim()) return walk.currentNode;
    return button.appendChild(document.createTextNode(""));
  }
  function flash(button, label, state) {
    var icon = button.classList.contains("cmu-Copy");
    if (!button.hasAttribute("data-cmu-copy-label"))
      button.setAttribute(
        "data-cmu-copy-label",
        icon ? button.getAttribute("aria-label") || "" : button.textContent,
      );
    var original = button.getAttribute("data-cmu-copy-label");
    if (icon) {
      button.setAttribute("data-cmu-copy-state", state);
      button.setAttribute("aria-label", label);
      button.title = label;
    } else {
      var words = buttonText(button);
      if (!button.cmuCopyWords) button.cmuCopyWords = { node: words, original: words.nodeValue };
      words.nodeValue = label;
      button.cmuCopyWords.shown = label;
    }
    clearTimeout(button.cmuCopyTimer);
    button.cmuCopyTimer = setTimeout(function () {
      if (icon) {
        button.removeAttribute("data-cmu-copy-state");
        button.setAttribute("aria-label", original);
        button.title = original;
      } else {
        var w = button.cmuCopyWords;
        // Put the words back, unless the page changed them meanwhile
        if (w.node.nodeValue === w.shown) w.node.nodeValue = w.original;
        button.cmuCopyWords = null;
      }
    }, 2000);
  }
  document.addEventListener("click", function (e) {
    var button = e.target.closest && e.target.closest("[data-cmu-copy]");
    if (!button) return;
    var target = document.querySelector(button.getAttribute("data-cmu-copy"));
    if (!target) return;
    var text = "value" in target ? target.value : target.textContent;
    var fallback = function () {
      selectText(target);
      var keys = /Mac|iPhone|iPad/.test(navigator.platform) ? "Command-C" : "Control-C";
      var press = button.getAttribute("data-cmu-copy-press");
      flash(button, (press || "Press") + " " + keys, "keys");
      announce(press ? press + " " + keys + "." : "Selected. Press " + keys + " to copy.");
    };
    var copied = button.getAttribute("data-cmu-copied") || "Copied";
    if (!navigator.clipboard || !window.isSecureContext) return fallback();
    navigator.clipboard.writeText(text).then(function () {
      flash(button, copied, "copied");
      announce(copied + ".");
    }, fallback);
  });

  // Initials in place of a profile picture: data-cmu-name holds the
  // person's name, and the first letters of its first and last words fill
  // the square ("Andrew Carnegie" is AC, "Henry Clay Frick" is HF, "Scotty"
  // is S). Read "Carnegie, Andrew" first name first, and skip a suffix such
  // as Jr. or III.
  var SUFFIX = /^(jr|sr|ii|iii|iv|v)\.?$/i;
  function initialsOf(name) {
    var parts = String(name || "")
      .split(",")
      .map(function (p) {
        return p.trim();
      })
      .filter(Boolean);
    while (parts.length > 1 && SUFFIX.test(parts[parts.length - 1])) parts.pop();
    name = parts.length === 2 ? parts[1] + " " + parts[0] : parts.join(" ");
    var words = name.split(/\s+/).filter(Boolean);
    while (words.length > 1 && SUFFIX.test(words[words.length - 1])) words.pop();
    if (!words.length) return "";
    var first = Array.from(words[0])[0];
    var last = words.length > 1 ? Array.from(words[words.length - 1])[0] : "";
    return (first + last).toUpperCase();
  }
  // data-cmu-initials, letters worked out elsewhere, wins over data-cmu-name
  var INITIALS = "[data-cmu-name], [data-cmu-initials]";
  function initials(el) {
    var letters =
      (el.getAttribute("data-cmu-initials") || "").trim() ||
      initialsOf(el.getAttribute("data-cmu-name"));
    if (letters) el.textContent = letters;
  }
  function startInitials(scope) {
    if (scope.querySelectorAll) scope.querySelectorAll(INITIALS).forEach(initials);
    if (scope.matches && scope.matches(INITIALS)) initials(scope);
  }
  startInitials(document);
  new MutationObserver(function (records) {
    records.forEach(function (r) {
      r.addedNodes.forEach(startInitials);
    });
  }).observe(document.body, { childList: true, subtree: true });

  // In-page links: the template's script turns href="#id" into
  // javascript:void(0) (keeping the target in data-jump) and scrolls with its
  // own animation, so the address never shows the section and Back doesn't
  // return. Put the real links back once it has run, and add the section to
  // the address as the template scrolls to it.
  function restoreJumps() {
    document.querySelectorAll("a[data-jump]").forEach(function (a) {
      var target = a.getAttribute("data-jump");
      if (target.length > 1 && /^javascript:/.test(a.getAttribute("href")))
        a.setAttribute("href", target);
    });
  }
  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", function () {
      setTimeout(restoreJumps);
    });
  else setTimeout(restoreJumps);
  document.addEventListener(
    "click",
    function (e) {
      var a = e.target.closest && e.target.closest("a[data-jump]");
      if (!a || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var target = a.getAttribute("data-jump");
      if (target.length < 2) return;
      e.preventDefault(); // the template does the scrolling
      if (location.hash !== target) history.pushState(null, "", target);
    },
    true,
  );

  // Enlarge on click: <a href="big.jpg" data-cmu-zoom><img alt="..."></a> opens
  // the image over the page, with the page dimmed behind it; Escape, the close
  // button or a click anywhere closes it, and focus goes back to the link. An
  // image much taller than the window opens at full width and scrolls.
  // Without the script (or a browser without <dialog>), the link opens the image.
  // See Enlarge on Click in the docs (content.html).
  var zoom, zoomOpener, zoomByPointer;
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a[data-cmu-zoom]");
    if (!a || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (!window.HTMLDialogElement) return;
    e.preventDefault();
    if (!zoom || !zoom.isConnected) {
      zoom = document.createElement("dialog");
      zoom.className = "cmu-Zoom";
      zoom.innerHTML =
        '<button type="button" class="cmu-Zoom__close" aria-label="Close" title="Close"></button>' +
        '<div class="cmu-Zoom__frame"><img alt=""></div>';
      zoom.addEventListener("click", function (ev) {
        // A click or tap, not Enter on the close button
        zoomByPointer = ev.detail > 0;
        zoom.close();
      });
      // Focus goes back to the link. Closed with the mouse, it goes back
      // without a focus ring (Firefox would draw one); with the keyboard, the
      // ring stays to show where focus is
      zoom.addEventListener("close", function () {
        if (zoomByPointer && zoomOpener && zoomOpener.isConnected) {
          zoomOpener.blur();
          zoomOpener.focus({ preventScroll: true, focusVisible: false });
        }
        zoomByPointer = false;
      });
      document.body.appendChild(zoom);
    }
    zoomOpener = a;
    var small = a.querySelector("img"),
      big = zoom.querySelector("img"),
      frame = zoom.querySelector(".cmu-Zoom__frame");
    // Tall: at the widest it can show, the image is over a quarter taller
    // than the window, so fitting it whole would shrink it too far
    function fit() {
      var w = Math.min(big.naturalWidth, window.innerWidth * 0.92, 1400),
        tall =
          big.naturalWidth > 0 &&
          (big.naturalHeight * w) / big.naturalWidth > window.innerHeight * 0.92 * 1.25;
      zoom.classList.toggle("cmu-Zoom--tall", tall);
      if (tall) frame.tabIndex = 0;
      else frame.removeAttribute("tabindex");
      frame.scrollTop = 0;
    }
    big.onload = fit;
    big.src = a.href;
    big.alt = small ? small.alt : "";
    if (big.complete) fit();
    zoom.showModal();
  });

  // Countdown: <div class="cmu-Countdown" data-cmu-countdown="2027-04-08T12:00:00-04:00">
  // with a sentence inside that gives the same moment. Shows days, hours,
  // minutes and seconds on flip cards and stops at zero; screen readers get
  // the sentence instead of the ticking cards. An optional
  // <div class="cmu-Countdown__done" hidden> inside shows once it reaches zero,
  // when the countdown also gets is-ended; with
  // cmu-Countdown--replace, the cards then go. See Countdown in the docs
  // (content.html). Adapted from a CodePen by Shaw
  // (codepen.io/shshaw/pen/vKzoLL, MIT).
  var UNITS = [
    ["Days", 864e5, Infinity],
    ["Hours", 36e5, 24],
    ["Minutes", 6e4, 60],
    ["Seconds", 1e3, 60],
  ];
  function card(unit) {
    var el = document.createElement("div");
    el.className = "cmu-Countdown__unit";
    el.innerHTML =
      '<b class="cmu-Countdown__card"><b class="cmu-Countdown__top"></b>' +
      '<b class="cmu-Countdown__bottom"></b><b class="cmu-Countdown__back">' +
      '<b class="cmu-Countdown__bottom"></b></b></b>' +
      '<span class="cmu-Countdown__label">' +
      unit +
      "</span>";
    return el;
  }
  function flip(el, value) {
    if (el.cmuValue === value) return;
    var top = el.querySelector(".cmu-Countdown__top");
    var bottom = el.querySelector(".cmu-Countdown__bottom");
    var back = el.querySelector(".cmu-Countdown__back");
    // The bottom half shows the old value until the new one flips down over
    // it; the first time there's no old value, so it starts with the new one
    var old = el.cmuValue === undefined ? value : el.cmuValue;
    back.setAttribute("data-value", old);
    bottom.setAttribute("data-value", old);
    el.cmuValue = value;
    top.textContent = value;
    back.querySelector(".cmu-Countdown__bottom").setAttribute("data-value", value);
    el.classList.remove("is-flipping");
    void el.offsetWidth; // restart the animation
    el.classList.add("is-flipping");
    // Once the flip is done, the front catches up, so a narrower old value
    // (02 before 155) doesn't show at the edge
    clearTimeout(el.cmuSync);
    el.cmuSync = setTimeout(function () {
      back.setAttribute("data-value", value);
      bottom.setAttribute("data-value", value);
    }, 650);
  }
  function countdown(root) {
    var end = new Date(root.getAttribute("data-cmu-countdown"));
    if (isNaN(end)) return;
    clearInterval(root.cmuCountdown);
    var clock = root.querySelector(".cmu-Countdown__clock");
    if (!clock) {
      clock = document.createElement("div");
      clock.className = "cmu-Countdown__clock";
      clock.setAttribute("aria-hidden", "true");
      UNITS.forEach(function (u) {
        clock.appendChild(card(u[0]));
      });
      // Before the done message, if there is one, so it shows under the cards
      root.insertBefore(clock, root.querySelector(":scope > .cmu-Countdown__done"));
      root.classList.add("is-started");
    }
    var units = clock.children,
      done = root.querySelector(":scope > .cmu-Countdown__done");
    function tick() {
      var left = Math.max(end - new Date(), 0);
      UNITS.forEach(function (u, i) {
        var n = Math.floor(left / u[1]);
        if (u[2] !== Infinity) n %= u[2];
        flip(units[i], String(n).padStart(2, "0"));
      });
      if (done) done.hidden = left > 0;
      root.classList.toggle("is-ended", !left);
      if (!left) clearInterval(root.cmuCountdown);
    }
    root.cmuCountdown = setInterval(tick, 1000);
    tick();
  }
  function startCountdowns(scope) {
    if (scope.querySelectorAll) scope.querySelectorAll("[data-cmu-countdown]").forEach(countdown);
    if (scope.matches && scope.matches("[data-cmu-countdown]")) countdown(scope);
  }
  // Email links: <a data-cmu-email="ac00(through)andrew.cmu.edu">Email Andrew
  // Carnegie</a>. The address isn't in the page's HTML, and the link isn't
  // built until someone points at it, focuses it or taps it, so scrapers that
  // only read or load the page don't find it. Until then it's announced and
  // focusable as a link. The link keeps its own words. See Email Links in the
  // docs (content.html).
  function emailReady(a) {
    if (a.hasAttribute("href")) return;
    a.setAttribute("role", "link");
    a.tabIndex = 0;
  }
  function emailOpen(a) {
    if (a.hasAttribute("href")) return;
    a.href = "mailto:" + a.getAttribute("data-cmu-email").replace("(through)", "@");
    a.removeAttribute("role");
    a.removeAttribute("tabindex");
  }
  function startEmails(scope) {
    if (scope.querySelectorAll) scope.querySelectorAll("a[data-cmu-email]").forEach(emailReady);
    if (scope.matches && scope.matches("a[data-cmu-email]")) emailReady(scope);
  }
  startEmails(document);
  ["mouseover", "focusin", "pointerdown", "touchstart"].forEach(function (type) {
    document.addEventListener(
      type,
      function (e) {
        var a = e.target.closest && e.target.closest("a[data-cmu-email]");
        if (a) emailOpen(a);
      },
      { passive: true },
    );
  });
  // Enter on the focused link: build it (if focus didn't already) and follow it
  document.addEventListener("keydown", function (e) {
    var a = e.key === "Enter" && e.target.closest && e.target.closest("a[data-cmu-email]");
    if (a && !a.hasAttribute("href")) {
      emailOpen(a);
      a.click();
    }
  });

  // Sorting: <ol class="cmu-Sort" data-cmu-sort> whose items people put in
  // order. Adds up and down arrow buttons to each item (named for the item, for
  // screen readers), keeps focus on the moved item and says where it went. A
  // hidden input in each item moves with it, so a form sends the new order.
  // Without the script the list keeps its first order. See Sorting in the
  // docs (forms.html).
  //
  // A page restored from a cache (Turbo) already has the kit's buttons, and
  // gets no second set.
  //
  // In a framework (React, Svelte, Vue), which owns the list: render the
  // buttons yourself (<button data-cmu-move="-1"> and "1" in each item), and
  // the script adds none and leaves their disabled state to you. Each move
  // first fires a cancelable cmu-sort-move event on the list, with detail
  // { item, from, to } (0-based). Call preventDefault(), reorder your own
  // data and let the framework re-render; the script then doesn't move
  // anything, but still announces the new place and keeps focus on the
  // button.
  function sortItems(list) {
    return Array.prototype.filter.call(list.children, function (el) {
      return el.tagName === "LI";
    });
  }
  // The item's words, without its buttons'
  function sortName(li) {
    var out = "",
      walk = document.createTreeWalker(li, NodeFilter.SHOW_TEXT);
    while (walk.nextNode())
      if (!walk.currentNode.parentElement.closest("[data-cmu-move]"))
        out += walk.currentNode.nodeValue;
    return out.trim().replace(/\s+/g, " ");
  }
  function sortable(list) {
    if (list.cmuSort) return;
    list.cmuSort = true;
    sortItems(list).forEach(function (li) {
      // The page brought its own buttons
      if (li.querySelector("[data-cmu-move]")) return;
      var name = sortName(li),
        moves = document.createElement("span");
      moves.className = "cmu-Sort__moves";
      // Arrows, like the sortable table headers; the label names the item
      [
        ["-1", "up", "\u25B2"],
        ["1", "down", "\u25BC"],
      ].forEach(function (m) {
        var b = document.createElement("button");
        b.type = "button";
        b.className = "Button cmu-small";
        b.setAttribute("data-cmu-move", m[0]);
        b.setAttribute("aria-label", "Move " + name + " " + m[1]);
        b.title = "Move " + m[1];
        b.textContent = m[2];
        // An attribute, not a property, so a cached copy of the page (Turbo)
        // still marks these as the kit's
        b.setAttribute("data-cmu-kit", "");
        moves.appendChild(b);
      });
      li.appendChild(moves);
    });
    sortEnds(list);
  }
  // The first item can't go up, and the last can't go down (only the
  // buttons the script added; the page sets its own)
  function sortEnds(list) {
    var items = sortItems(list);
    items.forEach(function (li, i) {
      li.querySelectorAll("[data-cmu-move]").forEach(function (b) {
        if (!b.hasAttribute("data-cmu-kit")) return;
        b.disabled = b.getAttribute("data-cmu-move") === "-1" ? i === 0 : i === items.length - 1;
      });
    });
  }
  function startSorts(scope) {
    if (scope.querySelectorAll) scope.querySelectorAll("[data-cmu-sort]").forEach(sortable);
    if (scope.matches && scope.matches("[data-cmu-sort]")) sortable(scope);
  }
  startSorts(document);
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-cmu-sort] [data-cmu-move]");
    if (!b || b.disabled) return;
    var li = b.closest("li"),
      list = li.parentElement,
      items = sortItems(list),
      dir = Number(b.getAttribute("data-cmu-move")),
      from = items.indexOf(li),
      to = from + dir;
    if (to < 0 || to >= items.length) return;
    var name = sortName(li),
      move = new CustomEvent("cmu-sort-move", {
        bubbles: true,
        cancelable: true,
        detail: { item: li, from: from, to: to },
      });
    if (list.dispatchEvent(move)) {
      var other = items[to];
      list.insertBefore(dir < 0 ? li : other, dir < 0 ? other : li);
      sortEnds(list);
      // At the top or bottom now, focus the other button
      (b.disabled ? li.querySelector('[data-cmu-move="' + -dir + '"]') : b).focus();
    } else {
      // The page moves it. Once it has re-rendered, keep focus on the moved
      // item's button (the other one if this one is now disabled), even if
      // the page rebuilt the list. Frameworks re-render on their own
      // schedule, so check a few times; focus only comes back if it was lost
      // (on the page itself, or on a now-disabled button), never taken from
      // where someone moved it.
      var keep = function () {
        var item = b.isConnected ? li : sortItems(list)[to];
        if (!item) return;
        var now = document.activeElement,
          lost = !now || now === document.body || now === b || (now.disabled && list.contains(now));
        if (!lost && now !== b) return;
        var same = b.isConnected ? b : item.querySelector('[data-cmu-move="' + dir + '"]'),
          stay =
            same && !same.disabled ? same : item.querySelector('[data-cmu-move="' + -dir + '"]');
        if (stay && now !== stay) stay.focus();
      };
      requestAnimationFrame(keep);
      [50, 150, 300].forEach(function (ms) {
        setTimeout(keep, ms);
      });
    }
    announce(name + ", " + (to + 1) + " of " + items.length);
  });

  // Row menu: <div class="cmu-RowMenu"> holds a <button class="Button cmu-small //" data-cmu-menu aria-controls="list-id" aria-expanded="false"
  // aria-label="More actions for ..."> and the list, <div
  // class="cmu-RowMenu__list" id="list-id" hidden>, of the row's other
  // actions. The button opens the list under it, one at a time; a click
  // elsewhere or Escape closes it. See Tables With Actions in the docs
  // (lists.html).
  function closeMenus(except) {
    document.querySelectorAll('[data-cmu-menu][aria-expanded="true"]').forEach(function (b) {
      if (b === except) return;
      b.setAttribute("aria-expanded", "false");
      var list = document.getElementById(b.getAttribute("aria-controls"));
      if (list) list.hidden = true;
    });
  }
  document.addEventListener("click", function (e) {
    var toggle = e.target.closest && e.target.closest("[data-cmu-menu]");
    if (toggle) {
      var open = toggle.getAttribute("aria-expanded") !== "true";
      closeMenus(toggle);
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
      var list = document.getElementById(toggle.getAttribute("aria-controls"));
      if (list) list.hidden = !open;
      return;
    }
    if (!(e.target.closest && e.target.closest(".cmu-RowMenu__list"))) closeMenus();
  });
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    var open = document.querySelector('[data-cmu-menu][aria-expanded="true"]');
    if (open) {
      closeMenus();
      open.focus();
    }
  });

  // Long code block (cmu-Peek): when it folds back, roll the code up into its
  // toggle and keep the toggle where it is on screen. Without the script, or
  // with reduced motion, fold it at once. See Long Code Block in the docs
  // (content.html).
  document.addEventListener("click", function (e) {
    var summary = e.target.closest && e.target.closest(".cmu-Peek > .cmu-More > summary");
    if (!summary || !summary.parentNode.open) return;
    var more = summary.parentNode,
      pre = more.parentNode.querySelector("pre");
    if (!pre) return;
    e.preventDefault();
    var top = summary.getBoundingClientRect().top,
      from = pre.offsetHeight;
    more.open = false;
    var to = pre.offsetHeight;
    var hold = function () {
      window.scrollBy({ top: summary.getBoundingClientRect().top - top, behavior: "instant" });
    };
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || from <= to) {
      hold();
      return;
    }
    var start = null,
      time = Math.min(450, 200 + (from - to) / 10);
    pre.style.maxHeight = from + "px";
    hold();
    requestAnimationFrame(function step(now) {
      if (start === null) start = now;
      var t = Math.min(1, (now - start) / time),
        ease = 1 - Math.pow(1 - t, 3);
      pre.style.maxHeight = from + (to - from) * ease + "px";
      hold();
      if (t < 1) requestAnimationFrame(step);
      else {
        pre.style.maxHeight = "";
        hold();
      }
    });
  });

  // ID tap: <div class="cmu-Tap__target"> holds a label and a hidden <input
  // data-cmu-tap>, where an NFC card reader types an ID card's number and a
  // carriage return (Enter). When it's the only tap on the page, the field
  // takes focus when the page loads, so the reader is listening without a click;
  // selecting the target focuses it again, and so does sending its form,
  // ready for the next card. With data-cmu-tap="keep",
  // on a page that's only for tapping, it also takes focus whenever nothing
  // else has it. With data-cmu-tap="click", it waits to be selected, for a
  // page where something else should have focus first. See ID Tap in the docs
  // (forms.html).
  function focusTap(field) {
    if (field) field.focus({ preventScroll: true });
  }
  // Nothing has focus, or only the template's menu does, which it takes by
  // itself when it opens on a wide screen
  function idle() {
    var active = document.activeElement;
    return !active || active === document.body || active.id === "nav";
  }
  function keepTap() {
    var field = document.querySelector('[data-cmu-tap="keep"]');
    if (field && idle()) focusTap(field);
  }
  // The only tap on the page starts ready; with several, each waits to be
  // selected, since a reader can only type into one
  function startTap() {
    // A tap in a dialog doesn't count unless the dialog is open as one: it
    // focuses when the dialog opens, through its autofocus
    var fields = Array.prototype.filter.call(
      document.querySelectorAll("[data-cmu-tap]"),
      function (f) {
        var d = f.closest("dialog");
        if (!d) return true;
        try {
          return d.matches(":modal");
        } catch {
          // A browser without :modal: wait for the autofocus
          return false;
        }
      },
    );
    if (fields.length === 1 && fields[0].getAttribute("data-cmu-tap") !== "click" && idle())
      focusTap(fields[0]);
  }
  document.addEventListener("click", function (e) {
    var target = e.target.closest && e.target.closest(".cmu-Tap__target");
    if (target) focusTap(target.querySelector("[data-cmu-tap]"));
  });
  document.addEventListener("submit", function (e) {
    var field = e.target.querySelector && e.target.querySelector("[data-cmu-tap]");
    if (field)
      setTimeout(function () {
        focusTap(field);
      }, 0);
  });
  setInterval(keepTap, 2000);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", startTap);
  else startTap();
  // Turbo's page visits replace the body without a new page load
  document.addEventListener("turbo:load", startTap);

  // File drop zone / picker: <label class="cmu-Drop"> wrapping an <input
  // type="file">, its words and an empty <span class="cmu-Drop__file">.
  // Choosing works without the script; with it, a file dragged onto the zone
  // is chosen too, the zone gets is-over while one is over it and
  // is-filled once one is chosen, and cmu-Drop__file names it. See File
  // Drop Zone / Picker in the docs (forms.html).
  function dropZone(e) {
    return e.target.closest && e.target.closest("label.cmu-Drop");
  }
  function showFiles(zone) {
    var input = zone.querySelector('input[type="file"]');
    var shown = zone.querySelector(".cmu-Drop__file");
    var names = Array.prototype.map.call(input.files || [], function (f) {
      return f.name;
    });
    zone.classList.toggle("is-filled", names.length > 0);
    if (shown) {
      shown.textContent = names.join(", ");
      shown.title = names.join(", ");
      shown.hidden = false; // an empty line keeps its place, so nothing moves
    }
  }
  ["dragenter", "dragover"].forEach(function (type) {
    document.addEventListener(type, function (e) {
      var zone = dropZone(e);
      if (!zone) return;
      e.preventDefault();
      zone.classList.add("is-over");
    });
  });
  document.addEventListener("dragleave", function (e) {
    var zone = dropZone(e);
    if (zone && !zone.contains(e.relatedTarget)) zone.classList.remove("is-over");
  });
  document.addEventListener("drop", function (e) {
    var zone = dropZone(e);
    if (!zone) return;
    e.preventDefault();
    zone.classList.remove("is-over");
    var input = zone.querySelector('input[type="file"]');
    if (!input || !e.dataTransfer || !e.dataTransfer.files.length) return;
    input.files = e.dataTransfer.files;
    input.dispatchEvent(new Event("change", { bubbles: true }));
  });
  document.addEventListener("change", function (e) {
    var zone = dropZone(e);
    if (zone && e.target.type === "file") showFiles(zone);
  });

  // Tab panels: tabs that switch content in place, in the same row and look as
  // the link tabs. <div class="cmu-Tabs" role="tablist" aria-label="...">
  // holds <button type="button" role="tab" aria-controls="panel-id"> tabs, and
  // each panel is a <div role="tabpanel" id="panel-id">. Mark the open tab
  // aria-selected="true" (else the first opens) and the other panels hidden.
  // Click or arrow keys switch. With data-cmu-tabs="name" on the row and
  // data-cmu-tab="value" on each tab, every row with that name switches
  // together, and the choice is remembered in this browser across pages. A
  // link to a panel, or to anything in one (page.html#id), opens that panel.
  // Without the script, every panel shows. See Tabs in the docs (layout.html).
  function tabsOf(list) {
    return Array.prototype.slice.call(list.querySelectorAll('[role="tab"]'));
  }
  function selectTab(tab) {
    tabsOf(tab.closest('[role="tablist"]')).forEach(function (t) {
      var on = t === tab;
      t.setAttribute("aria-selected", on ? "true" : "false");
      t.tabIndex = on ? 0 : -1;
      var panel = document.getElementById(t.getAttribute("aria-controls"));
      if (panel) panel.hidden = !on;
    });
  }
  function pickTabs(name, value) {
    document
      .querySelectorAll('.cmu-Tabs[role="tablist"][data-cmu-tabs="' + name + '"]')
      .forEach(function (list) {
        var tabs = tabsOf(list);
        var tab =
          tabs.filter(function (t) {
            return t.getAttribute("data-cmu-tab") === value;
          })[0] || tabs[0];
        if (tab) selectTab(tab);
      });
  }
  // The chosen tab is kept in a cookie, not localStorage: the template's own
  // script clears all of localStorage on every page (for its list filters).
  // For this site only, for a year.
  function storedTab(name) {
    var m = document.cookie.match(new RegExp("(?:^|; )cmu-tabs-" + name + "=([^;]*)"));
    return m ? decodeURIComponent(m[1]) : null;
  }
  function storeTab(name, value) {
    document.cookie =
      "cmu-tabs-" +
      name +
      "=" +
      encodeURIComponent(value) +
      "; path=/; max-age=31536000; SameSite=Lax";
  }
  function startTabs(root) {
    if (!root.querySelectorAll) return;
    var rows = Array.prototype.slice.call(root.querySelectorAll('.cmu-Tabs[role="tablist"]'));
    // A row added on its own, not inside something added
    if (root.matches && root.matches('.cmu-Tabs[role="tablist"]')) rows.unshift(root);
    rows.forEach(function (list) {
      if (list.cmuTabs) return;
      list.cmuTabs = true;
      var tabs = tabsOf(list);
      var name = list.getAttribute("data-cmu-tabs");
      var saved = name && storedTab(name);
      var tab =
        (saved &&
          tabs.filter(function (t) {
            return t.getAttribute("data-cmu-tab") === saved;
          })[0]) ||
        tabs.filter(function (t) {
          return t.getAttribute("aria-selected") === "true";
        })[0] ||
        tabs[0];
      if (tab) selectTab(tab);
    });
  }
  // Open the panel a link points to, or the one holding its target, and any
  // panels around it, and save a named row's choice, as a click does. Then
  // move the address to the top of the outermost row. Wait for the load
  // event, so a page's own scripts act on the original address first.
  function tabsFromHash() {
    var id = decodeURIComponent(location.hash.slice(1));
    var target = id && document.getElementById(id);
    // Look again once the page has loaded, for tab rows a page's script builds
    if (!target && id && document.readyState !== "complete") {
      window.addEventListener("load", tabsFromHash, { once: true });
      return;
    }
    if (!target) return;
    var row = null;
    for (var el = target; el; el = el.parentElement) {
      if (el.getAttribute && el.getAttribute("role") === "tabpanel") {
        var tab = document.querySelector('[role="tab"][aria-controls="' + el.id + '"]');
        var list = tab && tab.closest('[role="tablist"]');
        if (!list) continue;
        var name = list.getAttribute("data-cmu-tabs");
        var value = tab.getAttribute("data-cmu-tab");
        if (name && value) {
          pickTabs(name, value);
          storeTab(name, value);
        } else selectTab(tab);
        row = list;
      }
    }
    if (!row) return;
    var settle = function () {
      if (row.id) history.replaceState(null, "", "#" + row.id);
      row.scrollIntoView();
    };
    if (document.readyState === "complete") setTimeout(settle);
    else window.addEventListener("load", settle, { once: true });
  }
  document.addEventListener("click", function (e) {
    var tab = e.target.closest && e.target.closest('.cmu-Tabs[role="tablist"] [role="tab"]');
    if (!tab) return;
    var list = tab.closest('[role="tablist"]');
    var name = list.getAttribute("data-cmu-tabs");
    var value = tab.getAttribute("data-cmu-tab");
    if (!name || !value) return selectTab(tab);
    // Every row with this name switches; keep the clicked one still on screen
    var before = tab.getBoundingClientRect().top;
    pickTabs(name, value);
    storeTab(name, value);
    window.scrollBy(0, tab.getBoundingClientRect().top - before);
  });
  document.addEventListener("keydown", function (e) {
    var list = e.target.closest && e.target.closest('.cmu-Tabs[role="tablist"]');
    if (!list || e.target.getAttribute("role") !== "tab") return;
    var tabs = tabsOf(list);
    var i = tabs.indexOf(e.target);
    var to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    var tab = tabs[(to + tabs.length) % tabs.length];
    tab.focus();
    tab.click();
  });

  // Scroll gallery: <div class="cmu-ScrollGallery" data-cmu-scroll-gallery>
  // holds steps, <div class="cmu-ScrollGallery__step">, each with its text and
  // one <figure>. On a wide screen, the text scrolls on the left while a sticky
  // stage on the right shows the figure of the step in the middle of the
  // window, changing as the next step arrives: fading up, or with
  // cmu-ScrollGallery--slide, sliding in from the side in the direction of
  // scrolling. The stage holds copies, hidden from screen readers; the steps
  // keep their own figures, which show in place on a narrow screen or without
  // the script. See Scroll Gallery in the docs (sections.html).
  function startScrollGalleries(root) {
    if (!root.querySelectorAll || !window.IntersectionObserver) return;
    root.querySelectorAll("[data-cmu-scroll-gallery]").forEach(function (gallery) {
      if (gallery.cmuGallery) return;
      gallery.cmuGallery = true;
      // A page restored from a cache (Turbo) has the old stage, which nothing
      // watches; start over
      gallery.querySelectorAll(":scope > .cmu-ScrollGallery__stage").forEach(function (old) {
        old.remove();
      });
      var steps = Array.prototype.slice.call(gallery.querySelectorAll(".cmu-ScrollGallery__step"));
      if (!steps.length) return;
      var stage = document.createElement("div");
      stage.className = "cmu-ScrollGallery__stage";
      stage.setAttribute("aria-hidden", "true");
      stage.style.gridRow = "1 / span " + steps.length;
      var shown = steps.map(function (step) {
        var figure = step.querySelector("figure");
        var copy = figure ? figure.cloneNode(true) : document.createElement("figure");
        copy.querySelectorAll("a, button, [tabindex]").forEach(function (el) {
          el.setAttribute("tabindex", "-1");
        });
        stage.appendChild(copy);
        return copy;
      });
      gallery.appendChild(stage);
      gallery.classList.add("is-active");
      // Figures before the current one wait on one side and those after it
      // on the other, so each moves the way the page is scrolling
      function show(i) {
        shown.forEach(function (fig, n) {
          fig.classList.toggle("is-past", n < i);
          fig.classList.toggle("is-current", n === i);
          fig.classList.toggle("is-next", n > i);
        });
      }
      show(0);
      // A step is current once it crosses the middle of the window
      var watch = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) show(steps.indexOf(entry.target));
          });
        },
        { rootMargin: "-50% 0px -50% 0px" },
      );
      steps.forEach(function (step) {
        watch.observe(step);
      });
    });
  }

  // Search suggestions: <div class="cmu-Suggest"> holding the field,
  // <input role="combobox" aria-controls="(list id)" aria-expanded="false"
  // aria-autocomplete="list">, and <ul class="cmu-Suggest__list" id="(list id)"
  // role="listbox" hidden>. The page fills the list with <li> options as
  // people type, from its own data or a search service; this shows the list
  // under the field while it has focus and options, bolds the typed text in
  // each option and handles the keyboard: Up and Down move, Enter picks,
  // Escape closes. Picking puts the option's data-value (or its text) in the
  // field and fires input, change and cmu-suggest-pick (detail: the option).
  // See Search Suggestions in the docs (forms.html).
  function suggestParts(el) {
    var box = el && el.closest && el.closest(".cmu-Suggest");
    if (!box) return null;
    var input = box.querySelector("input"),
      list = box.querySelector(".cmu-Suggest__list");
    return input && list ? { input: input, list: list } : null;
  }
  function suggestOptions(list) {
    return Array.prototype.slice.call(list.querySelectorAll(":scope > li"));
  }
  function suggestActive(parts, i) {
    var options = suggestOptions(parts.list);
    options.forEach(function (option, n) {
      option.setAttribute("aria-selected", n === i ? "true" : "false");
    });
    if (options[i]) {
      parts.input.setAttribute("aria-activedescendant", options[i].id);
      options[i].scrollIntoView({ block: "nearest" });
    } else parts.input.removeAttribute("aria-activedescendant");
  }
  function suggestOpen(parts, open) {
    open = open && suggestOptions(parts.list).length > 0 && document.activeElement === parts.input;
    parts.list.hidden = !open;
    parts.input.setAttribute("aria-expanded", open ? "true" : "false");
    if (!open) suggestActive(parts, -1);
  }
  function suggestPick(parts, option) {
    parts.input.value = option.getAttribute("data-value") || option.textContent;
    suggestOpen(parts, false);
    ["input", "change"].forEach(function (type) {
      parts.input.dispatchEvent(new Event(type, { bubbles: true }));
    });
    parts.input.dispatchEvent(
      new CustomEvent("cmu-suggest-pick", { bubbles: true, detail: option }),
    );
  }
  // New options: give each an id and role, bold the typed text in plain
  // ones, and show them
  function suggestRefresh(list) {
    var parts = suggestParts(list);
    if (!parts) return;
    var typed = parts.input.value.trim().toLowerCase();
    suggestOptions(list).forEach(function (option, n) {
      option.setAttribute("role", "option");
      if (!option.id) option.id = list.id + "-" + n;
      var text = option.textContent,
        at = typed ? text.toLowerCase().indexOf(typed) : -1;
      if (option.children.length || at < 0) return;
      var strong = document.createElement("strong");
      strong.textContent = text.slice(at, at + typed.length);
      option.replaceChildren(text.slice(0, at), strong, text.slice(at + typed.length));
    });
    suggestOpen(parts, true);
  }
  document.addEventListener("keydown", function (e) {
    var parts =
      e.target.matches && e.target.matches(".cmu-Suggest input") && suggestParts(e.target);
    if (!parts) return;
    var options = suggestOptions(parts.list),
      i = options.findIndex(function (option) {
        return option.getAttribute("aria-selected") === "true";
      });
    if ((e.key === "ArrowDown" || e.key === "ArrowUp") && options.length) {
      e.preventDefault();
      suggestOpen(parts, true);
      suggestActive(
        parts,
        e.key === "ArrowDown" ? (i + 1) % options.length : i <= 0 ? options.length - 1 : i - 1,
      );
    } else if (e.key === "Enter" && !parts.list.hidden && i >= 0) {
      e.preventDefault();
      suggestPick(parts, options[i]);
    } else if (e.key === "Escape" && !parts.list.hidden) {
      e.preventDefault();
      suggestOpen(parts, false);
    }
  });
  // mousedown, not click, so the field keeps focus
  document.addEventListener("mousedown", function (e) {
    var option = e.target.closest && e.target.closest(".cmu-Suggest__list > li");
    if (!option) return;
    e.preventDefault();
    suggestPick(suggestParts(option), option);
  });
  ["focusin", "focusout"].forEach(function (type) {
    document.addEventListener(type, function (e) {
      var parts =
        e.target.matches && e.target.matches(".cmu-Suggest input") && suggestParts(e.target);
      if (parts) suggestOpen(parts, type === "focusin");
    });
  });

  // The template's own script.js: a module that loads only on the template's
  // own sites (other hosts can't load it). Where it's on the page, it runs
  // the count-up stats and timeline galleries below, so the kit stays out.
  var templateModule = !!document.querySelector('script[type="module"][src*="cmu_base"]');
  var reducedMotion = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)");

  // Count-up stats: <span data-count="1,300">1,300</span> in a stat
  // (text-stat). The number counts up from zero (or data-count-start) the
  // first time it scrolls into view, over two seconds, slowing at the end, as
  // the template's script does. Commas only if data-count has them; decimals
  // as written. The number is in the HTML, so it reads without the script;
  // while it counts, screen readers get only the final number. No count with
  // reduced motion. See Stats in the docs (sections.html).
  // Write the counting number as the page's language does (1,300 in
  // English, 1.300 in Spanish); data-count itself is always written 1,300
  function countFormat(value, places, grouping, lang) {
    return value.toLocaleString(lang || "en-US", {
      minimumFractionDigits: places,
      maximumFractionDigits: places,
      useGrouping: grouping,
    });
  }
  var countWatch =
    window.IntersectionObserver &&
    new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          countWatch.unobserve(entry.target);
          setTimeout(function () {
            countRun(entry.target);
          }, 300);
        });
      },
      { threshold: 0 },
    );
  function countRun(el) {
    var count = el.cmuCount;
    var shown = el.querySelector(":scope > .cmu-count-shown");
    if (!count || !shown) return;
    var began = null;
    function step(now) {
      if (began === null) began = now;
      var t = Math.min((now - began) / 2000, 1);
      // Ease out: fast at first, slowing to the final number
      var eased = t === 1 ? 1 : ((1 - Math.pow(2, -10 * t)) * 1024) / 1023;
      var value = count.start + (count.end - count.start) * eased;
      shown.textContent = countFormat(value, count.places, count.grouping, count.lang);
      if (t < 1) requestAnimationFrame(step);
      else el.textContent = count.text;
    }
    requestAnimationFrame(step);
  }
  function startCounts(scope) {
    if (templateModule || !scope.querySelectorAll) return;
    var els = Array.prototype.slice.call(scope.querySelectorAll("[data-count]"));
    if (scope.matches && scope.matches("[data-count]")) els.push(scope);
    els.forEach(function (el) {
      if (el.cmuCount) return;
      var end = el.getAttribute("data-count");
      var target = parseFloat(end.replace(/,/g, ""));
      if (isNaN(target)) return;
      var places = (end.split(".")[1] || "").length,
        grouping = end.indexOf(",") !== -1;
      var lang = (el.closest("[lang]") || {}).lang;
      var text = el.textContent.trim() || countFormat(target, places, grouping, lang);
      el.textContent = text;
      el.cmuCount = {
        end: target,
        start: parseFloat(el.getAttribute("data-count-start")) || 0,
        places: places,
        grouping: grouping,
        lang: lang,
        text: text,
      };
      if (!countWatch || (reducedMotion && reducedMotion.matches)) return;
      // The final number for screen readers, the counting one for the eye
      var quiet = document.createElement("span");
      quiet.className = "sr-only";
      quiet.textContent = text;
      var shown = document.createElement("span");
      shown.className = "cmu-count-shown";
      shown.setAttribute("aria-hidden", "true");
      shown.textContent = countFormat(el.cmuCount.start, places, grouping, lang);
      el.textContent = "";
      el.appendChild(quiet);
      el.appendChild(shown);
      countWatch.observe(el);
    });
  }

  // Timeline gallery (the template's TimelineCarousel): one large photo with
  // its caption at a time, chosen from a column of thumbnails and years (a
  // row on phones), with arrows and a count on phones. The template's
  // script.js runs it on its own sites; elsewhere the kit does the same:
  // fills each year button with the photo's thumbnail (no alt text: the year
  // names the button) and its data-flexscroll-title, scrolls to the chosen
  // photo, marks the shown one (aria-current), keeps the hidden ones out of
  // reach (inert) and updates the count. Without the script the photos sit
  // in a row that scrolls sideways. See Timeline Carousel in the docs
  // (sections.html).
  function startTimelines(scope) {
    if (templateModule || !scope.querySelectorAll || !window.IntersectionObserver) return;
    var roots = Array.prototype.slice.call(scope.querySelectorAll("[data-flexscroll]"));
    if (scope.matches && scope.matches("[data-flexscroll]")) roots.push(scope);
    roots.forEach(function (root) {
      if (root.cmuTimeline) return;
      var viewport = root.querySelector("[data-flexscroll-viewport]");
      var items = Array.prototype.slice.call(root.querySelectorAll("[data-flexscroll-item]"));
      if (!viewport || !items.length) return;
      root.cmuTimeline = true;
      var gotos = Array.prototype.slice.call(root.querySelectorAll("[data-flexscroll-goto]"));
      var prev = root.querySelector("[data-flexscroll-prev]"),
        next = root.querySelector("[data-flexscroll-next]"),
        counter = root.querySelector("[data-flexscroll-counter]"),
        first = items[0].querySelector("img"),
        active = [];
      gotos.forEach(function (button, i) {
        var item = items[i];
        if (!item || button.textContent.trim()) return;
        var img = item.querySelector("img");
        if (img) {
          var thumb = document.createElement("span"),
            small = document.createElement("img");
          small.src = img.currentSrc || img.src;
          small.alt = "";
          small.width = 100;
          small.height = 56;
          thumb.appendChild(small);
          button.appendChild(thumb);
        }
        var year = document.createElement("span");
        year.textContent = item.getAttribute("data-flexscroll-title") || String(i + 1);
        button.appendChild(year);
      });
      // The template's phone arrows sit at mid-photo: it needs the photo's height
      function fit() {
        if (first) root.style.setProperty("--nav", first.offsetHeight + "px");
      }
      window.addEventListener("resize", fit);
      if (first) first.addEventListener("load", fit);
      fit();
      function go(i) {
        i = (i + items.length) % items.length;
        viewport.scrollTo({
          left: items[i].offsetLeft - items[0].offsetLeft,
          behavior: reducedMotion && reducedMotion.matches ? "auto" : "smooth",
        });
      }
      var watch = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            var i = items.indexOf(entry.target),
              on = entry.isIntersecting;
            if (on && active.indexOf(i) === -1) active.push(i);
            if (!on)
              active = active.filter(function (a) {
                return a !== i;
              });
            entry.target.toggleAttribute("inert", !on);
            if (gotos[i]) {
              gotos[i].setAttribute("data-flexscroll-goto", on ? "" : "inert");
              if (on) gotos[i].setAttribute("aria-current", "true");
              else gotos[i].removeAttribute("aria-current");
            }
          });
          active.sort(function (a, b) {
            return a - b;
          });
          if (counter && active.length) counter.textContent = active[0] + 1 + " / " + items.length;
        },
        { root: viewport, rootMargin: "1px", threshold: 1 },
      );
      items.forEach(function (item) {
        watch.observe(item);
      });
      root.addEventListener("click", function (e) {
        var button = e.target.closest && e.target.closest("button");
        if (!button || !root.contains(button)) return;
        var i = gotos.indexOf(button);
        if (i !== -1) go(i);
        else if (button === prev) go((active[0] || 0) - 1);
        else if (button === next) go((active[0] || 0) + 1);
      });
    });
  }

  startCountdowns(document);
  startTabs(document);
  tabsFromHash();
  window.addEventListener("hashchange", tabsFromHash);
  startScrollGalleries(document);
  startCounts(document);
  startTimelines(document);
  // Start countdowns, sorting lists, email links, tabs, galleries and count-up
  // stats added later, restart a countdown whose date changes, and show new
  // options in suggestion lists
  new MutationObserver(function (changes) {
    changes.forEach(function (c) {
      if (c.type === "attributes") countdown(c.target);
      else {
        // A suggestion list's options changed
        if (c.target.classList && c.target.classList.contains("cmu-Suggest__list"))
          suggestRefresh(c.target);
        c.addedNodes.forEach(function (n) {
          startCountdowns(n);
          startSorts(n);
          startEmails(n);
          startTabs(n);
          startScrollGalleries(n);
          startCounts(n);
          startTimelines(n);
        });
      }
    });
  }).observe(document.documentElement, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ["data-cmu-countdown"],
  });

  // The new template's header (Drupal markup: Header__menu-toggle,
  // Header__search-toggle, Header__mega-toggle) is run by the template's own
  // script.js, a module that loads only on the template's own sites: other
  // hosts can't load it (no CORS). Where it isn't on the page, do what it
  // does: each toggle opens and closes its part (aria-expanded), with
  // menu-open or search-open on <body> as the template's CSS expects;
  // Escape, a click outside the header or focus leaving it closes them; past
  // 50px the header is sticky. Find the toggles when they're used, so ones
  // added after the page loads work too.
  var header = document.querySelector(".Header");
  if (header && !document.querySelector('script[type="module"][src*="cmu_base"]')) {
    var TOGGLES = ".Header__menu-toggle, .Header__search-toggle, .Header__mega-toggle";
    var shut = function (selector) {
      header.querySelectorAll(selector).forEach(function (t) {
        t.setAttribute("aria-expanded", "false");
      });
    };
    var closeAll = function () {
      shut(TOGGLES);
      document.body.classList.remove("search-open", "menu-open");
    };
    header.addEventListener("click", function (e) {
      var toggle = e.target.closest && e.target.closest(TOGGLES);
      if (!toggle) return;
      var open = toggle.getAttribute("aria-expanded") !== "true";
      if (toggle.matches(".Header__search-toggle")) {
        closeAll();
        document.body.classList.toggle("search-open", open);
      } else {
        shut(".Header__search-toggle");
        document.body.classList.remove("search-open");
        if (toggle.matches(".Header__mega-toggle")) {
          shut(".Header__mega-toggle");
          document.body.classList.toggle("menu-open", open);
        }
      }
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
    header.addEventListener("keydown", function (e) {
      if (e.key === "Escape") closeAll();
    });
    header.addEventListener("focusout", function (e) {
      if (e.relatedTarget && !header.contains(e.relatedTarget)) closeAll();
    });
    document.addEventListener("click", function (e) {
      if (!header.contains(e.target)) closeAll();
    });
    var sticky = function () {
      if (window.scrollY >= 50) header.setAttribute("data-sticky", "true");
      else header.removeAttribute("data-sticky");
    };
    window.addEventListener("scroll", sticky, { passive: true });
    sticky();
  }
  // The template's timely update (Update) and alert (Alert) close with their
  // X, and its checklist (CheckList) opens one item at a time, all through
  // script.js. Where that isn't on the page, do the same: a closed update
  // isn't remembered (it shows again on the next page), and focus moves to
  // the page's main content, so it isn't lost with the button.
  if (!document.querySelector('script[type="module"][src*="cmu_base"]')) {
    document.addEventListener("click", function (e) {
      // A checklist (CheckList) opens one item at a time
      var item = e.target.closest && e.target.closest(".CheckList__toggle");
      if (item) {
        var open = item.getAttribute("aria-expanded") !== "true";
        document.querySelectorAll(".CheckList__toggle").forEach(function (t) {
          t.setAttribute("aria-expanded", "false");
        });
        item.setAttribute("aria-expanded", open ? "true" : "false");
        return;
      }
      var close = e.target.closest && e.target.closest(".Update__close, .Alert__close");
      if (!close) return;
      var update = close.closest(".Update, .Alert");
      if (update) update.remove();
      var main = document.querySelector("#main-content, main");
      if (main) {
        if (!main.hasAttribute("tabindex")) main.setAttribute("tabindex", "-1");
        main.focus();
      }
    });
  }

  // A hero's background video (Hero with a <video> and Hero__control): its
  // button pauses and plays it, and Hero__control--paused shows the play
  // icon while it's paused. Start paused with reduced motion, and pause when
  // the setting turns on. script.js does this on the template's own sites.
  if (!templateModule) {
    var heroVideo = function (control) {
      var hero = control.closest(".Hero");
      return hero && hero.querySelector("video");
    };
    var pauseHeroes = function () {
      document.querySelectorAll(".Hero__control").forEach(function (control) {
        var video = heroVideo(control);
        if (!video) return;
        video.pause();
        control.classList.add("Hero__control--paused");
      });
    };
    document.addEventListener("click", function (e) {
      var control = e.target.closest && e.target.closest(".Hero__control");
      var video = control && heroVideo(control);
      if (!video) return;
      if (video.paused) video.play();
      else video.pause();
    });
    ["play", "pause"].forEach(function (type) {
      // Media events don't bubble: catch them on the way down
      document.addEventListener(
        type,
        function (e) {
          var hero = e.target.closest && e.target.closest(".Hero");
          var control = hero && hero.querySelector(".Hero__control");
          if (control) control.classList.toggle("Hero__control--paused", type === "pause");
        },
        true,
      );
    });
    if (reducedMotion) {
      if (reducedMotion.matches) {
        if (document.readyState === "loading")
          document.addEventListener("DOMContentLoaded", pauseHeroes);
        else pauseHeroes();
      }
      if (reducedMotion.addEventListener)
        reducedMotion.addEventListener("change", function (e) {
          if (e.matches) pauseHeroes();
        });
    }
  }

  // Accordion deep links: a link to a question (#its-id on the Accordion__item
  // or anywhere in it) opens it, on load and when the address changes. The
  // template's script only opens and closes on click.
  function openFromHash() {
    var id = decodeURIComponent(location.hash.slice(1));
    var target = id && document.getElementById(id);
    var item = target && target.closest(".Accordion__item");
    var toggle = item && item.querySelector(".Accordion__toggle");
    if (!toggle) return;
    toggle.setAttribute("aria-expanded", "true");
    item.scrollIntoView();
  }
  openFromHash();
  window.addEventListener("hashchange", openFromHash);
})();
