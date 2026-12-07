---
name: card-portrait
description: Direct a character card's picture the way a film crew directs a portrait (the feeling it must sell, then shot, angle, light, pose, expression, costume, set and colour), so it stops a browsing thumb in under 2 seconds, fits the card's trope, and survives every crop the app makes. Use it before writing any card-art prompt (H3 Image or another model) and when reviewing card candidates. It turns "a mafia husband in a suit" into a directed shot with motivated light and a readable face at tile size.
---

# Card portrait

Decide each card picture as a directed shot, not a description: one feeling, then the camera, light, body, face,
wardrobe and set that sell it, written as one plain prompt.

## Why use it
- **Card art is browsed in about 2 seconds.** Netflix measured artwork at over 82% of members' focus while browsing,
  and 1.8 s spent on each title (Nelson 2016) [evid]. The picture has to read at a glance in a small tile.
- **The evidence points at faces with feeling.** Netflix: "faces with complex emotions outperform stoic or benign
  expressions"; recognisable, polarising characters (villains included) draw more engagement; images with more than
  3 people win much less often, being "too complex at small sizes" (Nelson 2016) [evid].
- **Our first prompts described the character but did not direct the shot.** No light source, no pose, no beat, and
  a generic "waist-up, eyes to camera" frame for all 48 cards. Of the first two pictures, both were posed portraits
  with nothing happening, and one costume grew a garbled patch (h3img-cards-m01 c01, c02; csc-pfvq).
- **The app crops the same picture several ways** (byollm, checked 2026-12-02). The face has to sit where every crop
  keeps it (step 3).

## When to use
- Writing or revising card-art prompts (`/Volumes/ExternalData/card-art/`, `production/h3img/specs/cards-*.json`).
- Reviewing card candidates before the owner sees them.
- Briefing a new character's look from a card (name, tags, greeting, scenario).

## When NOT to use
- Video shots and sequences: use `camera-composition` (this skill borrows its angle and lens conventions).
- Keeping one face the same across pictures: use `reference-face`.
- As proof that a picture will win: the conventions below are the canon's teaching. Only our own tile-view and
  chat-start numbers (byollm byo-a479, byo-zm7l) are evidence for our users.

## Card-art rules (owner, `/Volumes/ExternalData/card-art/AGENTS.md`)
- Photorealistic is banned. Never write "photorealistic" (or "photographic", "film still", "85mm photo") in a prompt.
  Cinematography here means how the shot is directed; the medium stays painted, anime or webtoon.
- No insignia, patches or symbols unless fully and precisely specified with intention. No words or lettering in the
  picture: they do not render well.
- Keep prompts simple; add no guardrail clauses the owner did not ask for.

## Decision procedure (per card, in this order)
1. **The beat: one feeling the viewer should get in 2 s**, in plain words, from the card's trope and its pull on the
   platform ("he is dangerous, and he is only gentle with you"). Choose a complex feeling over a plain one
   (two things at once: tender and dangerous, smug and hurt) [evid: Netflix].
2. **The moment.** The character is caught doing something small that shows the beat: adjusting a cufflink, setting
   down a mug, wrapping a hand, turning from a window. A task gives the hands and eyes a reason. Avoid "posing for the
   camera" unless the beat is direct address.
3. **Shot size and crop-safe placement.** Default **medium close-up (chest up)**; use a medium shot (waist up) only
   when the hands' task needs it. The face must survive every crop the app makes from the 2:3 picture (byollm,
   2026-12-02):
   - Discover tile: the whole 2:3 picture, about 117-178 pt wide (`DiscoverView.swift`).
   - Shared message card: a 40 pt circle from the picture's centre (`Chat/MessageCard.swift`, scaledToFill).
   - Speech playback: the topmost square (`Speech/SpeechPlaybackViews.swift`, alignment .top).

   So [ours, from those crops]: eyes at 30-38% of the height from the top, the top of the head no higher than 20%,
   the face in the middle 40% of the width, and the face at least a quarter of the picture's width, so it reads at
   117 pt.
4. **Angle and eyeline** (`camera-composition` catalogue, layer 2) [conv]. Eye level for equals and comfort. A
   slightly low angle for power (boss, king, alpha). A slightly high angle for vulnerability (angst, hurt). Eyes to the
   lens for direct address and intimacy; eyes just off the lens for a caught moment.
5. **Light: the key's source, direction, hardness and pattern**, motivated by something in the set (window, lamp,
   fire, neon spill, streetlight, lantern). Pick the pattern from the beat (`catalogue.md`, Light): Rembrandt or short
   light for drama and danger; soft broad or butterfly light for warmth and openness; split light for a divided or
   threatening character. Add a rim light to separate dark hair or clothes from a dark background, and a catchlight in
   the eyes. Give the key-to-fill ratio as a mood word (low-key, soft high-key).
