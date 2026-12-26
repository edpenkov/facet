# Changelog

## Unreleased

- New look: dark, one monospace face, white for what is active. The light look is gone.
- The timeline is always there as a thin bar at the bottom, where you can play and drag through the motion. A double click unfolds it into tracks and easing. While a motion plays, a live picture of the chosen track is shown above the bar, wherever the page is scrolled.
- Playing a hover also covers the parents, so an arrow that moves when its link is hovered now plays.
- A small map of the page in the corner of the stage. Drag it to scroll.
- A white dot marks a changed value, a click on the dot takes the change back.
- Layers have an icon for the kind of element and a blue mark for motion. Sections on the right fold.
- Layers: every part of the page is its own group, everything inside the selected layer is lit. The icon turns into an arrow under the pointer.
- Hide and show a layer with the small square on the right, red means hidden. It is a change like any other: undo, Changes and Apply work with it.
- New selection frame: name above, size below, and white handles to resize an element that is positioned freely. Pictures keep their shape, for the rest Shift does that. Such an element can also be dragged.
- A frame icon in the top bar (or H) hides everything drawn on the page. The selection and the right panel stay. The frame no longer hides by itself during a change.
- Spacing on the page is blue, with a measuring line under the pointer.
- Layers fold row by row. The right panel has more air, and the lists of what is inside a block fold.
- New Position section: X, Y, width, height, every corner radius, and nine dots for the place in the parent.
- Own colour picker with shade, hue, opacity and the colours of the site. Fill and the new Stroke can be added with a plus and hidden with a square.
- Zoom with Ctrl or Cmd and the wheel, or with a pinch, from 10% to 400%. While zoomed there are page pixels along the edges, and a zoom control slides out while Cmd or Ctrl is held. The second percentage in the top bar, the key 2 or Fit above the plus bring back the usual view, where both are gone. Every percentage is the real size of the page on the screen.
- A colour that comes from the site's CSS variables is shown by its name. Above the picker there is a list of all colours that work in this place, nested like layers. The opacity of a named colour can change without losing the name.
- The page always has the whole width, and the panels hang over it as cards while something is selected. Three percentages next to the pencil, also on the keys 1, 2 and 3, take you to the page between the panels, to the page fitted to the window, and to its actual size, where the selected element comes into the middle. It is the same zoom as with the wheel. While zoomed, the page stays where you move it.
- The top bar has one blue button with the number of changes. It turns orange and gets a warning sign when Claude Code is not listening or has a question, and the message about it is at the top of the list. It opens the list at the right edge, with Apply and Copy prompt above it, and the settings move left to stay in view.
- The first card shows the current layer, and below it which screens the changes are for. Point at the layer to see its parents and what is inside, and to go there. The tag, component and file of an element stand above its picture there.
- Edit and Use site are one pencil button, lit while you edit. Holding ` turns it around for a moment, for example to follow a link, and a short press switches it. While you use the site the panels and the timeline slide out of view, and then everything is back as it was, with the same selection.
- Components and Layers are two buttons in the top bar. Components open at the left edge and the layers move right.
- The Edit design button and Close are gone. The top bar is always there during development, and the pencil or Cmd+E shows and hides everything else. A window narrower than 640 px, such as a phone, shows only the site.
- Changes stay when you go to another page of the site, and the address bar follows, so a reload opens the same page.
- The top bar is in groups: components and layers, then the pencil and the frames, then the zoom. Undo and redo are next to the number of changes, and the sound switch is the first button of the timeline.
- The frame icon is lit while the frames are shown, and off together with the pencil.
- Desktop and mobile are on screen together, side by side, and both are live: a change shows on both at once. Desktop and Mobile in the top bar move from one to the other, the selected element stays selected, and a link followed on one page opens on both.
- With Both under Apply changes to, the element is selected on both pages. With Desktop or Mobile only on that page, which also becomes the current one. With Auto the other page shows a faint frame.
- The list of weights is written in the font itself, each line in its own weight. Pointing at one shows it on the page.
- Pointing at a spacing field lights that space on the page, together with the sides that change with it. Pointing at a margin, a padding or a gap on the page lights its field. The margins of the selected element can now be dragged on the page too.
- Fixed: a change for both screens did nothing on a screen that already had its own change of the same property. Now it takes its place.
- Two buttons next to the size above each page. The laptop or the phone cuts the page to the height of its screen, with the scrolling inside it. The browser puts it inside Chrome: tabs and the address above, on the phone also the buttons below, so that you see what is really left for the page. `vh` follows.
- Double click a text to write in it on the page, also over several lines. It is a change like any other: undo, Changes and Apply work with it. Copies with different words are changed one by one.
- While zoomed, ticks and loose numbers in page pixels run along the top and the left edge, without a background. The wheel over these rulers moves the canvas, and over a page it still scrolls the page. The empty canvas has a few crosses instead of dots, and the zoom control has no card around it.
- The size of the screen stands above each page. A click on the width changes it: type a number or choose a screen. The height belongs to the screen, and a blue line on the page shows where it ends. Parts that are 100vh tall use this height.
- Hold Space and drag to move the page in any direction, at any zoom. The key 2 puts it back. Pressing Space twice plays the motion, once no longer does.
- Number fields show the place of the value with a small triangle below and a faint wedge that rises towards the largest value.
- Pointing at something on the page lights its layer like a selected one.
- Pointing at the current layer also shows its neighbours: the whole folder it is in, with the layer itself lit. A folder with more than ten layers ends with an arrow that shows the rest.
- The look of the editor has a design system at `/ui` in this repository. It is taken from the running editor, and FACET edits it like a site. For this `style.js` has named values at the top and one rule on a line.
- The design system also has the sounds: each one is drawn and plays on a click.
- `start` takes `screen` for a site that has only a desktop or only a mobile page.
- The arrows that fold a section on the right and the lists inside it show together while the pointer is on that section. A folded one keeps its arrow.
- A trial: Canvas in the top bar. While it is on, any element can be dragged anywhere and nothing around it moves. Apply sends where things ended up and what is around them, and Claude Code rebuilds the layout from that. The rules are in `.claude/commands/facet.md`.
- On the canvas edges and middles stick to what is around, with a line that shows it. It sticks while the drag is quick, and a very slow drag goes px by px. Edges and corners can be pulled: a group lays out what is in it, a text gets longer or shorter lines, and nothing around moves. The spacing of the selected element stays in view there, and a dragged one shows how far it is from what is around, with a light frame around what each line leads to.
- After Apply from the canvas a button next to the changes says how many elements are not where they were put. It shows on both pages where each one was put, where it is now and by how many px it is off, and also what else moved.
- Shift+click selects several elements, on the page or in the layers. On the canvas they are dragged together, also with the arrow keys, as one step for undo. The panel lists what is selected.
- What is moved on the canvas with Both chosen is sent with `applyTo: "both"`: Claude makes the same change on the other screen too, in the way that suits its width.
- New rule for the agent: after a change it says in the chat what else was touched, such as an animation that now plays out of order. Brief and without trifles: small changes get no extra checks, many or structural ones get one double check.
- The name is written FACET everywhere, because it is an acronym.
- Gaps can be seen and dragged also where `order` or a reversed direction puts elements in another order than in the code.
- The arrow keys move what is selected also when it was chosen in Layers or a button was pressed before.
- History: the clock in the top bar. Every Apply is a step with what was changed in it. Go to any step, and a new Apply from there starts a branch. "Join to current" adds the changes of another branch, and asks only where both changed the same thing. Code written by hand between the steps stays. It works without Claude and uses no tokens. Restart Claude Code once after the update, so that steps are saved.
- The list of components has groups that fold like layers, as deep as the design system has them. On `/design-system` they come from the folders of the components, or from `export const group = "Forms/Inputs"` in `Name.examples.tsx`. A page of your own names its sections with `data-twg`. Ordinary pages use the same groups. A group with one thing in it is left out.
- Remove all changes at the end of the list of changes. Undo brings them back.
- No lines between the panels, the bars and the page, only blocks on black.
- Drag the edge of a side panel to make it wider, double click for the usual width.
- Pull the timeline up to open it. It opens as high as its tracks need, and the easing curve always fits.
- The timeline shows every layer that moves inside the selected one, with its animations below it. Dragging the line of a layer moves everything inside.
- An animation opens on its own row, and its easing is shaped there, along real time. The panel at the side is gone. Ctrl and the wheel zoom.
- Easing handles go much further out and always stay in view. The curve is drawn smaller when it needs the room.
- A circle marks the layers that have changes. On a folded layer an empty circle says that the changes are inside.
- The field for a request in words is gone from Layout. Drag the element into the chat instead.
- Clearer text and even colours in the whole editor.
- Short sounds for clicks, dragged values and finished work. The switch is next to the play button.
- Pointing at a name in Layers or Components shows a small picture of that element next to the list.

## 0.3.1 - 2026-12-24

- The last traces of the old name are gone. The demo runs on port 3001 from `.claude/launch.json`.

## 0.3.0 - 2026-12-24

- Tweak is now called FACET: Front-end AI Canvas for Editing and Tuning. The command is `/facet`, the folder `facet/`, the settings `facet.config.json`, the wrapper `withFacet`, the component `FacetLayer` and the variable `FACET_ROOT`. A site that has Tweak needs these names replaced by hand before the next `update`.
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
