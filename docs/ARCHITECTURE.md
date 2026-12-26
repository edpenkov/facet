# How FACET works

```
click in the browser ─► edits as data ─► preview
                             │
                          Apply
                             ▼
      .facet/b-*.json ─► MCP server ─► /facet in Claude Code ─► source files
```

1. In development `loader.cjs` stamps every JSX element with its place in the code: `data-tw="file:line:column"`.
2. `FacetLayer` starts the editor. It lives in a shadow DOM and shows the site in two iframes side by side, desktop and mobile, so media queries work for real. One of them is the current page, and `frame` in `frame.js` always stands for it. `both(fn)` does something on each of them.
3. Every change is a plain object in `editor/state.js`. The preview, undo, the list of changes and Apply are all derived from it.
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
| `ui/`, `app/ui/` | the design system of the editor, at `/ui` | no |
| `test/` | tests | no |

Sites hold a copy instead of an npm dependency, so their builds and hosting do not depend on this repository.

## Editor

| File | Role |
| --- | --- |
| `main.js` | opens the editor, draws panels, keyboard |
| `state.js` | edits, undo, redo |
| `target.js` | what is selected (`sel.el`, or several in `chosen()`), and for which copies and screens a change counts |
| `preview.js` | turns edits into a stylesheet |
| `overlay.js` | frames and draggable zones on the page |
| `panels/` | the sections of the side panels, one file each: |
| `panels/position.js` | X, Y, size, corners, place in the parent |
| `panels/type.js` | font, weight, size, line height, letter spacing, alignment |
| `panels/spacing.js` | margin and padding, linked sides |
| `panels/layout.js` | direction, alignment, gaps, columns |
| `panels/look.js` | opacity, text colour, fill, stroke |
| `panels/changes.js` | the list of changes |
| `panels/history.js`, `lanes.js` | the history: steps, going back, joining branches; where the branches stand next to the list |
| `panels/layers.js` | layers, the path of the current layer, components |
| `inside.js` | spacing and colours of nested elements |
| `timeline.js`, `tracks.js`, `engines/` | animations: the bar at the bottom, the layers that move and their animations, the easing curve on its own row |
| `apply.js` | grouping edits, sending, following the batch |
| `toast.js` | short messages at the bottom |
| `picks.js`, `tray.js` | dragging elements into a chat. `LIST = true` brings back the list with comments |
| `place.js` | size and place of the selected element: handles, moving, the Position fields |
| `canvas.js` | the Canvas switch, a trial: free dragging, snapping, and what Apply sends about it |
| `compare.js` | the check after Apply from the canvas: where things were put and where they landed |
| `picker.js` | the colour picker, with the list of the site's colours on top |
| `color.js` | reading and converting colours, the field with a swatch |
| `fonts.js` | the list of fonts, loading them, which weights a font has |
| `swatches.js` | the site's own colours: which variables are colours and which one an element uses |
| `main.js`, `toggleZoom` | zooms the page out until it stands between the panels, with `zoomOut` in `zoom.js` |
| `resize.js` | pulling the side panels wider, their widths are kept in the browser |
| `browser.js` | the bars of Chrome around a page that is cut to its screen |
| `text.js` | writing on the page, and showing the changed words on both pages |
| `link.js` | spacing on the page and its fields light each other |
| `hand.js` | Space: held it moves the page, twice it plays the motion |
| `frame.js` | the two pages: which one is current, where they stand, their scale |
| `board.js`, `screens.js` | the sizes above the pages, the width field, the line where the screen ends |
| `zoom.js` | zoom of the page, and the page pixels along the edges |
| `peek.js` | the small picture next to a name in Layers and Components, and the moving one while the timeline plays |
| `map.js` | the small map of the page, scrolls by dragging |
| `sound.js` | interface sounds, made in code. `play("tick")` and others |
| `icons.js` | the icon for each kind of layer |
| `names.js` | readable layer names |
| `style.js` | the whole look: first the values (`TOKENS`), then the rules, one on a line. White is active, blue selection and motion, purple component, blue spacing on the page, red takes away |
| `ui.js` | the small UI kit: fields, segments, dragging |

## History

`mcp.mjs` calls `begin` in `history.mjs` when Claude takes a batch, and `record` when it is done. What differs in the files is a step. A step knows the one before it, so a step made after going back is a branch.

