@AGENTS.md

# FACET

Front-end AI Canvas for Editing and Tuning. A visual editor for Next.js sites. The designer edits in the browser, Claude Code writes the edits into the code. This repository is the only source of the tool. Sites hold copies made by `facet init` and `facet update`.

Read `docs/ARCHITECTURE.md` before changing anything in `facet/`.

## Rules

- Fix the tool here, never in a site's `facet/` folder. Then run `facet update` in the site.
- Nothing about one particular site goes into `facet/`. If sites differ, add a setting with a default to `facet/config.mjs`, so that existing sites keep working without changes.
- `facet/` has no runtime packages besides React and Next.js. The loader's two packages are listed in `DEPS` in `bin/install.mjs`.
- The editor must never reach production: keep the `NODE_ENV` checks.
- Keep everything light and fast, for the person and in tokens. What a program can do (preview, undo, history, comparing, merging) runs in the editor without Claude and shows at once. Claude is only for what needs judgement, and gets only the data it needs for that, in a short form.
- Short, but complete. What is sent must be enough to do the work right without guessing or seeing the screen: what it was, what it became, where, and what is around it. Leave out repeats, never meaning. This matters most on the canvas. If something could not be measured or was cut, the data says so.
- Made for different AI models, not only Claude. Data explains itself with plain names, units and the source. Rules for the agent are plain text with clear steps, and do not lean on what one model knows or on features of one tool. What only works in Claude Code stays in the parts that connect to it: `mcp.mjs`, `.claude/`, `bin/install.mjs`.
- Every change to the design goes through `state.put`. This is what gives it undo, the list of changes and Apply.
- Everything in this repository is in English: docs, commit messages, comments, texts in the editor and in the commands. This is a strict rule, also when the conversation is in another language. `test/english.test.mjs` checks it.
- Texts are short and plain, without jargon.
- The name is an acronym and is always written FACET: in the editor, docs, commits and in the chat. Lower case only where it is code: the folder `facet/`, the command `/facet`, file names.
- The look lives only in `facet/editor/style.js`: values in `TOKENS`, then one rule on a line. The design system at `/ui` is made from the running editor, so a change of look needs no work in `ui/`. Open `ui/` only when a new part of the editor has to be shown there.
- A design system is built in groups inside groups, not as one long list. Two or three levels, only where they help to find things. The page and the list of components in the editor have the same groups.
- Find a rule in `style.js` by its selector (`grep -n`) instead of reading the whole file, and use a token where one fits.

## Before a commit

1. `npm run check` (tests, types, build).
2. Try the change in the browser on the demo site: `npm run dev`, then Cmd+E.
3. Add a line to "Unreleased" in `CHANGELOG.md`.

## Release

Move "Unreleased" under a new version in `CHANGELOG.md`, set the same version in `package.json`, commit, tag `vX.Y.Z`, push with tags. Third number for fixes, second for new features and for changes that a site has to react to.
