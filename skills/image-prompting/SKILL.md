---
name: image-prompting
description: >-
  DRAFT. Write still-image prompts that MiniMax H3 Image, FLUX 3 Image Klein and FLUX.2-klein-4B actually obey on vert, from what their makers publish and what our runs found: describe the finished frame instead of naming camera moves, pin placement with frame fractions (or FLUX 3 box rows), state facing and faces as visible facts, keep text carriers out, and get variety from words, not seeds. Use before writing any still-image prompt (card art, keyframes, B-roll) and when a model keeps ignoring framing, expressions or "no text".
---

# Image prompting (H3 Image, FLUX 3 Klein, FLUX.2-klein-4B)

DRAFT, 2026-12-02. Every rule below cites its evidence in `findings.md` with a label:
**SOURCE** (published by the model maker or a paper), **TRIED HERE** (our runs on vert, agent-made records, not
verified by the owner), **INFERENCE** (reasoning). Treat TRIED HERE as a lead to re-check, not as proof.

## Why use it
- **Camera words mostly do nothing.** FLUX 3 changed the framing for 0 of 4 bare camera phrases ("worm's-eye 24mm",
  "top-down"); the same shots written as what the frame shows worked 3 of 3 (TRIED HERE, csc-8rar). MiniMax writes
  H3 Image shot sizes by listing what is in frame and by fractions of the frame (SOURCE).
- **Faces default to a pleasant blank.** "Current generative models mostly generate flat neutral expressions and
  characterless smiles" (SOURCE, Varanka 2024); our v3 card round came out about two thirds the same closed-mouth half
  smile (TRIED HERE, csc-pfvq). MiniMax's rule: "Describe visible expressions rather than asserting unobservable
  thoughts or feelings" (SOURCE).
