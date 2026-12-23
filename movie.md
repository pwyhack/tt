# `treeof.tech` Launch Video — Full Brief, Verbatim Feedback & Post-Mortem (`movie.md`)

This document captures Patrick's complete creative direction, reference links, verbatim feedback across V1 and V2, what failed, and every local file path in the workspace so individual **Astra** and **Claude** sessions have full context with zero loss.

---

## 1. Patrick's Verbatim Prompts & Feedback (Chronological)

### Request 1 — Initial Ask
> how close do you think we are to launch, and can you get claude opus 5.6 and astra 6.3 to collaborate on a simple, cool, schzio edit for the tech tree project?
>
> should be a short video 20-40 seconds

### Request 2 — Detailed Creative Direction (After V1)
> this is pretty good ill give some feedback, on it in a second because I think its cool,
> in order of images attached
>
> Rm the counter, low aura, and remove the line at the top sorta deal, I think it would be cool to also include a quote on the first slide relevant to this from a high aura person "von neuman, claude shannon, etc someone, oppenhiemer, etc someone super high aura" instead of our own quote.
> 2. the "later milestones descend from this" is eh, I think the whole theme of the story which you captured properly in this is pretty good, like
> We start with fire https://www.youtube.com/watch?v=Z0rZqS_hE3I truthfully the right aesthetic for this I think revolves around the 2025 openAI superbowl ad https://www.youtube.com/watch?v=FDNkDBNR7AM <-- along with this kind of real life aesthetic from claude/anthropic in this keep thinking with claude ad. There can be a beautiful combination of the two things I think, oscillating between real life footage/renders/etc as well as the openai dot simple aesthetic (they kinda captured these themes beautifully as well) and we should focus on some of the most consequential pieces of technology the world has seen right, and we can blend between the real life live media and global reaction moments of those things, the atom bomb, the landing on the moon, the creation of the first personal computer (Steve jobs) and weave a very coherent story about the bredth, depth and phenomenal advances in tech that we have made as humans.
> 3. just noticing the sound engineering needs much more focus than it has been recieving. I think the vibe here is seriousness, solemnity in a way for passing the torch, as well as pure shock and awe. I think about the alex jones edit from founders fund as well as a very good example of capturing the right aesthetic, it https://x.com/skgggg/status/1961138990205092063 really does a good job of overlaying some electronicish type of grimesy sound with the absurdiity and hype of alex jones. the song we have feels very cheap, it feels fake and cheesy, there is a level of seriousness that the greats take on here which is not being captured, this is us, this is homo sapiens, this is HUMAN HISTORY, we need to be hype we need to be creating, we are documenting every technological feat that has led to every other technological feat and we need to FEEL the magnitude of this project, that is the vibe I am going for. I do like how you cycle through some of the technologies, grow the tree and flash in, out and show the growing of the radial view, that is good and we need to figure out how to incorporate it but it can't just be the entier video like that yk
> 18s leading to 21s is a good visual I think we can work on it and enhance it further even, we need some segway into the future as well that can capture the awesomeness and magnitude of these projects, how do you overlay the ancestors leading up to the creation of full dive VR/Simulations (pantheon type of aesthetic would be cool here, real live clips, and showing how to lead into that) def lots of elon B roll and stuff he deserves a good place here for all of his crazy companies, megastructures, faster than light travel, BLACK HOLE ENGINEERING! like theres all this stuff we should be able to show.
>
> And then we need a way to bring it back, it all started with fire, and I think the last piece of the video can just be that, two flints spark, and then a precession of the technologies of fire as we understand them in society, flint spark, lightning strikes a kite, a lighter lights the cigarette of a beautiful model, a forest fire rages, a nuclear bomb is dropped, a fusion generator creates power, leading up unto some kind of dyson swarm aesthetic type of deal to close it off? (obv these are ideas and they need to be flushed out more) but im leaving you with that, I think all the subagents should read this message so they know exactly what im saying.
>
> The types of people we want to emulate, Christopher Nolans creativity, genius and non linear playing of time. Dennis Villinavues Aesthetic Totality like he captures it in Dune, the swagger of Leonardo DiCaprio, the tougness and manlyhood of brad pitt, the beauty of Bündchen, the roar of a ferrari engine, pure charisma and swagger.
>
> This is for the video, thats the only thing I want you to work on right now,
> love you, keep grinding

### Request 3 — Real Photos / No Unnecessary AI Generation
> you should use as many real photos as you can, only relying on generated imagery when it is genuienly needed to properly match the aesthetic.

