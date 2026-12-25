# Facet

**F**ront-end **A**I **C**anvas for **E**diting and **T**uning.

A visual editor that runs on top of your own Next.js site. Select an element, change its type, spacing, colours, layout or animation with the mouse, press **Apply**, and Claude Code writes the changes into your source files.

The editor works in development only and never reaches production.

## Add it to a site

You need Node 20.12 or newer, [Claude Code](https://claude.com/claude-code) and a Next.js site with the App Router. In the root folder of the site run:

```bash
npx git+https://github.com/edpenkov/facet.git init
```

This copies the editor into `facet/`, connects it to the site and creates `facet.config.json`. It is safe to run again. If it cannot make an edit by itself, it tells you what to do by hand.

Then:

1. Check `facet.config.json` and restart the dev server.
2. Open the site and click **Edit design** or press Cmd+E.
3. In Claude Code, in the site's folder, type `/facet` and allow the `facet` server.
4. Make changes and press **Apply**. If Claude has a question, it appears right in the editor.

You can also work without `/facet`: click **Copy as prompt** and paste it into a chat.

| Command | What it does |
| --- | --- |
| `... init` | connects Facet to the site |
| `... update` | brings the site to the latest version, settings stay |
| `... doctor` | checks that everything is connected |

### Settings

| Field in `facet.config.json` | Meaning |
| --- | --- |
| `components` | folders with your components |
| `breakpoint` | the width in pixels where the desktop layout starts |
| `desktop`, `mobile` | screen widths in the editor, 1440 and 390 by default |
| `tokens` | the CSS file with colours and fonts, and how their names start: `color` means `--color-*` |
| `rules` | extra rules for Claude on this site, in plain words |

Restart the dev server after changing them.

### If Claude Code is open in a folder above the site

Put a `.mcp.json` there with the full path to the site's `facet/mcp.mjs` and `"env": { "FACET_ROOT": "full path to the site" }`. Add a `.claude/commands/facet.md` that tells Claude to read the same file inside the site.

## Controls

| Action | How |
| --- | --- |
| Select an element | click |
| Deselect it | click it again |
| Select its parent | Esc |
| Change padding, gap and the spacing of nested elements | drag the blue zones on the page |
| Resize or move an element that is positioned freely | drag the handles of its frame, or the element |
| Hide the frames on the page | the frame icon in the top bar, or H |
| Change padding on two sides / on all sides | hold Alt / Shift while dragging |
| Drop an element into a chat | drag its layer or the name on its frame |
| Correct a change you made | click its line in **Changes** to go to its field |
| Change any number | drag its label or use the arrow keys, Shift makes steps 10 times bigger |
| Change the font weight | the list next to the size shows only the weights the font has |
| Choose one of the site's colours | click the name of the colour or its swatch, the list is above the picker |
| Unfold the timeline | double click the bar at the bottom |
| Play an animation | Space while the timeline is open |
| Undo / redo | Cmd+Z / Cmd+Shift+Z, also from the fields of the panel |

With **Auto** in the screen switch, colour, font and animation change on every screen, while sizes and spacing change only on the current one.

## Work on Facet itself

```bash
git clone https://github.com/edpenkov/facet.git
cd facet
npm install
npm run dev
```

This opens the demo site. On a Mac you can also double-click `start.command`.

Make fixes here, not in the copy inside a site, then run `update` in the site. It does not overwrite files that were edited in the site: it stops and lists them.

- [How it works and where to add things](docs/ARCHITECTURE.md)
- [Changelog](CHANGELOG.md)
- [Rules for Claude Code](CLAUDE.md)

`npm run check` runs the tests, the type check and the build. GitHub does the same after every push.

A component appears on the `/design-system` page with a preview when `Name.examples.tsx` lies next to it.

## Not supported yet

- Motion (Framer Motion), springs and scroll-driven animations.
- Editing the keyframes themselves. You can change the start, the length and the easing.
- More than one breakpoint per site.
- Sites that do not use Next.js.

## License

[MIT](LICENSE)
