# Swapping the name or identity

Tally is interim. When the brand is approved (or a name is picked), change only the files below. Nothing else in the skill hard-codes the name, colours or fonts.

## New name only

1. In `brand/identity.json`, set `brand.name` and change `brand.nameStatus` (for example "decided 2027-01-10 by the founder").
2. Search the skill for the old name (`grep -ri unherd .`). Only the `description` in `SKILL.md` should mention it, for triggering; update that line too.
3. Re-render any saved pieces; the wordmark is live text so it updates.

## New identity (colours, fonts, mark)

1. Replace `colors`, `pairs`, `fonts` and `mark` in `brand/identity.json`. Keep the same shape (see the brand-kit token schema). Set `source` to `client` for anything the team approved.
2. Run `node scripts/build-kit.mjs brand/identity.json brand/kit/` and read `brand/kit/contrast-report.md`. Fix any pair that fails.
3. Update the pairing table and visual rules in `references/formats.md`.
4. Update `brand/voice.md` only if the approved brand changes the tone.
5. Bump the version in `.claude-plugin/plugin.json` and re-zip.

## Reusing this skill for a client

This skill is built as a template: identity in one JSON file, voice in one markdown file, facts in one markdown file, and generic scripts. To make one for a client, copy the folder, rename the skill, and replace those three files with what the brand-kit skill produced for them. The scripts work unchanged.
