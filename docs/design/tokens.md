# Design tokens

Layout inspiration: structure only (finder-first homepage). No copied branding.
**M1:** Design at **360 px** width first, then scale up.

## Breakpoints

| Name | Width | Role |
| --- | --- | --- |
| xs | `320px` | Smallest phones — no horizontal scroll |
| sm | `360px` | **Design baseline** |
| md-phone | `390px` | Common iPhone logical width |
| lg-phone | `412px` | Common Android logical width |
| tablet | `768px` | Two-up only where useful |
| desktop | `1024px` | Max content width ~720px centred |

## Colour

| Token | Value | Use |
| --- | --- | --- |
| `--color-bg` | `#F3F6F4` | Page background |
| `--color-surface` | `#FFFFFF` | Panels / cards |
| `--color-ink` | `#1A2420` | Primary text |
| `--color-muted` | `#5C6B63` | Secondary text |
| `--color-brand` | `#1F6B4A` | Brand / primary actions |
| `--color-brand-soft` | `#E4F2EB` | Soft highlights / mic idle |
| `--color-warn` | `#8A5A12` | Candidate / caution |
| `--color-warn-bg` | `#FFF4E0` | Candidate surface |
| `--color-danger` | `#8B2E2E` | "NOT a confirmed fit" / mic error |
| `--color-listening` | `#0B5CAB` | Listening mic state (with text) |
| `--color-reading` | `#5C4A12` | Reading / processing mic state (with text) |
| `--color-border` | `#D5DED8` | Dividers |
| `--color-banner` | `#FFF8D6` | SAMPLE DATA banner |

Mic states use **colour and text**, never colour alone: idle, listening, reading, error.

## Type

| Token | Stack | Notes |
| --- | --- | --- |
| `--font-display` | `"Source Serif 4", "Noto Serif Devanagari", Georgia, serif` | Headings; Devanagari-capable; `font-display: swap` |
| `--font-body` | `"IBM Plex Sans", "Noto Sans Devanagari", sans-serif` | UI + Hindi/Marathi; `font-display: swap` |
| `--font-mono` | `"IBM Plex Mono", ui-monospace, monospace` | Dimensions |

| Size | Value | Line height |
| --- | --- | --- |
| Body / inputs | **≥ 16px** (`1rem`) | ≥ 1.5 (Devanagari ≥ 1.5) |
| Small / hints | ≥ 0.875rem | ≥ 1.5 |
| Display | `clamp(1.25rem, 5vw, 2rem)` | 1.35 |

All form inputs **≥ 16px** so iPhone Safari does not zoom on focus.
Hindi and Marathi labels may be **~30% longer** than English — wrap; never truncate critical fit labels.

## Touch and spacing

| Token | Value |
| --- | --- |
| `--touch-min` | **44px** minimum target |
| `--touch-gap` | **8px** between targets |
| `--space-1` | 4px |
| `--space-2` | 8px |
| `--space-3` | 12px |
| `--space-4` | 16px |
| `--space-5` | 24px |
| `--space-6` | 32px |
| `--space-7` | 48px |
| `--radius` | 10px |
| `--safe-bottom` | `env(safe-area-inset-bottom, 0px)` |

Primary action ("Search these sizes"): **full width**, **≥ 48px** tall, visible near the bottom on small screens without covering inputs; pad with `--safe-bottom`.

## Layout height

Use **`100dvh`** (not `100vh`) for full-height areas so mobile browser chrome does not clip content.

## Motion

- Finder focus: 160ms ease fade.
- Result cards: staggered 80ms fade-up (max 3 cards).
- Language toggle: 120ms colour crossfade.
- Prefer reduced motion when `prefers-reduced-motion: reduce`.
