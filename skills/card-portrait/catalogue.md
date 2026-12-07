# Card portrait catalogue: light, pose, expression, costume, set, colour, and trope starting points

Reference for the `card-portrait` skill. Labels as in `camera-composition/catalogue.md`:
- **[evid]**: measured evidence.
- **[conv]**: a convention from a cited book.
- **[recall]**: standard teaching, not re-read this session.
- **[ours]**: our inference.
- **[owner]**: an owner rule.

Angle, lens, shot size and depth staging are not repeated here: use the `camera-composition` catalogue (layers 1-2).

## Sources
| Key | Source |
|---|---|
| NF | Nick Nelson (Netflix Head of Product Creative), "The Power of a Picture", about.netflix.com, 2016-05-03 (read 2026-12-02) |
| BR | Blain Brown, *Motion Picture and Video Lighting*, 3rd ed. (Routledge 2018), and *Cinematography: Theory and Practice*, 4th ed. (Routledge 2022) [recall: chapter contents not re-read] |
| CC | `camera-composition` catalogue (Mascelli, Katz, Van Sijll, Mercado, Block, Glebas; see its source keys) |
| APP | byollm views, checked 2026-12-02: `ContentNet/DiscoverView.swift` (2:3 tile), `Chat/MessageCard.swift` (40 pt circle, centre), `Speech/SpeechPlaybackViews.swift` (top square) |
| GR | characteragent.ai-growth `research/design/browse_cards_research_01.md` (tile widths about 178 pt for 2 columns, 117 pt for 3) |

## Attention (what the audience evidence says)
- Artwork took over 82% of browsing focus; members spent 1.8 s on each title (NF) [evid].
- Faces with complex emotion beat stoic or benign ones (NF) [evid].
- Visible, recognisable and polarising characters, villains included, draw more engagement (NF) [evid].
- Win rate drops sharply above 3 people; ensembles are "too complex at small sizes" (NF) [evid].
- Regional differences exist for some titles (NF) [evid]. Our audience is not Netflix's: treat these as priors, not
  as proof [ours].

## Light (BR [recall] unless marked)
| Pattern | What it looks like | Conventional feeling | Use for |
|---|---|---|---|
| Rembrandt | key 45 degrees to the side and above; a small triangle of light on the far cheek | drama, depth, gravitas | bosses, villains, brooding leads |
| Short light | the key lights the side of the face turned away from camera; the near side falls into shadow | slimming, moody, secretive | danger, mystery, romance with an edge |
| Broad light | the key lights the side turned toward camera | open, friendly, available | comfort characters, friends |
| Butterfly (Paramount) | key high and in front; a small shadow under the nose | glamour, poise | royalty, elegant leads |
| Loop | key slightly off-axis; a small nose shadow toward the cheek | natural, flattering | everyday characters (default) |
| Split | the key lights exactly half the face | divided, threatening, torn | villains, rivals, angst |
| Rim / back light | light from behind edging hair and shoulders | separation from the background, a halo of importance | any dark subject on a dark ground; fantasy |
| Motivated practical | a lamp, candle, screen, fire or lantern in frame is the key | believable, intimate, story-carrying | every card: name the source |

Mood is set by the key-to-fill ratio: low-key (strong contrast, deep shadow) reads tense, dramatic or noir; soft
high-key (gentle contrast) reads warm, safe and light. Hard light (small, direct source, crisp shadows) reads stark;
soft light (large or diffused source) reads gentle. A catchlight in each eye makes the face read alive [recall]. In a
prompt, name the source, its side, its colour and its quality ("warm lamplight from the left, soft").

## Pose [recall: portrait and fashion practice]
- Shoulders turned 30-45 degrees from the lens with the head turned back reads natural and dimensional; square-on reads
  confrontational or stiff. Use square-on on purpose, for a challenge.
- Weight on the back leg and a relaxed front leg (contrapposto) reads at ease. Even weight reads rigid.
- Chin slightly forward and down defines the jaw and reads confident. Chin up reads proud or arrogant; chin down with
  eyes up reads shy, intense or menacing, depending on the expression.
