# Calibration: the owner's verdicts, part by part (card-opener reference)

Source of every version and critique: ~/code/characteragent.ai-growth/character-story-workshop/hardware-store-owner-openers.md
(Calibration section, 2026-12-16) and ~/code/characteragent.ai-growth/skills/card-writing-wip/SKILL.md. The owner's
words are quoted unedited, typos kept. "Part" is the brief part in SKILL.md. The part each verdict maps to is this
skill's reading; the owner has not confirmed it.

## The one kept opener: C1 v7 (117 words), as a filled brief

> You moved here from the city a week ago, into the house your grandmother left you. Almost everything in it needs
> fixing, and you don't know how to fix any of it. This morning you walk into the hardware store on Main Street with a
> list in your hand.
>
> {{char}} owns the store. He is behind the counter, counting screws into a paper bag, and he looks up when you come in.
>
> "Let me see that," he says, and holds out his hand. He reads the list to the bottom, and then he looks at you
> properly for the first time. "Most of this you can learn. A couple of these I'd rather you didn't try alone."

Owner: "this is actually better. let's keep v7. list out what went right so we can bottle this up."

```yaml
promise: a quiet, capable local man notices the newcomer from the city (small town, slow burn, strangers to lovers)
stage: strangers; first meeting; nothing has passed between them
footing: [moved from the city a week ago, into the house your grandmother left you;
          almost everything needs fixing and you don't know how; you come into the store with a list]
doing: counting screws into a paper bag
want: to see what you are up against -> "Let me see that"
edge: slow to trust newcomers (card); he will not just sell you everything -> "A couple of these I'd rather you
      didn't try alone" (care that carries a judgement, never contempt)
notice: "he looks at you properly for the first time"
door: an offer he has not made. Stories it can start: (1) ask which jobs, and he starts teaching you (a first job
      together); (2) bristle at being judged (friction and banter); (3) ask how he knows the house (the house's history)
thread: the list; every item on it is a reason to come back
held_back: his secret and past, the grandmother's history with him, town and road names, every other person
```

Surface not to copy: the counter, the list, the held-out hand. Another card needs its own doing, want and thread.

## C1, "He expects you to sell" (version B of him, strangers, the store)

| Version | What it did | The owner's words | Part broken |
|---|---|---|---|
| v1, 165 words | He lectures ("By October there's a For Sale sign") and then agrees to help with everything. | The critique he pasted and asked to be used: "A scene: what the store looks, sounds and smells like, and what his hands are doing." "One flicker of attraction: something he notices about you, under his suspicion." "Less said, more done: he should show the doubt through what he does with the list, not a speech." "Keep the conflict open: don't agree to help everything at once. Leave a condition or a test, which also gives the user something to push against over the next 5+ messages." "Directions that lead to different stories: for example, the house's history, a neighbour, or a first job together. Not three answers to one question." | Doing (none), Notice (none), Edge as a speech, Door closed by agreeing to everything |
| v2, 245 words | He pins the list where you cannot reach it and sets a porch-step test. | "what the fuck is this" | Doing and Want: no real store owner would do it. The test came from obeying "Leave a condition or a test" literally. Read "keep the conflict open" as Edge plus Door, never as a contrived test. |
| v3, 227 words | Things already happening; Creamery Road, the Farnham house and Pauline Greer in a few lines. | "they are dropping into the world too fast." | Footing missing; a third person |
| v4, 277 words | Setup added, and everything else kept. | "This isn't working, it's like too much has happened, we need to just have 1-2 paragraphs, 1-3 sentences each, setup only." | Held back: too much on the page |
| v5, 80 words | Setup only; he does not speak. | "well read the character card creation docs again" | Want: no line from him (every top-10% small-town card has him speak in the first message, trope-card-analysis.md) |
| v6, 95 words | His line belittles you: "Then I'll tell you which half to leave to somebody who knows what they're doing." | "no it starts conflict too early, show me where in the reports it said to open with a conflict", then "No it's fine, just don't make him a PIECE OF SHIT" | Edge as contempt |
| v7, 117 words | Kept. | "this is actually better. let's keep v7." | All nine present |

