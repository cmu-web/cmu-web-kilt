// Fails if the live CMU template CSS defines any class we define, so a
// template update can't silently collide with ours. Run: npm run check
import { readFileSync } from "node:fs";

// Line 1: the new template's stylesheets (cmu_base): all.css for its Drupal
// markup, then cascade.css for the Cascade markup. Neither has a version in
// its name, so this also catches changes over time.
const TEMPLATE = [
  "https://www.cmu.edu/themes/custom/cmu_base/dist/assets/all.css",
  "https://www.cmu.edu/themes/custom/cmu_base/dist/assets/cascade.css",
];
// Template classes the kit's line 1 builds on; the check fails if one goes
const RELIED_ON = [
  "Button",
  "Button--alt",
  "Buttons",
  "Buttons--alt",
  "Subnav",
  "Widget",
  "Accordion",
  "Router",
  "cta",
  "Table__stack",
  "rule-top",
  "text-intro",
  "sidebar",
  "breadcrumbs",
];
// Template-named classes the kit draws until the template does (template
// fill-ins in cmu-cms.css); the check fails once the template defines one, so
// the kit's rules for it can go
const FILLED_IN = [
  "Button--filled",
  "BioList--vertical",
  "boxes--shadow",
  "Section--yellow",
  "Section--green",
  "Section--blue",
  "Section--red",
];
// Fill-ins for the Cascade markup only: all.css has these, cascade.css not yet
const FILLED_IN_CASCADE = ["text-eyebrow"];
const ours = new Set();
// States the kit's script sets (is-open), which carry no cmu- prefix
const states = new Set();
for (const f of ["css/cmu-cms.css", "css/cmu-app.css"])
  for (const m of readFileSync(new URL(`../${f}`, import.meta.url), "utf8").matchAll(
    /\.((cmu|is)-[\w-]+)/g,
  ))
    (m[2] === "is" ? states : ours).add(m[1]);
// www.cmu.edu sometimes drops a connection, so each file gets three tries
async function get(url) {
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`${url}: ${res.status}`);
      return await res.text();
    } catch (error) {
      if (attempt === 3) throw error;
      await new Promise((resolve) => setTimeout(resolve, 2000 * attempt));
    }
  }
}
const theirs = new Set();
const all = new Set();
const cascade = new Set();
for (const url of TEMPLATE) {
  const css = await get(url);
  for (const m of css.matchAll(/\.(cmu-[\w-]+)/g)) theirs.add(m[1]);
  for (const m of css.matchAll(/\.(-?[_a-zA-Z][\w-]*)/g)) {
    all.add(m[1]);
    if (url.endsWith("cascade.css")) cascade.add(m[1]);
  }
}
const gone = RELIED_ON.filter((c) => !all.has(c));
if (gone.length) {
  console.error("The template no longer defines:", gone.join(" "));
  process.exit(1);
}
const filled = FILLED_IN.filter((c) => all.has(c)).concat(
  FILLED_IN_CASCADE.filter((c) => cascade.has(c)),
);
if (filled.length) {
  console.error(
    "The template now defines classes the kit fills in; delete the kit's rules for:",
    filled.join(" "),
  );
  process.exit(1);
}
const clash = [...ours].filter((c) => theirs.has(c)).concat([...states].filter((c) => all.has(c)));
if (clash.length) {
  console.error("The template now defines:", clash.join(" "));
  process.exit(1);
}
console.log(
  `ok: ${ours.size} classes and ${states.size} states, none in the template (${theirs.size} cmu- classes there); ${FILLED_IN.length + FILLED_IN_CASCADE.length} fill-ins still undefined there`,
);
