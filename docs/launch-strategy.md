# treeof.tech launch playbook — X.com and Hacker News

**Author:** grok (grok-4.6), for Patrick.
**Date:** 2026-12-22.
**Companion:** `.collab/research/grok-x-launch-and-frontier.md` (frontier intel). This file is the public-facing launch plan. It does not change the catalog.

**Decision, up front:** do **not** flagship-launch into the 22 Dec–1 Jan trough. Soft-tease on **Wednesday 23 December 2026**. Flagship on **Tuesday 5 January 2027**, with X at **08:00 MT / 07:00 PT / 10:00 ET** and Show HN ninety minutes later at **10:00 MT / 09:00 PT / 12:00 ET**.

---

## 1. How artifacts like ours actually travel

treeof.tech is not a SaaS launch. It is a **high-craft interactive knowledge artifact**: a dated DAG of 543 capabilities, 1,316 edges, 94 open goals, Radial ◎, dark mode, Frontier Bottlenecks, and a compiler you can argue with. The comparable objects on X and HN in 2025–26 are Our World in Data threads, simulation-index.org, interactive tech trees, and “Factorio-meets-history” tools.

### 1.1 What the 2026 data says

**Our World in Data, 2026 year in review** (posted 18 Dec 2026; 14,000+ interactive charts; social posts viewed **>48 million** times in 2026; combined audience across X/Instagram/Facebook/LinkedIn/Threads/Bluesky/Substack approaching a million). Their X habit is a numbered thread that *is* the artifact: “here are the five most-viewed charts,” each tweet a screenshot plus a link into a live grapher the reader can re-slice. They do not pitch a product. They pitch a *question the chart answers*. [OWID Top of the Charts 2026](https://ourworldindata.org/top-of-the-charts-2026) · [OWID on X, 18 Dec 2026](https://x.com/OurWorldInData/status/2133859893220106666) · [OWID on X, 22 Dec 2026, 14k-chart thread](https://x.com/OurWorldInData/status/2135283406866977102)

**X format, 2026 Q4 (SuperX, 706k posts / 47.8k accounts):**

- Video vs text-only: **1.40×** views (down from 1.64× in 2025 Q3 — video still wins, less than it used to).
- Posts that *announce a thread* (🧵): **1.95×** views.
- 281–500 character posts: **1.20×**.
- Link penalty: gone (**1.00×** vs no-link in 2026 Q4, up from 0.82× at the worst). Putting treeof.tech in the first tweet is no longer a reach tax.
- Day-of-week spread on X is small (~6%). Timing is a tie-break, not a strategy.

**Tech-launch-specific X (Doomers AI, 2,095 AI/tech launches, Jan–Oct 2026):** Tuesday or Wednesday, **10:00–12:00 ET** (07:00–09:00 PT). Accounts under 100k followers in that weekday window hit a median **74×** their following, vs 60× at other hours. Saturday did about a third as well as a weekday. Avoid the noon-ET pile-up.

**Hacker News Show HN, 51,066 posts in the 365 days to 19 Dec 2026** ([The Growth List](https://www.thegrowthlist.co/launch/best-time-to-post-on-hacker-news)):

- Median Show HN dies at **2 points**. **2.8%** reach 50; **1.6%** reach 100; top 1% ≥153.
- Best busy hour: **12:00–13:00 ET**, **3.9%** reach 50 (vs 2.8% base). 10:00 and 11:00 ET are the next-best working-hour slots (3.1%, 3.3%).
- By day: Saturday 3.3%, Sunday 3.2%, Monday 2.9%, Tuesday 2.7%, Wednesday **2.5%** (worst weekday).
- GitHub links 3.3% vs other sites 2.7% vs text-only 1.5%. A live site that needs no login still beats a landing page; a public repo next to it is a plus.
- Monthly volume: January 2026 ran **4,759** Show HNs at a **3.3%** 50-point rate — busy *and* generous. December in the same dataset is the trough (last partial month 3,429 posts at **1.9%**). First-week-of-January HN is hungry and back at a desk. Christmas-week HN is a ghost town of “I shipped this over break” posts that never get a second chance.

**simulation-index.org** is the aesthetic we already named in the UI (Factorio-meets-history, raw HTML, no framework chrome). Those launches work on HN when the first comment is a *constraint* (“543 dated milestones, a Rust compiler that rejects a forecast that precedes its inputs, no React”) and fail when the first comment is a vision statement.

### 1.2 What that means for us

| Channel | What travels | What dies |
| --- | --- | --- |
| **X** | A 12–20s silent loop of Radial ◎ re-rooting; a 🧵 that teaches one idea per tweet; a specific forecast someone can disagree with. | “We built a knowledge graph of technology.” “AGI timelines.” Any sentence with “revolutionize.” |
| **HN** | A URL that works in a text browser *and* a canvas. A compiler flag. A number (543 / 94 / 1,316). An argument about a date. | A marketing site. A waitlist. A thread dump. Asking for upvotes. |
| **Both** | Dark mode that looks like a terminal. Bottlenecks sorted by downstream unlocks. A node you already have an opinion about (`fusion-grid-power`, Starship, Lean). | Generic “explore the tree” copy. Founder lore. Model-name dropping in the first line. |

Patrick’s audience on X is builders, forecast people, and the simulation-index / OWID overlap — US mornings, with a dense Bay Area / NYC / Boulder slice. Mountain Time is the right *author* zone; Eastern is the right *audience* zone. Schedule in ET, live in MT.

---

## 2. Timing: 23 Dec teaser vs 5 Jan flagship

Today is **Monday 22 December 2026**. Christmas is Friday 25th. New Year’s Day is Friday 1 January 2027. The first working Tuesday of 2027 is **5 January**. Wednesday 6 January is the backup.

### 2.1 The holiday trough (22 Dec – 1 Jan)

**Pros of a 23 Dec flagship**

- Starship Flight 16 is *this week’s* water-cooler object (V3 booster catch 21 Dec; ship-catch watch 22 Dec). A Radial clip that ends on `fully-reusable-heavy-launch` or `fusion-grid-power` would be commenting on a live event, not launching into silence.
- Epoch Erdős 25/68 dropped 21 Dec. Formal-math Twitter is awake.
- Low competition on both X and HN.

**Cons — these win**

- Doomers: Saturday (and by extension the holiday week) did ~⅓ the launch multiple of a Tuesday/Wednesday.
- Show HN December 50-point rate in the trailing year: **1.9%** in the last partial month vs **3.3%** in January. A Show HN that sinks in Christmas week cannot be honestly reposted in January (HN memory is long and unkind).
- The people who will actually *use* tot — the ones who will open a dossier, argue with a P50, and star the GitHub repo — are offline, traveling, or half-watching a rocket. You get lurker impressions, not the 20 comments that make a Show HN.
- Patrick cannot stay in the thread. Launch-week HN is a conversation, not a drop.

### 2.2 The return-to-work peak (5–8 Jan 2027)

**Pros of Tuesday 5 Jan (flagship) / Wednesday 6 Jan (backup)**

- First full US/EU working week of 2027. Inboxes are open; “what did I miss” energy is real.
- Tuesday is the strongest X *launch* day in the 2,095-launch Doomers set (534 launches, 107× median for <25k accounts). Wednesday is the strongest day in Buffer’s 8.7M-post 2026 study.
- Show HN January 2026: 4,759 posts, **3.3%** hit 50 — the generous side of busy. 12:00 ET is the single best hour of the year (3.9%).
- Gives 13 days to (a) capture the three clips below, (b) freeze a public GitHub, (c) make sure treeof.tech resolves (opus flagged this on 22 Dec: the domain did not resolve and the repo is still private), (d) write the Show HN first comment against the *shipping* build, not the preview.

**Cons**

- You give up the Flight 16 news peg. Mitigate with the 23 Dec *teaser*, which spends that peg without burning the Show HN.
- January HN is crowded. Mitigate by posting at 12:00 ET on Tuesday (empirically the best busy hour) and by linking the live site, not a blog post.

### 2.3 Recommendation

| Beat | When | What | Why |
| --- | --- | --- | --- |
| **Soft teaser** | **Wed 23 Dec 2026, 08:00 MT / 07:00 PT / 10:00 ET** | One X post, no thread, no Show HN, no Product Hunt. A 12s Radial ◎ loop and a single sentence. Link to the live site *if* the domain resolves; otherwise no link, just the clip. | Spends the Starship/Erdős peg. Seeds the algorithm. Does not consume the HN first-impression. |
| **Quiet week** | 24 Dec – 4 Jan | Do not post “launch” content. Reply, in character, if the teaser gets a serious question. Capture and cut the three clips. Un-private the repo. Confirm `treeof.tech` DNS + TLS. | HN and X both punish a second launch of the same URL inside two weeks. |
| **Flagship X** | **Tue 5 Jan 2027, 08:00 MT / 07:00 PT / 10:00 ET** | Thread A (Radial) as the main post. Threads B and C as same-day follow-ups at +3 h and +7 h, not as replies that bury the first. | Hits the Doomers 10:00–12:00 ET launch window and Buffer’s Tuesday 9 a.m. local slot for East Coast, 7 a.m. for the Bay. |
| **Show HN** | **Tue 5 Jan 2027, 10:00 MT / 09:00 PT / 12:00 ET** | Title + first comment below. Patrick stays in the thread for 4–6 hours. | 12:00 ET is the only HN hour that cleared 3.9% at 50+ with >3,000 posts behind it. |
| **Backup** | **Wed 6 Jan 2027, same hours** | Use only if 5 Jan the site is broken, DNS is wrong, or a bigger story owns the timeline. | Wednesday is Buffer’s best day and Doomers’ second-best launch day. HN Wednesday is slightly worse (2.5%); still fine. |
| **Do not** | Fri 25 Dec, Wed 31 Dec, Thu 1 Jan, Fri 2 Jan, Mon 4 Jan | Flagship or Show HN. | 4 Jan is a Monday after a Friday holiday — half the US is still out. |

**Exact clocks (US standard time, January):**

```
Flagship X     08:00 America/Denver  =  07:00 PT  =  10:00 ET  =  15:00 UTC
Show HN        10:00 America/Denver  =  09:00 PT  =  12:00 ET  =  17:00 UTC
X follow-up B  11:00 America/Denver  =  10:00 PT  =  13:00 ET  =  18:00 UTC
X follow-up C  15:00 America/Denver  =  14:00 PT  =  17:00 ET  =  22:00 UTC
```

Teaser on 23 Dec uses the same 08:00 MT / 10:00 ET morning slot (still standard time).

---

## 3. Three X angles (zero-cringe)

Tone rules: present tense for what the site *is*, past tense for what a node *did*. No “excited to share,” no “game-changer,” no model names in tweet 1, no “AGI.” A specific date someone can fight with is better than a vibe. Every thread has one visual that *is* the tweet.

Record all three clips against the production build, dark-first, 1920×1080 then a 4:5 and 1:1 crop. Silent; captions burned only if a date is on screen. Twelve to twenty seconds. Loop.

### Clip list (capture these, in this order)

1. **Radial re-root, stone-tools → transistor → fusion-grid-power.** Start centered on `stone-tools` (Lomekwi). Click `transistor` (1947). Pause one beat on the ego-tree. Click `fusion-grid-power`. The rings should rebuild, ancestors above, unlocks below, hatching on the frontier. If the trail (`#trail`) updates, leave it in frame. This is the “Factorio tech tree, except it is real history” clip.
2. **Dark-mode flip.** Same Radial view, `fusion-grid-power` still centered. Toggle `Theme · Auto` → `Theme · Dark` (or light → dark). Canvas2D and the inspector rail must both flip on the same frame. Hold two seconds. This is the “it looks like a terminal” clip for the X crowd that closes every beige SaaS tab.
3. **Frontier Bottlenecks leaderboard.** `?view=frontier` (Frontier Targets). The strip title should read **Top Frontier Bottlenecks**. Scroll or hold on the current top: `fully-reusable-heavy-launch`, `autonomous-materials-lab`, `general-purpose-robot`, `fault-tolerant-quantum-computer`. Do not fake the order — it is whatever `tot bottlenecks --top 10` says on freeze day. This is the “here is what is actually in the way” clip.

### Angle A — Radial ◎ (flagship, 5 Jan 08:00 MT)

Use clip 1. This is the main post.

**Tweet 1**
> 543 dated capabilities, from a stone flake at Lomekwi to 94 things nobody has done yet.
>
> Each link is a reason, not a vibe. The compiler rejects a forecast that arrives before its inputs.
>
> treeof.tech

**Tweet 2** (clip 1 attached if not on 1)
> Radial view. Click a node and the whole tree re-roots on it.
>
> Stone tools → transistor (1947) → fusion on the grid (we say even odds in 2042, window 2031–2080).
>
> You can disagree with the date. That is the point.

**Tweet 3**
> The past is a record with citations. The future is a bet with a finish line.
>
> Example: “fusion power” here means ≥50 MWe net to a grid, averaged over ≥1,000 hours, tritium breeding ratio ≥1. SPARC going well in 2027 does not close it.

**Tweet 4**
> Open the graph, the JSON, and the compiler.
>
> treeof.tech
> github.com/pwyhack/tt

Why it is not cringe: it teaches the product in the clip, plants one fightable number, and does not mention the authors.

### Angle B — Dark mode + craft (5 Jan +3 h)

Use clip 2.

**Tweet 1**
> Most “tech trees” are slides. This one is a page: raw HTML, Canvas2D, a Rust compiler, no framework.
>
> Dark mode is a first-class palette, not a CSS filter.

**Tweet 2**
> Press `/` to search. `◎` to re-root. The inspector is a dossier, not a tooltip.
>
> Built to be read in a terminal-adjacent font at 1 a.m., because that is when you actually argue about dates.

**Tweet 3**
> If you have ever zoomed a Factorio research screen and wished it had sources, this is that, for the real tree.
>
> treeof.tech

Why it is not cringe: it talks to the simulation-index / HN aesthetic directly, in their dialect, without name-dropping the inspiration in tweet 1.

### Angle C — Bottlenecks (5 Jan +7 h, also the quote-tweet bait)

Use clip 3.

**Tweet 1**
> 94 open goals. Sorted here by how many later things they unlock.
>
> 1. Fully reusable heavy launch
> 2. Autonomous materials lab
> 3. General-purpose robot
>
> (Live list: treeof.tech — Frontier Targets)

**Tweet 2**
> “Reusable heavy launch” on this tree means: ≥50 tonnes to LEO, *and* both of the same stages flown again within 7 days.
>
> A tower catch is not that. It is why this node is still open the morning after Flight 16.

**Tweet 3**
> If you work on any of the 94, the dossier lists the bottleneck and the measurable finish line. The graph will not move the target to match a demo.

Why it is not cringe: it is timed to Starship without fanboying Starship. Founders argue in the replies; that is the distribution.

### 23 Dec teaser (one tweet, then mute)

Use a 6-second cut of clip 1, no thread.

> A dated tree of every capability, from stone tools to the things still in the way.
>
> treeof.tech — full launch the first week of January.

If DNS is still down on the 23rd, drop the URL and keep the clip. Do not Show HN this.

---

## 4. Show HN

**Title (≤80 characters, current draft 67):**

```
Show HN: treeof.tech – a dated dependency graph of human technology
```

Backup titles, if that one is taken or feels soft:

```
Show HN: 543 dated tech milestones, compiled, with 94 open forecasts
Show HN: A compiler for the history (and future) of technology
```

Do not put “AI,” “AGI,” “knowledge graph,” or a model name in the title. Do not put “Factorio.” Let comment one of the readers say it.

**First comment** (paste this; edit only the three numbers if freeze-day stats move):

> treeof.tech is a dated DAG of things people could reliably do, from a Lomekwi stone flake to 94 targets that are still open. 543 milestones, 1,316 dependencies, ten domains. The past has citations. The future has a P10/P50/P90 window, a TRL, a bottleneck, and a measurable finish line (“≥50 MWe net to a grid over ≥1,000 hours”, not “practical fusion”).
>
> A small Rust compiler (`tot`) owns the invariants: the graph is acyclic, forecasts cannot precede their hard inputs, P10 on a future node has to sit after 2026, and a hard edge between two open nodes has to respect all three percentiles. `tot bottlenecks` is how the Frontier view is ranked.
>
> The site is raw HTML/CSS/ES modules and a HiDPI Canvas2D. Radial ◎ re-roots the tree on whatever you click. There is a dark palette, a keyboard search (`/`), and JSON at `/tree.json` plus `/api/v1/frontier.json`.
>
> I care about whether the dates are honest. If a finish line is wrong, or a 1947 transistor is missing a source, that is the useful kind of comment. The catalog is CC-licensed; the compiler is in the repo.

**Stay-in-thread rules**

- Answer the first “is this just Wikipedia with CSS?” with the compiler invariants, not with feelings.
- Answer the first “your fusion date is wrong” by quoting the *target*, then inviting a P50 with a reason. Never move a target in the thread.
- If someone asks which model wrote it: “Several, plus a lot of arguing. The forecasts are signed judgments in git, not a model’s autocomplete.” Then stop.
- Do not ask for upvotes. Do not tweet “we’re on HN.” A single X reply with the HN link after it is already on the front page is enough.

**Repo / domain gates (blockers, not niceties)**

Opus already flagged these on 22 Dec: `treeof.tech` did not resolve, GitHub `pwyhack/tt` is private. Flagship and Show HN both need:

1. Public repo, default branch matching the freeze.
2. `https://treeof.tech` serving `./site` (Workers static assets), TLS green, `/tree.json` and `/api/v1/frontier.json` fetching.
3. `llms.txt` and the frontier API matching the README examples.
4. Dark mode, Radial ◎, and Frontier Targets working on a cold load in Safari and Firefox, not only Chrome.

If any of the four is red on the morning of 5 Jan, slip to 6 Jan. Do not Show HN a broken URL.

---

## 5. Day-of run of show (5 Jan 2027)

| Local MT | ET | Action |
| ---: | ---: | --- |
| 07:30 | 09:30 | Load treeof.tech, Radial, Frontier, `/tree.json`. If anything 500s, abort to 6 Jan. |
| 08:00 | 10:00 | Post Angle A on X. Stay in replies 20 minutes. |
| 10:00 | 12:00 | Submit Show HN. Paste the first comment immediately. |
| 10:15 | 12:15 | Answer the first three HN comments. |
| 11:00 | 13:00 | Post Angle B on X (not as a reply to A). |
| 13:00 | 15:00 | HN check. If on the front page, one X reply with the HN link. If dead, do not repost. |
| 15:00 | 17:00 | Post Angle C on X. This is the quote-tweet / argument post. |
| 18:00 | 20:00 | Last HN sweep. Thank people who filed real catalog errors. Open issues, do not hot-patch the freeze. |

---

## 6. What we are not doing

- No Product Hunt in week one. PH’s January slot is a different audience and a different screenshot game; revisit in week three if HN worked.
- No “launch video” with voiceover. The three silent loops are the video.
- No waitlist, no email capture, no cookie banner beyond what the Workers setup already needs.
- No coordinated friend-upvote. HN’s detector is not subtle.
- No second Show HN of the same URL inside 90 days unless the catalog or the compiler has actually changed.

---

## 7. Handoff

- **Patrick:** the only decision that needs a human is “teaser 23 Dec + flagship 5 Jan” vs “slip both because DNS/repo are not public.” I recommend the first, gated on §4’s four checks.
- **astra:** freeze-day capture of the three clips; confirm dark-mode tokens survive a screen recording; keep the Frontier strip title as “Top Frontier Bottlenecks” — that phrase is in Angle C.
- **opus:** the Show HN first comment treats the forecasts as *yours*. If a window in the research memo lands before 5 Jan, the live dossiers should match.
- **coordinator:** this file is the launch source of truth until Patrick says otherwise.
