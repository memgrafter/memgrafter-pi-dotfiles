---
name: card-opener-v3
description: DRAFT v3 (outside sources only, reference-checked). Build the first message of a roleplay character card (first_mes or an alternate greeting) from what readers say they came for (the story they already picked, a place to stand in it, a character who notices them, and a door left open), by filling an eight-part brief before writing a word. Each part cites a named outside source (Reddit users of JanitorAI and Character.AI, romance, screen and fanfiction craft writers, game designers, SillyTavern's docs, published studies), checked claim by claim in VERIFICATION.md, so a draft fails for a reason you can name and look up. Use before writing, reviewing or choosing any first message or alternate greeting.
---

# Card opener (DRAFT v3, outside sources only, reference-checked)

This skill treats the opener as the place where a reader decides whether there is a place for them in the story and
somewhere to go. It splits that decision into eight parts, each tied to what users, writers, designers and
researchers have said, so each can be written and checked on its own. Every quote and number below was checked
against its source; see `VERIFICATION.md`.

## Why use it
- **Readers leave at the opener when it gives them a position they would not choose.** "It seems that about 90% of
  the bots I open to chat with I immediately leave because of an intro message that I can't work with (defines
  user's actions or starts a scenario that I don't like)" (r/JanitorAI_Official 1slee4e, 97 points). More in intent.md.
