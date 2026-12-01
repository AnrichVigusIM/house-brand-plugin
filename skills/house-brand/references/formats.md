# Formats and visual rules

## How Tally looks (applies to everything)

- **Light, rounded, bright blocks.** Big flat colour blocks with soft corners (18 to 28px radius at full size). No gradients, glow, grain, dither or stock photos.
- **One block colour per piece.** Pick from cobalt, blush, sky, lemon, chalk or graphite. Rotate them across a series so a feed looks varied but related.
- **Task cards are the main picture.** A chalk pill with a round cobalt tick, then a job in plain words ("Reply to new enquiries"). Two to four cards, slightly offset or tilted (about 2°). Always add a small "Example tasks" label, because they're illustrations, not results.
- **The "checked by a person" stamp.** A lemon pill in mono type. Use it whenever task cards appear, because the person-in-the-loop is the offer.
- **Headlines:** Bricolage Grotesque Bold, sentence case, tight tracking (-0.035em), line height about 1. One highlight phrase allowed.
- **Body:** Instrument Sans. **Labels:** JetBrains Mono, small, for kickers like "How it works", sizes and "Proposal".
- **Lockup** bottom-left or bottom-right, never centred over the headline. Mark alone below 20px.
- **Tally counting.** The strokes can count steps: one stroke for step 1, two for step 2, three for step 3 (as in the Map, Build, Care slide).
- **Contrast:** use only the pairs listed in `identity.json`. Never lemon text on chalk or sky text on chalk (both fail).

## Background → text pairing

| Block | Headline | Highlight | Body | Mark colourway |
|---|---|---|---|---|
| cobalt | chalk | lemon | chalk | `cobalt` |
| chalk | cobalt or graphite | cobalt | graphite | `chalk` |
| blush | graphite | cobalt | graphite | `blush` |
| sky | cobalt | graphite | graphite | `sky` |
| lemon | graphite | cobalt | graphite | `lemon` |
| graphite | chalk | lemon | chalk | `graphite` |

## Channel specs

| Format | `render.mjs` layout | Export size | Copy limits | Notes |
|---|---|---|---|---|
| LinkedIn / IG square post | `square` | 1080 × 1080 | Headline ≤ 8 words | The default social image. Lemon is the lead background (graphite text, cobalt highlight), from the team's Figma edit. Big headline; it shrinks itself to fit when there are three task cards, so keep it to two lines where you can |
| IG feed / LinkedIn portrait | `portrait` | 1080 × 1350 | Headline ≤ 8 words, up to 4 list items | Checklist or question posts |
| Story / Reel cover | `story` | 1080 × 1920 | Headline ≤ 6 words, 1 line body, CTA | Keep top 12% and bottom 18% clear |
| X / LinkedIn in-feed landscape | `landscape` | 1600 × 900 | Headline ≤ 6 words | |
| LinkedIn company banner | `banner` | 1128 × 191 (personal: 1584 × 396) | ≤ 9 words | Profile photo covers bottom-left; keep text right of it |
| Slide 16:9 | `slide` | 1920 × 1080 | Headline ≤ 7 words, up to 3 columns of ≤ 15 words | One idea per slide |
| Website hero | `hero` | 1600 × 900 preview | Headline ≤ 8 words, lede ≤ 30 words, 2 CTAs | |
| Profile photo | (use the mark on cobalt) | 400 × 400 | none | Mark only, chalk strokes, lemon fifth stroke |

## Copy formats (no image needed)

**LinkedIn post (company page)**
- Hook line under 12 words. No "I'm excited to announce".
- 3 to 6 short lines or a tiny list. White space between.
- One CTA. Zero to three hashtags at the end.
- 60 to 150 words. Add an image spec if a visual helps.

**Landing page section**
- Kicker (mono label) → headline → one-line lede → 2 to 4 short points → CTA.
- Write each section so it works if someone only reads the headline.

**Email (outreach or newsletter)**
- Subject under 7 words, no clickbait. Open with the reader's problem, not with us.
- Under 120 words for outreach. One ask. Sign off with a person's name, not "The team".

**One-pager / deck outline**
- Title, the problem in one line, how it works (Map, Build, Care, marked proposal), what you get, what it needs from you (own Claude plan), next step. No prices unless given.
