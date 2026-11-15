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
  "Subnav",
  "Widget",
  "Accordion",
  "Router",
  "cta",
  "alternate",
  "rule-top",
  "sidebar",
  "breadcrumbs",
];
const ours = new Set();
for (const f of ["css/cmu-cms.css", "css/cmu-app.css"])
  for (const m of readFileSync(new URL(`../${f}`, import.meta.url), "utf8").matchAll(
    /\.(cmu-[\w-]+)/g,
  ))
    ours.add(m[1]);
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
for (const url of TEMPLATE) {
  const css = await get(url);
  for (const m of css.matchAll(/\.(cmu-[\w-]+)/g)) theirs.add(m[1]);
  for (const m of css.matchAll(/\.(-?[_a-zA-Z][\w-]*)/g)) all.add(m[1]);
}
const gone = RELIED_ON.filter((c) => !all.has(c));
if (gone.length) {
  console.error("The template no longer defines:", gone.join(" "));
  process.exit(1);
}
const clash = [...ours].filter((c) => theirs.has(c));
if (clash.length) {
  console.error("The template now defines:", clash.join(" "));
  process.exit(1);
}
console.log(`ok: ${ours.size} classes, none in the template (${theirs.size} cmu- classes there)`);
