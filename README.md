# Toots and Roots — demo rebuild

A static, design-forward rebuild of [tootsandroots.com](https://www.tootsandroots.com) with every fix
from the September 2026 assessment and December 2026 field notes applied. Built as a demonstration
for Madeline Nusser of what a Claude-maintained front end looks like — **not** a replacement for the
live site, and **not** a move off Wix (bookings and payments stay there on purpose).

## Kept out of Google, three ways

1. `<meta name="robots" content="noindex, nofollow">` on every page
2. `robots.txt` disallows all crawlers
3. `rel=canonical` on each page points to its live tootsandroots.com equivalent

`scripts/check.mjs` verifies all three on every page, plus internal links; it runs in CI on every
push and fails the build if any page ever loses its guardrails.

## Pages

Home · Weeding & Cleanup · Garden Updates · Landscape Design & Installation ·
**Seasonal & Holiday Containers (the page the live site is missing)** · Free Consultation ·
About · Portfolio · FAQ & 2026 rates (the single pricing source) · Book Online (mock; real flow
stays in Wix) · Blog · Contact · [What this rebuild changes](fixes.html)

## Run the checks locally

```
node scripts/check.mjs
```

Prepared by J.E. Lambert · Streamlined Content · December 2026
