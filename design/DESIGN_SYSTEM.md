# Doug design system

## Brand direction

Warm, dependable, private, and approachable. Use burgundy for trust and emphasis, glossy light pink for warmth and selected surfaces, and near-black for strong text and dark surfaces. Keep document-heavy screens calm and readable.

Working catchphrase: **Your details, kept safe by your dawg.**

### Logo and wordmark

The primary lockup is an original geometric Doberman head and an uppercase **DOUG.** wordmark. The pointed ears and face silhouette take direction from the supplied portrait; the angular, cut-in letterforms take direction from the supplied ZERO lettering. Use the vector mark in the rounded brand tile and keep the wordmark in the current ink color so it stays readable across palettes.

## Theme modes

Each theme supports **light**, **dark**, and **default** mode. Default follows the device preference; an explicit user choice overrides it. V1 stores the palette and mode in browser local storage so the preference follows the browser across Doug routes. Profile-level synchronization is a later enhancement.

### Burgundy theme

| Token | Light | Dark |
|---|---|---|
| Background | `#FFF9FA` | `#1D1014` |
| Surface | `#FFFFFF` | `#2A171E` |
| Primary | `#191719` | `#F08BAA` |
| Accent | `#B94467` | `#E7A0B4` |
| Text | `#21171A` | `#FFF3F6` |
| Border | `#E8D5DB` | `#57313D` |

### Glossy pink theme

| Token | Light | Dark |
|---|---|---|
| Background | `#FFF5F8` | `#21151B` |
| Surface | `#FFFFFF` | `#30202A` |
| Primary | `#C64F7D` | `#F49ABC` |
| Accent | `#F3B5CA` | `#A94870` |
| Text | `#271820` | `#FFF4F8` |
| Border | `#F0D3DF` | `#59404C` |

### Black theme

| Token | Light | Dark |
|---|---|---|
| Background | `#F7F6F7` | `#101012` |
| Surface | `#FFFFFF` | `#1B1A1D` |
| Primary | `#7B1838` | `#F08BAA` |
| Accent | `#D47A99` | `#BA5877` |
| Text | `#191719` | `#F8F5F7` |
| Border | `#DEDBDE` | `#39363A` |

These are starting tokens; verify contrast for each actual text/control pairing before implementation. Glossy effects should be restrained to accents and selected surfaces, with reduced-motion support.

## UX flow

1. Marketing/welcome page explains private personal records and the V1 promise.
2. Sign up or sign in, with password recovery and clear validation.
3. First-use tour/demo explains library, upload, classification, and privacy controls.
4. Library dashboard shows search, sensitivity-group filters with counts, and document sorting by date or name.
5. Upload flow stages a dropped or selected file, presents document types as selectable cards, advances to General/PII/SPII sensitivity cards, and uploads only after explicit confirmation.
6. Document detail offers preview/download, metadata/classification edits, and a clear delete action.
7. Activity view shows meaningful actions within Doug with date and document context.
8. Settings provide theme mode, account controls, and privacy/data options.

## Accessibility baseline

Keyboard operation, visible focus, semantic labels, clear error text, responsive layouts, screen-reader announcements for upload progress, and color contrast checks are part of each slice.