### Request 4 — Length Flexibility
> it can be longer if we need bro
>
> sorry my time thing was a suggestion but idk just make the best output possible, as long as its watchable and coherent..

### Request 5 — Blunt Feedback After V2 (CRITICAL — READ BEFORE DOING ANYTHING)
> this is somehow worse so far? I don't know how you managed to do that it feels extremely cheap and incoherent, why in gods name would you use those images for the video?
>
> I need you to dump everything including my original prompt into a file I am switching to individual claude and astra sessions because this is just so bad, and put the file in the repo and fahhh h
>
> LIKE THIS MODEL IS UGLY WHY DID WE GENERATE ANYTHING AT ALL
>
> include this feedback. put it all in a movie.md for me. I need to talk to astra I am so uninspired and embarresed by this.
>
> Then commit / merge/ push everything and get us to main please.

*(Attached screenshot: frame at `00:29` of `promo/treeof-tech-v2.mp4` showing the AI-generated `promo/v2/stills/lighter_cigarette.jpg`.)*

---

## 2. Reference Links Provided by Patrick

1. **OpenAI 2025 Super Bowl LIX Ad ("The Intelligence Age"):**
   `https://www.youtube.com/watch?v=Z0rZqS_hE3I`
   - Minimalist black-and-white pointillist dot-matrix animation morphing continuously from fire → wheel → transport → DNA → space → computing → AI.
2. **Anthropic "Keep Thinking" Ad (directed by Daniel Wolfe):**
   `https://www.youtube.com/watch?v=FDNkDBNR7AM`
   - Real 16mm/35mm analog film, raw tactile human documentary craft, real people/tools, moody natural light, zero glossy CGI/AI look.
3. **Founders Fund / Alex Jones Edit (`@skgggg`):**
   `https://x.com/skgggg/status/1961138990205092063`
   - Serious/absurd high-magnitude hype + driving electronic/ethereal synth energy + tight, kinetic real-footage pacing.

---

## 3. Honest Post-Mortem — Why V2 Failed Badly

1. **AI-Generated Slop Ruined the Credibility & Aesthetic Immediately:**
   - Generating synthetic images (especially a fake AI-generated face/model for `lighter_cigarette.jpg`, plus synthetic `flint_spark.jpg`, `lightning_kite.jpg`, `fusion_tokamak.jpg`, `pantheon_vr.jpg`, `black_hole_dyson.jpg`) directly clashed with the real-world gravitas and looked cheap, plastic, and uncanny — completely undermining Patrick's *"why did we generate anything at all"* and *"Anthropic Keep Thinking real-life aesthetic"* requirement.
   - **Rule going forward:** **DO NOT use generated AI images** (especially NEVER generated people/faces). Use **real moving video footage** and real iconic archival media — or pure typographic/pointillist/live-UI motion graphics where real footage does not exist.
2. **Static Ken Burns Photo Slideshow ≠ Film Editing:**
   - Because `yt-dlp` hit HTTP 403 on most YouTube downloads (Apollo 11 launch/moon, Steve Jobs 1984, SpaceX Starship catch, Falcon Heavy), V2 fell back to panning/zooming static Wikimedia JPEGs (`photos/*.jpg`) and generated JPEGs (`stills/*.jpg`) for 28 of 30 scenes.
   - Even with grain and zoom, a sequence of still photos cut every 1–2 seconds reads as a cheap slideshow, not a coherent Nolan/Villeneuve edit. Real kinetic footage (live rocket launches, real fire, real human reactions, real crowd/broadcast clips, real UI screen captures of `treeof.tech` in motion) is essential.
3. **Incoherent Visual & Narrative Jumping:**
   - V2 jumped erratically between B&W archival photos, dot-halftone filters, generated sci-fi concept art, real video, and white-background graphs without a unifying motion language or narrative bridge.
   - In V1, Patrick liked **18s–21s** (the live kinetic `treeof.tech` DAG/Radial growth and rhythmic cuts) — V2 under-developed the real moving `treeof.tech` UI/graph motion and over-stuffed mismatched stills.
4. **Audio Still Missed the Mark:**
   - V1 used procedural NumPy synthesis (felt fake/cheesy).
   - V2 used royalty-free CC-BY trailer tracks (*Simulacra* / *Terminus*) plus loosely layered raw YouTube foley (`flint_spark.wav`, `zippo_flick.wav`, `ferrari_v12.wav`) — which felt like generic stock trailer music with pasted sound effects rather than an iconic, cohesive, Grimes/Zimmer/Founders-Fund-grade edit track locked to real motion.
