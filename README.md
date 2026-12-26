# FACET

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
2. Open the site. It now has a bar at the top, on your computer only. Click the pencil or press Cmd+E to edit.
3. In Claude Code, in the site's folder, type `/facet` and allow the `facet` server.
4. Make changes, open the blue **changes** button in the top bar and press **Apply**. If Claude waits for you, the button turns orange, and the reason or the question is at the top of the list.

You can also work without `/facet`: click **Copy as prompt** and paste it into a chat.

| Command | What it does |
| --- | --- |
| `... init` | connects FACET to the site |
| `... update` | brings the site to the latest version, settings stay |
| `... doctor` | checks that everything is connected |

### Settings

| Field in `facet.config.json` | Meaning |
| --- | --- |
| `components` | folders with your components |
| `breakpoint` | the width in pixels where the desktop layout starts |
| `desktop`, `mobile` | screen widths in the editor, 1440 and 390 by default |
| `tokens` | the CSS file with colours and fonts, and how their names start: `color` means `--color-*` |
| `pictures` | the folder for old pictures of the history, outside the project. `~/FACET/<site>` by default |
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
| Change a text | double click it and write, Enter starts a new line. Esc or a click elsewhere ends it |
| Change padding, gap and the spacing of nested elements | drag the blue zones on the page |
| Resize or move an element that is positioned freely | drag the handles of its frame, or the element |
| Select several | Shift+click, on the page or in the layers. On the canvas they move together |
| Use the site: follow a link, open a menu | hold ` (left of 1 or of Z) and click, or press it once to stay there. The pencil and Cmd+E do the same |
| List the components, or all layers of the page | the first two buttons in the top bar |
| Go to a parent or to something inside | point at the current layer at the top of the settings, its path opens next to it |
| See the whole page between the panels | the first percentage in the top bar or the key 1. The second one or the key 2 fits the page to the window, the third one or the key 3 shows its actual size |
| See and change the zoom | Cmd and the wheel, or a pinch. While Cmd is held the control slides out on the right |
| Go to the desktop or the mobile page | Desktop and Mobile in the top bar, or the name above the page. A click on a page works too |
| See how much fits on the screen | the laptop or the phone above the page cuts it to the screen, with the scrolling inside. The browser next to it adds the bars of Chrome |
| Change the width of a page | click the width above it, then type or choose a screen |
| Show or hide the frames on the page | the frame icon in the top bar, or H |
| Change padding on two sides / on all sides | hold Alt / Shift while dragging |
| Move things freely, as in a drawing program (a trial) | Canvas in the top bar, then drag anything or use the arrow keys. After Apply Claude rebuilds the layout from it. Pull an edge or a corner to change the size. A quick drag sticks to edges and middles, a very slow one goes px by px |
| See if everything landed where you put it | the button next to the changes, after Claude has written moves from the canvas |
| Drop an element into a chat | drag its layer or the name on its frame |
| Correct a change you made | open the list with the changes button and click its line to go to its field |
| Drop all changes at once | Remove all changes at the end of the list, Cmd+Z brings them back |
| Move the selected elements | the arrow keys, 1 px a step, 10 with Shift. With Canvas on it works for any element |
| Change any number | drag its label, or click it and use Up and Down, Shift makes steps 10 times bigger |
| Change the font weight | the list next to the size shows only the weights the font has |
| Choose one of the site's colours | click the name of the colour or its swatch, the list is above the picker |
| Unfold the timeline | pull its upper edge up, or double click the bar at the bottom |
| Shape an easing | click an animation in the timeline, then drag the two handles |
| Zoom the timeline | Ctrl and the wheel over it, Fit all to go back |
| Play an animation | Space twice |
| Move the page in any direction | hold Space and drag. The key 2 puts it back |
| Undo / redo | Cmd+Z / Cmd+Shift+Z, also from the fields of the panel |
| Go back to an earlier Apply | the clock in the top bar, click a step, Go here |

### History

Every Apply that Claude Code finishes is a step in the history. Go to any step and the code becomes as it was there. Press Apply after going back and a branch begins, the old one stays. **Join to current** adds the changes of another branch: what only one of them changed is taken by itself, and where both changed the same thing you choose, with the result on the page at once.

Code written between the steps, by hand or in a chat, stays. All of this works without Claude and uses no tokens. The steps are kept in `.facet/history`, outside git, so they are only on your computer. Files such as `.env` are never kept.

With **Auto** in the screen switch, colour, font and animation change on every screen, while sizes and spacing change only on the current one.

## Work on FACET itself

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

The look of the editor has a design system of its own: `npm run dev`, then open `/ui`. The page shows every colour, size and part of the editor, and FACET itself runs on it. Change something there and press Apply like on any site: Claude Code writes it into `facet/editor/style.js`. This page is only in this repository, sites do not get it.

A component of a site appears on the `/design-system` page with a preview when `Name.examples.tsx` lies next to it. The page has groups, and so has the list of components: they come from the folders, or from `export const group = "Forms/Inputs"` in the examples. Keep them only as deep as it helps to find things.

## Not supported yet

- Motion (Framer Motion), springs and scroll-driven animations.
- Editing the keyframes themselves. You can change the start, the length and the easing.
- More than one breakpoint per site.
- Sites that do not use Next.js.

## License

[MIT](LICENSE)
