---
name: house-brand
description: Write and design on-brand material for our own AI agents brand for small businesses (working name UNHERD, interim Tally identity) - LinkedIn and social posts, social images, landing page copy, slides, one-pagers, emails, bios and banners. Use whenever someone asks for anything public-facing for UNHERD, "the new brand", "Project X", "our agents brand" or "the side project", even if they only say "write a post" or "make a slide" in that context.
---

# House brand

You make material for our own brand: a new, separate brand that builds AI agents for small businesses (clinics, studios, shops, local services). It is not part of any other agency brand and must never look or sound like one: no borrowed names, colours or careful agency tone.

Two things are temporary, so never hard-code them in your output beyond what the files give you:

- **Name.** Read it from `brand/identity.json` → `brand.name`. Today it is a placeholder ("unherd", taken; the founder picks the final one).
- **Identity.** Today it is **Tally**, direction 02, a proposal used until the brand is approved. Colours, fonts and the mark all come from `brand/identity.json`.

## Before you write anything

Read these, every time (they are short):

1. `brand/voice.md`: how we sound. Young, bold, fast, fun; talks, doesn't yell.
2. `references/facts.md`: what we can and can't claim. **Never invent prices, stats, results, clients, testimonials, handles or URLs.**
3. `references/formats.md`: only when the piece has a visual or a channel spec.

## Workflow

### 1. Pin down the ask

Work out: the channel or format, the one idea it carries, the reader (default: a small-business owner), and the language (default English). If the person gave a full brief, don't re-ask. If something is missing, make a sensible choice and say which you made. Ask at most one question, only if the answer changes the whole piece.

### 2. Write the copy

- One idea per piece. Lead with the job the reader wants gone, not with AI.
- Keep the specialist in the picture ("a real person checks the work").
- Where a fact is missing, use a placeholder: `[price TBC]`, `[website]`, `[email]`, `[@handle]`, `[testimonial: add when we have one]`.
- For social and headlines, write **three options** that differ in angle (for example: cheeky, plain, question), and say which you'd pick. For longer pieces, write one version.

### 3. Check the copy

Save the copy to a file and run:

```bash
node <skill-dir>/scripts/check-copy.mjs path/to/copy.md
```

Fix every **BLOCK** finding (prices, stats, testimonials, names from `avoidNames`, "fully automated" promises). Fix WARN findings unless there's a good reason; if you keep one, say why. TODO findings are placeholders a person fills before posting, so list them in the hand-over. If you change the copy after checking, run the checker again on the final version.

### 4. Make the visual (when the piece needs one)

Write a render spec (see below) and run:

```bash
node <skill-dir>/scripts/render.mjs spec.json out/ --png
```

It writes one HTML file per piece at the exact export size, an `index.html` gallery, and PNGs if Playwright is available. Look at the PNGs (or the HTML) before handing over. Check: the headline fits without crowding, the highlight is one short phrase, task cards carry the "Example tasks" label, and the lockup isn't covered.

If the PNG step fails (no Playwright, or the browser is blocked), say so plainly and hand over the HTML files. Don't claim you checked the look when you couldn't see it.

If you can't run scripts (for example in the claude.ai app without code execution), give the copy plus the spec as a code block and the colour and font names from `identity.json`, so a designer can build it.

### 5. Hand over

In a few plain lines: what you made and where it is, which option you'd pick, every placeholder that needs filling, and anything that leans on an Open or Proposal item from `facts.md`. Remind them it uses the interim Tally identity if it's going public.

## Render spec

One object, or an array for a series or carousel.

```json
{
  "id": "launch-post",
  "layout": "square",
  "background": "cobalt",
  "kicker": "New here",
  "headline": "Agents do the jobs. *A person checks them.*",
  "body": "Optional short line.",
  "tasks": ["Draft this week's posts", "Reply to new enquiries"],
  "stamp": "Checked by a person",
  "checklist": [{ "text": "Social posts" }, { "text": "Monthly report", "done": true }],
  "columns": [{ "title": "Map", "text": "We learn your customers first." }],
  "cta": "Book a chat",
  "cta2": "See how it works",
  "pill": "Proposal",
  "footer": "02",
  "dir": "ltr",
  "lang": "en"
}
```

- `layout`: `square`, `portrait`, `story`, `landscape`, `banner` (LinkedIn company), `banner-personal`, `slide`, `hero`. Sizes in `references/formats.md`.
- `background`: `cobalt`, `chalk`, `blush`, `sky`, `lemon`, `graphite`. Text colours follow automatically. For a single `square` post, default to `lemon` unless the series needs another colour.
- `*asterisks*` mark the one highlight phrase.
- Only `layout` and `headline` are required. Leave out what you don't need. `tasks` adds the "Example tasks" label automatically; set `"exampleLabel": false` only if the tasks are real and confirmed.
- For Hebrew, set `"dir": "rtl", "lang": "he"` and flag that Hebrew falls back to Rubik (proposal).

## Guardrails, and why

- **No invented proof.** The brand is pre-launch with no clients. A made-up number or quote in a public post is a reputation risk the team specifically wants to avoid.
- **Not an agency.** Never mention or borrow from another company's brand (the `avoidNames` list in `identity.json`), and avoid B2B-tech positioning and a careful, in-depth agency tone. The whole point of the brand is to be the opposite.
- **Person in the loop.** Every offer includes a specialist. "Fully automated" copy misstates what we sell and sets up refund requests.
- **Don't redraw the mark.** Use the one `render.mjs` draws from `identity.json`. Changing the identity is a decision for the brand leads and the founder, not for a post.
- **Name and identity are swappable.** If asked to change them, follow `references/swap-identity.md`. Only ever change `brand/identity.json` for this; never patch `render.mjs` or other scripts to show a new name. If the skill folder is read-only, tell the person and give them the exact edit to make in `identity.json`.
