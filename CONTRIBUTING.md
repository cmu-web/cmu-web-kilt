# Contributing

For setup and checks, see [Development](DEVELOPMENT.md).

## Report a Problem

Check existing issues first, then
[report a problem](https://github.com/cmu-web/cmu-web-kilt/issues/new?template=bug_report.yml).
Say it's for release line 1. For a visual problem, include a screenshot and the
viewport size. You don't need a code change to contribute.

To propose a component,
[request one](https://github.com/cmu-web/cmu-web-kilt/issues/new?template=feature_request.yml):
describe the task it helps someone complete, and link a CMU page that
handles the task well if you know one. Discuss changes to existing markup or
behavior before making them, since other sites may already depend on it.

For the [gallery](https://webkilt.andrew.cmu.edu/1/gallery.html), use the
[Gallery form](https://docs.google.com/forms/d/e/1FAIpQLSdSdq2bVAyNyiUcqXex-Kr686RGS4_4pn0liGEi0cI9y48wHg/viewform)
for a public site or app whose owner is happy to have it listed. We take the
screenshot from a public page; it must not expose private information.

## Decide What Belongs in the Kit

The kit extends CMU's web template. Before proposing new CSS, check the
[component reference](https://webkilt.andrew.cmu.edu/1/components.html) and
[page layouts](https://webkilt.andrew.cmu.edu/1/layout.html) for an existing
solution. A useful addition should work beyond the page that prompted it
and fit alongside the template without changing unrelated pages.

Keep component markup, documentation and behavior together in the same
change. Existing class names, custom properties and `data-cmu-*` hooks are
interfaces used by other sites; explain any incompatible change and how
consumers would migrate.

## Submit a Pull Request

- Use [Development](DEVELOPMENT.md) to set up a checkout and work through the
  edit, preview and check cycle.
- Branch from the version's branch (see Two Versions) and open the pull
  request against it, with one problem or addition per pull request.
- Explain what prompted the change, what a user will experience and how you
  checked it.
- Include before-and-after screenshots for visual changes, and call out
  changes consumers need to make.
- Run `npm run check` before submitting (it needs network access). The Check
  Code workflow runs it again on the pull request, with the Rails package's
  tests. Passing checks supplement browser review of layout and behavior.

## Code and Writing Style

- Follow the Web Kilt's
  [conventions](https://webkilt.andrew.cmu.edu/1/conventions.html) for naming,
  writing and page structure, in the docs and examples too: AP style, and
  Title Case for headings, buttons and labels.
- Use made-up content in examples, and Andrew Carnegie (ac00) for a person.
- Use [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/)
  for commit subjects.

## CMU's Names and Marks

CMU's names, marks and artwork aren't covered by the license. Use them only
as the project already does.
