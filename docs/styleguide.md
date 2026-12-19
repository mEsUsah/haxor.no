# haxor.no styleguide

The design tokens and rules behind the site's look. Everything here is defined in
`resources/css/site.css` (Tailwind CSS v4, `@theme` blocks): when you change a
token there, change it here too.

- [Colours](#colours)
- [Dark mode](#dark-mode)
- [Typography](#typography)
- [Layout](#layout)
- [Fixed colours (exceptions)](#fixed-colours-exceptions)
- [Checking a change](#checking-a-change)
- [Known limitations](#known-limitations)

## Colours

Colours are named by **role**, not by look. Each one is a Tailwind colour, so it
works with every colour utility: `bg-surface`, `text-ink`, `border-cta`,
`hover:bg-surface`, `bg-ink/50`… In CSS and scoped Vue styles use the variable:
`var(--color-surface)`.

Never write a raw colour (`bg-[#ccc]`, `text-black`, `#fff` in CSS) for
something that belongs to the page. A raw colour does not change in dark mode.

### Surfaces (back to front)

| Token | Light | Dark | Use for |
|---|---|---|---|
| `page` | `#e7e7e7` | `#161818` | The page background (`<body>`). Also lines that must "cut" into the page, such as the line under article banners. |
| `surface` | `#cccccc` | `#2b2e2d` | Cards and panels: info boxes, courses, books, certificates, tasks, entry links, TryHackMe/HackerRank, portfolio panels. Also table row hover. |
| `field` | `#ffffff` | `#1f2221` | Things that sit on a surface and take input or stand out: inputs, outlined buttons, the AI answer box, the switch rail, the CTF difficulty pill. |
| `chip` | `#ffffff` | `#d9d9d9` | Round icon badges (the circles with info/question/book/diploma/subject icons). They stay light in dark mode because the icons are black SVGs. |
| `track` | `rgb(238 231 221)` | `#3a3a3a` | The empty part of progress bars (lesson modules). |
| `bar` | `#000` | `#000` | The header, footer and black title bars (file content, AI answer, mobile filter button). Also the frame of terminal boxes. |
| `code` | `#2d2d2d` | `#2d2d2d` | Code blocks in CMS text, the active chapter in the sidebar, the targeted scoreboard row. |
| `code-alt` | `#3c3f50` | `#3c3f50` | Answer boxes in the portfolio quizzes (service2port, prefix2netmask). |

### Text and lines

| Token | Light | Dark | Use for |
|---|---|---|---|
| `ink` | `#000` | `#e8e8e8` | Main text (set on `<body>`, so most text inherits it), outlines (progress rails, search box, filter icons), switch handles, slider dots. |
| `content` | `#303030` | `#cfcfcf` | Longer body text: the AI answer, quiz labels. |
| `muted` | `#6b7280` | `#9ca3af` | Secondary text: hints, notes, close buttons, reference lists in the quizzes. |
| `heading` | `#34495e` | `#9fb3c8` | The thin page titles on the course and book overviews. |
| `quote` | `#607d8b` | `#90a4ae` | The large quote marks around quotes. |
| `on-image` | `#e7e7e7` | `#e7e7e7` | Big titles on article banners and portfolio headers, and in dark mode the frame around them. See [Article banners and portfolio headers](#article-banners-and-portfolio-headers). |
| `line` | `#d1d5db` | `#4a4e4c` | Borders of pill buttons and answer cards in the quizzes. |
| `subtle` | `#f3f4f6` | `#26292a` | Dividers and soft status backgrounds in the quizzes. |

`text-white` is fine on a background that is a fixed colour in both modes:
`bar`, `cta`, `haxor-red`, `pill`, `score`, `code`, status colours and article tiles.

### Actions

| Token | Light | Dark | Use for |
|---|---|---|---|
| `cta` | `#ea5252` | `#ea5252` | The red "open / read more" labels and their round plus buttons, profile links, your own row on the scoreboard. |
| `haxor-red` | `#ea5252` | `#ea5252` | The admin bar at the top of the header for users signed in to Craft (`partials/adminBar.twig`). Always with white text. |
| `pill` | `#989898` | `#5c605e` | Link "pills" in CMS text, the links to the course and book overviews. Always with white text. |
| `score` | `rgb(73 73 167)` | `rgb(73 73 167)` | Score and streak badges in the portfolio quizzes. |

### Menu

The slide-in menu uses the colours of the menu on sites.haxor.no, so both sites
look alike: its daisyUI themes, corporate in light mode and business in dark
mode. The values are the themes' own `oklch()` colours.

| Token | Light | Dark | Use for |
|---|---|---|---|
| `menu` | white (`base-100`) | `oklch(24% 0 0)` (`base-100`) | The menu panel, the search box. |
| `menu-line` | `oklch(86% 0 0)` (`base-300`) | `oklch(21% 0 0)` (`base-300`) | The menu's left edge. |
| `menu-ink` | dark navy (`base-content`) | `oklch(85% 0 0)` (`base-content`) | Menu text and icons, the switch outline. `menu-ink/10` is the hover background, `/20` the search box border, `/50` its placeholder, `/60` section titles. |
| `menu-active` | black (`neutral`) | dark slate (`neutral`) | The current page and the current chapter. |
| `menu-active-ink` | white (`neutral-content`) | light grey (`neutral-content`) | Text on `menu-active`. |

The search button stays `success` green with white text in both modes.

### Status

The same in both modes. Use them for borders, fills and coloured text.

| Token | Value | Use for |
|---|---|---|
| `success` | `#4caf50` | Correct answers, finished tasks, progress, submit buttons, the "updated" dot. CTF "easy". |
| `warning` | `#ff9800` | CTF "medium". |
| `danger` | `#e74c3c` | Errors, wrong answers, the 404 code. CTF "hard". |
| `insane` | `#a91ce1` | CTF "insane". |
| `accent` | `#03a9f4` | CTF "very easy", the "victim" terminal. |
| `accent-light` | `rgb(3 168 244 / 0.4)` | Focus rings. |

### Content colours

Set by data attributes in `site.css`, because they come from content:

- `data-subject="<slug>"` sets `--subject-color` (the article tile colour) and
  the subject icon. The default tile colour is `bar`.
- `data-difficulty="<level>"` sets `--difficulty-color` from the status colours.
  The default is `ink`.

### Adding a colour

1. Look for an existing role first. Two greys that look almost alike are one
   role.
2. Add it to the `@theme static` colour block in `site.css` with a comment that
   says what it is for. If it should change in dark mode, write it as
   `light-dark(<light>, <dark>)`.
3. Add it to the tables above.

## Dark mode

The site follows the visitor's device setting. The "Dark mode" switch at the
bottom of the menu overrides it. It is the frontpage's AI-search switch in the
menu's colours: grey when off, green when on.

How it works:

1. `:root` has `color-scheme: light dark`. Each colour that differs is written
   `light-dark(<light>, <dark>)`, and the browser picks the value that matches
   the colour scheme. Form controls and scrollbars follow too.
2. The switch (`[data-theme-toggle]` in `templates/partials/header.twig`)
   is handled by `resources/js/components/theme.ts`. It sets
   `<html data-theme="light|dark">`, which forces the colour scheme, and stores
   the choice in `localStorage` under `theme`. Every choice is kept, also one
   that matches the device, so the site stays in it when the device switches
   later. Only a visitor who never pressed the switch follows the device.
3. A one-line inline script at the top of `templates/layout/default.twig` puts
   the stored choice back on `<html>` before the page is drawn, so there is no
   flash of the wrong theme.
4. Without JavaScript the device setting still applies, because it is pure CSS.

### The `dark:` variant

`dark:` is set up to match both the device setting and the button
(`@custom-variant dark` in `site.css`). Use it only for what a colour token
cannot do, such as the state of the "Dark mode" switch (`dark:translate-x-4`,
`dark:bg-success`: it shows the theme even before scripts run) or `dark:invert`
on a black image. For colours, use a token.

### Colours in JavaScript

Scripts that paint their own colours (such as Chart.js) cannot read
`light-dark()` values directly. Use the helpers in `theme.ts`:

```js
import { themeColor, currentTheme } from './theme';

themeColor('ink');   // "rgb(232, 232, 232)" in dark mode, as the browser draws it
currentTheme();      // "light" or "dark"

// Repaint when the theme changes:
document.addEventListener('themechange', (event) => {
    event.detail.theme; // "light" or "dark"
});
```

`resources/js/components/chart.ts` is the example: it paints chart lines,
titles, axes and legends with `ink` and redraws on `themechange`.

## Typography

| Token | Font | Use for |
|---|---|---|
| `font-sans` | Open Sans, Segoe UI, Tahoma | Body text (default on `<body>`). |
| `font-display` | Oswald | Headlines, article teasers, labels. |
| `font-raleway` | Raleway | Article tile titles, thin page titles. |
| `font-regensburg` | Regensburg (`resources/font/regensburg.ttf`) | Decorative use only. |

Code uses the monospace stack from the Prism theme (Consolas, Monaco…).

## Layout

| Token | Value | Notes |
|---|---|---|
| `sm` breakpoint | 450px | Phones. Most rules use `max-sm:`. |
| `md` breakpoint | 800px | Tablets and smaller. Most rules use `max-md:`. |
| `lg` breakpoint | 1000px | |
| `max-w-content` | 1000px | Main content width. |
| `max-w-sidebar` | 200px | Article sidebar. |

Tailwind's preflight reset is not loaded: the design builds on the browser's
default margins and list styles.

### Article banners and portfolio headers

Portfolio headers (`sections/portfolio/aboveContent.twig`) copy article banners
(`components/articleBanner.twig`) exactly, with a `surface` panel in place of
the photo. Change both together.

- **Shape:** square corners. On phones (`max-md:`) both run edge to edge,
  directly under the header bar (71px from the top), with no margin.
- **Title:** `font-display`, uppercase, `on-image`, 110px on 100px line height
  (50px on 46px on phones), 30px from the left edge (5px on phones).
- **The line under the title:** a strip that cuts into the bottom edge: in
  light mode in the page colour (5px, 4px on phones), in dark mode the bottom
  of the frame. The title sinks 3px into it and is drawn below it, so letters
  and line read as one solid shape with no seam.
- **Clipping:** the title is clipped 1px inside the line
  (`[clip-path:inset(-20px_-20px_1px_-20px)]`), so its shadow and letter tails
  (the Q) never show below it, also with pixel rounding.
- **Dark mode frame:** 3px in `on-image` around the photo or panel. On phones
  only its bottom line.
- **Shadow:** `text-shadow-[0_0_3px_#000]`. Portfolio headers use a softer
  shadow in light mode (`rgb(0 0 0 / 0.4)`), since their title sits on a light
  grey panel instead of a photo.

## Fixed colours (exceptions)

These stay the same in both modes on purpose, and are written as raw values:

- **The header bar** is black in both modes (`bar`), with white icons.
- **Overlays and shadows:** `bg-black/50` behind modals and the menu, black text
  shadows on text over photos, `rgba(0,0,0,0.15)` box shadows.
- **Brand colours:** the TryHackMe gold circles (`#f9d641 → #f8bc36`) and avatar
  background (`#212c42`), and the purple gradient (`#667eea → #764ba2`) in the
  Q-code and phonetic alphabet quizzes.
- **Self-contained status boxes** in the quizzes: pale green, red and yellow
  backgrounds with their own dark text (`#d1fae5`/`#065f46`,
  `#fee2e2`/`#991b1b`, `#fef3c7`/`#92400e`). They read well on both themes.
- **Image slider arrows:** black circles over photos.
- **Flags and subject icons** (SVG data in `site.css`).
- **Prism code highlighting** (`resources/css/prism.css`) is a dark theme
  already.
- **`theme-color`** in `partials/favicon.twig` has one value per device setting.

## Checking a change

Take screenshots of the key pages before and after a change, in both modes, and
compare them:

```bash
ddev npm run dev                                                   # in another terminal
ddev exec node tests/visual/capture.ts before                     # light mode
ddev exec COLOR_SCHEME=dark node tests/visual/capture.ts before-dark
# ...make the change...
ddev exec node tests/visual/capture.ts after
ddev exec node tests/visual/compare.ts before after               # lists pages that changed
```

The Q-code quiz picks a random question, so it always shows some difference.

If Playwright cannot start Chromium after the container was rebuilt, run
`ddev exec npx playwright install --only-shell chromium` and
`ddev exec 'sudo npx playwright install-deps chromium'`.

## Known limitations

- Images from the CMS are not changed. Logos with dark lettering (such as the
  TryHackMe logo on course cards) are hard to read on dark cards. Upload a
  version with a light or transparent-friendly look if needed.
- Colours written inline in CMS rich text are not changed.
- `light-dark()` needs a browser from 2024 or later (Chrome 123, Firefox 120,
  Safari 17.5). Older browsers show the colours as unset.
- The mobile browser bar colour (`theme-color`) follows the device setting, not
  the "Dark mode" switch.
