# DESIGN.md: the look and feel of the `discuss-with-ai` element

Written 2026-12-09, before the first line of element code. Scope: the custom element (`panel`, `button`, `row`). The API contract is `docs/design.md`; this file decides how it looks and uses space.

## Kind of UI and direction

A small embeddable control, closer to a share button than to an app. It lives inside someone else's page (a blog post, a docs page, a toolbar), so its job is to be **quiet, native and themable**, never branded loudly. Direction: "polite utility". The host's font, text colour and rhythm win; the element adds one outlined control, one popover, and one accent used sparingly.

Rules that follow:

1. **Inherit, don't impose.** `font: inherit`; the trigger and row buttons take the host's text colour (`currentColor`) and draw a hairline border mixed from it, so they sit right on any background, light or dark, without being told.
2. **One accent.** An indigo (`#4f46e5` light, `#a5b4fc` dark) used for the focus ring, the primary Send button and the "sent" tag. Nothing else is coloured, except warnings (amber text on a tinted panel row) and errors.
3. **No UI kit, no shadows stack.** One soft shadow on the panel, 1px borders, radius 8px by default.

## Theming surface

Custom properties (all optional, set on the element or an ancestor): `--dwa-font`, `--dwa-fg`, `--dwa-bg`, `--dwa-border`, `--dwa-accent`, `--dwa-radius` (the panel), `--dwa-control-radius` (buttons, fields and notices; default 8px), `--dwa-gap`. Parts: `trigger`, `panel`, `button`, `adjust`, `field`, `prompt`, `notice`.

Light and dark: `color-scheme: light dark` follows `prefers-color-scheme` for the panel surface (system `Canvas` and `CanvasText`) and the accent (`light-dark()`). A host that switches theme with its own class sets the `scheme="light|dark"` attribute (or sets `--dwa-bg` and `--dwa-fg`). The trigger and row buttons are transparent over the host, so they follow the host automatically.

## The three renderers

**Trigger (panel variant).** An outlined button: sparkle-bubble icon (the package icon, 18px, `currentColor`) then the label "Discuss with AI". Height 40px (44px on coarse pointers), horizontal padding 14px, radius from `--dwa-control-radius`. `icon-only` drops the text to an accessible name and makes it a 40px square. Pressed state: slight background mix; the focus ring is 2px accent with 2px offset.

**Panel.** Opens under the trigger (over it when there is no room below), 22rem wide, clamped inside the viewport with an 8px margin. On screens narrower than 640px it is a **bottom sheet**: full width, rounded top corners, up to 85dvh tall, scrollable, dimmed backdrop; the thumb reaches everything and nothing is hidden behind the keyboard-free top edge. Header: the title ("Discuss this page") and a close button (a line-icon X, 2px stroke like the package icon, with an accessible name, 44px hit area). Three views share one frame:

- **List.** One full-width row per button: the name on the left (text, never an icon-only control), "Adjust" as a quiet text button on the right. Pressing the name sends at once. Rows are 48px tall, separated by hairlines. Custom buttons come after the fixed ones with no extra heading; "Add a button…" is the last row, accent-coloured text. Status lines (hidden destinations, "will not be kept", store errors, Undo after Delete) are one-line notices above the list.
- **Adjust.** One column of labelled fields: send to (select), prompt (textarea with a live count), model and effort (text inputs with suggestions). Beside model and effort a small tag says what happens: `sent`, `app only`, or `not sent: choose it there yourself`. Then one line "Leaves this page: url, title", the page-text switch, the warnings, the read-only preview of exactly what will be sent, and the actions. Primary action (Send) is the only filled button; Save, Save as button, Delete and Back are outlined or text. Delete is the one red-text action and is never first.
- **Result.** A `role="status"` line with the sentence from the core and a "Copy prompt" button, always, because a blocked tab and a missing app cannot be detected. A "Close" action follows.

**Button variant.** Just the trigger, restyled as the sending button (no panel). **Row variant.** One outlined button per fixed and custom button, flex-wrapped with `--dwa-gap` (8px), the way share buttons sit; text labels ("With Claude AI"), no icons per target (we do not ship third-party logos). Result and warnings appear as one `role="status"` line under the row with "Copy prompt".

## Icons versus labels

Text labels everywhere an action is named: the trigger, every list row, every form action. The only icon is the package's own sparkle-bubble on the trigger. The close X is an inline line icon with `aria-label` and `title`. No icon-only "adjust" gear: a text label is clearer and costs little width at 22rem.

## Phone and desktop

Phone (below 640px): the sheet, 44px hit areas everywhere, 16px font in inputs (avoids iOS zoom), actions stack to full width in the Adjust view. Desktop: the popover, 36 to 40px controls, actions in one row. Both: the panel never scrolls the page, and nothing in it is wider than the viewport.

## Behaviour hooks the design depends on

Open shadow root; `popover="auto"` with an inline fallback; Esc closes; focus moves into the panel on open and back to the trigger on close; real `<a href>` for `open` deliveries; names and prompts rendered with `textContent` only.

## Review

After building, `examples/01-script-tag.html` is rendered at 390px and 1280px, closed and open, and handed to the `design-critic` agent. Findings are logged below.

First review (design-critic, 2026-12-09), all fixed: header above scrolled content (z-index, no opacity); Send in a sticky footer row; focus enters the panel, survives the link swap and returns to the trigger on Esc or Close; model and effort tags come from the target's declared honors (empty or not), the amber box is dropped when a tag already says it, and a target that honors neither gets one line "Model and effort: choose them in <Target>"; the row variant leads with the icon and the label, and the group is named; title "Adjust: <name>"; preview as a quiet quoted block; leaves keys in words; the result line (status, Copy prompt, Close) sits under the header with a divider; below 640px the rest of the page is inert while the sheet is open.