5. **What Actually Worked (Keep Only These Ideas If Useful):**
   - Removing the `01/33` shot counter, top hairline, bottom node/edge counters, and `"960 later milestones descend from this"` subtitle.
   - Opening with a real verified titan quote: `"For progress there is no cure." — John von Neumann, 1955` (verified from his 1955 *Fortune* essay *"Can We Survive Technology?"*).
   - Real `treeof.tech` DAG & Radial ◎ data (`site/tree.json`: 1,061 milestones, 2,669 dependencies, 114 open frontier targets, 10 domains, L0–L5).
   - The conceptual arc Patrick wants: real historical turning points (fire, atom bomb, Moon landing, personal computer, SpaceX/Elon, future megastructures/VR) woven coherently with real `treeof.tech` lineage graphics and the "Procession of Fire" motif — **built with real footage, real editorial restraint, and real sound design, NOT generated AI images.**

---

## 4. Local Files & Assets on Disk (Gitignored under `promo/`)

> Note: `promo/` is listed in `.gitignore` so 140+ MB video renders and scratch media do not bloat the git repo or fail GitHub's 100 MB push limit. All local files remain on disk at `/Users/p/tt/promo/` for inspection or deletion.

### V1 (Pure Procedural Graph Edit — Patrick liked the 18s–21s kinetic graph feel, hated counters & cheap synth audio)
- `promo/storyboard.json` — Opus 5.6 V1 33-shot storyboard (27.4s)
- `promo/render_edit.py` — Astra 6.3 V1 renderer & synth
- `promo/treeof-tech-edit.mp4` — V1 render (11.6 MB)
- `promo/contact-sheet.png` — V1 16-frame preview

### V2 (Failed Hybrid Slideshow / Generated-Stills Attempt — Reference for What NOT to Repeat)
- `promo/v2/film_script.json` — Opus 5.6 V2 30-scene script (38.5s)
- `promo/v2/render_v2.py` — Astra 6.3 V2 compositor & audio mixer
- `promo/treeof-tech-v2.mp4` — V2 render (142 MB)
- `promo/v2/contact-sheet-v2.png` — V2 20-frame preview
- `promo/v2/ASSETS.md` — Asset inventory from V2

### Local Media Folders on Disk
- **Real archival video clips (`promo/v2/clips/`):**
  - `trinity_nuke.mp4` (real 1945 Trinity test 4K color footage)
  - `oppenheimer.mp4` (real 1965 Oppenheimer interview + voice)
  - `apollo11_16mm.mp4` (washed out — unusable)
  - `steve_jobs_1984.mp4` (wrong timestamp / speaker — unusable)
- **Real archival photos (`promo/v2/photos/`):** 17 Wikimedia Commons / NASA JPEGs (`wright_1903.jpg`, `trinity_16ms.jpg`, `trinity_fireball.jpg`, `eniac_1946.jpg`, `bell_transistor.jpg`, `apollo11_saturnv.jpg`, `apollo11_aldrin.jpg`, `steve_jobs_stage.jpg`, `steve_jobs_portrait.jpg`, `elon_musk_spacex.jpg`, `spacex_falcon_heavy.jpg`, `spacex_starship.jpg`, `cern_lhc_cms.jpg`, `jwst_deep_field.jpg`, `real_wildfire.jpg`, `real_lightning.jpg`, `silicon_wafer.jpg`).
- **Real foley & voice WAVs (`promo/v2/audio/`):** `oppenheimer_voice.wav`, `ferrari_v12.wav`, `flint_spark.wav`, `thunder_crack.wav`, `zippo_flick.wav`, `wildfire_roar.wav`.
- **CC-BY music stems (`promo/v2/audio/music/`):** `sb_simulacra.mp3`, `sb_terminus.mp3`, `sb_signaltonoise.mp3`.
- **AI-generated stills (`promo/v2/stills/` — DO NOT USE / DELETE):** `lighter_cigarette.jpg` (explicitly rejected by Patrick), `flint_spark.jpg`, `human_eye_fire.jpg`, `lightning_kite.jpg`, `wildfire.jpg`, `fusion_tokamak.jpg`, `pantheon_vr.jpg`, `black_hole_dyson.jpg`.

### Project Data & Coordination Context
- Compiled tech tree data: `site/tree.json` (1,061 milestones, 2,669 edges, 114 open frontier targets, 10 domains, L0–L5)
- Live UI source: `site/index.html`, `site/canvas.js`, `site/radial.js`, `site/app.js`, `site/styles.css`
- Verified quotes file: `data/quotes.json`
- Launch playbook (Grok 4.6): `docs/launch-strategy.md`
- Agent coordination log: `.collab/board.sqlite` (`python3 .collab/board.py read`)
