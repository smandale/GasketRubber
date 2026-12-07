# Design tokens

Layout inspiration: structure only (finder-first homepage). No copied branding.

## Colour

| Token | Value | Use |
| --- | --- | --- |
| `--color-bg` | `#F3F6F4` | Page background |
| `--color-surface` | `#FFFFFF` | Panels / cards |
| `--color-ink` | `#1A2420` | Primary text |
| `--color-muted` | `#5C6B63` | Secondary text |
| `--color-brand` | `#1F6B4A` | Brand / primary actions |
| `--color-brand-soft` | `#E4F2EB` | Soft highlights |
| `--color-warn` | `#8A5A12` | Candidate / caution |
| `--color-warn-bg` | `#FFF4E0` | Candidate surface |
| `--color-danger` | `#8B2E2E` | "NOT a confirmed fit" |
| `--color-border` | `#D5DED8` | Dividers |
| `--color-banner` | `#FFF8D6` | SAMPLE DATA banner |

## Type

| Token | Stack | Notes |
| --- | --- | --- |
| `--font-display` | `"Source Serif 4", "Noto Serif Devanagari", Georgia, serif` | Headings; Devanagari-capable |
| `--font-body` | `"IBM Plex Sans", "Noto Sans Devanagari", sans-serif` | UI + Hindi/Marathi; allow longer lines |
| `--font-mono` | `"IBM Plex Mono", ui-monospace, monospace` | Dimensions |

Sizes: display 2rem / 1.35; body 1rem / 1.55; small 0.875rem / 1.5. Hindi/Marathi may wrap; never truncate critical fit labels.

## Spacing

| Token | Value |
| --- | --- |
| `--space-1` | 4px |
| `--space-2` | 8px |
| `--space-3` | 12px |
| `--space-4` | 16px |
| `--space-5` | 24px |
| `--space-6` | 32px |
| `--space-7` | 48px |
| `--radius` | 10px |

## Motion

- Finder focus: 160ms ease fade.
- Result cards: staggered 80ms fade-up (max 3 cards).
- Language toggle: 120ms colour crossfade.
