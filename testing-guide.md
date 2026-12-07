# Testing guide

Run after each relevant stage. Record actual pass/fail/not run, viewport, browser, evidence and issue. Do not fabricate results.

| Test | Requirement | Procedure / expected result |
|---|---|---|
| T-01 | R-01, R-04, R-06 | Review content against PROFILE.md; no unsupported facts, counts, date conflicts or client data. |
| T-02 | R-02 | Filter all four categories, reload filtered URL, back/forward; correct items, stable focus, usable empty state. |
| T-03 | R-03 | Open every project from archive, direct URL, related work; unique titles, actual project-specific text and proper concept labeling. |
| T-04 | R-08 | All nav, logo, footer, CTA, external links, back/forward and invalid slug; no dead controls. |
| T-05 | R-08 | Mobile drawer keyboard and touch; escape, focus restore, no background scroll or stuck overlay. |
| T-06 | R-05, R-09 | Open gallery via mouse, touch and keyboard; previous/next/escape; fallback if WebGL unavailable or image fails. |
| T-07 | R-10 | System reduced motion enabled before and during navigation; no scroll trapping, decorative loops or hover-only data. |
| T-08 | R-12 | Screenshots at 360×800, 390×844, 768×1024, 1024×768, 1440×900; no overflow, clipped text or jumpy layout. Check zoom 200%. |
| T-09 | R-10, R-12 | Keyboard-only walkthrough, focus visibility, semantic headings, accessible names, contrast and screen reader spot checks; automated axe if available. |
| T-10 | R-09, R-12 | Inspect network: no remote stock images, missing files, client secrets or excessive transfer; correct alt and asset provenance. |
| T-11 | R-07 | Mailto and social links use verified destinations. No unimplemented contact form or fabricated success. |
| T-12 | R-11 | Page title/description, OG asset, canonical after deployment, sitemap/robots and verified structured data. |
| T-13 | R-12 | Build/typecheck/lint; inspect console on each route and interaction, check clean dependency install. |
| T-14 | R-10, R-12 | Slow CPU/mobile test, repeated route navigation, gallery open/close; no runaway RAF, leaking listeners, broken scroll restoration or excessive long tasks. |
| T-15 | R-12 | Visual review: no code ornament, fake metric, synthetic personal portrait, random sculpture, neon/glow or template card overload. |

Suggested automation: Vitest for data/category selectors; React Testing Library for nav, filtering, gallery; Playwright for paths, viewports, focus and reduced motion. Run Chromium at minimum; Safari/WebKit and Firefox before release where available. Capture evidence. Lighthouse mobile report is a lab signal; field metrics require deployment data. Release only after critical tests pass or blockers are explicitly approved.
