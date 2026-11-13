---
version: alpha
name: Linear Dark
description: A sparse, high-contrast product system with a refined dark interface and a single electric accent.
colors:
  primary: "#7170ff"
  secondary: "#f7f8f8"
  tertiary: "#e5e5e6"
  neutral: "#08090a"
  surface: "#0f1011"
  on-surface: "#f7f8f8"
  muted: "#9aa0a6"
  border: "#ffffff14"
  error: "#ff6b6b"
typography:
  headline-display:
    fontFamily: Inter Variable
    fontSize: 72px
    fontWeight: 510
    lineHeight: 86px
    letterSpacing: -1.408px
  headline-lg:
    fontFamily: Inter Variable
    fontSize: 49px
    fontWeight: 510
    lineHeight: 72px
    letterSpacing: -1.584px
  headline-md:
    fontFamily: Inter Variable
    fontSize: 33px
    fontWeight: 510
    lineHeight: 40px
    letterSpacing: -0.24px
  headline-sm:
    fontFamily: Inter Variable
    fontSize: 22px
    fontWeight: 510
    lineHeight: 28px
    letterSpacing: 0px
  body-lg:
    fontFamily: Inter Variable
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: -0.165px
  body-md:
    fontFamily: Inter Variable
    fontSize: 15px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: -0.165px
  body-sm:
    fontFamily: Inter Variable
    fontSize: 13px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: -0.08px
  label-lg:
    fontFamily: Inter Variable
    fontSize: 16px
    fontWeight: 510
    lineHeight: 24px
    letterSpacing: -0.08px
  label-md:
    fontFamily: Inter Variable
    fontSize: 15px
    fontWeight: 510
    lineHeight: 20px
    letterSpacing: -0.08px
  label-sm:
    fontFamily: Inter Variable
    fontSize: 12px
    fontWeight: 510
    lineHeight: 16px
    letterSpacing: 0.02em
  code-md:
    fontFamily: Berkeley Mono
    fontSize: 13px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  caption-sm:
    fontFamily: Inter Variable
    fontSize: 12px
    fontWeight: 400
    lineHeight: 16px
    letterSpacing: 0px
rounded:
  none: 0px
  sm: 4px
  md: 8px
  lg: 9px
  xl: 14px
  full: 9999px
spacing:
  xs: 8px
  sm: 20px
  md: 30px
  lg: 40px
  xl: 78px
components:
  button-primary:
    backgroundColor: "{colors.tertiary}"
    textColor: "{colors.neutral}"
    typography: "{typography.label-lg}"
    rounded: "{rounded.full}"
    padding: "14px 20px"
    height: "44px"
  button-secondary:
    backgroundColor: "transparent"
    textColor: "{colors.on-surface}"
    typography: "{typography.label-lg}"
    rounded: "{rounded.full}"
    padding: "14px 20px"
    height: "44px"
  button-link:
    backgroundColor: "transparent"
    textColor: "{colors.on-surface}"
    typography: "{typography.body-lg}"
    rounded: "{rounded.none}"
    padding: "0px"
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    rounded: "{rounded.lg}"
    padding: "12px 16px 16px"
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    typography: "{typography.body-md}"
    rounded: "{rounded.md}"
    padding: "12px 14px"
  chip:
    backgroundColor: "#ffffff10"
    textColor: "{colors.on-surface}"
    typography: "{typography.label-sm}"
    rounded: "{rounded.full}"
    padding: "4px 10px"
---

# Linear Dark

## Overview
Linear presents as a disciplined, product-first interface for teams that value speed, precision, and minimal distraction. The mood is professional and restrained, with a strong dark canvas that lets content, status, and the single accent color do the work. Spacing is generous in hero areas but compact inside app surfaces, creating a polished balance between editorial calm and dense workspace utility.

