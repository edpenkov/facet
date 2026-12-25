# Changelog

## Unreleased

- New look: dark, one monospace face, white for what is active. The light look is gone.
- The timeline is always there as a thin bar at the bottom, where you can play and drag through the motion. A double click unfolds it into tracks and easing. While a motion plays, a live picture of the chosen track is shown above the bar, wherever the page is scrolled.
- Playing a hover also covers the parents, so an arrow that moves when its link is hovered now plays.
- A small map of the page in the corner of the stage. Drag it to scroll.
- A white dot marks a changed value, a click on the dot takes the change back.
- Layers have an icon for the kind of element and a blue mark for motion. Sections on the right fold.
- An arrow folds the layers into a narrow column of icons. Pointing at an icon shows the picture of the element with its name above it.
- Layers: every part of the page is its own group, everything inside the selected layer is lit. The icon turns into an arrow under the pointer.
- Hide and show a layer with the small square on the right, red means hidden. It is a change like any other: undo, Changes and Apply work with it.
- New selection frame: name above, size below, and white handles to resize an element that is positioned freely. Pictures keep their shape, for the rest Shift does that. Such an element can also be dragged.
- A frame icon in the top bar (or H) hides everything drawn on the page. The selection and the right panel stay. The frame no longer hides by itself during a change.
- Spacing on the page is blue, with a measuring line under the pointer.
- Layers fold row by row. The right panel has more air, and the lists of what is inside a block fold.
- New Position section: X, Y, width, height, every corner radius, and nine dots for the place in the parent.
- Own colour picker with shade, hue, opacity and the colours of the site. Fill and the new Stroke can be added with a plus and hidden with a square.
- Zoom with Ctrl or Cmd and the wheel, or with a pinch, from 10% to 400%. While zoomed there is a zoom control and a ruler in page pixels on the right. A 100% button above the plus brings back the usual view, and at 100% both are gone.
- A colour that comes from the site's CSS variables is shown by its name. Above the picker there is a list of all colours that work in this place, nested like layers. The opacity of a named colour can change without losing the name.
- Number fields show the place of the value with two small triangles, above and below.
- Pointing at something on the page lights its layer like a selected one.
- No lines between the panels, the bars and the page, only blocks on black.
- Drag the edge of a side panel to make it wider, double click for the usual width. Layers pulled very narrow fold into icons.
- Pull the timeline up to open it. It opens as high as its tracks need, and the easing curve always fits.
- Easing handles go much further out and always stay in view. The curve is drawn smaller when it needs the room.
- A circle marks the layers that have changes. On a folded layer an empty circle says that the changes are inside.
- Pointing at the name Layers slides out All and Current. Current lists only the selected layer, its parents and what is inside.
- The field for a request in words is gone from Layout. Drag the element into the chat instead.
- Layers and Components are now an icon with a name, divided by a slash.
- Clearer text and even colours in the whole editor.
- The path to the selected element shows all its parents, with icons, joined by a line. Pointing at one frames it on the page, a click selects it.
- Short sounds for clicks, dragged values and finished work. The switch is in the top bar.
- Pointing at a name in Layers or Components shows a small picture of that element next to the list.

## 0.3.1 - 2026-12-24

- The last traces of the old name are gone. The demo runs on port 3001 from `.claude/launch.json`.

## 0.3.0 - 2026-12-24

- Tweak is now called Facet: Front-end AI Canvas for Editing and Tuning. The command is `/facet`, the folder `facet/`, the settings `facet.config.json`, the wrapper `withFacet`, the component `FacetLayer` and the variable `FACET_ROOT`. A site that has Tweak needs these names replaced by hand before the next `update`.
- The repository is public, and everything in it is in English.
- MIT license.

## 0.2.0 - 2026-12-24

First version that installs into any Next.js site.

- `tweak init`, `tweak update` and `tweak doctor`.
- Settings of a site moved to `tweak.config.json`. The tool itself is now the same in every site.
- GSAP is found automatically from the site's `package.json`.
- Click a line in Changes to go to its control.
- The selection frame hides while a value is being changed.
- A second click on a selected element deselects it.
- Font weight is a list of the weights the font really has.
- Undo and redo work from every field and with a Russian keyboard layout.
- Apply sends each edit once. Batches wait in a queue.
- A chat opened in a folder above the site can listen too, with `TWEAK_ROOT`.

## 0.1.0

- The first prototype: layers, typography, spacing, layout, colours, timeline, Apply through MCP.
