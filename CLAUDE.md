@AGENTS.md

# Facet

Front-end AI Canvas for Editing and Tuning. A visual editor for Next.js sites. The designer edits in the browser, Claude Code writes the edits into the code. This repository is the only source of the tool. Sites hold copies made by `facet init` and `facet update`.

Read `docs/ARCHITECTURE.md` before changing anything in `facet/`.

## Rules

- Fix the tool here, never in a site's `facet/` folder. Then run `facet update` in the site.
- Nothing about one particular site goes into `facet/`. If sites differ, add a setting with a default to `facet/config.mjs`, so that existing sites keep working without changes.
- `facet/` has no runtime packages besides React and Next.js. The loader's two packages are listed in `DEPS` in `bin/install.mjs`.
- The editor must never reach production: keep the `NODE_ENV` checks.
- Every change to the design goes through `state.put`. This is what gives it undo, the Changes tab and Apply.
- Everything in this repository is in English: docs, commit messages, comments, texts in the editor and in the commands. This is a strict rule, also when the conversation is in another language. `test/english.test.mjs` checks it.
- Texts are short and plain, without jargon.

## Before a commit

1. `npm run check` (tests, types, build).
2. Try the change in the browser on the demo site: `npm run dev`, then Cmd+E.
3. Add a line to "Unreleased" in `CHANGELOG.md`.

## Release

Move "Unreleased" under a new version in `CHANGELOG.md`, set the same version in `package.json`, commit, tag `vX.Y.Z`, push with tags. Third number for fixes, second for new features and for changes that a site has to react to.