## C2, "He has the key to your back door" (version C of him, strangers, the store)

| Version | What it did | The owner's words | Part broken |
|---|---|---|---|
| v1, 172 words | He produces her back-door key and confesses his opinions about her family. | On the first two sentences ("{{char}} knows who you are before you say a word. He looks at you across the counter of the hardware store, and he does not smile."): "this is good above". On "You're Ardis Farnham's grandchild ... I wondered when you would come in.": "this is a bit worse but makes sense." Then: "key to the back door is WEIRD AS SHIT." "the right move is for him to give her the key like a NON creep." On the confession: "way too deep into the plot, the user doesn't have any agency." | Notice and Edge right in the first lines; Doing creepy; Held back broken (backstory and opinions spoken) |
| v2, 123 words | Starts cold, then offers help with no cause between. | "why would you write it with massive character inconsistency" | Edge: two motives patched line by line, no single person under them |
| v3, 97 words | Stays reserved; ends "She left this with the store, for deliveries," he says. "It's yours now." | "but... it goes nowhere???" | Door closed: the transaction completes, he wants nothing more, the reader can only say thank you. Thread gone. |

The owner's "give her the key" is his shorthand. The card rule still applies: never state the reader's gender.

## The sixty openers (section 3 of the openers file)

Rejected as a set: "This is unfortunately LLM slop." Parts broken across them, with his words:
- Promise: "btw none of these are hardware store openers??? it's all weird stuff with sheds and roof and heaters."
  (9 of 60 were set in the store.)
- Every sentence about him, you, or what is between you: "The thermometer on the porch says four degrees and the one
  in the kitchen says fifty-one and falling." -> "user has absolutely no idea why it matters, EVERY SINGLE WORD, should
  answer "why do i care? why do i care? why do i care?"" And "no one carees about the technical details about starting
  a boiler!"
- Sentence faults (humour, an object doing a person's verb, unclear pronouns, references, slang): the full list is in
  card-writing-wip. They passed the code checker with 0 hits, so a clean check does not mean a usable opener.

## A brief for a hostile trope (illustration, not approved)

Billionaire Heir, opening `offer` (cards/billionaire-heir.yaml). The card says he is "rude to his staff", "treats
{{user}} badly" and never "says please"; the arc is enemies to lovers. The owner's "don't make him a PIECE OF SHIT"
was said about the hardware store owner, so how far this edge may go is his decision. This brief marks the choice and
leaves it open. It is not an exemplar.

```yaml
promise: a cold, exacting boss who needs you more than he will admit (contract marriage, enemies to lovers)
stage: boss and personal assistant; he has never asked you for anything personal
footing: [you are his personal assistant; everyone else has gone home; he has called you into his office]
doing: (card-specific; something he would really do at that hour, not a pose)
want: your signature before you leave the room (card fact) -> the deal stated as an order (card's first_line_intent)
edge: pride: he "never admits he needs anyone" (card). OPEN for the owner: orders and coldness aimed at the
      situation, or at you? Romance craft says the reader must glimpse a reason to hope early (one crack, one sign of
      respect), or the pairing "reads as a tolerance contest" (cold-open-research.md).
notice: (one sign that you, specifically, matter to the deal; never what he sees)
door: the unsigned contract and the pen. Stories: read and bargain; refuse; ask why you
thread: a one-year contract
held_back: why the money depends on marriage, his family, the rules of living together (the courthouse opening)
```

## Exemplar bank

Only openers the owner keeps go here. As of 2026-12-16: C1 v7. Load the exemplars together with their briefs, so a
writer copies the parts and not the surface.

## Owner ruling 2026-12-17 on the reader
"never what you do. only where you are. it is CRITICAL or the LLM will narrate what you do the whole card. it is better NOT to say the user is where they are either, instead just describe the scene, the mood of char, the relevant wncironmwnt like a set. theres never a toilet or an irrelevant item in a move. we need to be CINEMATIC!!"
v7 was kept on 2026-12-16 with "you walk into the hardware store" and "you don't know how to fix any of it"; under this ruling those lines go. Its other parts (his doing, his line, the notice, the door) stand.
