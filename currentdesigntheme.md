---
version: "1.0.0"
name: "Signal Paper"
design_system_name: "Signal Paper"
description: "A precision-engineered design language with WCAG 2.1 AA contrast compliance, standardized tokens, responsive UI primitives, and full behavioral specifications."
mode: "light"
author: "Benjamin Sanchez Zebadua"
updated_at: "2026-12-04"

colors:
  primary: "#2446C8"
  primary-focus: "#2446C8"
  primary-bg: "#F6F7F5"
  secondary-bg: "#ECEFF2"
  surface: "#FBFCFB"
  surface-card: "#FBFCFB"
  body: "#111318"
  body-muted: "#646A78"
  ink: "#111318"
  text-primary: "#111318"
  text-secondary: "#525866"
  text-muted: "#646A78"
  accent: "#2446C8"
  slate-steel: "#BCC2CC"
  border-subtle: "rgba(17, 19, 24, 0.13)"
  border-accent: "rgba(36, 70, 200, 0.35)"
  on-primary: "#ffffff"
  on-dark: "#ffffff"

typography:
  display-lg:
    fontFamily: "Bricolage Grotesque, ui-sans-serif, system-ui, sans-serif"
    fontSize: "40px"
    fontWeight: "700"
    lineHeight: "1.15"
  display-md:
    fontFamily: "Bricolage Grotesque, ui-sans-serif, system-ui, sans-serif"
    fontSize: "32px"
    fontWeight: "700"
  title-lg:
    fontFamily: "Bricolage Grotesque, ui-sans-serif, system-ui, sans-serif"
    fontSize: "20px"
    fontWeight: "600"
  body:
    fontFamily: "Public Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: "400"
    lineHeight: "1.55"
  caption:
    fontFamily: "Public Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: "400"
  mono:
    fontFamily: "JetBrains Mono, ui-monospace, SFMono-Regular, monospace"
    fontSize: "14px"
    fontWeight: "400"

rounded:
  none: "0px"
  xs: "2px"
  sm: "4px"
  md: "8px"
  lg: "12px"
  full: "9999px"

spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "32px"
  xxl: "48px"

components:
  button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.on-primary}"
    typography: "{typography.body}"
    rounded: "{rounded.sm}"
    padding: "10px 20px"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text-primary}"
    borderColor: "{colors.border-subtle}"
    rounded: "{rounded.sm}"
    padding: "10px 20px"
  button-accent-pill:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.full}"
    padding: "10px 24px"
  input-search:
    backgroundColor: "{colors.secondary-bg}"
    textColor: "{colors.text-primary}"
    borderColor: "{colors.border-subtle}"
    rounded: "{rounded.sm}"
    padding: "8px 14px"
  select-dropdown:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text-primary}"
    borderColor: "{colors.border-subtle}"
    rounded: "{rounded.sm}"
    padding: "8px 12px"
  card-surface:
    backgroundColor: "{colors.surface}"
    borderColor: "{colors.border-subtle}"
    rounded: "{rounded.md}"
    padding: "24px"
  global-nav:
    backgroundColor: "{colors.primary-bg}"
    textColor: "{colors.text-primary}"
    borderColor: "{colors.border-subtle}"
    height: "80px"
  footer:
    backgroundColor: "{colors.primary-bg}"
    textColor: "{colors.text-secondary}"
    borderColor: "{colors.border-subtle}"
    padding: "64px 32px"
---

# Design System Specification: Signal Paper

> Official Design System Specification file (`design.md` standard). Synchronized with root CSS custom properties and WCAG 2.1 AA accessibility guidelines.

## 1. System Overview & Key Characteristics

- **Geometry Canvas Color**: `#F6F7F5`.
- **Visual Philosophy**: Precision-engineered interface built for accessibility, contrast compliance, and real-time design token synchronization across application surfaces.
- **Key Characteristics**: Strict surface hierarchy, WCAG 2.1 AA contrast compliance ($ge 4.5:1$ text contrast), and responsive component layout rules.

## 2. Color System & Design Tokens

