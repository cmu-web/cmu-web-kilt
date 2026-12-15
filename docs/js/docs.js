// Docs only: show each live example's markup under it, so every example is
// written once. Elements marked data-demo-skip are left out of the code.
// The countdown example: a date field, three days from now at 9 a.m. to
// start, that resets the countdown, its sentence and (below) its code.
// The sentence is in AP style: "Monday, Jan. 11, 2027, at 9 a.m."
var AP_MONTHS = [
  "Jan.",
  "Feb.",
  "March",
  "April",
  "May",
  "June",
  "July",
  "Aug.",
  "Sept.",
  "Oct.",
  "Nov.",
  "Dec.",
];
var DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
function apMoment(d) {
  var h = d.getHours(),
    m = d.getMinutes();
  var time =
    h === 12 && !m
      ? "noon"
      : h === 0 && !m
        ? "midnight"
        : (h % 12 || 12) +
          (m ? ":" + String(m).padStart(2, "0") : "") +
          (h < 12 ? " a.m." : " p.m.");
  return (
    DAYS[d.getDay()] +
    ", " +
    AP_MONTHS[d.getMonth()] +
    " " +
    d.getDate() +
    ", " +
    d.getFullYear() +
    ", at " +
    time
  );
}
function isoLocal(d) {
  var off = -d.getTimezoneOffset(),
    pad = function (n) {
      return String(Math.floor(Math.abs(n))).padStart(2, "0");
    };
  return (
    d.getFullYear() +
    "-" +
    pad(d.getMonth() + 1) +
    "-" +
    pad(d.getDate()) +
    "T" +
    pad(d.getHours()) +
    ":" +
    pad(d.getMinutes()) +
    ":00" +
    (off < 0 ? "-" : "+") +
    pad(off / 60) +
    ":" +
    pad(off % 60)
  );
}
// Change text in a demo's code without disturbing its lines (each a .kit-line
// once the code is drawn, which the hanging indents depend on)
function kitCodeReplace(code, from, to) {
  var lines = code.querySelectorAll(".kit-line");
  if (!lines.length) {
    code.textContent = code.textContent.replace(from, to);
    return;
  }
  lines.forEach(function (line) {
    if (line.textContent.indexOf(from) > -1) line.textContent = line.textContent.replace(from, to);
  });
}

document.querySelectorAll("[data-kit-countdown]").forEach(function (field) {
  var target = field.closest(".kit-demo").querySelector(".cmu-Countdown");
  var sentence = target.querySelector("p");
  var lead = sentence.textContent.replace(/ [A-Z][a-z]+day, .*$/, " ");
  function set(d) {
    // The example's code, wherever the How to Make It tabs put it
    var code = target.closest(".kit-demo").kitCode || null;
    var oldIso = target.getAttribute("data-cmu-countdown"),
      oldText = sentence.textContent;
    var iso = isoLocal(d),
      text = lead + apMoment(d).replace(/\.?$/, ".");
    target.setAttribute("data-cmu-countdown", iso);
    sentence.textContent = text;
    if (code) {
      kitCodeReplace(code, oldIso, iso);
      kitCodeReplace(code, oldText, text);
    }
  }
  var start = new Date();
  start.setDate(start.getDate() + 3);
  start.setHours(9, 0, 0, 0);
  field.value = isoLocal(start).slice(0, 16);
  set(start);
  field.addEventListener("change", function () {
    var d = new Date(field.value);
    if (!isNaN(d)) set(d);
  });
  // The --replace option, in the countdown and in the code under it
  var replace = field.closest(".kit-demo").querySelector("[data-kit-countdown-replace]");
  if (replace)
    replace.addEventListener("change", function () {
      target.classList.toggle("cmu-Countdown--replace", replace.checked);
      var code = target.closest(".kit-demo").kitCode;
      kitCodeReplace(
        code,
        replace.checked ? 'class="cmu-Countdown"' : 'class="cmu-Countdown cmu-Countdown--replace"',
        replace.checked ? 'class="cmu-Countdown cmu-Countdown--replace"' : 'class="cmu-Countdown"',
      );
    });
});

document.querySelectorAll(".kit-demo").forEach(function (demo) {
  var copy = demo.cloneNode(true);
  copy.querySelectorAll("[data-demo-skip]").forEach(function (el) {
    // Remove its line too, so the code shows no blank line in its place
    var before = el.previousSibling;
    if (before && before.nodeType === 3 && !before.textContent.trim()) before.remove();
    el.remove();
  });
  // What the kit's script added: a countdown's cards, sorting buttons, a
  // scroll gallery's stage
  copy
    .querySelectorAll(".cmu-Countdown__clock, .cmu-Sort__moves, .cmu-ScrollGallery__stage")
    .forEach(function (el) {
      el.remove();
    });
  copy.querySelectorAll(".cmu-ScrollGallery.is-active").forEach(function (el) {
    el.classList.remove("is-active");
  });
  copy.querySelectorAll("a[data-cmu-email]").forEach(function (el) {
    ["href", "role", "tabindex"].forEach(function (name) {
      el.removeAttribute(name);
    });
  });
  copy.querySelectorAll(".cmu-Countdown.is-started").forEach(function (el) {
    el.classList.remove("is-started", "is-ended");
  });
  // A count-up number back to the number itself
  copy.querySelectorAll("[data-count]").forEach(function (el) {
    var quiet = el.querySelector(":scope > .sr-only");
    if (quiet) el.textContent = quiet.textContent;
  });
  // A profile picture's initials back to empty, since the kit writes them
  copy.querySelectorAll(".cmu-ProfilePicture--initials").forEach(function (el) {
    el.replaceChildren();
  });
  // A timeline gallery's filled-in buttons, count and state
  copy.querySelectorAll("[data-flexscroll]").forEach(function (root) {
    root.removeAttribute("style");
    root.querySelectorAll("[data-flexscroll-goto]").forEach(function (button) {
      button.replaceChildren();
      button.setAttribute("data-flexscroll-goto", "");
      button.removeAttribute("aria-current");
    });
    root.querySelectorAll("[data-flexscroll-item]").forEach(function (item) {
      item.removeAttribute("inert");
    });
    root.querySelectorAll("[data-flexscroll-counter]").forEach(function (counter) {
      counter.replaceChildren();
    });
  });
  var lines = copy.innerHTML.replace(/^\s*\n|\s+$/g, "").split("\n");
  var indent = Math.min.apply(
    null,
    lines
      .filter(function (l) {
        return l.trim();
      })
      .map(function (l) {
        return l.match(/^ */)[0].length;
      }),
  );
  var pre = document.createElement("pre");
  pre.className = "kit-code cmu-Snippet";
  pre.setAttribute("data-kit-demo-code", "");
  var code = document.createElement("code");
  code.textContent = lines
    .map(function (l) {
      return l.slice(indent);
    })
    .join("\n")
    // Drop empty values (hidden="" is just hidden), except alt, where empty means something
    .replace(/ (?!alt=)([\w-]+)=""/g, " $1")
    .replace(/ data-preview/g, "")
    .replace(/ data-kit-[\w-]+="[^"]*"/g, "");
  pre.appendChild(code);
  demo.kitCode = code;
  // A long example (data-kit-peek on the demo): fold its code in a cmu-Peek
  var node = pre;
  if (demo.hasAttribute("data-kit-peek")) {
    node = document.createElement("div");
    node.className = "cmu-Peek";
    node.innerHTML =
      '<details class="cmu-More"><summary><span class="cmu-More__link">' +
      '<span class="cmu-More__closed">See the Whole Example</span>' +
      '<span class="cmu-More__open">Hide the Whole Example</span></span></summary></details>';
    node.prepend(pre);
  }
  demo.after(node);
});

