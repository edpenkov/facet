# Changelog

## Unreleased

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