6. **Pose** (`catalogue.md`, Pose). Shoulders turned 30-45 degrees from the lens, head turned back toward it. Weight on
   one leg. Chin slightly forward and down. Hands busy with the task. Asymmetry. Never square-on and stiff unless the
   beat is confrontation.
7. **Expression, at full strength.** Name the feeling (2-6 words), then the eyes, brows and mouth separately, each
   doing something visible (blazing, brimming, narrowed; knitted, slammed down; snarling, pursed, mid-laugh). No
   softeners: "faint", "hint of", "start of", "slight", "small", "subtle", "polite" turn into the model's default
   pleasant face. v3 asked for a smile on 35 of 48 cards (21 of them softened) and every face came out the same polite
   half smile. Across a catalogue: at most half the mouths smile; mix the eyelines (at most 60% into the lens).
8. **Costume.** Silhouette first (readable at tile size), then two or three specific details that tell the
   character's story (rolled sleeves, a loosened tie, a worn cardigan, a scarred knuckle), material and colour.
   Specify any symbol fully, or leave it out.
9. **Set.** Three planes: a foreground element (soft), the character, and a background that names the place, plus one
   storytelling prop. Keep it dark or simple behind the head so the face holds the most contrast.
10. **Colour.** One palette per card. Contrast the skin and face against the background in value first, then in hue
    (warm key and cool background, or the reverse). The costume carries the card's signature colour.
11. **Write the card as template fields, never as a free prompt**, and run the validator:
    `python3 -I production/h3img/card_prompt.py SPEC.json` (characteragent.ai-social-content). It assembles every
    prompt in one order (medium -> who and moment -> expression -> costume -> pose -> set -> light -> camera ->
    placement -> no-marks line) and fails a card for: photographic wording, unspecified symbols or writing nouns, weak
    expression words, no adult age, no hands in the pose, a light source that is not in the scene, an unknown light
    pattern, size, angle or eyeline, or a prompt over 170 words; and the catalogue for too many smiles or lens looks,
    or a repeated expression. `cards_job.py` refuses to build a job from a spec that fails. One character; at most 3
    people in total.

## Review (every candidate, before the owner sees it)
Look at full size and at about 120 px wide (the 3-column tile):
- Does the beat read in 2 s at 120 px? Is the face the brightest, sharpest, highest-contrast area?
- Crop-safe: are the eyes at 30-38% of the height, the head below 20%, the face in the centre band? Picture the
  centre circle and the top square.
- Do the light's direction and colour match its source in the set?
- Hands: count the fingers; is the task physically real? Are there extra limbs or merged objects?
- Text, fake letters, patches, logos, signatures: reject or redo.
- Costume and set: do they match the card, and is the age plausible for what the card says?

## Example (card 1, Mafia + Husband; passes the validator)
```json
{"n": 1, "slug": "mafia-husband", "beat": "dangerous to everyone, his only to you",
 "who": "A mafia husband in his early thirties with dark slicked-back hair and stubble",
 "moment": "fastens his cufflink before going out and turns back to look at you",
 "expression": {"feeling": "possessive and tender at once", "eyes": "dark heavy-lidded eyes locked on you",
                "brows": "brows low and level", "mouth": "lips parted as if about to say your name"},
 "costume": "a black three-piece suit, waistcoat buttoned, tie loosened, a plain gold signet ring with a flat face",
 "pose": "shoulders turned away, head turned back over his shoulder, both hands at his left cuff",
 "set": "a dark study, a desk lamp in the foreground, night towers blurred through rainy glass behind him",
 "light": {"source": "the desk lamp", "side": "from the left", "pattern": "Rembrandt", "rim": "cool city glow as a rim", "mood": "low-key"},
 "camera": {"size": "medium close-up", "angle": "slightly low", "eyeline": "to camera"}}
```
The first try at this card asked for "the start of a private smile, his eyes still watchful" and got the same
polite half smile as five other cards (h3img-cards-m01-v3, 2026-12-02).

## Output
Per card: one template card in the round's spec (`production/h3img/specs/cards-*.json`) with its beat, so the owner
can read why a picture looks the way it does, and a clean validator run before any GPU time.

## How it works
The conventions and their sources are in `catalogue.md`. Angle and lens rows come from the `camera-composition`
catalogue. The crop numbers come from byollm's views (checked 2026-12-02). Cost: a few minutes per card and longer
prompts. Benefit: pictures directed for a 2-second read, with motivated light and a face that survives every crop.
