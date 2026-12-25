# How Facet works

```
click in the browser ─► edits as data ─► preview
                             │
                          Apply
                             ▼
      .facet/b-*.json ─► MCP server ─► /facet in Claude Code ─► source files
```

1. In development `loader.cjs` stamps every JSX element with its place in the code: `data-tw="file:line:column"`.
2. `FacetLayer` starts the editor. It lives in a shadow DOM and shows the site in an iframe, so media queries work for real.
3. Every change is a plain object in `editor/state.js`. The preview, undo, the Changes tab and Apply are all derived from it.
4. Apply posts a batch to `/api/facet`. It becomes a JSON file in `.facet/`.
5. `mcp.mjs` hands the batch to Claude Code, which follows `.claude/commands/facet.md`.

## Folders

| Path | What | In a site |
| --- | --- | --- |
| `facet/` | the tool | full copy, replaced by `facet update` |
| `facet/generated/` | written from the settings on every start | the site's own |
| `facet.config.json` | settings of one site | the site's own, never overwritten |
| `.claude/commands/facet.md` | rules for Claude | copied, replaced on update |
| `bin/` | `init`, `update`, `doctor` | no |
| `app/`, `components/` | the demo site | no |
| `test/` | tests | no |

Sites hold a copy instead of an npm dependency, so their builds and hosting do not depend on this repository.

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
| `timeline.js`, `engines/` | animations: the bar at the bottom, the tracks and the easing |
| `apply.js` | grouping edits, sending, following the batch |
| `picks.js`, `tray.js` | dragging elements into a chat. `LIST = true` brings back the list with comments |
| `place.js` | size and place of the selected element: handles, moving, the Position fields |
| `picker.js` | the colour picker, with the list of the site's colours on top |
| `swatches.js` | the site's own colours: which variables are colours and which one an element uses |
| `resize.js` | pulling the side panels wider, their widths are kept in the browser |
| `zoom.js` | zoom of the page and the ruler on the right |
| `peek.js` | the small picture next to a name in Layers and Components, and the moving one while the timeline plays |
| `map.js` | the small map of the page, scrolls by dragging |
| `sound.js` | interface sounds, made in code. `play("tick")` and others |
| `icons.js` | the icon for each kind of layer |
| `names.js` | readable layer names |
| `style.js` | the whole look. White is active, blue selection and motion, purple component, blue spacing on the page, red takes away |
| `ui.js` | the small UI kit: fields, segments, dragging |

## One edit

```js
{ key, kind: "style" | "motion", tw, prop, from, to,
  scope: "all" | "one", index, count, screen: "both" | "desktop" | "mobile" }
```

`key` decides what replaces what: a new value with the same key updates the old edit.

## Where to add things

- **A control for a CSS property:** a field in the right file in `panels/`, `setStyle` to save, `edits(el, "property")` so that Changes can lead to it and the field gets its dot. `range` gives a number field its scale.
- **A panel:** a new file in `panels/`, called from `drawRight` in `main.js`.
- **An animation library:** a file in `engines/` with `tracks`, `set`, `sync` and `prepare`, added to `engines/index.js`. If the page has to expose the library, see `gsap.ts` and `generate.mjs`.
- **A setting:** a default in `config.mjs`. If the editor needs it, pass it through `site.js` in `generate.mjs`.
- **A step of the installation:** an entry in `steps` in `bin/install.mjs`. `doctor` picks it up by itself.
- **Another framework:** what depends on Next.js is `next.mjs`, `api.ts`, `FacetLayer.tsx`, `DesignSystem.tsx` and `bin/install.mjs`. The editor, the loader, the inbox and the MCP server do not.
