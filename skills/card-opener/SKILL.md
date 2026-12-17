---
name: card-opener
description: DRAFT v1. Build the first message of a Character Agent card from what the reader came for (the story they already picked, a place to stand in it, a man who notices them, and a door left open), by filling a nine-part brief before writing a word, so a person, a model, or both together can write, filter and fix openers against the owner's rulings instead of polishing prose. Use before writing, reviewing or choosing any first message or alternate greeting. Every rejection the owner made on 2026-12-16 (sixty openers called "LLM slop", then C1 v1-v6 and C2 v1-v3) traces to one missing or broken part of the brief; the one opener he kept (C1 v7, 117 words) has all nine.
---

# Card opener (DRAFT v1, cg-rven)

The opener is not a sample of fine prose. It is the moment a reader decides whether there is a place for them in
this story and somewhere to go. This skill splits that moment into nine parts small enough to write, check and fix
one at a time.

## Why use it
- **Fixing sentences did not fix openers.** Each of C1 v2-v6 answered the last critique and broke a different part:
  a contrived test, then too fast, then too much, then no voice, then contempt (calibration.md). Working part by part
  stops that.
- **Readers leave at the opener when it gives them a position they would not choose.** "It seems that about 90% of
  the bots I open to chat with I immediately leave because of an intro message that I can't work with (defines
  user's actions or starts a scenario that I don't like)" (r/JanitorAI_Official 1slee4e, 97 points). More in intent.md.
- **In this app the opener cannot win the tap.** Discover shows the picture and name. The detail page shows tags and
  description. The opener appears only after Start Chat (byollm DiscoverView.swift). Its job is the first reply and
  the five after it (byo-2m8k: 6+ user messages in the first chat).
- **The model copies the opener.** The app sends the greeting with every request: in the history until round 28, then
  in the system prompt under "The first message sets the tone of the story." (ChatWindow.swift, PromptContext.swift).
  The model is "more likely to pick up the style and length constraints from the first message than anything else"
  (SillyTavern docs). A joke, a third person or a long opener in the greeting comes back in every reply.

## When to use
- Writing or revising `first_mes` or alternate greetings (story-card `openings[]`).
- Reviewing machine drafts before the owner sees them. Choosing which opening is `openings[0]`.
- Briefing a person who writes greetings by hand: give them the filled brief, not a finished draft.

## When NOT to use
- Description, personality, scenario: they hold what the opener draws on, with their own jobs.
- In-chat replies, picture fields (`card-fields`, `card-portrait`), marketing copy.
- As proof that an opener works. The parts come from user voice, craft consensus and the owner's verdicts. Only the
  owner's read and first-chat depth in the app test them.

