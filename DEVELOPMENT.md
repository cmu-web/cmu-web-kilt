# Development

Set up your computer once with
[Working on CMU Web Projects](https://github.com/cmu-web/.github/blob/main/DEVELOPMENT.md);
this page covers this project's own commands.

The docs are the kit's working environment: edit a component, see it on a
real CMU page and inspect the same markup a user will copy. This guide
follows that cycle. For what belongs in the kit, start with
[Contributing](CONTRIBUTING.md).

## Run It

Use the Node version in [`.node-version`](.node-version). From the checkout:

```bash
make setup
make run
```

Open http://127.0.0.1:3101/. Keep the server running while you edit and
reload the page to see changes. To use another port, run
`make run PORT=9000`. `make` lists the other targets.

There is no browser asset build. The server serves `docs/` as the site root
and supplies the kit's files under `css/` and `js/`, matching the published
layout. An HTML file opened directly from disk does not reproduce that setup.

## Where to Make Changes

| To Change                                | Start Here                 |
| ---------------------------------------- | -------------------------- |
| Components for CMS pages and apps        | `css/cmu-cms.css`          |
| Components intended for apps             | `css/cmu-app.css`          |
| Component behavior                       | `js/cmu-app.js`            |
| Documentation and live examples          | HTML pages in `docs/`      |
| The docs site's styling and behavior     | `docs/css/` and `docs/js/` |
| The preview server, generators or checks | `tools/`                   |
| The Rails gem                            | `packages/rails/`          |

## Make the Change Where It Belongs

For a component change, start with its existing live example and follow it
to the source using the table above.

Keep reusable component behavior in the kit rather than making an example
work only through the docs script. New behavior should also work with
markup added after page load. Prefix kit classes, custom properties and
hooks with `cmu-`. Name components the template's way (SUIT CSS):
`cmu-Component`, `cmu-Component__part`, `cmu-Component--variant` and
`is-state` for a state the script sets; utilities stay lowercase kebab
(`cmu-small`).

### Make the Example the Source

A live example's markup becomes its copyable code sample. Edit that markup
once, inside `div.kit-demo`, with `<!-- prettier-ignore -->` immediately
before the wrapper. The docs script generates the displayed code.

For a new component, copy a neighboring reference section's structure:

- An `h2` with only an `id`, a component name and `span.kit-where`
  requirement labels; a heading inside an example has no `id` or one that
  starts with `kit-`
- A short explanation of when to use it
- A `p.kit-classes` listing the classes and variants
- A live example with enough content to show the behavior

Keep the heading's lone `id` and its requirement labels: the generators
use them to discover the component and list its dependencies. Use `h1`
for sections on pages with a hero; reference components use the `h2`
structure above. If adding a new reference page, add it to the `PAGES`
lists in both `tools/components.mjs` and `tools/data.mjs`.

### Add CMS and Framework Notes

Each example's code has HTML, CMS and Framework tabs. Where a CMS or
framework requires its own steps, put a block right after the example:

- `div.kit-cms` with `data-cms="Cascade"` (or `"Another CMS"`), holding that
  CMS's steps. Without one, the tab says to paste the HTML, or that an App
  component isn't available there.
- `div.kit-framework` with `data-framework` naming one or more frameworks
  (`"React Svelte Vue"`). A note can write `{framework}` for the reader's
  framework. A block with a `pre` replaces the generated code; without one,
  the note sits above it.

Every other framework version is made from the example's HTML, React's as
JSX. The frameworks and their version labels are listed in
`docs/js/docs.js`, `tools/data.mjs` and the MCP server; change all three
together.

### Show Drupal and Cascade Markup

Under each example is one tab bar: HTML, CMS and Framework. The reader
picks a CMS from the dropdown in the CMS tab and a framework from the
dropdown in the Framework tab. Both choices carry to every example on every
page. Never add a second tab bar, or Drupal and Cascade tabs, over an
example.

- **Drupal markup only:** a `div.kit-demo`, or a
  `div.kit-variant[data-markup="drupal"]` around it.
- **Both markups:** a `div.kit-variants` holding a
  `div.kit-variant[data-markup="drupal"]` and a
  `div.kit-variant[data-markup="cascade"]`. The example for the CMS chosen
  in the dropdown shows. Each variant's CMS tab holds its own CMS's steps.
- **Cascade markup only:** a lone `div.kit-variant[data-markup="cascade"]`.
  Its code is in the CMS tab, under Cascade. The HTML tab, the CMS tab's
  Drupal option and the Framework tab each say the example isn't in that
  markup yet, or name the component given in `data-drupal="#id"`. Every
  example keeps all three tabs, so a missing markup reads as a note, not an
  error.

Cascade examples show in a frame that loads `cascade.css`. Add
`data-frame` to a Drupal example's `div.kit-demo` when its sections need a
full page to lay out, such as colored sections. Add `data-frame-width` only
for a whole-page part shown at desktop size, such as a header: the frame is
scaled down to fit, which shrinks its text.

Show the colors a component supports in one example, one section after
another (e.g., white, black, then red), not as separate examples under a
heading for each color.

### Refresh What the Docs Generate

Run the commands that apply to the source you changed, in this order:

| When You Change                                                         | Run                  | Result                                               |
| ----------------------------------------------------------------------- | -------------------- | ---------------------------------------------------- |
| Component headings, requirements or class lists                         | `npm run components` | Updates the Components table                         |
| Page titles or descriptions                                             | `npm run opengraph`  | Updates link preview metadata                        |
| Components, examples, installation snippets, conventions or the version | `npm run data`       | Updates `docs/kit.json` for tools that read the docs |

Include generated changes with their source. Edit the source HTML to fix a
mistake in generated content. Markdown-only edits skip these generators.

## Check a Change

Preview the changed example with realistic amounts of content and use its
controls with a keyboard. For CSS changes, compare every docs page before
and after at 1300px and 390px: shared rules can affect examples you didn't
edit. Check for horizontal overflow and disable template transitions before
comparing computed styles.

Then format the changes and run validation:

```bash
npm run format
npm run check
```

Review the diff after formatting. Live examples retain their own formatting
because of the ignore markers. Additional ignore markers are sometimes
needed where template elements must touch without whitespace; explain
those exceptions in a comment.

The everyday check is `make check` (`npm run check`): it needs `make setup`,
lychee (see [Check Links](#check-links)) and network access, since it
fetches CMU's live template CSS. It runs linting, formatting, release version and
integrity checks, template class collision checks, validation of generated
docs and the docs' own links. The Check Code workflow runs the same command
on every push and pull request, and weekly to catch template changes, and
also runs the Rails package's tests (see
[Work on the Rails Package](#work-on-the-rails-package)).

### Check Links

`npm run check:links` checks the links between docs pages, to their images,
scripts and styles, and to `#` anchors, which must match an `id` on the
target page. It reads the files in `docs/` offline with
[lychee](https://lychee.cli.rs/), using the settings in `lychee.toml`, so
the docs server doesn't have to be running.

The command uses `lychee` from your `PATH`, or runs it through Nix when
`nix` is installed. Otherwise, install it with Homebrew
(`brew install lychee`), Cargo (`cargo install lychee`) or a release binary
from [lychee's releases](https://github.com/lycheeverse/lychee/releases).

Links to other sites aren't part of `npm run check`. The
[Check Links workflow](.github/workflows/check-links.yml) checks them
weekly and opens an issue listing the broken ones, or updates the one
already open. Exclude a link in `lychee.toml` only when no checker can
reach it, with a comment saying why.

### When a Check Fails

| Failure                               | Next Step                                                                                       |
| ------------------------------------- | ----------------------------------------------------------------------------------------------- |
| Lint or formatting                    | Run `npm run lint:fix` or `npm run format`, then review the diff                                |
| Generated content is stale            | Run its generator above and include the output                                                  |
| A live example lacks an ignore marker | Add it immediately before `div.kit-demo`                                                        |
| A version or integrity hash differs   | Check against `package.json`; keep published release hashes intact while editing browser assets |
| The template defines a kit class      | Inspect the template change and resolve the overlap before releasing                            |
| The template cannot be fetched        | Restore network access and rerun the check                                                      |
| A link or anchor is broken            | Fix the link, or add the missing `id` to the target page                                        |

`npm run lint` and `npm run format:check` check without changing files.

## Maintain the CMU Web Preview

The CMU Web projects each publish `/images/cmu-web-preview.webp` for the
other projects' cards and gallery entries. In this repository, that file
is `docs/images/cmu-web-preview.webp`. Keep it a clean landscape screenshot
at 1040 × 656 pixels, without the decorative browser frame; the cards add
that frame themselves.

Replace the image at the same path when the site changes. Consumers link
the owning project's public URL, so they don't copy the image or release an
update. Use general alt text on those cards.
This asset is independent of the Open Graph image, `images/preview.jpg`.

## Work on the Rails Package

The gem lives in `packages/rails/`. For engine or packaging changes,
install Ruby and Bundler, then run:

```bash
cd packages/rails
bundle install
bundle exec rake test build
```

Asset edits belong in the kit's `css/` and `js/`; never edit the gem's
copies. `rake assets` (run by `test` and `build`) copies those files, the
license and the version from `package.json` into the gem, and the build
writes to `packages/rails/pkg/`. `rake clean` removes the copies, so a path
gem uses the repository's files again. See
[the gem's README](packages/rails/README.md#compatibility-and-integration-coverage)
for integration coverage and [the Check Code workflow](.github/workflows/check-code.yml)
for the test matrix.

## Publish the Docs

webkilt.andrew.cmu.edu serves release line 1's docs at `/1/`, from a pinned release
tag, so docs-only changes reach it with the next release. Line 1 has no
GitHub Pages test copy yet.

## Release

Start on an up-to-date `1.x` with passing CI and a clean working tree.
Choose a patch for fixes, a minor version for additions or a major version
for incompatible changes to public classes, custom properties or hooks.

Run the release tool with the next version in place of `X.Y.Z`:

```bash
npm run release -- X.Y.Z
npm run data
npm run format
npm run check
```

The release tool updates `package.json`, versioned installation examples
and integrity hashes from the browser files. Regenerating the component
data afterward gives tools the same version and installation snippets.
Run the Rails checks too: every release tag publishes the gem.

Review and commit the complete release preparation, and write release notes
that explain user-visible changes and give migration steps for incompatible
ones.

### Tag and Publish

Confirm that the release commit is on `1.x`, the working tree is clean
and the checks have passed. From that commit:

```bash
kit_version=$(node -p 'require("./package.json").version')
git tag -a "$kit_version" -m "Carnegie Mellon Web Kilt $kit_version"
git push origin 1.x "$kit_version"
```

Tags have no `v`. The push publishes the files through GitHub and makes
them available to jsDelivr, and publishes the Rails gem to RubyGems. It does not update
applications that already use the kit.

### The Gem

The [Publish Gem workflow](.github/workflows/publish-gem.yml) publishes the gem from
each version tag with trusted publishing, so there's no API key. RubyGems.org
trusts it as: GitHub Actions, owner `cmu-web`, repository `cmu-web-kilt`,
workflow `publish-gem.yml` and environment `rubygems`. Renaming the workflow file
stops publishing until that trusted publisher is changed to match.

### Check the CDN

Verify the CDN contents from the checkout of the published tag. This Bash
example downloads each browser file and compares it with the tagged copy:

```bash
(
  set -eu
  kit_version=$(node -p 'require("./package.json").version')
  kit_check_dir=$(mktemp -d)
  trap 'rm -rf "$kit_check_dir"' EXIT
  for file in css/cmu-cms.css css/cmu-app.css js/cmu-app.js; do
    curl --fail --show-error --location \
      "https://cdn.jsdelivr.net/gh/cmu-web/cmu-web-kilt@$kit_version/$file" \
      --output "$kit_check_dir/asset"
    cmp "$file" "$kit_check_dir/asset"
    printf 'Verified %s\n' "$file"
  done
)
```

Allow time for a new tag to become available. All three comparisons must
pass before announcing the release. Use the readable file URLs shown here;
minified variants have different bytes and integrity hashes.

Publish GitHub release notes from the tag once verification passes. Include
migration steps for breaking changes. Deployments can then update their
pinned version, dependency or vendored files and check the affected pages.

### Correct a Bad Release

Keep the published tag intact. jsDelivr caches versioned files, and
consumers rely on those contents staying stable. Make the correction in a
new patch release and explain which version it replaces in the release notes.
An application rolling back restores its previous version and that
version's files or integrity hashes.