- Give the hands a task (a cuff, a mug, a book, a strap, a hand wrap, a railing). Idle hands look posed and are where
  the model fails most; fewer visible fingers means fewer failures [ours, from the H3 rounds].
- Leaning in reads interest or threat; leaning back reads ease, status or distance.
- Body language that matches the trope: crossed arms (guarded, rival), open chest (welcoming), a hand on a door frame
  or car (owning the space).

## Expression [NF evid for complex beats plain; the rest recall]
- Name a mix, not a label: "amused but wary", "tender and tired", "smug, with a flicker of hurt".
- A real (Duchenne) smile involves the eyes (crow's feet, raised cheeks); a mouth-only smile reads polite or false.
  Use the false one on purpose for a manipulative character.
- Slightly narrowed lower lids read focused and confident; wide eyes read surprise or innocence.
- One-sided expressions (a half smile, one raised brow) read knowing and playful.
- Eye contact with the lens addresses the viewer: you, the user, are in the scene. That suits chat characters
  [ours].

## Costume [recall: costume and character design practice]
- Silhouette first: the shape must read at 120 px (a long coat, a crown, armour, oversized knit, a hood).
- Two or three specific details carry the story: wear (frayed cuffs, scuffed boots), status (tailoring, jewellery),
  habit (rolled sleeves, a loosened tie, glasses pushed up), history (a scar, a bandage).
- Materials catch light differently: leather and silk give highlights, wool and knit stay soft, metal gives sharp
  specular glints. Use them to put brightness where you want the eye.
- Specify any symbol fully, or have none [owner]. Uniforms in prompts must be "plain" or fully described; the model
  otherwise invents patches with garbled letters (c02, csc-pfvq).

## Set [CC for depth staging; the rest recall]
- Three planes: a soft foreground (a lamp, a glass, leaves, rain on glass), the character, and a background that names
  the place.
- One storytelling prop that implies the relationship or the scenario (two mugs, an unopened letter, a wedding band,
  a lantern).
- Keep the area behind the head simple and darker or lighter than the face, so the face holds the most contrast.
- Background signs, posters, book spines and screens grow fake text: blur them, turn them away, or leave them out
  [owner rule; ours].

## Colour [recall]
- Value contrast first (the face against the ground), then hue contrast. Warm skin against a cool background
  (orange and teal) is the common cinematic split; reverse it for a cold character in a warm room.
- One signature colour per character, carried by the costume, so cards stay apart in a grid.
- A limited palette (two or three hues plus neutrals) reads cleaner at small sizes than a full one.

## Trope starting points for the catalogue 01 cards [ours, built from the rows above]
| Group | Cards (manifest 01) | Beat | Angle | Light | Pose and expression |
|---|---|---|---|---|---|
| Power and danger | mafia husband, boss, boyfriend, father, CEO, crime boss, villain, alpha, crown prince, elven king, masked lieutenant | dangerous to everyone, softer with you | slightly low | low-key Rembrandt, short or split; hard key with a cool rim | still, owning the space; a controlled half smile, assessing eyes |
| Warmth and comfort | dads, platonic father, brother, best friend, childhood friend, fluff boyfriend, family patriarch, gentle werewolf | safe, you are welcome here | eye level | soft high-key, broad or loop, warm practicals | open body, a real smile reaching the eyes, offering something |
| Rivalry and friction | bullies, enemies, rival knight, mean girl, roommate | a challenge you want to answer | eye level, square-on | side or split light, crisp | crossed arms, leaning in, a smirk, one raised brow |
| Hurt and longing | angst, hurt/comfort, arranged bride and husband | something is wrong and you could help | slightly high | soft side light, rain, cool fill, one warm source | turned away with the eyes back to you; tired, guarded, hopeful |
| Wonder and story | isekai guide, storyteller, elf ranger, magic professor, RPG adventurers, headmistress | come with me into the story | eye level or slightly low | a practical in frame (lantern, glow, firelight) as the key, rim light | a beckoning gesture or a held object; curious, knowing |
| Everyday and college | classmates, new student, police officers, detective, professor | someone you'd really meet | eye level | natural window or street light, loop | caught mid-task, an easy expression |