| Token Key | Design System Role | Hex / CSS Value | Description |
| :--- | :--- | :--- | :--- |
| `primary_bg` | Primary Background | `#F6F7F5` | Main application background canvas |
| `secondary_bg` | Secondary Background | `#ECEFF2` | Inset section backdrops & secondary surfaces |
| `surface_card` | Surface Card | `#FBFCFB` | Elevated card containers and popups |
| `text_primary` | Primary Copy | `#111318` | High contrast headings & primary body copy |
| `text_secondary` | Secondary Copy | `#525866` | Subtitles, labels, and secondary descriptions |
| `text_muted` | Muted Text | `#646A78` | Captions, metadata, and fine print |
| `accent` | Accent Color | `#2446C8` | High visibility CTAs & status indicators |
| `slate_steel` | Steel Slate | `#BCC2CC` | Secondary borders, icon outlines, & subtle chips |
| `border_subtle` | Subtle Border | `rgba(17, 19, 24, 0.13)` | Card grid lines & translucent dividers |
| `border_accent` | Accent Border | `rgba(36, 70, 200, 0.35)` | Active state highlight focus borders |

### Color Categories & Variations

- **Brand & Accent**: Accent CTA `#2446C8` with high contrast interaction states.
- **Surface**: Primary Canvas `#F6F7F5`, Secondary Backdrop `#ECEFF2`, Elevated Surface Card `#FBFCFB`.
- **Text Color Descriptions**: Primary text `#111318`, Secondary text `#525866`, Muted text `#646A78`.
- **Semantics & Category Accents**: Accent `#2446C8`, Steel Slate `#BCC2CC`, Subtle Border `rgba(17, 19, 24, 0.13)`, Accent Border `rgba(36, 70, 200, 0.35)`.

### CSS Custom Properties Snippet

```css
:root {
  --color-primary: #F6F7F5;
  --color-secondary-bg: #ECEFF2;
  --color-surface: #FBFCFB;
  --color-text-primary: #111318;
  --color-text-secondary: #525866;
  --color-text-muted: #646A78;
  --color-accent: #2446C8;
  --color-secondary: #BCC2CC;
  --border-subtle: rgba(17, 19, 24, 0.13);
  --border-accent: rgba(36, 70, 200, 0.35);
}
```

## 3. Hierarchy, Layout & Spacing System

- **Hierarchy & Principles**: Clear focal emphasis on primary CTAs and headings, balanced by muted secondary text hierarchy.
- **Layout, Grid & Containers**: 12-column responsive layout grid inside `max-w-7xl` container.
- **Whitespace Philosophy**: Rhythmic padding (`p-6`, `p-8`) ensuring visual breathing room across cards and section boundaries.

## 4. Elevation, Depth & Shapes

- **Elevation & Depth**: Glassmorphism translucent layers over canvas surfaces with 1px border outlines.
- **Shapes & Border Radius Scale**: Modern radii scale including `rounded-xs` (2px), `rounded-sm` (4px), `rounded-md` (8px), `rounded-lg` (12px), and `rounded-full` (9999px).

## 5. Component Specifications

### Inputs & Forms
- **Form Controls**: `Select` dropdowns and text inputs styled with `var(--color-surface)`, `var(--border-subtle)`, and `var(--color-text-primary)`.

### Cards & Containers
- **Surface Cards**: Glass translucent backdrops with subtle border highlights.

### Navigation & Header
- **Global Header**: Fixed top navigation bar adhering to active theme background and copy tokens.

### Signature Components & Footer
- **Signature Components**: Pill CTAs, status badges, and financial metrics.
- **Footer**: Fragment-based footer adhering to root CSS theme variables.

## 6. Do's and Don'ts

### Do's
- **Do**: Maintain root CSS custom property binding across all UI elements.
- **Do**: Validate WCAG 2.1 AA contrast compliance ($ge 4.5:1$) for all copy.

### Don'ts
- **Don't**: Avoid hardcoding hex values directly in component stylesheets.
- **Don't**: Never use `!important` CSS overrides.

<!-- bsz:typography {"pairing":"signal","ratio":1.25,"tracking":-0.025} -->
