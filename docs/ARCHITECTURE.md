# How Tweak works

```
click in the browser ─► edits as data ─► preview
                             │
                          Apply
                             ▼
      .tweak/b-*.json ─► MCP server ─► /tweak in Claude Code ─► source files
```

1. In development `loader.cjs` stamps every JSX element with its place in the code: `data-tw="file:line:column"`.
2. `TweakLayer` starts the editor. It lives in a shadow DOM and shows the site in an iframe, so media queries work for real.
3. Every change is a plain object in `editor/state.js`. The preview, undo, the Changes tab and Apply are all derived from it.
4. Apply posts a batch to `/api/tweak`. It becomes a JSON file in `.tweak/`.
5. `mcp.mjs` hands the batch to Claude Code, which follows `.claude/commands/tweak.md`.

## Folders

| Path | What | In a site |
| --- | --- | --- |
| `tweak/` | the tool | full copy, replaced by `tweak update` |
| `tweak/generated/` | written from the settings on every start | the site's own |
| `tweak.config.json` | settings of one site | the site's own, never overwritten |
| `.claude/commands/tweak.md` | rules for Claude | copied, replaced on update |
| `bin/` | `init`, `update`, `doctor` | no |
| `app/`, `components/` | the demo site | no |
| `test/` | tests | no |

Sites hold a copy instead of an npm dependency, so their builds and hosting need no access to this private repository.

## Editor

| File | Role |
| --- | --- |
| `main.js` | opens the editor, draws panels, keyboard |
| `state.js` | edits, undo, redo |
| `target.js` | what is selected, and for which copies and screens a change counts |
| `preview.js` | turns edits into a stylesheet |
| `overlay.js` | frames and draggable zones on the page |
| `panels/` | the right and left side, one file per section |
| `inside.js` | spacing and colours of nested elements |
| `timeline.js`, `engines/` | animations |
| `apply.js` | grouping edits, sending, following the batch |
| `picks.js`, `tray.js` | dragging elements into a chat. `LIST = true` brings back the list with comments |
| `names.js` | readable layer names |
| `ui.js` | the small UI kit: fields, segments, dragging |

## One edit

```js
{ key, kind: "style" | "motion" | "note", tw, prop, from, to,
  scope: "all" | "one", index, count, screen: "both" | "desktop" | "mobile" }
```

`key` decides what replaces what: a new value with the same key updates the old edit.

## Where to add things

- **A control for a CSS property:** a field in the right file in `panels/`, `setStyle` to save, `edits(el, "property")` so that Changes can lead to it.
- **A panel:** a new file in `panels/`, called from `drawRight` in `main.js`.
- **An animation library:** a file in `engines/` with `tracks`, `set`, `sync` and `prepare`, added to `engines/index.js`. If the page has to expose the library, see `gsap.ts` and `generate.mjs`.
- **A setting:** a default in `config.mjs`. If the editor needs it, pass it through `site.js` in `generate.mjs`.
- **A step of the installation:** an entry in `steps` in `bin/install.mjs`. `doctor` picks it up by itself.
- **Another framework:** what depends on Next.js is `next.mjs`, `api.ts`, `TweakLayer.tsx`, `DesignSystem.tsx` and `bin/install.mjs`. The editor, the loader, the inbox and the MCP server do not.