## Read first
1. `~/code/characteragent.ai-growth/skills/card-writing-wip/SKILL.md`: the owner's critiques in his own words. They
   bind every sentence. Quote them, never restate them (owner: "try not to paraphrase because llms are like some kind
   of primal toxic virus for other llms, the words wont come through if you parapharase.").
2. The card spec (story-card YAML): premise, scenario_facts, traits, behavior, `openings[]`.
3. `intent.md` (here), once: what readers want at the opener, with sources.
4. `calibration.md` (here): every owner verdict mapped to the part it broke, and v7 as a filled brief.

## What the reader checks at the opener
They arrive having chosen a fantasy from the picture, name, tags and description. In the opener they check, fast:
1. **Is this the story I picked?** The trope, the dynamic, the relationship stage.
2. **Where do I stand, and would I want to stand there?** A position from the premise, with dignity, nothing decided
   for them.
3. **Does he see me?** Being noticed and cared for is the core of the fantasy.
4. **Is there somewhere to go?** Something unsettled between the two of you that a reply can move, and a reason it
   continues.

If any one of these fails, they swipe, edit the intro or leave (intent.md). The nine parts serve these four checks.

## The brief: fill it before writing
One decision per part. Write the brief in the opener's reviewer notes, never in the greeting.

| Part | The one decision | Serves | The owner's words |
|---|---|---|---|
| 1 Promise | The one pleasure this card sells, as a reader would say it, from its tags and description. The scene is a small sample of it, set where the card lives. | check 1 | "btw none of these are hardware store openers???" |
| 2 Stage | Where the two of you stand (strangers, acquaintances, friends) and what has not happened yet. | check 1 | "they are dropping into the world too fast." |
| 3 Footing | The set, shot like a film: the scene, his mood, and only the parts of the place that matter to the two of you. Never what you do; better not to say where you are either. Every object on the set earns its place. | check 2 | "never what you do. only where you are. it is CRITICAL or the LLM will narrate what you do the whole card. it is better NOT to say the user is where they are either, instead just describe the scene, the mood of char, the relevant wncironmwnt like a set. theres never a toilet or an irrelevant item in a move. we need to be CINEMATIC!!" (2026-12-17); "we need to just have 1-2 paragraphs, 1-3 sentences each, setup only." |
| 4 Doing | One small, ordinary thing his hands are doing that fits his life (counting screws). Nothing a real person in his job would not do. | check 3 | "what the fuck is this" (v2's porch-step test) |
| 5 Want | What he wants from this moment, small and now. It becomes his first line. | check 4 | v5 had no line: "well read the character card creation docs again" |
| 6 Edge | What holds him back, and the reason, taken from the card. One motive explains both his reserve and his care. Never contempt for you. | check 4 | "just don't make him a PIECE OF SHIT"; "why would you write it with massive character inconsistency" |
| 7 Notice | One visible sign that you register with him. Never name attraction, never say what he sees. | check 3 | kept in v7: "he looks at you properly for the first time" |
| 8 Door | The unfinished thing at the end: his line or his held action. Name three different stories a reply could start from it. | check 4 | "but... it goes nowhere???" |
| 9 Thread | The concrete reason you will meet again (the list, the house, the contract), present in the scene, not explained. | check 4 | (v1 critique he asked to be used) "gives the user something to push against over the next 5+ messages" |

**Held back:** the card's secret, his backstory, other people, and any plot beyond this meeting. Owner: "way too deep
into the plot, the user doesn't have any agency." Only {{char}} and you are in the scene (owner: "stop including a
3rd person, its weird. that should be the default for all first messages.").

The brief maps onto the card spec: `place` and `time` from Stage, `facts` from Footing and Want, `first_line_intent`
from Want, `hook` (a few words for the greeting picker) from Door or Thread, and `greeting` is the text.

## Writing it
- **Shape (C1 v7, with the 2026-12-17 ruling):** the set in one or two paragraphs of one to three sentences (Footing). Then him: Doing, his
  first line (Want), the Notice, and his last line or held action (Door). His reserve (Edge) shows in what he says and
  does not say.
- **Length:** 80-170 words; aim near the app's reply limit (100 words by default, SettingsViewModel.swift). v7 is 117.
  The card corpus favours longer openers for chats started; that does not transfer here (see Length below).
- **Sentences:** follow card-writing-wip line by line. The lines that bind every sentence: "Attempting humor: never
  attempt humor"; "EVERY SINGLE WORD, should answer "why do i care? why do i care? why do i care?""; "All people care
  about is interpersonal drama and relationships!"; "standard midwestern english in writing, NOT KITCHY, standard,
  classy middle class with NO SLANG whatsoever". A person is the subject of each sentence; every pronoun has one owner.
- **The reader ("you"):** never what you do. Owner 2026-12-17: "never what you do. only where you are. it is CRITICAL or the LLM will narrate what you do the whole card. it is better NOT to say the user is where they are either, instead just describe the scene, the mood of char, the relevant wncironmwnt like a set. theres never a toilet or an irrelevant item in a move. we need to be CINEMATIC!!"
  So no "you walk in", "you hold", "you see", "you don't know", and no words, reactions, feelings or choices. Prefer
  not even stating where you are: show the set (the scene, his mood, the relevant things in it) and let the reader
  step into it. v7's "you walk into the hardware store" and "you don't know how to fix any of it" fail this ruling.
- **Do not copy v7's surface** (a counter, a list, a held-out hand). Copy its parts.

## Filtering a draft (person or model)
Read against the brief in this order, and stop at the first failure. Fix that part in the brief, then rewrite; do not
patch the sentence.
1. Not this card's promise, or the wrong stage (strangers already intimate, plot already moving).
2. A sentence says what the reader does or knows, or states where the reader is instead of showing the set; or the set
   holds something that does nothing ("theres never a toilet or an irrelevant item in a move"). Names of towns, roads
   or people arrive before the set.
3. Too much has happened: a secret, backstory or plot is on the page ("too much has happened").
4. A third person is in the scene.
5. He belittles the reader, or turns from cold to warm with no cause between.
6. He does something no real person would do: a test, a prize, a creepy object ("key to the back door is WEIRD AS
   SHIT."; "the right move is for him to give her the key like a NON creep.").
7. The ending closes: a transaction completes, he wants nothing more, or the reader can only say thank you.
8. Sentence faults: every line of card-writing-wip.

## Checks
- **Code (no model calls):** mark each opener as in `character-story-workshop/tools/check_openers.py`'s docstring,
  then run it from `~/code/characteragent.ai-growth/character-story-workshop`:
  `/Volumes/ExternalData/card-gepa/venv/bin/python tools/check_openers.py FILE.md --opener-words 80 170`.
  It catches the measured tic list, em dashes, a question ending, "what do you do" closers, a secret phrase on the
  page, and it lists every "you" used as a subject for a person to read. v7 passes.
- **Reading questions**, answered with the quoted span: which tag does this moment sample? After the setup, can a
  reader say who they are and why they are here? What does he want (quote the line)? Why does he hold back, and is that
  in the card? Quote the notice. Name three different stories a first reply could start; if only one comes, the door
  is closed. For each sentence: is it about him, you, or what is between you?
- **Not allowed:** simulated user replies (card-gepa owner rule: "llm's cant type like humans, not even imagine it")
  and LLM-judge scores as a test of quality (judges are near chance on prose quality; cg-mmw1).

## Working with the owner
- One opener at a time, one version per turn, one tool call per response (owner: "I also asked you to do 1 tool call
  per resposne to reduce drift and allow correction but you COMPLETELY ignroed me.").
- Each new version goes under the old one, with his critique between them in his words. Add new critiques to
  card-writing-wip verbatim.
- When he asks where a claim comes from, show the line, and say plainly when the source does not support it.
- Hand over the brief, the text, the checker result, and the parts you are unsure of.

## Length: the open tension
- Popular cards' openers run long: top-10% medians of 170-270 words in our trope sets (trope-card-analysis.md), and
  longer greetings go with more chats started but slightly shorter chats.
- That link is not the opener winning the tap. On JanitorAI it is as strong when the creator hid the definition, and
  users say the intro is hidden then too (rank correlation with chats +0.22 hidden, +0.15 visible; 120,301 cards).
  Messages per chat fall as openers grow in both groups: 13.5 to 10.5 (visible) and 11.1 to 7.7 (hidden), from under
  150 tokens to over 600 (`card-gepa/tools/opener_shape.py --length-by-hidden`).
- In this app the opener is never seen before Start Chat. The model copies its length, replies default to 100 words,
  and bot turns of 50-150 words go with the deepest chats (cg-9azn). The owner's direction and v7 agree.
- The opener bank of top first messages for our 90 tropes (cg-gn0f, 2,789 cards after the minors prefilter) has a
  median of 141 words (middle half 81-229); 63% end on action or narration, 21% on a spoken line, 14% on a question.
  A sample of what popular cards do, not ground truth: matches are unread and the prefilter dropped 25-60% per trope.
- So the band is 80-170 words until an in-app test (byo-4ues switch, first-chat user messages) says otherwise.

## Open (for the owner; see cg-rven)
- Premise actions: settled by the owner 2026-12-17 (Footing, and "The reader" above): never what you do, and better not
  even where you are; describe the set.
- Hostile tropes: Billionaire Heir's card says he "treats {{user}} badly". How far may his edge go, given "don't make
  him a PIECE OF SHIT" was said about the hardware store owner? calibration.md has a brief that marks the choice.
- Exemplars: v7 is the only owner-approved opener. Add others only when the owner keeps them.

Cost: a brief of nine short lines before each opener, and one version per turn with the owner. Benefit: drafts that
fail for a reason someone can name and fix, instead of "slop" that no edit rescues.
