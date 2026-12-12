# Mobile plan: the 2D map and the 3D view on a phone

Status (2026-12-12): plan only, nothing built. The design doc rules mobile out ("Chrome on desktop
only"); this plan lifts that for the map itself. In scope are the 2D editor, the street map view,
the 3D view (orbit, fly) and Walk around. Out of scope on mobile are the Building, Vehicle and
Person designers, the Style Library editor and Export: on a phone their buttons are hidden, and
their maps still open and draw correctly.

## How the app is built today (what has to change)

- **Layout** (`css/app.css`): a desktop grid. 46 px top bar, map, 290 px inspector on the right,
  status bar. The top bar holds about 15 buttons, which won't fit on a phone. The tool bar is a
  floating dock of 46 px buttons, with a tab strip and an options bar (`#subbar`) above it.
- **2D input** (`js/view.js`): a mouse model. Left button goes to the tool (`onDown` / `onMove` /
  `onUp`). Right or middle drag, or Space plus drag, pans. The wheel zooms. A right click cancels,
  a double click finishes. There is no pinch.
- **Tools** (`js/tools.js` and each kind's file): several assume a **hover**. The road and
  footpath ghosts follow the pointer before the first click, and Select highlights what's under
  the pointer. They finish with a double click or Enter, cancel with Esc or a right click, and
  use Shift / Alt / Ctrl and letter keys (`[` `]` road type, `1` `2` straight / curve). About 15
  files take a double click, Enter or Esc.
- **3D** (`js/view3d.js` `bindInput`): left drag orbits, Shift-drag or middle-drag pans, right
  drag looks, the wheel zooms, WASD / Q / E move, F toggles fly. A tap with no movement picks.
- **Walk** (`js/walk.js`): pointer lock plus WASD, Space and V. Phones have no pointer lock.
- **Files** (`js/store.js`): with no `showSaveFilePicker` (iOS, Firefox, and many Android
  browsers) Save already falls back to a download. The IndexedDB draft keeps working.
- **Weight**: `person-kit.js` is 8.1 MB and loads at startup with everything else; people in the
  3D view and Walk need it, but the 2D map doesn't. Renderers already cap the pixel ratio at 2.

## Deciding it's a phone

`#app.touch` when `matchMedia('(pointer: coarse)')` matches. That gives touch input, bigger
targets and no hover. `#app.narrow` when the window is under 760 px wide. That gives the phone
layout below. They are separate: a tablet in landscape gets touch input with the desktop layout,
and a phone in landscape gets touch input with a short top bar. No user-agent sniffing. Both are
re-checked on resize and on rotation.

Page setup for touch:
- `viewport-fit=cover` and the safe-area insets, so nothing sits under the notch or the home bar.
- `height: 100dvh`, so the browser's own bars don't hide the dock.
- `overscroll-behavior: none`: no pull-to-refresh while panning.
- Inputs at 16 px, so iOS doesn't zoom the page when one is focused.
- Page zoom is blocked on the canvases only (`touch-action: none` is already set).

## Phone layout (portrait)

```
┌───────────────────────────────┐
│ ☰  North Shore    [2D|3D]  ⟲ ⟳│  top bar: menu, name, view toggle, undo/redo
├───────────────────────────────┤
│                         [◉]   │  ◉ layers (opens a sheet)
│                               │
│            map / 3D           │
│                               │
│     ┌───────────────────┐     │
│     │ Done  ↶ point  ✕  │     │  action bar: only while drawing
│     └───────────────────┘     │
│ ‹ Local  Avenue  Highway  … › │  options row (subbar), scrolls sideways
│ ‹ Sel  Road  Zone  Bldg  …  › │  tool bar, scrolls sideways, 48 px targets
├───────────────────────────────┤
│ ▬  Avenue · 2 lanes · 140 m   │  inspector sheet, peeking
└───────────────────────────────┘
```

- **Top bar**: ☰ menu, map name (tap to rename), **2D | 3D** (Split is left out: no room on a
  phone), Undo and Redo. The save status shows as a dot on ☰.
- **☰ menu** (a sheet): New, Open, Save, Share copy, Map view on / off, light / dark map theme,
  Keyboard help (hidden on touch), and "Desktop features" as one line explaining that the designers
  and export are on the desktop.
- **Inspector → bottom sheet** with three heights:
  - Peek: the title line and its main buttons.
  - Half: the fields.
  - Full: everything.
  Drag the handle or tap the title to change it. It opens to Peek when something is selected,
  and closes when nothing is. Its contents are the same `inspector()` output the desktop uses,
  so no tool needs a second inspector. Fields get the touch sizes.
- **Tool bar**: one row that scrolls sideways, keeping the desktop's tabs. A tab's tools and the
  tool's options (`#subbar`) become a second row that scrolls sideways above it. Labels stay;
  targets are 48 px.
- **Status bar**: hidden. Its hint becomes a small pill above the options row, which fades after
  a few seconds and comes back when the tool or its stage changes. Hints get touch wording
  ("Tap to start a road"). Tools that build hint text from keys get a touch variant through one
  helper (`UI.hint(desktop, touch)`).
- **Layers**: a round button on the map that opens the same list as a sheet.
- **Modals** (`UI.modal`): full-screen on narrow windows, with the buttons kept in view at the
  bottom.
- **Landscape phone**: the top bar shrinks to icons. The inspector becomes a 300 px sheet on the
  right instead of the bottom; the tool bar stays at the bottom.

## 2D touch input

One rule everywhere: **two fingers always move the map** (pinch to zoom around the midpoint, drag
to pan), whatever the tool. **One finger belongs to the tool.** When a second finger lands, the
tool's half-finished action is cancelled, the same as a right click does now (`onCancel`), so a
pinch never leaves a stray road point.

How the mouse ideas map to touch:

| Desktop | Touch |
|---|---|
| Hover ghost before clicking | The ghost follows the finger while it's down. The point is placed when the finger lifts, so you can slide to aim and see snapping first. `view.js` sends one `onMove` before `onDown`, so tools see the spot as if hovered. |
| Click | Tap (lift within 10 px). |
| Double click / Enter to finish | **Done** on the action bar (calls the tool's `onDbl`, or a new `finish()`). |
| Esc / right click to cancel | **✕** on the action bar (`onCancel`). |
| Backspace to drop the last point | **↶ point** (where the tool supports it). |
| Shift / Alt / Ctrl modifiers | Chips in the options row ("Ignore snapping", "Add to selection"), only for tools that use them. |
| Letter shortcuts (`[` `]`, `1` `2`) | Already chips in most options rows. The audit adds any that are missing. |
| Wheel | Pinch. |
| Snap radius in screen px | Twice as big on touch, so a fingertip can hit a node. |

**Select on touch:**
- A tap selects.
- A one-finger drag on a selected thing moves it.
- A one-finger drag on empty map pans: there's no hover, so panning has to be easy.
- Box select becomes a "Box" chip in the options row.
- A long press (500 ms) shows a small menu for what's under the finger: Select, Delete,
  Properties.

The action bar only shows while a tool has something in progress (a `T.busy()` the tools
report). Otherwise it's out of the way.

## 3D on touch

**Orbit:**
- One finger turns the camera around the target point.
- Two fingers pinch to zoom, drag to pan across the ground, and twist to turn.
- A tap picks, as a click does now.

**Fly:**
- A virtual thumb-stick bottom-left flies forward, back and sideways. It is drawn only while
  touched, where the thumb lands.
- Up / Down buttons replace Q / E.
- A one-finger drag anywhere else looks around.
- A two-finger pinch moves forward or back.

**Walk around:**
- **Placing**: tap the ground to land. Dragging looks around, as now.
- **Walking**:
  - Left thumb-stick to walk; pushing it to the edge runs.
  - Right half: drag to look. This replaces pointer lock, so there is no "Click the view" step on
    touch.
  - Buttons for **Jump** and **1st / 3rd**. Pinch changes the third-person distance.
  - The HUD loses the keyboard help line on touch. "Hold right button to face the camera" becomes
    a small "Face camera" toggle.

The 3D bar (Orbit, Fly, Go to 2D view, Walk around) stays. It moves into a row that scrolls
sideways at the top of the 3D view, with touch sizes.

## Speed and memory on phones

- Pixel ratio capped at 1.5 on touch devices. Shadows start off on touch, and a 3D toggle turns
  them on.
- `person-kit.js` loads on demand the first time the 3D view needs a person, or Walk starts,
  instead of at startup. This helps desktop start-up too. (This was already listed as needed
  in CLOTHING_PLAN.md.)
- The designers' scripts stay, but they're never opened. They're small next to the kit.
- A test pass on a mid-range phone with a dense district, recording frame rate and memory. If
  the 3D view is too heavy, the first lever is the view distance (`view3d.js` chunk range) on
  touch.

## Files on a phone

Open uses the file input that's already there for browsers without file access. Save:
- Where the share sheet can take files (`navigator.canShare({ files })`, as on iOS and Android),
  Save offers "Save to Files / share".
- Otherwise it downloads the `.mappy`, as now.

The IndexedDB draft still autosaves every change, so closing the tab loses nothing. The ☰ menu
says when the map has changed since the last file save.

## Getting it onto the phone

`serve.mjs` listens on 127.0.0.1 only, so a phone can't reach it. Options:
- **(a) GitHub Pages** from `main` (needs HTTPS for the share sheet, IndexedDB persistence and
  wake lock; Pages gives that).
- **(b)** a `--lan` switch on `serve.mjs`. This is plain HTTP, so some features are limited, but
  it's good for quick testing on the home Wi-Fi.

## Steps

**M1: the shell and looking around** (most of the value).
- `touch` and `narrow` classes, viewport and safe areas.
- Phone top bar and ☰ menu; desktop-only buttons hidden.
- Inspector bottom sheet, tool bar and options rows that scroll sideways, hint pill, layers
  sheet, full-screen modals.
- 2D pinch and two-finger pan; one-finger pan on empty map in Select; tap select; drag to move.
- 3D orbit touch (one-finger turn, pinch, two-finger pan / twist, tap pick); 2D | 3D toggle.
- Map view works by touch (it's pan / zoom / tap already).
- Phone defaults for pixel ratio and shadows. Save via share sheet or download.
- Tests: Playwright with phone emulation (`hasTouch`, `isMobile`, 390×844). Pinch and pan are
  driven through CDP touch events. A screenshot of each layout, plus the existing desktop tests
  rerun to show desktop is unchanged.

**M2: Walk and Fly by touch.**
- Thumb-stick, look-drag, Jump, 1st / 3rd and the up / down buttons.
- `person-kit.js` on demand.
- Frame-rate check on a real phone.

**M3: editing tools by touch.**
- The action bar (Done / ↶ point / ✕) and `T.busy()`.
- The finger-down ghost.
- The audit: every tool listed with what it needs from hover, double click, Enter, Esc,
  modifiers and keys. Then each one is fixed and given a touch hint.
- Order: Road, Footpath, Zoning, Place building, Trees, Bulldoze and Measure first, because they
  draw a map. Then Fences, Markings, POI, Sports, Station, lot editing, terrain brushes,
  Reference cards and Snapshot.
- Long-press menu.

**M4: tablet polish.**
- Landscape tablets keep the desktop layout with touch input, and Split comes back.
- Apple Pencil / stylus is treated as a precise pointer (hover works with a pencil on iPad).

## Open questions

1. **Edit or look?** Is the phone for looking at maps (M1 + M2, then stop), or for building them
   too (M3)? M3 is the biggest and slowest step.
2. **Hosting**: GitHub Pages from `main`, or a LAN switch on `serve.mjs`, or both?
3. **Tablets**: does an iPad / Android tablet matter, or phones only?