// Forms in the examples don't go anywhere
// How to make it: under each component's example, tabs for the HTML and for
// a CMS (each CMS the docs cover, under its own "In Cascade" label), so a CMS
// reader can stay on that tab on every page. A CMS's steps are a .kit-cms block right after the example
// (data-cms="Cascade"); where there's none, the tab says what to do instead,
// from the section's labels. All rows share one name, so the choice applies to
// every pattern and carries to other pages. Without the script, the steps
// show under the example with their own labels.
// The reader's choices (CMS, framework, stack) live in cookies, not
// localStorage: the template's script clears all of localStorage for its list
// filters, which would forget them. A year, for this site only.
function savedChoice(key) {
  var m = document.cookie.match(new RegExp("(?:^|; )" + key + "=([^;]*)"));
  return m ? decodeURIComponent(m[1]) : null;
}
function saveChoice(key, value) {
  document.cookie =
    key + "=" + encodeURIComponent(value) + "; path=/; max-age=31536000; SameSite=Lax";
}
var CMSES = ["Drupal", "Cascade"];
// What the CMS menus say
var CMS_NAMES = { Drupal: "Drupal (Unit Sites)", Cascade: "Cascade" };
function cmsChoice() {
  var saved = savedChoice("kit-cms");
  return CMSES.indexOf(saved) >= 0 ? saved : CMSES[0];
}
function showCms(name) {
  document.querySelectorAll(".kit-cms-panel").forEach(function (panel) {
    panel.querySelector("select").value = name;
    panel.querySelectorAll(":scope > .kit-cms").forEach(function (b) {
      b.hidden = b.dataset.cms !== name;
    });
  });
  document.querySelectorAll('.kit-options[data-kit-options="cms"]').forEach(function (set) {
    set.kitShow && set.kitShow(name);
  });
  showMarkup(name);
}
// An example with both markups (.kit-variants) shows the chosen CMS's, and a
// framed one fits itself again once it shows
function showMarkup(name) {
  document.querySelectorAll(".kit-variants").forEach(function (set) {
    var variants = set.querySelectorAll(":scope > .kit-variant"),
      mine = set.querySelector(':scope > .kit-variant[data-markup="' + name.toLowerCase() + '"]');
    variants.forEach(function (v) {
      v.hidden = mine ? v !== mine : v !== variants[0];
    });
  });
  window.dispatchEvent(new Event("resize"));
}
// The docs sections: each starts with an h2 whose id doesn't start with kit-
var sections = Array.prototype.slice.call(
  document.querySelectorAll('#main-content h2[id]:not([id^="kit-"])'),
);
function sectionOf(el) {
  var found = null;
  sections.forEach(function (h) {
    if (h.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING) found = h;
  });
  return found;
}
function standIn(cms, section) {
  var where = section && section.querySelector(".kit-where");
  if (!where) return null;
  var has = function (kind) {
    return !!where.querySelector(".kit-where-" + kind);
  };
  var block = document.createElement("div");
  block.className = "kit-cms kit-cms--none";
  block.setAttribute("data-cms", cms);
  var other = cms === "Drupal",
    name = cms;
  var label = '<p class="cmu-label kit-cms-label">In ' + name + "</p>";
  var script = has("script")
    ? " Load the kit's script, <code>cmu-app.js</code>, as described in " +
      '<a href="install.html#' +
      (other ? "other-cms" : "cascade") +
      '">Install</a>.'
    : "";
  // Like the HTML tab's code, a box says what this CMS has for the component;
  // any instructions follow as ordinary text
  if (has("app"))
    block.innerHTML =
      label + '<p class="kit-unavailable">This component isn\'t available in ' + name + ".</p>";
  else if (other)
    block.innerHTML =
      label +
      (has("template")
        ? "<p>If the site has a paragraph type for this component, add a paragraph of that type." +
          script +
          "</p>"
        : "<p>Paste the example from the HTML tab into a text paragraph. Use a text format that preserves " +
          "CSS classes. The site administrator can tell you which format to use." +
          script +
          "</p>");
  else
    block.innerHTML =
      label +
      '<p class="kit-unavailable">This component doesn\'t have ' +
      cms +
      " steps yet.</p>" +
      "<p>Until then, in a page's Content section, open the editor's source code " +
      "(&lt;&gt;) and paste the HTML from the HTML tab." +
      script +
      "</p>";
  return block;
}
// A link to the Drupal component a Cascade example names (data-drupal="#id"),
// or nothing
function drupalLink(variant) {
  var drupal = variant.dataset.drupal && document.getElementById(variant.dataset.drupal.slice(1));
  if (!drupal) return "";
  var name = drupal.cloneNode(true);
  name.querySelectorAll(".kit-where").forEach(function (el) {
    el.remove();
  });
  return '<a href="' + variant.dataset.drupal + '">' + escapeHtml(name.textContent.trim()) + "</a>";
}
// A note for a Cascade example in a markup it doesn't have (HTML, Drupal or
// a framework): names the equivalent component, or says there's none
function notIn(variant, markup) {
  var link = drupalLink(variant),
    note = document.createElement("div");
  note.innerHTML = link
    ? "<p>In the " + markup + " markup, see " + link + ".</p>"
    : '<p class="kit-unavailable">Not in the ' + markup + " markup yet.</p>";
  return note;
}
// The Drupal block for a Cascade example with no Drupal markup
function noDrupal(variant) {
  var block = notIn(variant, "Drupal");
  block.className = "kit-cms kit-cms--none";
  block.setAttribute("data-cms", "Drupal");
  block.insertAdjacentHTML("afterbegin", '<p class="cmu-label kit-cms-label">In Drupal</p>');
  return block;
}
// A Cascade example's Cascade block, with the example's code in it: its own
// steps, or how to paste the code into a page
function cascadeCode(given, code) {
  var block = given;
  if (!block) {
    block = document.createElement("div");
    block.className = "kit-cms";
    block.setAttribute("data-cms", "Cascade");
    block.innerHTML =
      '<p class="cmu-label kit-cms-label">In Cascade</p>' +
      "<p>In a page's Content section, open the editor's source code (&lt;&gt;) " +
      "and paste this code.</p>";
  }
  block.appendChild(code);
  return block;
}
// Frameworks: a demo can also have a Framework tab, from .kit-framework
// blocks right after it (data-framework="React", and so on). The tabs keep
// general names (HTML, CMS, Framework), so everyone can see which one is
// theirs; the Framework panel starts with a menu of frameworks, and the
// choice carries to every Framework tab, here and on other pages. React until
// they pick another.
var FRAMEWORKS = ["React", "Svelte", "Vue", "Rails", "Django"];
// What the menu says: each framework with the versions its examples are for.
// The saved choice is only the name, so these can change without resetting it.
var FRAMEWORK_NAMES = {
  React: "React 18 and 19",
  Svelte: "Svelte 5",
  Vue: "Vue 3",
  Rails: "Rails 7.2 and Later",
  Django: "Django 5.2 and Later",
};
function frameworkChoice() {
  var saved = savedChoice("kit-framework");
  return FRAMEWORKS.indexOf(saved) >= 0 ? saved : FRAMEWORKS[0];
}
function showFramework(name) {
  document.querySelectorAll('.kit-options[data-kit-options="framework"]').forEach(function (set) {
    set.kitShow && set.kitShow(name);
  });
  document.querySelectorAll(".kit-framework-panel").forEach(function (panel) {
    panel.querySelector("select").value = name;
    panel.querySelectorAll(".kit-framework").forEach(function (b) {
      b.hidden = b.dataset.framework !== name;
    });
  });
}
// React's version of a demo's HTML, as JSX: attribute names React spells its
// own way, self-closed empty elements, default values for form fields (a
// plain value or checked would make them read-only in React), style objects
// and comments
var JSX_NAMES = {
  class: "className",
  for: "htmlFor",
  tabindex: "tabIndex",
  readonly: "readOnly",
  maxlength: "maxLength",
  minlength: "minLength",
  colspan: "colSpan",
  rowspan: "rowSpan",
  autocomplete: "autoComplete",
  autofocus: "autoFocus",
  inputmode: "inputMode",
  enctype: "encType",
  novalidate: "noValidate",
  formnovalidate: "formNoValidate",
  crossorigin: "crossOrigin",
  srcset: "srcSet",
  datetime: "dateTime",
  contenteditable: "contentEditable",
  spellcheck: "spellCheck",
  allowfullscreen: "allowFullScreen",
  frameborder: "frameBorder",
  referrerpolicy: "referrerPolicy",
  playsinline: "playsInline",
  "accept-charset": "acceptCharset",
  "http-equiv": "httpEquiv",
  "stroke-width": "strokeWidth",
  "stroke-linecap": "strokeLinecap",
  "stroke-linejoin": "strokeLinejoin",
  "fill-rule": "fillRule",
  "clip-rule": "clipRule",
  "xlink:href": "xlinkHref",
};
var VOID = /^(area|base|br|col|embed|hr|img|input|link|meta|source|track|wbr)$/i;
// Attributes that are on or off; any other written without a value is an
// empty string (alt, for a decorative image)
var SWITCHES =
  /^(allowfullscreen|async|autofocus|autoplay|checked|controls|default|defer|disabled|formnovalidate|hidden|inert|loop|multiple|muted|nomodule|novalidate|open|playsinline|readonly|required|reversed|selected)$/i;
