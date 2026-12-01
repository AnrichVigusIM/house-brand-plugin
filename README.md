# House brand (plugin)

A Claude plugin with one skill, `house-brand`. It writes and designs material for our own AI agents brand (working name UNHERD) in the interim **Tally** identity: LinkedIn and social posts, social images, landing page copy, slides, banners, one-pagers and emails.

Status: v0.1.0, interim. Name and identity are placeholders until the brand is approved; both live in one file (`skills/house-brand/brand/identity.json`).

## What's inside

```
skills/house-brand/
├── SKILL.md                 # the workflow Claude follows
├── brand/
│   ├── identity.json        # name, colours, fonts, mark (brand-kit token schema + mark)
│   ├── voice.md             # tone rules, word lists, examples
│   └── kit/                 # tokens.css, preview page, contrast report (built from identity.json)
├── references/
│   ├── facts.md             # what we can and can't claim, with status labels
│   ├── formats.md           # channel sizes, layouts, colour pairings
│   └── swap-identity.md     # how to change the name or identity later
├── scripts/
│   ├── render.mjs           # spec.json -> on-brand HTML (+ PNG with Playwright)
│   ├── check-copy.mjs       # flags prices, stats, testimonials, blocked names, jargon
│   └── build-kit.mjs        # reused from the brand-kit skill: tokens + contrast check
└── evals/                   # 3 test briefs with pass/fail checks
```

## Install (for testers)

You need access to this private repo (accept the GitHub invite first).

**Claude Code:**
1. `/plugin marketplace add AnrichVigusIM/house-brand-plugin`
2. `/plugin install house-brand@house-brand-marketplace`
3. Restart Claude Code, then ask: "write our first LinkedIn post and an image".

**Claude desktop app / claude.ai:** download this repo as a zip, zip just the `skills/house-brand` folder, and upload it under Settings > Capabilities > Skills.

**Updating:** `/plugin marketplace update house-brand-marketplace` picks up new pushes. If you installed the ZIP in the Claude app instead, download the new ZIP and upload it again (remove the old skill first).

## Versions

- **0.1.1**: square post uses lemon as the lead background, with a bigger headline that shrinks to fit.
- **0.1.0**: first version, interim Tally identity.

## What to look out for when testing

- Does it sound young, bold and plain, and nothing like a traditional agency?
- Does it ever invent a price, stat, client or testimonial? (It shouldn't.)
- Do the images look right (they need Node 18+; PNGs need Playwright)?

Scripts need Node 18+. PNG export needs Playwright (optional); without it you get HTML files to export.

## Try it

"Write our first LinkedIn post and an image", "Landing page hero for clinics", "Make a 3-slide how-it-works deck", "LinkedIn banner".

## Run the tests

From `skills/house-brand`: `claude plugin eval . --allow-tools Write,Edit,Bash --scaffold`. These are real, billed model runs.
