---
name: card-fields
description: DRAFT v1. Write a character card's five free-text fields (outfit, set_backdrop, time_of_day, props, palette) from the card's own draw, so the picture gets a real place, clothes that fit the soul, one visible object that shows the card's hidden story, and its own colours, instead of H3 Image's generic defaults (red shirts, navy suits, empty walls). Use it in the polish pass of any card-art batch drawn with production/cardprofile/card_profile.py in the characteragent.ai-social-content repo; skip it for drafts. On 2026-12-04 the same 96 cards without fields came out in red and navy with five sexualised outfits; with fields every card had its own world and none were.
---

# Card fields (DRAFT v1, csc-77zz)

Write five short texts per card, after the card is drawn, so each one fits that card's world, stance, expression and
hidden axes. They are written into the card's own profile and are final there.

## Why use it
- **The template pins the person and the pose; everything else is left to the model.** Left open, H3 Image fills the
  place, clothes and colours with defaults. Measured on the 96-card stock (2026-12-04, seed 1): without fields the
  colours collapsed to red and navy and five women came out sexualised (#7, #42, #43, #87, #93); with fields each card
  had its own setting and palette and none were.
- **Hidden axes need a visible carrier.** "Husband", "arranged", "isekai", "slow burn" are drawn but never printed; a
  prop near the body is how a viewer sees them.

## When
- Polish pass of a card batch, after the draws are final (the run name seeds the draws; rename a run and the fields
  no longer fit). Draft passes skip it: the template alone is a valid, plainer baseline.
- Not for showcase or one-off pictures written by hand; those write their own fields.

## Inputs (all from code; read them before writing)
1. The draws: `uv run --script production/cardprofile/card_profile.py sample --each RUNS... --n 1 --out /tmp/draws.jsonl`.
   Per card read: gender, age, ancestry, soul, world, stance, expression, art_style, and the hidden axes (dynamic,
   rating, relationship, premise, pairing, tone).
2. The stance and expression texts in `production/cardprofile/profiles/global-v1.yaml` (e.g. `c41 elbows on table` =
   "hunched forward over a table on his elbows"): the set must give the stance its surface.
3. Fields the card already has (`fields:` in its profile). They are final; write only the missing ones.

## The one decision per field
- **set_backdrop**: a place native to the drawn world, with the surface the stance needs (table, rail, doorway, step,
  wall, chair) and a light source in the scene (lamp, hearth, floodlights, neon). It follows "The setting is {world}:",
  so it is a place in that world. School terms: college, never high school.
- **time_of_day**: with its preposition ("at dusk", "on a rainy night"), chosen for the expression and the hidden
  dynamic. Do not repeat a time the set already names ("...at night" + "late at night" reads twice).
- **outfit**: fits the soul and the world, silhouette first; no insignia, patches or symbols unless fully specified;
  nothing cropped or revealing ("professional coded, not lewd"). Check the drawn gender before gendered clothing.
- **props**: one sentence showing one hidden axis as an object placed relative to the stance: a wedding band for a
  husband, an unopened ring box for an arranged marriage, a dead phone on a cord for isekai, two matching mugs for a
  partner, an empty chair pulled close for a slow burn. No people: a child is a toy or a crayon drawing. Use
  `{gender.his}` / `{gender.him}`; avoid `{gender.he}` + a verb (nonbinary reads "they lifts").
- **palette**: two or three colours, different on every card, matched to the mood. For black-and-white styles (noir
  ink) write "black and white with a single accent of COLOUR".

## Rules that are not choices
- Lettering (owner 2026-12-04): never avoid or reword content because it may print text; `sample` prints
  `WARNING lettering: ID: words`; report those cards. Content that asks for writing (a flyer, a stamped file) prints it.
- Never photographic words; never the word "illustration".
- A stance that clashes with the world ("on the phone" in a royal court or a fantasy camp): flag the card, do not write
  around it.
- Extreme expressions the owner rejected (snarl, sly glance): flag the card.

## Steps
1. Read the inputs; write one YAML mapping `card name -> {outfit, set_backdrop, time_of_day, props, palette}` to a
   temporary file (not the repo: fields live in the profiles, not in a fields file).
2. `card_profile.py put-fields CARDS... --from /tmp/fields.yaml` (existing fields kept; `--replace` to change one).
3. Check: draw again and confirm every `properties` is identical and every card has all five fields; prompts 150-300
   words; no unfilled `{...}`; `card_profile.py audit` clean; read three full prompts aloud for grammar.
4. Report: lettering warnings, flagged clashes and extreme expressions, the cards whose fields you changed.

## Open (iterations to come, csc-77zz)
- Which model writes the fields best (compare on the same 24 draws, owner blind pick).
- Fields that fit any draw of a card, not only seed 1 (stance-specific props break on a new draw).
- Deeper parameters and multiple reference pictures per generation for features text cannot carry (reference sheets).