## Colors
- **Primary (#7170FF):** A cool electric violet used sparingly for active states, highlights, links, and product signals. It adds a futuristic edge without breaking the overall restraint.
- **Secondary (#F7F8F8):** The main text and high-emphasis foreground on dark backgrounds. It reads as soft white rather than stark pure white, which keeps contrast crisp but less harsh.
- **Tertiary (#E5E5E6):** A light neutral used for the strongest call-to-action button background and subtle elevated UI surfaces. It feels like polished metal against the near-black theme.
- **Neutral (#08090A):** The base page background and deepest foundational tone. This near-black creates the signature Linear void and keeps visual noise low.
- **Surface (#0F1011):** The card and panel background used to separate app chrome from the page background. It is only a step lighter than neutral, so depth stays subtle and controlled.
- **On-surface (#F7F8F8):** The default readable foreground on surfaces, cards, and interactive controls. Use it for primary text and high-emphasis labels.
- **Muted (#9AA0A6):** A soft gray for secondary metadata, helper text, and inactive navigation items. It supports hierarchy without introducing new chroma.
- **Border (#FFFFFF14):** A translucent white used for hairline borders and inset edges. It reinforces structure while preserving the flat, dark aesthetic.
- **Error (#FF6B6B):** Reserved for destructive states and validation feedback. It should remain rare so the interface keeps its calm tone.

## Typography
The system is built on Inter Variable, with Berkeley Mono used for code-like tokens, IDs, and inline technical references. Headings are large, tightly tracked, and slightly heavy at weight 510, giving the brand a confident but not overly bold tone. Body text stays compact and highly legible at 15–16px with a 24px line height, while labels and navigation use the same family at slightly stronger weights for clarity.

Display hierarchy follows a clean scale: `headline-display` for marketing hero statements, `headline-lg` and `headline-md` for section titles, and `headline-sm` for smaller app headings. Body copy is intentionally understated and uses slight negative letter-spacing for a refined feel. Uppercase is not a defining feature here; the system leans on weight, spacing, and contrast rather than all-caps treatment.

## Layout
The page uses a wide, centered composition with large horizontal breathing room and a strong visual axis. Marketing sections feel expansive, while the embedded product screenshot sits in a framed container that reads like a precision instrument rather than a loose mockup. Vertical rhythm is governed by a compact scale, with `xs` at 8px for tight gaps and `xl` at 78px for major section separation.

Section padding should be generous at the top level, but internal app surfaces should remain efficient and information-dense. Cards and panels use restrained padding values, typically 12px to 16px, so the interface feels crisp and workmanlike. The result is a layout that is spacious outside the product and highly economical inside it.

## Elevation & Depth
Depth is handled mostly through tonal layering, not dramatic shadows. The background, surface, and card colors step upward in very small increments, so hierarchy comes from contrast and edge definition rather than blur-heavy elevation. Borders are subtle and often translucent, with hairline highlights and an occasional inner stroke to imply containment.

The design is intentionally flat in motion and shadow language. Where elevation is needed, use controlled outlines and slight tonal shifts instead of big drop shadows. This keeps the UI feeling modern, technical, and calm.

## Shapes
The shape language is rounded but disciplined. Buttons are pill-shaped with `rounded.full`, while cards and embedded panels use small radii around 9px to 14px for a softened architectural edge. The overall impression is precise and engineered, not playful or bubbly.

Avoid exaggerated curves on large containers. The visual system works because rounded corners are present, but never dominant.

## Components
Buttons are the clearest expression of the system:
- `button-primary` is a light filled pill with dark text, used for the highest-priority action such as Sign up. It should be 44px tall with 14px 20px padding and a subtle, crisp border or shadow treatment.
- `button-secondary` is the inverse dark-on-dark or transparent variant for secondary actions. Keep it pill-shaped, text-forward, and visually quieter than the primary button.
- `button-link` is a text-only control for low-emphasis navigation. Use it sparingly and keep spacing minimal; it should not look like a button unless interaction is implied.

Cards use the `card` token: dark surface, subtle border, small radius, and compact internal padding. Content inside cards should be segmented with thin dividers and minimal ornament. Panels may stack multiple layers, but each layer should stay close in tone to the next so the interface never feels boxed-in.

Inputs should follow the same visual logic as cards: dark surface, light text, subtle border, and compact padding. Focus states should rely on the primary accent and clear contrast rather than heavy glows. Placeholder text should sit in the muted range so the field reads as ready but inactive.

Chips and inline tags should be small, pill-shaped, and understated. Use them for labels, statuses, or technical tokens like code snippets. They should not decorate it.

Navigation items are clean text controls with moderate spacing and minimal chrome. Active states can use the primary color or increased contrast, while inactive states should stay muted. Icons are thin, functional, and aligned closely with text to preserve the product-first feel.

## Do's and Don'ts
- Do keep the interface dark, restrained, and contrast-driven.
- Do use the primary accent sparingly for emphasis, active states, and key links.
- Do prefer compact, legible typography with slight negative tracking on larger text.
- Do use subtle borders and tonal shifts to create hierarchy.
- Don't introduce bright multi-color palettes or decorative gradients.
- Don't use large, soft shadows as the main source of depth.
- Don't make components overly rounded, playful, or cartoonish.
- Don't crowd the layout with excessive padding inside dense product surfaces.