1. A step keeps the version before and after of each file it changed, not of the whole site. Each version is kept once, compressed, in `.facet/history/files`. Pictures lie in `~/FACET/<site>`, outside the project, or in the folder from `pictures` in `facet.config.json`.
2. Going to a step undoes and repeats steps one by one on top of the code as it is now. So what was written between them, by hand or in a chat, stays.
3. Joining puts the steps that the other branch has on top of the current one. `merge.mjs` compares three versions by lines, and inside a line by words. What only one side changed is taken, the rest is asked.
4. While something is asked the site shows the answers, and `trial` in `log.json` keeps the way back. The answers are remembered.

Nothing here needs Claude. Files that start with a dot, such as `.env`, and names from `.gitignore` are never kept.

## Design system of the editor

`/ui` is made of plain files, without React, so that no styles of the demo site reach it. `app/ui` serves them together with the editor's own modules, in development only.

1. `ui/index.html` starts FACET with one page: `start({ screen: "desktop", design: false })`. Inside, the same address shows the design system.
2. `ui/capture.js` runs the real editor on `ui/sample.html` in a hidden frame and hands over its parts. Its storage and its messages are its own, nothing reaches the real inbox.
3. `ui/page.js` shows still copies of these parts, and the values from `TOKENS`. A value changed on its sample goes into the whole page at once. Sounds are drawn from `SOUNDS` in `sound.js` and play on a click.
4. Every element is stamped with the line of its rule in `style.js`, so FACET selects all parts of a kind and Claude Code finds the place. Rules for such edits are in `facet.config.json`.

The sections of the page are the groups in the list of components: `part` names each one with `data-twg`, and `facet/nest.mjs` makes the tree. Put a new part into the section where a person would look for it.

A new part of the editor shows up by itself if it is inside a panel that is already there. Otherwise take it in `capture.js` and place it in `build` in `page.js`.

## One edit

```js
{ key, kind: "style" | "motion", tw, prop, from, to,
  scope: "all" | "one", index, count, screen: "both" | "desktop" | "mobile" }
```

`key` decides what replaces what: a new value with the same key updates the old edit.

## Canvas, a trial

With Canvas on, anything on the page can be dragged, and nothing around it reacts. The change is `{ kind: "move", to: "120px -40px", base }`, shown with `position: relative`, `left` and `top` on top of the element's own ones, `base`. Not with `translate`: GSAP copies that into its own `transform` when it starts an animation, and there no undo reaches it. A pulled edge gives `{ kind: "size", to: "420px auto" }`. `rulesFor` shows it as a real size, so the inside lays itself out again, and takes the difference back with margins, so the outside does not notice. It measures the page for that, copy by copy. At Apply both become one `move`, `measure` adds the boxes before and after, the parent and the block it was dropped on, and `mapOf` adds a map of that part of the page as `page.canvas`, for both screens, so that an agent can do the work without seeing the page. What could not be measured is named in `missing`. Claude rebuilds the layout from that, the rules are in `.claude/commands/facet.md`. Absolute elements keep changing `left` and `top`, as without the canvas. Several elements move through `shiftAll`, one `move` for each, put together with `state.together` as one step. What sits inside another selected element goes along with it. `aim: "both"` on an edit is sent as `applyTo`: an instruction for the agent, the preview stays on the screen it was drawn on.

`apply.js` also keeps a `picture` of both pages with the batch. When Claude is done, `look` in `compare.js` finds the same elements on the new page by their words or image, because the places in the code have changed, and `overlay.js` draws the difference.

## Where to add things

- **A control for a CSS property:** a field in the right file in `panels/`, `setStyle` to save, `edits(el, "property")` so that Changes can lead to it and the field gets its dot. `range` gives a number field its scale.
- **A panel:** a new file in `panels/`, called from `drawRight` in `main.js`.
- **An animation library:** a file in `engines/` with `tracks`, `set`, `sync` and `prepare`, added to `engines/index.js`. If the page has to expose the library, see `gsap.ts` and `generate.mjs`.
- **A setting:** a default in `config.mjs`. If the editor needs it, pass it through `site.js` in `generate.mjs`.
- **A step of the installation:** an entry in `steps` in `bin/install.mjs`. `doctor` picks it up by itself.
- **Another framework:** what depends on Next.js is `next.mjs`, `api.ts`, `FacetLayer.tsx`, `DesignSystem.tsx` and `bin/install.mjs`. The editor, the loader, the inbox and the MCP server do not.