function jsxStyle(css) {
  var parts = css
    .split(";")
    .map(function (d) {
      var i = d.indexOf(":");
      if (i < 0) return "";
      var name = d.slice(0, i).trim(),
        value = d.slice(i + 1).trim();
      if (!name) return "";
      if (name.indexOf("--") !== 0)
        name = name.replace(/-([a-z])/g, function (_, c) {
          return c.toUpperCase();
        });
      return JSON.stringify(name).replace(/^"([A-Za-z]\w*)"$/, "$1") + ": " + JSON.stringify(value);
    })
    .filter(Boolean);
  return "{{ " + parts.join(", ") + " }}";
}
function toJsx(html) {
  // A selected option becomes its select's defaultValue
  html = html.replace(/<select\b([^>]*)>([\s\S]*?)<\/select>/gi, function (whole, attrs, inner) {
    var picked = null;
    inner = inner.replace(
      /<option\b([^>]*?)\s+selected(?:="[^"]*")?([^>]*)>([^<]*)/gi,
      function (_, before, after, label) {
        var value = /\bvalue="([^"]*)"/.exec(before + after);
        picked = value ? value[1] : label.trim();
        return "<option" + before + after + ">" + label;
      },
    );
    if (picked === null) return whole;
    return "<select" + attrs + ' defaultValue="' + picked + '">' + inner + "</select>";
  });
  return html
    .replace(/<!--([\s\S]*?)-->/g, function (_, c) {
      return "{/*" + c.replace(/\*\//g, "* /") + "*/}";
    })
    .replace(
      /<([a-zA-Z][\w-]*)((?:\s+[^\s=>/]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?)*)\s*(\/?)>/g,
      function (_, tag, attrs, slash) {
        var form = /^(input|textarea|select)$/i.test(tag);
        var out = attrs.replace(
          /(\s+)([^\s=>/]+)(?:\s*=\s*("[^"]*"|'[^']*'|[^\s>]+))?/g,
          function (m, sp, name, value) {
            var lower = name.toLowerCase(),
              jsx = JSX_NAMES[lower] || name;
            if (form && lower === "value") jsx = "defaultValue";
            if (lower === "checked") jsx = "defaultChecked";
            if (lower === "style" && value)
              return sp + "style=" + jsxStyle(value.replace(/^["']|["']$/g, ""));
            if (value === undefined && !SWITCHES.test(lower) && !/^(data|aria)-/.test(lower))
              return sp + jsx + '=""';
            return sp + jsx + (value === undefined ? "" : "=" + value);
          },
        );
        return "<" + tag + out + (slash || VOID.test(tag) ? " />" : ">");
      },
    );
}

// What the Framework tab says for a component nobody wrote framework steps
// for, from its labels
function frameworkText(name, section) {
  var where = section && section.querySelector(".kit-where");
  var has = function (kind) {
    return !!(where && where.querySelector(".kit-where-" + kind));
  };
  var rails = name === "Rails";
  var text =
    name === "Rails"
      ? "Nothing more to do in Rails: use this markup in a view."
      : name === "Django"
        ? "Nothing more to do in Django: use this markup in a template."
        : "Nothing more to do in " + name + ": use this markup in a component.";
  if (has("app"))
    text += " The page's <code>&lt;body&gt;</code> has the <code>cmu-app</code> class.";
  if (has("script"))
    text += rails
      ? " <code>cmu-app.js</code> starts it, Turbo visits included."
      : " <code>cmu-app.js</code> starts it whenever it appears.";
  if (has("icons")) text += " Bootstrap Icons' stylesheet is on the page.";
  return text;
}
function escapeHtml(s) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

var frameworkPanels = 0;
// The CMS tab: a menu of the CMSes the docs cover, over the chosen one's
// steps; the choice carries to every CMS tab, here and on other pages
function cmsPanel(blocks) {
  var panel = document.createElement("div"),
    id = "kit-cms-" + ++frameworkPanels,
    choice = cmsChoice();
  panel.className = "kit-cms-panel";
  panel.innerHTML =
    '<form class="kit-pick"><label class="sr-only" for="' +
    id +
    '">CMS</label> <select id="' +
    id +
    '">' +
    CMSES.map(function (c) {
      return '<option value="' + c + '">' + CMS_NAMES[c] + "</option>";
    }).join("") +
    "</select></form>";
  blocks.forEach(function (b) {
    b.hidden = b.dataset.cms !== choice;
    panel.appendChild(b);
  });
  var menu = panel.querySelector("select");
  menu.value = choice;
  menu.addEventListener("change", function () {
    saveChoice("kit-cms", menu.value);
    showCms(menu.value);
  });
  return panel;
}
function frameworkPanel(pre) {
  var found = [],
    next = peekOf(pre).nextElementSibling;
  while (next && next.matches(".kit-cms, .kit-framework")) {
    if (next.classList.contains("kit-framework")) found.push(next);
    next = next.nextElementSibling;
  }
  var section = sectionOf(pre),
    html = pre.textContent;
  // Each framework's block: written for it (with its own code), or made here
  // from the HTML, with any note written for it (a block with no code)
  found = FRAMEWORKS.map(function (name) {
    var mine = found.filter(function (b) {
      return b.dataset.framework.split(/\s+/).indexOf(name) >= 0;
    });
    var whole = mine.filter(function (b) {
      return b.querySelector("pre") && !b.hasAttribute("data-kit-no-code");
    })[0];
    if (whole) {
      whole.dataset.framework = name;
      return whole;
    }
    var block = document.createElement("div");
    block.className = "kit-framework kit-framework--made";
    block.dataset.framework = name;
    // A note can name the reader's framework as {framework}
    var notes = mine.map(function (b) {
      return b.innerHTML.replace(/\{framework\}/g, name);
    });
    // A note marked data-kit-no-code says what to do instead, with any code
    // of its own, and no copy of the HTML follows it
    var bare = mine.some(function (b) {
      return b.hasAttribute("data-kit-no-code");
    });
    if (bare) block.classList.add("kit-framework--note");
    block.innerHTML =
      (notes.length ? notes.join("") : "<p>" + frameworkText(name, section) + "</p>") +
      (bare
        ? ""
        : '<pre class="kit-code cmu-Snippet"><code>' +
          escapeHtml(name === "React" ? toJsx(html) : html) +
          "</code></pre>");
    mine.forEach(function (b) {
      b.remove();
    });
    return block;
  });
  // Fold the frameworks made from a folded HTML tab the same way. A block
  // written for its framework shows only its own part and stays open
  var fold = peekOf(pre) !== pre && peekOf(pre).querySelector(":scope > .cmu-More");
  if (fold)
    found.forEach(function (block) {
      var code =
        block.matches(".kit-framework--made:not(.kit-framework--note)") &&
        block.querySelector(":scope > pre");
      if (!code) return;
      var peek = document.createElement("div");
      peek.className = "cmu-Peek";
      code.before(peek);
      peek.append(code, fold.cloneNode(true));
    });
  var panel = document.createElement("div"),
    id = "kit-framework-" + ++frameworkPanels,
    choice = frameworkChoice();
  panel.className = "kit-framework-panel";
  panel.innerHTML =
    '<form class="kit-pick"><label class="sr-only" for="' +
    id +
    '">Framework</label> <select id="' +
    id +
    '">' +
    FRAMEWORKS.map(function (f) {
      return '<option value="' + f + '">' + FRAMEWORK_NAMES[f] + "</option>";
    }).join("") +
    "</select></form>";
  found.forEach(function (b) {
    b.hidden = b.dataset.framework !== choice;
    panel.appendChild(b);
  });
  panel.querySelector("select").value = choice;
  panel.querySelector("select").addEventListener("change", function (e) {
    saveChoice("kit-framework", e.target.value);
    saveChoice("kit-stack", e.target.value);
    showFramework(e.target.value);
  });
  return panel;
}

// Choices outside the tabs, as on Install: a .kit-options set of .kit-option
// blocks (data-option, and data-label for the menu) gets a menu over the
// chosen one. A set of CMSes shares its choice with the CMS tabs, and a set
// of stacks with the Framework tabs (for the stacks they cover). A link to an
// option's id, such as install.html#django, opens it.
document.querySelectorAll(".kit-options").forEach(function (set) {
  var kind = set.dataset.kitOptions,
    options = Array.prototype.slice.call(set.querySelectorAll(":scope > .kit-option")),
    values = options.map(function (o) {
      return o.dataset.option;
    }),
    id = "kit-options-" + ++frameworkPanels,
    key = kind === "cms" ? "kit-cms" : "kit-stack";
  set.insertAdjacentHTML(
    "afterbegin",
    '<form class="kit-pick"><label class="sr-only" for="' +
      id +
      '">' +
      (kind === "cms" ? "CMS" : "Framework or stack") +
      '</label> <select id="' +
      id +
      '">' +
      options
        .map(function (o) {
          return (
            '<option value="' +
            o.dataset.option +
            '">' +
            (o.dataset.label || o.dataset.option) +
            "</option>"
          );
        })
        .join("") +
      "</select></form>",
  );
  set.classList.add("kit-options--on");
  var menu = set.querySelector("select");
  set.kitShow = function (value) {
    if (values.indexOf(value) < 0) return;
    menu.value = value;
    options.forEach(function (o) {
      o.hidden = o.dataset.option !== value;
    });
  };
  var first = [savedChoice(key), kind === "cms" ? null : savedChoice("kit-framework")].filter(
    function (v) {
      return values.indexOf(v) >= 0;
    },
  )[0];
  set.kitShow(first || values[0]);
  menu.addEventListener("change", function () {
    saveChoice(key, menu.value);
    if (kind === "cms") showCms(menu.value);
    else if (FRAMEWORKS.indexOf(menu.value) >= 0) {
      saveChoice("kit-framework", menu.value);
      showFramework(menu.value);
    }
  });
  // A link to one of its options opens that one
  function fromHash() {
    var hit = options.filter(function (o) {
      return "#" + o.id === location.hash;
    })[0];
    if (!hit) return;
    set.kitShow(hit.dataset.option);
    hit.scrollIntoView();
  }
  fromHash();
  window.addEventListener("hashchange", fromHash);
});

// A long demo's code can be folded (cmu-Peek): the fold goes into the HTML
// tab with it, and the CMS and Framework blocks follow the fold
function peekOf(pre) {
  return pre.parentNode.matches(".cmu-Peek") ? pre.parentNode : pre;
}
document.querySelectorAll("pre.kit-code[data-kit-demo-code]").forEach(function (pre, n) {
  var given = {};
  var next = peekOf(pre).nextElementSibling;
  while (next && next.matches(".kit-cms, .kit-framework")) {
    if (next.classList.contains("kit-cms")) given[next.dataset.cms] = next;
    next = next.nextElementSibling;
  }
  var section = sectionOf(pre);
  // An example with both markups: its CMS tab holds its own CMS's steps, and
  // the menu there swaps the example for the other markup's. A Cascade
  // example with no Drupal markup holds a note for Drupal instead
  // Mark where the tabs go, since a Cascade example's code moves into them
  var spot = document.createComment("");
  peekOf(pre).before(spot);
  var variant = pre.closest(".kit-variant");
  var paired = variant && variant.parentElement.classList.contains("kit-variants");
  var lone = variant && !paired && variant.dataset.markup === "cascade";
  var blocks = (paired ? [variant.dataset.markup === "cascade" ? "Cascade" : "Drupal"] : CMSES)
    .map(function (cms) {
      if (lone && cms === "Drupal") return noDrupal(variant);
      if (lone) return cascadeCode(given.Cascade, peekOf(pre));
      return given[cms] || standIn(cms, section);
    })
    .filter(Boolean);
  // A Cascade example keeps the HTML and Framework tabs, with a note in each
  var framework = lone ? notIn(variant, "framework") : frameworkPanel(pre);
  if (!blocks.length && !framework) return;
  var set = document.createElement("div");
  set.className = "kit-how";
  var list = document.createElement("div");
  list.className = "cmu-Tabs";
  list.setAttribute("role", "tablist");
  list.setAttribute("aria-label", "How to make it");
  list.setAttribute("data-cmu-tabs", "kit-how");
  // Give the row an id, for the address to move to after a link into one of its tabs
  list.id = "kit-how-" + n;
  spot.replaceWith(set);
  set.appendChild(list);
  // A Cascade example's code is in the CMS tab, under Cascade
  [{ key: "html", label: "HTML", el: lone ? notIn(variant, "HTML") : peekOf(pre) }]
    .concat(blocks.length ? [{ key: "cms", label: "CMS", el: cmsPanel(blocks) }] : [])
    .concat(framework ? [{ key: "framework", label: "Framework", el: framework }] : [])
    .forEach(function (item, i) {
      var id = "kit-how-" + n + "-" + item.key;
      var tab = document.createElement("button");
      tab.type = "button";
      tab.id = id + "-tab";
      tab.setAttribute("role", "tab");
      tab.setAttribute("aria-controls", id);
      tab.setAttribute("aria-selected", i ? "false" : "true");
      tab.setAttribute("data-cmu-tab", item.key);
      tab.textContent = item.label;
      list.appendChild(tab);
      var panel = document.createElement("div");
      panel.id = id;
      panel.setAttribute("role", "tabpanel");
      panel.setAttribute("aria-labelledby", tab.id);
      panel.hidden = i > 0;
      panel.appendChild(item.el);
      set.appendChild(panel);
    });
});

document
  .querySelectorAll(
    '.kit-demo form:not([method="dialog"]), form.kit-pick, form.cmu-Filters, form.cmu-SearchBar',
  )
  .forEach(function (f) {
    f.addEventListener("submit", function (e) {
      e.preventDefault();
    });
  });

// A dialog marked data-preview shows in place as a picture of itself, and
// its Open button shows the real modal (the <dialog> element does the rest).
// The open attribute, not show(), so the picture doesn't take focus: show()
// focuses the dialog's first field, and the page would jump down to it.
function preview(d) {
  d.classList.add("kit-inline");
  d.setAttribute("open", "");
}
document.querySelectorAll("dialog[data-preview]").forEach(function (d) {
  preview(d);
  // close() fires its event later, so skip it if the modal is already open
  d.addEventListener("close", function () {
    if (!d.open) preview(d);
  });
});
document.querySelectorAll("[data-open-dialog]").forEach(function (b) {
  b.addEventListener("click", function () {
    var d = document.getElementById(b.dataset.openDialog);
    d.close();
    d.classList.remove("kit-inline");
    d.showModal();
  });
});

// Demo filters. An input with data-kit-filter="list id" hides the list's
// items (or a table body's rows) that don't match its text or data-keywords.
// A cmu-Filters box with data-kit-filters="table body id" also hides rows
// whose data-status isn't among the checked boxes. Hidden rows go to the end,
// so the stripes stay even, and a count says how many show.
function kitFilter(list, count, noun, keep) {
  var items = Array.prototype.slice.call(list.children);
  return function () {
    var shown = items.filter(keep),
      hidden = items.filter(function (el) {
        return shown.indexOf(el) < 0;
      });
    shown.concat(hidden).forEach(function (el) {
      el.hidden = hidden.indexOf(el) >= 0;
      list.appendChild(el);
    });
    var n = shown.length,
      all = items.length,
      one = noun.split("|")[0],
      many = noun.split("|")[1] || one + "s";
    count.textContent = !n
      ? "Sorry, no results to display."
      : n === all
        ? "Showing all " + all + " " + many
        : "Showing " + n + " of " + all + " " + (all === 1 ? one : many);
  };
}
function kitMatches(el, q) {
  return !q || (el.textContent + " " + (el.dataset.keywords || "")).toLowerCase().indexOf(q) >= 0;
}
document.querySelectorAll("[data-kit-filter]").forEach(function (input) {
  var run = kitFilter(
    document.getElementById(input.dataset.kitFilter),
    document.getElementById(input.dataset.kitCount),
    input.dataset.kitNoun || "person|people",
    function (el) {
      return kitMatches(el, input.value.trim().toLowerCase());
    },
  );
  input.addEventListener("input", run);
});
document.querySelectorAll("[data-kit-filters]").forEach(function (box) {
  var text = box.querySelector('input[type="text"]'),
    checks = box.querySelectorAll('input[type="checkbox"]');
  var run = kitFilter(
    document.getElementById(box.dataset.kitFilters),
    document.getElementById(box.dataset.kitCount),
    box.dataset.kitNoun || "item",
    function (el) {
      var on = Array.prototype.filter
        .call(checks, function (c) {
          return c.checked;
        })
        .map(function (c) {
          return c.value;
        });
      return (
        kitMatches(el, text.value.trim().toLowerCase()) &&
        (!on.length || on.indexOf(el.dataset.status) >= 0)
      );
    },
  );
  box.addEventListener("input", run);
});

// Try the header (Page Layout): audience links and a language switcher in the
// utility bar, site search with or without popular searches, Sign In or the
// signed-in user's menu, and acting as another user, on the real header of
// every docs page. Choices last while you browse the docs, until Reset.
(function () {
  var header = document.querySelector(".Header");
  if (!header) return;
  var DEFAULTS = {
    audience: "off",
    es: "off",
    zh: "off",
    pirate: "off",
    ar: "off",
    current: "en",
    search: "off",
    popular: "off",
    account: "none",
    acting: "off",
    photo: "off",
  };
  var state = Object.assign({}, DEFAULTS);
  try {
    Object.assign(state, JSON.parse(sessionStorage.getItem("kit-header-1") || "{}"));
  } catch {
    /* storage can be blocked; keep going */
  }
  // Read the choice the form used to make as a radio button
  if (state.utility === "audience") state.audience = "on";
  delete state.utility;
  if (state.language === "on") state.es = "on";
  delete state.language;
  if (state.current !== "en" && state[state.current] !== "on") state.current = "en";
  var AUDIENCE =
    '<ul class="Header__audience">' +
    '<li><a class="link-underline-swipe" href="https://www.cmu.edu/current-students">Current Students</a></li>' +
    '<li><a class="link-underline-swipe" href="https://www.cmu.edu/faculty-staff">Faculty &amp; Staff</a></li>' +
    '<li><a class="link-underline-swipe" href="https://www.cmu.edu/engage/alumni/">Alumni</a></li>' +
    '<li><a class="link-underline-swipe" href="https://www.cmu.edu/directory-contact">Office Directory</a></li></ul>' +
    '<ul class="Header__actions"><li><a class="Button" href="https://www.cmu.edu/visit/">Visit</a></li>' +
    '<li><a class="Button" href="https://givenow.cmu.edu/">Give</a></li></ul>';
  // The page's languages: English, the current one, and each one checked
  // Each one's choice, name and language code (the code is what shows)
  var LANGUAGES = [
    ["ar", "العربية", "ar"],
    ["zh", "中文", "zh"],
    ["en", "English", "en"],
    ["pirate", "Pirate", "arrr"],
    ["es", "Español", "es"],
  ];
  // The navigation's top-level links in each language
  var NAV = {
    es: {
      Home: "Inicio",
      Install: "Instalar",
      "Page Layout": "Diseño de página",
      Components: "Componentes",
      Conventions: "Convenciones",
      About: "Acerca de",
    },
    zh: {
      Home: "首页",
      Install: "安装",
      "Page Layout": "页面布局",
      Components: "组件",
      Conventions: "规范",
      About: "关于",
    },
    ar: {
      Home: "الرئيسية",
      Install: "التثبيت",
      "Page Layout": "تخطيط الصفحة",
      Components: "المكونات",
      Conventions: "الأعراف",
      About: "حول",
    },
    pirate: {
      Home: "Home Port",
      Install: "Haul Aboard",
      "Page Layout": "Ship's Layout",
      Components: "Booty",
      Conventions: "The Code",
      About: "Ship's Log",
    },
  };
  // The switcher: English and each language checked, the current one marked
  function language() {
    var shown = LANGUAGES.filter(function (l) {
      return l[0] === "en" || state[l[0]] === "on";
    });
    if (shown.length < 2) return "";
    return (
      '<nav class="cmu-Language" aria-label="Language"><ul>' +
      shown
        .map(function (l) {
          return (
            '<li><a href="layout.html#language" lang="' +
            l[2] +
            '" hreflang="' +
            l[2] +
            '" data-kit-language="' +
            l[0] +
            '"' +
            (state.current === l[0] ? ' aria-current="page"' : "") +
            ">" +
            l[1] +
            "</a></li>"
          );
        })
        .join("") +
      "</ul></nav>"
    );
  }
  // Show the navigation in the current language
  function translate() {
    var words = NAV[state.current] || {};
    var code = (LANGUAGES.filter(function (l) {
      return l[0] === state.current;
    })[0] || [0, 0, "en"])[2];
    var nav = header.querySelector(".Header__nav");
    if (!nav) return;
    if (code === "en") nav.removeAttribute("lang");
    else nav.setAttribute("lang", code);
    // Arabic reads right to left; a real Arabic page sets dir on <html>
    if (code === "ar") nav.setAttribute("dir", "rtl");
    else nav.removeAttribute("dir");
    nav.querySelectorAll(":scope > li > :is(a, button) > .menu-no-wrap").forEach(function (span) {
      if (!span.dataset.kitEn) span.dataset.kitEn = span.textContent;
      span.textContent = words[span.dataset.kitEn] || span.dataset.kitEn;
    });
  }
  var SEARCH =
    '<div id="main-search-nav" class="contents kit-try-added">' +
    '<button class="Header__search-toggle" aria-label="Toggle search" title="Toggle search" aria-expanded="false"></button>' +
    '<div class="Header__search"><div class="Header__form-wrapper">' +
    '<p class="Header__heading">What can we help you find?</p>' +
    '<form class="Header__form" action="https://search.cmu.edu" method="get">' +
    '<label class="Header__label" aria-label="Search"><input class="Header__input" type="search" name="q" placeholder="Search"></label>' +
    '<button class="Header__submit" type="submit" aria-label="Submit" title="Submit"></button></form></div></div></div>';
  var POPULAR =
    '<div class="Header__frequent-wrapper"><p class="Header__subheading">Popular Searches</p>' +
    '<ul class="Header__frequent">' +
    '<li class="menu-item"><a class="menu-item link-underline" href="components.html">All Components</a></li>' +
    '<li class="menu-item"><a class="menu-item link-underline" href="install.html">Install</a></li>' +
    '<li class="menu-item"><a class="menu-item link-underline" href="accounts.html#sign-in">Sign In</a></li>' +
    '<li class="menu-item"><a class="menu-item link-underline" href="conventions.html">Conventions</a></li></ul></div>';
  // Sign In or the user's menu, last in the utility bar; in the bar's copy
  // in the phone menu, the name is text with the links under it
  var SIGN_IN = '<div class="cmu-Account"><a href="accounts.html#account">Sign In</a></div>';
  var PICTURE = {
    on: '<img class="cmu-ProfilePicture" src="images/scotty.png" alt="">',
    initials:
      '<i class="cmu-ProfilePicture cmu-ProfilePicture--initials" aria-hidden="true" data-cmu-name="Andrew Carnegie"></i>',
  };
  var LINKS =
    '<li><a href="accounts.html#preferences">Preferences</a></li>' +
    '<li><a href="accounts.html#account">Sign Out</a></li>';
  function account(phone) {
    if (state.account === "out") return SIGN_IN;
    if (state.account !== "in") return "";
    var picture = PICTURE[state.photo] || "";
    if (phone)
      return (
        '<div class="cmu-Account"><span class="cmu-Account__name">' +
        picture +
        "Andrew Carnegie</span>" +
        '<ul class="cmu-Account__links">' +
        LINKS +
        "</ul></div>"
      );
    return (
      '<div class="cmu-Account">' +
      '<button class="Header__mega-toggle" aria-expanded="false" aria-controls="kit-account-menu">' +
      picture +
      '<span class="menu-no-wrap">Andrew Carnegie</span></button>' +
      '<div id="kit-account-menu" class="Header__mega"><div class="Header__collapse"><div class="Header__grid"><div class="Header__group">' +
      '<p class="Header__heading"><span class="menu-no-wrap">Andrew Carnegie</span></p>' +
      "<ul>" +
      LINKS +
      "</ul></div></div></div></div></div>"
    );
  }
  var ACTING =
    '<form class="cmu-ActingBar kit-try-added"><p>You’re acting as Andrew Carnegie (ac00)</p>' +
    '<button type="submit" class="Button cmu-small">Stop Acting as Andrew Carnegie</button></form>';
  function html(h) {
    var t = document.createElement("template");
    t.innerHTML = h;
    return t.content.firstChild;
  }
  function apply() {
    document.querySelectorAll(".kit-try-added").forEach(function (el) {
      el.remove();
    });
    document.body.classList.remove("search-open");
    // Add the utility bar over the header and its copy at the end of the
    // menu, for phones: the audience links, the language switcher, then the
    // account at the end
    var utility = (state.audience === "on" ? AUDIENCE : "") + language();
    var accountBar = account(false);
    var accountPhone = account(true);
    if (utility || accountBar) {
      header.insertBefore(
        html('<div class="Header__utility kit-try-added">' + utility + accountBar + "</div>"),
        header.firstChild,
      );
      header
        .querySelector(".Header__menu")
        .appendChild(
          html(
            '<div class="Header__utility Header__utility--mobile kit-try-added">' +
              utility +
              accountPhone +
              "</div>",
          ),
        );
    }
    if (state.search === "on") {
      var primary = header.querySelector(".Header__primary");
      var search = html(SEARCH);
      if (state.popular === "on")
        search.querySelector(".Header__search").appendChild(html(POPULAR));
      primary.appendChild(search);
    }
    translate();
    var acting = state.acting === "on";
    document.body.classList.toggle("cmu-acting-as", acting);
    if (acting) {
      var bar = html(ACTING);
      bar.addEventListener("submit", function (e) {
        e.preventDefault();
        set("acting", "off");
      });
      document.body.appendChild(bar);
    }
    // The form shows the state: radio buttons by value, checkboxes on or off
    document.querySelectorAll("[data-kit-key]").forEach(function (input) {
      var v = state[input.dataset.kitKey];
      if (input.tagName === "SELECT") {
        input.value = v;
        input.disabled = state.account !== "in";
      } else input.checked = input.type === "radio" ? v === input.value : v === "on";
    });
    document.querySelectorAll("[data-kit-acting]").forEach(function (b) {
      b.textContent = acting ? "Hide the Frame" : "Show the Frame on This Page";
    });
  }
  function set(k, v) {
    state[k] = v;
    if (k === state.current && v === "off") state.current = "en";
    if (k === "popular" && v === "on") state.search = "on";
    if (k === "search" && v === "off") state.popular = "off";
    try {
      sessionStorage.setItem("kit-header-1", JSON.stringify(state));
    } catch {
      /* storage can be blocked; keep going */
    }
    apply();
  }
  document.querySelectorAll("[data-kit-key]").forEach(function (input) {
    input.addEventListener("change", function () {
      set(
        input.dataset.kitKey,
        input.type === "radio" || input.tagName === "SELECT"
          ? input.value
          : input.checked
            ? "on"
            : "off",
      );
    });
  });
  document.querySelectorAll("[data-kit-acting]").forEach(function (b) {
    b.addEventListener("click", function () {
      set("acting", state.acting === "on" ? "off" : "on");
    });
  });
  // Choosing a language in the switcher shows the navigation in it
  document.addEventListener("click", function (e) {
    var link = e.target.closest && e.target.closest("[data-kit-language]");
    if (!link) return;
    e.preventDefault();
    set("current", link.dataset.kitLanguage);
  });
  document.querySelectorAll("[data-kit-reset]").forEach(function (b) {
    b.addEventListener("click", function () {
      state = Object.assign({}, DEFAULTS);
      try {
        sessionStorage.removeItem("kit-header-1");
      } catch {
        /* storage can be blocked; keep going */
      }
      apply();
    });
  });
  apply();
})();

// The Components table: sort by a column (click again to reverse), filter as
// you type and by the Requires checkboxes (a row shows if it has any checked
// label). The search and the checked labels go in the URL (?q=, ?requires=).
// Hidden rows go to the end, so the stripes stay even.
document.querySelectorAll("table[data-kit-sortable]").forEach(function (table) {
  var body = table.tBodies[0],
    rows = Array.prototype.slice.call(body.rows);
  var input = document.querySelector('[data-kit-filter-table="' + table.id + '"]');
  var count = input && document.getElementById(input.dataset.kitCount);
  var noun = input ? input.dataset.kitNoun : "row";
  var checks = Array.prototype.slice.call(
    document.querySelectorAll('[data-kit-filter-checks="' + table.id + '"] input'),
  );
  var params = new URLSearchParams(location.search);
  if (input && params.get("q")) input.value = params.get("q");
  var wanted = (params.get("requires") || "").split(",");
  checks.forEach(function (c) {
    c.checked = wanted.indexOf(c.value) >= 0;
  });
  function kinds(r) {
    return Array.prototype.map.call(r.querySelectorAll('[class^="kit-where-"]'), function (el) {
      return el.classList[0].replace("kit-where-", "");
    });
  }
  function saveFilters(q, on) {
    var p = new URLSearchParams(location.search);
    q ? p.set("q", q) : p.delete("q");
    on.length ? p.set("requires", on.join(",")) : p.delete("requires");
    var qs = p.toString();
    history.replaceState(null, "", location.pathname + (qs ? "?" + qs : "") + location.hash);
  }
  var key = 0,
    dir = 1;
  function cell(r, i) {
    return r.cells[i].textContent.trim().toLowerCase();
  }
  function render() {
    var q = input ? input.value.trim().toLowerCase() : "",
      on = checks
        .filter(function (c) {
          return c.checked;
        })
        .map(function (c) {
          return c.value;
        }),
      shown = [],
      hidden = [];
    saveFilters(input ? input.value.trim() : "", on);
    rows
      .slice()
      .sort(function (a, b) {
        return dir * (cell(a, key) < cell(b, key) ? -1 : cell(a, key) > cell(b, key) ? 1 : 0);
      })
      .forEach(function (r) {
        var text = !q || r.textContent.toLowerCase().indexOf(q) >= 0;
        var label =
          !on.length ||
          kinds(r).some(function (k) {
            return on.indexOf(k) >= 0;
          });
        (text && label ? shown : hidden).push(r);
      });
    shown.forEach(function (r) {
      r.hidden = false;
      body.appendChild(r);
    });
    hidden.forEach(function (r) {
      r.hidden = true;
      body.appendChild(r);
    });
    if (count)
      count.textContent = !shown.length
        ? "Sorry, no results to display."
        : shown.length === rows.length
          ? "Showing all " + rows.length + " " + noun + "s"
          : "Showing " + shown.length + " of " + rows.length + " " + noun + "s";
  }
  table.querySelectorAll("th[data-sort-key] .cmu-SortButton").forEach(function (b) {
    b.addEventListener("click", function () {
      var th = b.closest("th"),
        i = th.cellIndex;
      dir = i === key ? -dir : 1;
      key = i;
      table.querySelectorAll("th[data-sort-key]").forEach(function (h) {
        h.removeAttribute("aria-sort");
        h.querySelector(".cmu-SortButton__arrow").textContent = "";
      });
      th.setAttribute("aria-sort", dir === 1 ? "ascending" : "descending");
      th.querySelector(".cmu-SortButton__arrow").textContent = dir === 1 ? " ▲" : " ▼";
      render();
    });
  });
  if (input) input.addEventListener("input", render);
  checks.forEach(function (c) {
    c.addEventListener("change", render);
  });
  render();
});

// Code blocks, examples' and written ones alike: one block per line, so a
// long line wraps with its continuation hanging under its own indent instead
// of scrolling. The newlines between them keep copied code as it was.
document.querySelectorAll("pre.kit-code > code").forEach(function (code) {
  var lines = code.textContent.split("\n");
  code.textContent = "";
  lines.forEach(function (l, i) {
    if (i) code.appendChild(document.createTextNode("\n"));
    var line = document.createElement("div");
    line.className = "kit-line";
    // The line keeps its own leading spaces (they're copied with it), so its
    // first row is pulled back by the whole padding; wrapped rows hang 4
    // characters deeper than the line's indent
    var hang = l.match(/^ */)[0].length + 4 + "ch";
    line.style.paddingLeft = hang;
    line.style.textIndent = "-" + hang;
    line.textContent = l;
    code.appendChild(line);
  });
});

// Give every code block the kit's copy icon in its corner (cmu-Copyable,
// cmu-Copy; cmu-app.js does the copying). A block already in a copy box keeps
// its own button.
document.querySelectorAll("pre.kit-code").forEach(function (pre, n) {
  if (pre.parentElement.classList.contains("cmu-Copyable")) return;
  if (!pre.id) pre.id = "kit-code-" + n;
  var box = document.createElement("div");
  box.className = "cmu-Copyable kit-code-box";
  pre.before(box);
  box.appendChild(pre);
  var button = document.createElement("button");
  button.type = "button";
  button.className = "cmu-Copy";
  button.setAttribute("data-cmu-copy", "#" + pre.id);
  button.setAttribute("aria-label", "Copy Code");
  button.setAttribute("title", "Copy Code");
  box.appendChild(button);
});

// A heading's labels (kit-where) never sit on a line by themselves: they wrap
// together with the heading's last word
document.querySelectorAll(".kit-where").forEach(function (where) {
  var text = where.previousSibling;
  while (text && text.nodeType === 3 && !text.textContent.trim()) text = text.previousSibling;
  if (!text || text.nodeType !== 3) return;
  var words = text.textContent.replace(/\s+$/, "");
  var at = words.lastIndexOf(" ") + 1;
  var keep = document.createElement("span");
  keep.className = "kit-keep";
  keep.textContent = words.slice(at) + " ";
  text.textContent = words.slice(0, at);
  where.parentNode.insertBefore(keep, where);
  keep.appendChild(where);
});

// Demo selection: a bulk bar with data-kit-select="table body id" counts the
// checked rows, and shows each data-kit-bulk button with how many selected
// rows have that data-kit-status. The header checkbox selects all. The count
// names rows by the bar's data-kit-noun (one row's name; "item" by default).
document.querySelectorAll("[data-kit-select]").forEach(function (bar) {
  var body = document.getElementById(bar.dataset.kitSelect),
    all = body.closest("table").querySelector("thead input[type=checkbox]"),
    count = bar.querySelector(".cmu-SelectionCount"),
    noun = bar.dataset.kitNoun || "item",
    buttons = bar.querySelectorAll("[data-kit-bulk]"),
    labels = Array.prototype.map.call(buttons, function (b) {
      return b.textContent.replace(/ \(\d+\)$/, "");
    });
  function boxes() {
    return Array.prototype.slice.call(body.querySelectorAll("input[type=checkbox]"));
  }
  function update() {
    var picked = boxes().filter(function (b) {
        return b.checked;
      }),
      n = picked.length;
    count.textContent = n
      ? n + " " + noun + (n === 1 ? "" : "s") + " selected"
      : "No " + noun + "s selected";
    count.classList.toggle("is-active", n > 0);
    buttons.forEach(function (b, i) {
      var k = picked.filter(function (box) {
        return box.closest("tr").dataset.kitStatus === b.dataset.kitBulk;
      }).length;
      b.textContent = labels[i] + " (" + k + ")";
      b.hidden = !k;
    });
    all.checked = n > 0 && n === boxes().length;
    all.indeterminate = n > 0 && n < boxes().length;
  }
  body.addEventListener("change", update);
  all.addEventListener("change", function () {
    boxes().forEach(function (b) {
      b.checked = all.checked;
    });
    update();
  });
  update();
});

// Demo question card: a form with data-kit-steps holds one fieldset per
// question. The arrows show the one before or after; the back arrow hides on
// the first question, and Submit takes the forward arrow's place on the last.
document.querySelectorAll("[data-kit-steps]").forEach(function (form) {
  var steps = Array.prototype.slice.call(form.querySelectorAll("fieldset")),
    back = form.querySelector(".cmu-Question__back"),
    next = form.querySelector('[aria-label="Next question"]'),
    submit = form.querySelector('[type="submit"]');
  function show(i) {
    steps.forEach(function (s, j) {
      s.hidden = j !== i;
    });
    back.hidden = i === 0;
    next.hidden = i === steps.length - 1;
    submit.hidden = !next.hidden;
  }
  function current() {
    return steps.findIndex(function (s) {
      return !s.hidden;
    });
  }
  back.addEventListener("click", function () {
    show(current() - 1);
  });
  next.addEventListener("click", function () {
    show(current() + 1);
  });
  form.addEventListener("submit", function (e) {
    e.preventDefault();
  });
  show(current());
});

// Demo Load More: a button with data-kit-load-more="table body id" shows the
// next data-kit-batch hidden rows, updates the count, moves focus to the first
// new row and hides its paragraph once everything is showing. A real app loads
// the rows from the server instead.
document.querySelectorAll("[data-kit-load-more]").forEach(function (button) {
  var body = document.getElementById(button.dataset.kitLoadMore),
    count = document.getElementById(button.dataset.kitCount),
    batch = Number(button.dataset.kitBatch) || 20;
  button.addEventListener("click", function () {
    var rows = Array.prototype.slice.call(body.rows),
      next = rows
        .filter(function (r) {
          return r.hidden;
        })
        .slice(0, batch);
    next.forEach(function (r) {
      r.hidden = false;
    });
    var shown = rows.filter(function (r) {
      return !r.hidden;
    }).length;
    count.textContent =
      shown === rows.length
        ? "Showing all " + rows.length + " sections"
        : "Showing " + shown + " of " + rows.length + " sections";
    if (next[0]) {
      next[0].tabIndex = -1;
      next[0].focus();
    }
    if (shown === rows.length) button.closest("p").hidden = true;
  });
});

// The ID Tap example: answer a tap or a search with a made-up person, and
// clear the field for the next card
document.querySelectorAll("[data-kit-tap]").forEach(function (form) {
  var result = form.querySelector("[data-kit-tap-result]");
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var card = form.querySelector("[data-cmu-tap]");
    var find = form.querySelector('input[type="search"]');
    var who =
      find && find.value.trim() ? find.value.trim() : card.value ? "Andrew Carnegie (ac00)" : "";
    result.textContent = who ? "Checked in: " + who + "." : "";
    card.value = "";
    if (find) find.value = "";
  });
});

// Search Suggestions demo: campus buildings that contain the typed text
document.querySelectorAll("[data-kit-suggest]").forEach(function (input) {
  var buildings = [
    "Baker Hall",
    "Cohon University Center",
    "College of Fine Arts",
    "Doherty Hall",
    "Gates and Hillman Centers",
    "Hamerschlag Hall",
    "Hunt Library",
    "Margaret Morrison Carnegie Hall",
    "Mellon Institute",
    "Porter Hall",
    "Posner Center",
    "Posner Hall",
    "Purnell Center for the Arts",
    "Scaife Hall",
    "Tepper Building",
    "Wean Hall",
  ];
  var list = document.getElementById(input.getAttribute("aria-controls"));
  input.addEventListener("input", function () {
    var typed = input.value.trim().toLowerCase();
    list.replaceChildren.apply(
      list,
      buildings
        .filter(function (name) {
          return typed && name.toLowerCase().includes(typed) && name.toLowerCase() !== typed;
        })
        .map(function (name) {
          var option = document.createElement("li");
          option.textContent = name;
          return option;
        }),
    );
  });
});

// Two markups (line 1). These pages are in the new template's Drupal markup,
// styled by all.css. Its Cascade markup (cascade.css, which restyles the
// previous template's page markup) is the secondary path: an example in it is
// a .kit-variant with data-markup="cascade", shown in a frame that loads
// cascade.css, the previous template's scripts and the kit, so the two
// stylesheets never meet. Where a component has both, a .kit-variants block
// holds a Drupal and a Cascade variant, and the CMS menu in the example's CMS
// tab picks which one shows, on every page. A Cascade example with no Drupal
// one says so in that tab.
(function () {
  var V6 = "https://www.cmu.edu/common/standard-v6/js/";
  var head =
    '<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">' +
    '<base href="' +
    document.baseURI.replace(/"/g, "&quot;") +
    '" target="_top">' +
    '<link href="https://use.typekit.net/jfh3qah.css" rel="stylesheet">' +
    '<link href="https://fonts.googleapis.com/css2?family=Open+Sans:ital,wght@0,300..800;1,300..800&amp;family=Source+Serif+4:ital,opsz,wght@0,8..60,300..700;1,8..60,300..700&amp;display=swap" rel="stylesheet">' +
    '<link href="https://www.cmu.edu/themes/custom/cmu_base/dist/assets/cascade.css" rel="stylesheet">' +
    '<link href="css/cmu-cms.css" rel="stylesheet"><link href="css/cmu-app.css" rel="stylesheet">' +
    '<link href="css/docs.css" rel="stylesheet">' +
    (document.querySelector('link[href*="bootstrap-icons"]')
      ? '<link href="' +
        document.querySelector('link[href*="bootstrap-icons"]').href +
        '" rel="stylesheet">'
      : "") +
    "<style>html:root{scrollbar-gutter:auto}body{margin:0;background:#fff}#content{padding:0}#scrollToTopButton{display:none}.kit-frame-box{display:flow-root}</style>";
  var tail =
    '<script src="' +
    V6 +
    'jquery-1.10.1.min.js"></script><script src="' +
    V6 +
    'list.min.js"></script><script src="' +
    V6 +
    'main.6.7.min.js"></script>' +
    '<script defer src="https://www.cmu.edu/themes/custom/cmu_base/dist/assets/script2.js"></script>' +
    '<script src="js/cmu-app.js"></script>';
  // A frame on one markup's stylesheet: Cascade examples always, and Drupal
  // examples marked data-frame (whole-page blocks such as a hero)
  function frameDemo(demo, cascade) {
    var frame = document.createElement("iframe");
    frame.className = "kit-frame";
    frame.title = "Example in the " + (cascade ? "Cascade" : "Drupal") + " markup";
    // data-frame-columns: its sections two to a row
    var columns = "frameColumns" in demo.dataset ? ' class="kit-columns"' : "";
    frame.srcdoc =
      '<!doctype html><html lang="en"><head>' +
      (cascade ? head : head.replace("dist/assets/cascade.css", "dist/assets/all.css")) +
      '</head><body class="cmu-app"><a class="Button invis skip-link" href="#content">Skip to Main Content</a>' +
      (cascade
        ? '<div id="container"><main id="content"' + columns + ">"
        : '<div class="kit-frame-box"><main id="main-content"' + columns + ">") +
      demo.innerHTML +
      // The previous template's script hangs its Back to Top button on #nav
      (cascade ? '</main><nav id="nav" hidden><ul></ul></nav></div>' : "</main></div>") +
      (cascade
        ? tail
        : tail.replace(/<script src="https:\/\/www\.cmu\.edu\/common[^>]*><\/script>/g, "")) +
      "</body></html>";
    demo.classList.add("kit-demo--framed");
    demo.replaceChildren(frame);
    // data-frame-width: lay the example out at that width (a desktop header,
    // say) and scale it down to fit
    var wide = Number(demo.dataset.frameWidth) || 0;
    if (wide) {
      frame.style.width = wide + "px";
      frame.style.transformOrigin = "0 0";
    }
    frame.addEventListener("load", function () {
      var doc = frame.contentDocument;
      if (!doc) return;
      var box = doc.body.querySelector("#container, .kit-frame-box");
      // Fit the frame to the example, or to the logo where it hangs below
      // the header, so the whole lettermark shows
      var logo = doc.querySelector(".Header__logo");
      // data-frame-height: a fixed height the example scrolls inside, for
      // one that fills the window, such as a scroll gallery
      var tall = Number(demo.dataset.frameHeight) || 0;
      var fit = function () {
        if (tall) {
          frame.style.height = tall + "px";
          return;
        }
        // Make room for an open mega menu, which hangs below the header
        var menus = 0;
        doc.querySelectorAll(".Header__mega").forEach(function (menu) {
          if (menu.offsetParent) menus = Math.max(menus, menu.getBoundingClientRect().bottom);
        });
        var h = Math.ceil(
          Math.max(
            box.getBoundingClientRect().height,
            logo ? logo.getBoundingClientRect().bottom : 0,
            menus,
          ),
        );
        frame.style.height = h + "px";
        if (wide) {
          var scale = Math.min(1, demo.clientWidth / wide);
          frame.style.transform = "scale(" + scale + ")";
          demo.style.height = Math.ceil(h * scale) + "px";
        }
      };
      window.addEventListener("resize", fit);
      fit();
      // Fit again when the example's own width changes, such as when it was
      // hidden at load and then shown
      if (window.ResizeObserver && wide) new ResizeObserver(fit).observe(demo);
      if (window.ResizeObserver) new ResizeObserver(fit).observe(box);
      // Fit again after a menu opens or closes
      ["click", "keyup"].forEach(function (type) {
        doc.addEventListener(type, function () {
          setTimeout(fit, 50);
        });
      });
    });
  }
  document
    .querySelectorAll('.kit-variant[data-markup="cascade"] > .kit-demo')
    .forEach(function (demo) {
      frameDemo(demo, true);
    });
  document
    .querySelectorAll('.kit-variant[data-markup="drupal"] > .kit-demo[data-frame]')
    .forEach(function (demo) {
      frameDemo(demo, false);
    });

  // An example with both markups starts on the reader's CMS
  showMarkup(cmsChoice());
})();

// The Split Hero's color swap: radio buttons under the example recolor its
// hero and change the modifier in its code, ready to copy. Nothing is saved.
document.querySelectorAll("[data-kit-hero-colors]").forEach(function (set) {
  var demo = set.closest(".kit-demo"),
    hero = demo && demo.querySelector(".cmu-SplitHero");
  if (!hero) return;
  var current = 'class="' + hero.className + '"';
  set.addEventListener("change", function (e) {
    var value = e.target.value;
    hero.className =
      hero.className.replace(/\s*cmu-SplitHero--\w+/g, "") + (value ? " " + value : "");
    var next = 'class="' + hero.className + '"';
    if (demo.kitCode) kitCodeReplace(demo.kitCode, current, next);
    current = next;
  });
});

// A page opened at an address with a #target: the browser scrolls to the
// target as soon as it's parsed, but the docs' code tabs and examples change
// the page's height after that. Once the page has loaded, scroll to the target
// again
window.addEventListener("load", function () {
  var target =
    location.hash.length > 1 && document.getElementById(decodeURIComponent(location.hash.slice(1)));
  if (target) target.scrollIntoView();
});