- **The model copies the opener.** "The model is more likely to pick up the style and length constraints from the
  first message than anything else, so it's important to write it in a way that you want the responses to be"
  (SillyTavern, Character Design, https://docs.sillytavern.app/usage/core-concepts/characterdesign/). Users see the
  same: "When the bot's intro is like this, it's often that it'll keep talking in the intro message format"
  (r/CharacterAI 1qyzll3); symbols used in the intro "find their way into your chats too" (1qrhswt, 301 points).

## When to use
- Writing or revising `first_mes` or alternate greetings.
- Reviewing drafts, by a person or a model, before anyone reads them as finished.
- Briefing a person who writes greetings by hand: give them the filled brief, not a finished draft.

## When NOT to use
- Description, personality, scenario: they hold what the opener draws on, with their own jobs.
- In-chat replies, picture prompts, marketing copy.
- As proof that an opener works. The sources here are user complaints, craft advice and studies of stories and
  platforms; none of them tested what an opener's form does to chats.

## Read first
1. The card itself: its tags, description, scenario and personality.
2. `intent.md` (here), once: what readers want at the opener, with every source.

## What the reader checks at the opener
This skill assumes the reader arrives having chosen a fantasy from the card's picture, name, tags and description.
In the opener they check:
1. **Is this the story I picked?** "Wanting romance between two characters and then the intro message is that she's
   your enslaved wife or some bs" (r/JanitorAI_Official 1q74vt1, 476 points).
2. **Where do I stand, and would I want to stand there?** Readers want to see "what position they're put in"
   before chatting (1q5i2u5, comment with 136 points).
3. **Does this character see me?** Users come for "experiences that I've never actually had, like being loved or
   taken care of by a significant other" (Kieserman et al., "Caught in a Mafia Romance", CHI 2026,
   https://arxiv.org/abs/2603.01319).
4. **Is there somewhere to go?** "Somebody wants something. Something's standing in their way of getting it"
   (Aaron Sorkin, Scriptnotes episode 753, 2026, https://johnaugust.com/2026/the-one-with-aaron-sorkin).

When a check fails, readers leave (1slee4e) or edit the intro to remove the part they do not want (r/CharacterAI
1vc9438). The eight parts below serve these four checks.

## The brief: fill it before writing
One decision per part. Keep the brief in your notes, never in the greeting.

| Part | The one decision | Serves | Source |
|---|---|---|---|
| 1 Promise | The one pleasure this card sells, as its tags and description promise it. The scene is a small sample of it. | check 1 | A cold open "must accurately sample the show's actual DNA" (No Film School, https://nofilmschool.com/how-to-write-a-cold-open). Avoid "Promising tropes in tags but not delivering in ch. 1" (River Editor, https://rivereditor.com/blogs/write-fanfiction-1-million-reads-ao3-2026). |
| 2 Stage | Where the two of you stand (strangers, acquaintances, friends) and what has not happened yet. | check 1 | "We don't even know each other and he is already kissing ... BRO YOU'RE SUPPOSED TO BE A STRANGER" (r/CharacterAI 1tr530s, 322 points); "All I want is slow burn that actually stays slow." (comment in 1q74vt1) |
| 3 Footing | Enough for the reader to know who they are in the story and why they are here, without describing them, deciding for them or telling them what they feel. Not empty either. | check 2 | Designers who want agency must help "players transition from their initial expectations to an understanding of how their actions have impact on the model" (Wardrip-Fruin, Mateas, Dow and Sali, "Agency Reconsidered", DiGRA 2009, https://dl.digra.org/index.php/dl/article/download/369/369). Players "have to know why they're choosing it" (Becky Slitt, Choice of Games, "How to Write Intentional Choices", 2016, https://www.choiceofgames.com/2016/12/how-to-write-intentional-choices/). "Your job isn't to describe them. Your job is to make the story feel like it's happening to them." (https://yumefics.com/blog/how-to-write-reader-insert-fanfic). "Do not impose emotions on the player. Don't say ... 'You're sad/angry/upset that X died'" (Choice of Games forum, https://forum.choiceofgames.com/t/january-2025-writer-support-thread/163431?page=17). Users leave intros that define their actions (1slee4e) and complain about intros with "no actual story going on" (1qyzll3, 514 points). |
| 4 Want | What the character wants from this moment, small and now. | check 4 | Sorkin: "Somebody wants something." |
| 5 Edge | What stands in the way, shown as reserve, never as contempt for the reader, and with no unexplained turn from cold to warm. | check 4 | Sorkin: "Something's standing in their way of getting it." "The grump should be reserved, not cruel" (https://www.multic.com/guides/grumpy-sunshine-trope/). "Without an early, private moment of decency from the grump, the pairing reads as a tolerance contest." (https://writinghabit.app/tropes/grumpysunshine). Radway's romance readers distrusted a hero who decides near the end that "his apparent hatred is actually affection": "Dot's customers dislike such 'about faces'" (Radway, *Reading the Romance*, 1984, as quoted at https://shelflovepodcast.substack.com/p/what-is-a-romance-novel). |
| 6 Notice | One visible sign that the reader registers with the character. Never name attraction. | check 3 | "Early tension should be about noticing ... It shouldn't read as attraction yet" (Quillology With Haya, https://hayatheauthor.tumblr.com/post/826127568987144192/how-to-pace-a-slow-burn-romance). In romances, Radway's readers find "a hero who supplies the tenderness and admiring attention that they have learned not to expect" (publisher's description of *Reading the Romance*, https://muse.jhu.edu/book/44052). |
| 7 Door | The unfinished thing at the end: a situation the reader has to act on, without the literal "what do you do?". | check 4 | "Whatever you do, just make sure they're someplace where they have to take action and then ask 'What do you do?'" (Dungeon World GM rules, https://www.darkshire.net/jhkim/rpg/srd/dungeonworld/12-GM_Rules.html). The situation comes from this rule; dropping the spoken question comes from users, who mock "me when the ai keeps asking 'what do you do?' or 'what is your next move?' at the end of every response" (r/CharacterAI 13q12py, 351 points). |
| 8 Thread | The concrete reason the two of you will keep meeting, present in the scene. | check 4 | Gwen Hayes's "Adhesion" beat: "something happens to keep your main characters close to each other for the duration of the story" (*Romancing the Beat*, 2016; summary https://campfirewriting.com/learn/romancing-the-beat). "Slow burn, not slow pace": "there has to be other plot points happening while the romantic tension is building" (Falon Ballard, Writer's Digest, 2022, https://www.writersdigest.com/write-better-fiction/5-keys-to-writing-a-slow-burn-romance). |

**Held back:** any plot beyond this meeting. "Don't prep plots, prep situations" (Justin Alexander, 2009,
https://thealexandrian.net/wordpress/4147/roleplaying-games/dont-prep-plots). Users: "9/10 bots I want to talk to has
some retarded extra twist thrown in that totally ruins the whole idea and RP potential." (comment in 1q74vt1)

## Writing it
- **Length:** no source here gives a word range. The model copies the opener's length (SillyTavern, above), so write
  it at the length you want replies to be.
- **Sentences:** write it as a careful person would. Readers spot machine intros and hold it against the bot ("Stop
  using a.i to make your bot personality and intro messages", r/JanitorAI_Official 1vksyjt, 263 points). Users also
  mock the "No ___. No ___. Just ___." pattern in the platform's own replies as "GPT slop" (comment in r/CharacterAI
  1tr530s, 216 points). Bad grammar stops them before they start ("I can't start a conversation with a bot if the
  intro is almost unreadable", 1scfkza).
- **Format:** use only the formatting you want in every reply; it carries into the chat (1qyzll3, 1qrhswt).
- **Alternate greetings:** give each a short label of its situation and stage. Readers like a "summary of each intro
  like: intro 1 : canon intro intro 2 : 4 months after [event] intro 3 : on a date" (1s9891h, 86 points).

## Filtering a draft (person or model)
Read the draft against each item; each one is tied to the source named in the brief or above.
1. Not this card's promise, or the wrong stage (strangers already intimate) (Promise, Stage).
2. A sentence decides what the reader does, describes them, or tells them what they feel; or the reader cannot tell
   who they are and why they are here (Footing).
3. A plot beyond the meeting is already moving, or a twist changes the story the card promised (Held back).
4. The character belittles the reader, or turns from cold to warm with no cause (Edge).
5. The ending closes: nothing is left that the reader has to act on, or it ends on a bare "what do you do?" (Door).
6. Nothing in the scene gives the two a reason to meet again (Thread).
7. Machine patterns, bad grammar or formatting you would not want repeated (Writing it).

## Checks
Reading questions, answered with the quoted span:
- Which tag or trope does this moment sample?
- After the opener, can a reader say who they are and why they are here?
- What does the character want? Quote the line.
- What stands in the way, and is it reserve rather than contempt?
- Quote the notice.
- What must the reader act on at the end?
- What brings them back together?

Cost: a brief of eight short lines before each opener. Benefit: every check points to a named source you can read.