- **These models run here without the prompt rewriter their makers put in front of them** (H3 Image's expander,
  FLUX 3's upsampler). Our prompt IS the caption the model sees, so it must be written in the model's caption form.
- **Seeds barely vary the picture.** Few-step distilled models without guidance commit to layout early and vary less
  between seeds (SOURCE, papers); FLUX 3 gave the same layout for seeds 1-4 (TRIED HERE). Variety has to be written.

## When to use
- Any still for card art, keyframes, B-roll, references, on any of the three models.
- When a model ignores framing or angle, faces come out samey, extra people or fake lettering appear.

## When NOT to use
- Video prompts and shot sequences: `h3-takes`, `camera-composition`.
- Card art specifics (beat, crop-safe placement, app crops): `card-portrait`, then write the card through
  `production/h3img/card_prompt.py` (characteragent.ai-social-content), which enforces the rules below for H3 Image.
- Keeping one face across pictures: `reference-face`; FLUX edit recipes for Crimson Frost: `keyframe`.

## Pick the model
| Model (vert) | Speed (RTX 3090, measured here) | Steps / guidance / negative | Use for | Watch for |
|---|---|---|---|---|
| MiniMax H3 Image, Unsloth FP8 (`production/h3img/gen.py`) | ~45-54 s at 1664x2496 (4 MP) | 6 / 1 fixed / none (rejected) | finals; follows long captions; best around 16 MP | needs a full caption; slow |
| MiniMax H3 Image, ComfyUI W4A8 (`comfy_gen.py`) | ~6 s at 832x1248 drafts | same | fast drafts of a set | coarser; owner: proportions "quite messed up" (2026-11-11); below MiniMax's 4 MP floor |
| MiniMax H3 Image, ComfyUI INT8 (`comfy_gen.py --unet ...int8...`) | ~19 s text only at 1536x2688 | same | real pictures, faster than Unsloth | measured once, shared machine |
| FLUX 3 Image Klein (`production/h3/keyframes/kf*.py`, `imagegen/f3_eval.py`) | 22.2 s text only, 44.1 s with 1 ref (1088x1920) | 16 / 1 / none | people, period dress, exact framing via box rows, edits | upsampler expected by BFL; same layout across seeds |
| FLUX.2-klein-4B (`production/imagegen/gen.py serve`) | 2.4-4.9 s text only | 4 / 1 / none | fast boards, props, empty plates | dresses people modern; copies a reference's pose; fake signatures and gibberish text; drifts off-model |
Licences: FLUX.2-klein-4B Apache-2.0; FLUX 3 Klein FLUX Kommunity v1.0 (Qualifying User; human review; AI
disclosure; never train on outputs); H3 Image: MiniMax-H3-Image Community License (owner decisions in
`production/h3img/README.md`). Photorealistic styles are banned for card art (`/Volumes/ExternalData/card-art/AGENTS.md`).

## The rules (all models unless marked)
1. **Write a caption of the finished picture, third person, present tense.** No "you", no commands, no "make".
   H3 Image: open "The image is a <medium>: a <shot> of <who> ...". FLUX 3: dense prose in its trained register,
   200-350 words. FLUX.2-klein: plain prose, camera sentence first, under ~350 words (it truncates at 512 tokens).
2. **Describe the frame, not the camera.** Say what is in frame and what the frame cuts ("head, shoulders and upper
   chest; the top of the forehead cropped by the frame"), how much of the height a thing fills ("about half the height
   of the image"), and where it sits ("eyes a third of the way down", "lower left"). Lens numbers do nothing. FLUX.2
   follows plain angle words partly (top-down yes, high angle partly, worm's-eye no).
3. **FLUX 3: pin placement with box rows** written into the prompt (`[{"id","bbox":[y0,x0,y1,x1] on 0-1000,"desc"}]`;
   with a reference, ONE donor row per person). Boxes moved subjects exactly where asked and made seeds differ.
4. **State body direction as a fact** in camera terms: front-facing, front three-quarter, left/right-facing
   profile, rear three-quarter; and for a person who must face us, "her face, chest and both shoulders square to the
   viewer". Otherwise a reference's pose leaks (FLUX 3 kept a back-turned pose in 5 of 8).
5. **Faces as visible states with a cause.** Eyes (where they point, open/narrowed/wet), brows, mouth (open/closed,
   teeth or not), each doing something; a cause in the scene (a moment, a held object). No bare mood words, no
   softeners ("faint", "hint of", "slight"); at most half of a set smiling; vary eyelines.
6. **Give the face enough of the frame.** Waist-up or closer when the face or hands matter; small faces lose detail.
7. **Age as a number plus visible signs** ("a 20-year-old ... smooth skin, full hair"); for card art also the
   owner's age rules (family 35 or younger with a number; best friends 20; no minors).
8. **One person: say it once, and make the setting empty in positive words** ("the only person in the picture",
   "deserted", "empty"). Negations ("no other people") neither helped nor hurt; never describe anyone you don't want.
9. **Keep text carriers out, or specify them fully.** Badges, patches, banners, signs, screens, book pages, labels,
   tattoos, "runes" draw fake letters; say surfaces are "plain", "unmarked", "blank"; "carvings, shapes only" removed
   letters 3 of 3. Never "card", "sheet", "poster", "cover", "board" (H3's expander turns them into labelled designs).
   Exact words go in quotes with surface and position. H3 Image: MiniMax recommends ending with "The image contains
   no text, letters or numbers." (untested here; papers find "no X" weak, so leaving carriers out matters more).
10. **Variety from words, then seeds.** Vary the person's description, the described frame (subject 5% / 30% / 80% of
    the frame; lower-left / centre / upper-right) and the light per picture; new seed per picture too. Keep seed and
    size fixed when comparing two wordings.
11. **Order:** what the picture is and who; the moment and face; pose and contact; clothing; setting placed in the
    frame; light (source, side, effect on the face); style marks last. (FLUX.2: most important first.)
12. **Style: one, or two with jobs.** For a crossover give each tradition a job (one supplies medium and rendering,
    the other subject or character design), say the picture is one physical object, name the palette, and fence off
    what the second tradition drags in (seals, inscriptions, period costume). Styles carried by shape and large
    high-contrast colour survive small sizes; fine line, hatching and impressionist edges dissolve.
13. **Size.** H3 Image: MiniMax's range is about 4-20 MP, best ~16 MP (2:3 = 3360x5024); 4 MP is the floor, drafts
    below it are only for layout. FLUX.2: multiples of 16, 2 MP recommended. FLUX 3: up to 4K; 4 MP with references.
14. **References.** H3 Image: `<Picture N>` and `<Subject N>` with fully / partially preserved, attribute transfer,
    weak reference. FLUX: "image 1" (4B) or `<ref_image_0>` plus a donor row (FLUX 3). Never a people-free scene as
    image 1 (copied whole); style references were unreliable; mix styles in words.
15. **Rewriters.** Running H3's expander or FLUX 3's upsampler adds unasked details (a live wolf, frost, titles); the
    owner ranked the upsampler path worst (csc-phzl, conclusion pending). Default: write the caption ourselves in
    their register. Using MiniMax-H3-Image-PE locally needs owner approval (17.9 GB + GPU time).

## Templates
**H3 Image (card art: generated by `card_prompt.py` template v5):**
`The image is <style>: a <shot size> <angle>, <lens feel>, of <who with number age>, <orientation>, who <moment>.
<eyes clause>, <brows clause>, and <mouth clause>, <eyeline>. <Clothing sentence>. <Pose and hands sentence>.
<Setting sentence with two placed elements>. The light is <source> <side>, <pattern> light, <rim>; <mood>.
<Placement in frame fractions>. <No-text sentence>.`
Next step (from the findings): replace "<angle>, <lens feel>" with what the frame shows.

**FLUX 3 Klein:** `{MEDIUM}. {FRAME AS DESCRIBED}: {SUBJECT <subject_1>} {ACTION}, {"the only person in the picture"}.
{FACING AS FACT}. {SETTING frame-relative}. {LIGHT: source, direction, colour}.` then the box rows.

**FLUX.2-klein-4B:** plain prose, camera/frame sentence first, "image 1" for a reference, under ~350 words, end
`Style: ... Mood: ...` and the surfaces-unmarked wording; check corners for fake signatures.

## Review
- Did the frame come out as described (what is in frame, cut points, fractions)? Body direction right?
- Face: do eyes, brows and mouth do what was written? Is it the default pleasant face anyway?
- Count people; look for reflected or pictured people. Look in corners and on every surface for fake letters.
- Hands: fingers, contact. Style: did the medium hold, or did it drift toward a photograph?
- For a set: do neighbours differ in frame, angle and face, or did seeds give look-alikes?

## Open (untested here)
H3 Image: the no-text closing sentence on/off; draft size vs 16 MP on prompt-following; seed variety; whether the face
sentence's position matters; MiniMax-H3-Image-PE locally. FLUX: 4B with box rows; FLUX 3 Base (50 steps) for variety;
hex colours. Strong expressions on H3 Image (its showcase has none).

## How it works
Sources: H3 Image research report (ticket csc-4k9v, 2026-12-02, primary sources S1-S20, P1-P13, V1-V7), FLUX
prompting report (csc-8rar, 2026-11-09), rewriter experiment (csc-phzl), style practice (csc-vlad), image library
README (`production/imagegen/README.md`), H3 Image on a 3090 (`docs/H3_IMAGE_ON_A_3090.md`, csc-b4zq), card rounds
(csc-pfvq). Details and quotes: `findings.md`. Cost: longer prompts and a described frame per picture. Benefit:
prompts the models follow, fewer look-alikes, no fake lettering.
