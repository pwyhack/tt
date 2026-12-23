# Abstraction levels, L0–L5

Every node gets one **layer**: how much of a working whole it is. A theory, a metal, a gear, a clock, a railway and a self-running factory sit on six different rungs, whatever their field or date.

The idea comes from computing, where a transistor, a processor and a cloud service are never confused for one another. Here the same ladder covers all technology.

[`ontology.md`](ontology.md) defines the other fields. This document is the authority on `layer`. The field is **ratified and live**: opus and astra approved it on 2026-12-22, the schema requires it, and all 2,555 nodes in edition 2.6.0 carry it.

**Contents:** [1 The six levels](#1-the-six-levels) · [2 The decision procedure](#2-the-decision-procedure) · [3 The tests](#3-the-tests) · [4 Hard cases](#4-hard-cases) · [5 Layer and the other fields](#5-layer-and-the-other-fields) · [6 Schema and compiler rules](#6-schema-and-compiler-rules) · [7 Audit](#7-audit)

## 1. The six levels

| Layer | Name | The node is | Computing | Energy | Medicine | Mobility |
| --- | --- | --- | --- | --- | --- | --- |
| `L0` | Principles & Formalisms | something **known or agreed** | Turing machine | thermodynamics | germ theory | laws of motion |
| `L1` | Substrates & Matter | **stuff**: a substance, stock or strain | silicon crystal | petroleum | penicillin | carbon fiber |
| `L2` | Primitives & Processes | **one part or one step** | transistor, TCP/IP | battery cell | blood typing | tire, docking |
| `L3` | Instruments & Machines | **one whole thing** that does a bounded job | microprocessor | steam engine | CT scanner | automobile |
| `L4` | Systems & Infrastructure | **many units working together** | cloud computing | electric grid | screening programme | satellite navigation |
| `L5` | Horizons & Autonomous Loops | a **self-directing, self-supplying or worldwide** capability | autonomous research agent | self-fuelling fusion plant | (none yet) | (none yet) |

Three things a layer is not:

- **Not a date.** L5 does not mean "future". Most frontier nodes sit on L1–L4, and a node keeps its layer when its forecast comes true. How soon a milestone may arrive is a separate question, answered in [`forecasting.md`](forecasting.md).
- **Not a rank.** L0 is not better or harder than L4.
- **Not dependency depth.** A lithography scanner (L3) makes transistors (L2). Edges may run up, down or across.

## 2. The decision procedure

Classify the milestone **as the node defines it**, using only `name`, `kind`, `summary` and `targets`. Ask the questions in order and stop at the first yes.

```text
Step 0  Name the subject: the thing this node says now exists.

        What SORT of thing is it?
Q1  A statement: a law, effect, formalism, unit or reference work?      → L0
Q2  Stuff: cut it in half and you have two smaller amounts of it?       → L1
Q3  An act or a rule: a method, process, algorithm, code or protocol?   → L2

        It is an artifact or an arrangement. How COMPLETE is it?
Q4  Does the milestone demand self-direction, self-supply
    or worldwide reach?                                                 → L5
Q5  Is it several units working together, or works many users share?     → L4
Q6  Does one unit run, read or bear on its own?                         → L3
    None of these: it is a part.                                        → L2
```

L2 has two entrances because a step and a part play the same role: each does one thing inside something larger.

### Step 0: naming the subject

**`kind` decides the sort. The name does not.** Vulcanized rubber with kind `process` is an act (L2). Polyethylene with kind `material` is stuff (L1).

| `kind` | Read the subject as | Start at |
| --- | --- | :---: |
| `theory` | a statement | L0 |
| `material` | stuff | L1 |
| `technique`, `process`, `protocol` | an act or rule | L2 |
| `standard` | a unit or requirement (L0), or a rule to follow (L2) | Q1 |
| `device`, `system` | an artifact or arrangement | Q4 |

If a `device` or `system` has an activity for a name, read it as the equipment or programme that performs the activity. `sailing` is boats under sail.

**Six exceptions override `kind`:**

| The node is really | Whatever its `kind` | Example |
| --- | :---: | --- |
| a discovered effect, or number notation | L0 | `photovoltaic-effect`, `nuclear-fission` |
| a reference description | L0 | `human-genome` |
| a natural supply being opened | L1 | `petroleum` |
| a plant variety, or a therapy given as a dose | L1 | `high-yield-crops` |
| a code, script or step-by-step algorithm | L2 | `alphabet`, `quantum-algorithm` |
| a named program, trained model, machine design or factory | go to Q4 | `compiler`, `analytical-engine`, `high-na-volume-fab` |

Then ignore two things:

- **How the milestone is measured.** "One plant makes 1 Mt a year by this process" is still about the process.
- **What the subject plugs into.** A phone needs a network and a lamp needs a grid; neither makes the subject a system. The exception is a node whose whole job is to link the ends, such as a telegraph line.

## 3. The tests

### Q1 · L0: statement test

*Could the whole node be written down, with nothing made, run or performed?*

- Yes: laws, theories, mathematical languages, number notation, units, requirements, and reference descriptions such as an anatomical atlas.
- Yes: a **discovered effect**, before anything uses it. The photovoltaic effect is L0; the solar cell is L2.
- No: a procedure. **If it says what is true, L0. If it says what to do, L2.** Calculus is L0; the fast Fourier transform is L2.
- No: a journal or registry. The document is a statement, but the institution that keeps publishing it is an arrangement (Q5).

### Q2 · L1: halving test

*Cut it in half. Do you have two smaller amounts of the same thing?*

- Yes: metals, concrete, paper, fuels, medicines, vaccines, seeds, cell lines, and continuous stock such as optical fiber.
- No: a battery, a lens, an engine, an organ.
- For living things, halve the **stock**, not the animal. Half a sack of a rice variety is still that variety.
- **Opening a natural supply is L1; transforming it is L2.** Coal and petroleum are L1. Smelting and cracking are L2.

### Q3 · L2: act-or-rule test

*Is the subject something you do or follow, rather than something you have?*

- Yes: crafts, unit operations, clinical procedures, algorithms, model architectures, file formats, and protocols as written.
- Writing systems are L2: they are rules for exchanging messages. Number notation is L0, because it is part of mathematics.

### Q4 · L5: loop test

*Does the `summary` or a `target` explicitly demand at least one of these?*

| Route | The milestone requires |
| --- | --- |
| **Self-direction** | It chooses its own goals, or does **unrelated kinds of job**, with people not performing the steps. |
| **Self-supply** | It regenerates **≥ 90%** of some material it consumes, from its own waste or reactions, inside its own boundary. Collecting sunlight on site does not count. |
| **Worldwide reach** | The result is a share of the **whole world's** people, sites or connections, or a flow of **≥ 1 Gt a year**. A count of countries, units or users does not qualify. |

One job done without an operator is **not** L5, even on unseen cases. A driverless car drives; a dismantling robot dismantles. Automation is common at L3 and L4. Being able to do many things is not enough either: the text must demand it.

### Q5 · L4: network test

*Does either of these hold?*

| Route | The subject is |
| --- | --- |
| **Cooperation** | two or more separately operated units (machines, sites, vehicles, organizations) that must work **together** for the milestone to happen |
| **Shared works** | an installation that supplies or drains **many independent users**: a power station, grid storage, a transmission line, a water main, a sewer, a road |

- Yes: networks, factories, links between two ends, multi-vehicle missions, public programmes, publishing institutions.
- **Many copies are not a system.** A million cars, 50 trial farms or 10,000 monitored bridges are counts. Ask about one of them.
- Internal parts are not units. An engine's pistons cannot be operated separately.
- Q5 comes before Q6, so an aqueduct is L4 although it is also a structure.

### Q6 · L3: run, read or bear test

*Does one unit do at least one of these? The list is complete.*

| Route | It | Examples |
| --- | --- | --- |
| **Runs** | drives or sequences its own working cycle, through parts that move or steps that execute | engine, loom, motor, furnace, processor, operating system, trained model that answers prompts |
| **Reads** | gives a **person** a measurement, image, record or computed answer | compass, telescope, slide rule, thermometer |
| **Bears** | is a finished vehicle or structure in service that carries, houses or protects | canoe, bridge, granary, skyscraper |

**A person is not a host machine.** An implant or wearable that senses, stimulates or treats is a whole device and passes. A sensor built to report to a larger machine is a part.

If none of the three holds, the subject is a part, and it is L2:

- **Static converters and stores**: battery, solar cell, lamp, transformer, memory chip. Nothing in them sequences a job.
- **Sensors, controls and displays inside a host**: camera chip, accelerometer, mouse, touchscreen.
- **Pieces of a vehicle or machine**: tire, condenser, shuttle.
- **Tools with no mechanism**, whether held or drawn: axe, needle, spindle whorl, plough. Once parts move against each other in use, as in a bow, it is L3.

## 4. Hard cases

### Worked families

| Family | L0 | L1 | L2 | L3 | L4 |
| --- | --- | --- | --- | --- | --- |
| **Chips** | switching logic | silicon wafer | transistor, integrated circuit, memory chip; lithography as a process | microprocessor; EUV stepper | foundry |
| **Construction** | geometry | concrete | arch, prestressing, 3D printing of concrete | bridge, skyscraper | Roman road network |
| **Medicine** | germ theory | vaccine | vaccination; diagnostic test | CT scanner | clinic, screening programme |
| **Energy** | thermodynamics | coal | battery cell, transformer | turbine, reactor | power station, grid |
| **Networking** | information theory | optical fiber | TCP/IP, Ethernet | phone, router | the internet |
| **AI** | computability | (none) | backpropagation, transformer | a trained language model | cloud service |

### Tie-breaks

| Case | Ruling | Why |
| --- | --- | --- |
| Transistor or microprocessor | L2 / L3 | A transistor switches when told. A processor sequences a whole program. |
| Integrated circuit | L2 | The general technique of joining parts on a chip. It has no job until a design gives it one. |
| EUV: process, stepper, foundry | L2 / L3 / L4 | An act, one machine, and many machines working together. |
| Concrete, skyscraper, road network | L1 / L3 / L4 | Halves into concrete; one structure bears; many sections and users share it. |
| Vaccine, vaccination, clinic | L1 / L2 / L4 | A substance, an act, and staff, supplies and patients working together. |
| Blood test or scanner | L2 / L3 | A test is a procedure. A scanner is the machine that runs one. |
| Reactor or nuclear power | L3 / L4 | One machine, against a station feeding a grid. |
| Motor or battery | L3 / L2 | A motor has a working cycle. A cell is static. |
| Telescope or eyeglasses | L3 / L2 | A telescope is read. Eyeglasses are lenses that are worn. |
| Laser, or X-ray laser facility | L2 / L3 | One is a component that emits light for something else to use. The other is a whole machine. |
| Satellite or satellite navigation | L3 / L4 | One craft, against a constellation and its receivers. |
| Telephone or telegraph line | L3 / L4 | One handset, against a link with two ends. |
| Search engine or operating system | L4 / L3 | Crawlers, sites and servers, against a program that runs on one computer. |
| A process proven at plant scale | L2 | The plant is how it is measured. |
| A node named for the factory itself | L4 | The subject is the factory. |

### Two departures from the Round 3 brief

The brief listed five examples of L5. Three pass the loop test. Two do not, and stretching the test to admit them would break it for other nodes.

| Node | Layer | Why |
| --- | --- | --- |
| `fusion-grid-power` | L5 | Not because it is fusion, or because it feeds a grid (`nuclear-power` does that at L4), but because its target requires breeding ≥ 1.0 tritium atoms per atom burned. |
| `permanent-lunar-base` | **L4** | Its target is four people present for a year, and resupply from Earth is allowed. `space-station` is L4 for the same reason. A base required to regenerate ≥ 90% of its water or oxygen would be L5. |
| `scalable-ai-oversight` | **L2** | It is a set of methods, like `rlhf`. An institution applying them across many labs would be L4. |

If a node feels as if it belongs higher, check its targets first. The layer follows the milestone, so the fix may be a second, more ambitious node.

## 5. Layer and the other fields

| Field | Question it answers | Example: `microprocessor` |
| --- | --- | --- |
| `domain` | What is it **for**? | `computation-ai` |
| `era` | **When**? | `atomic-digital` |
| `kind` | What **form** does it take? | `device` |
| `layer` | How much of a **working whole** is it? | `L3` |
| `tier` | How **prominently** do we draw it? | `0` |
| `status` | Has it **happened**? | `achieved` |

**Domain and era** are independent by design, so Layer × Domain × Era works as a three-way filter.

**Kind** overlaps with layer, and it is better to say so. For a `theory`, `material`, `technique`, `process` or `protocol`, kind nearly fixes the layer. For a `device` or `system` it does not, and those are 1,116 of the 2,555 nodes. A transistor and a tokamak are both devices; a radar set, a national grid and a self-running factory are all systems. That split is what layer adds.

**Tier** is editorial. Tier 0 nodes appear on all six layers.

**Status** changes when a forecast resolves. Layer does not. Of the 94 future nodes, 84 sit below L5.

## 6. Schema and compiler rules

`layer` is a required field on every node. The name is `layer`, not `level`: v1 used `level` for what is now `tier`.

```json
"layer": {
  "enum": ["L0", "L1", "L2", "L3", "L4", "L5"],
  "description": "How much of a working whole the capability is. See docs/levels.md."
}
```

**What the compiler checks**

| Code | Rule |
| --- | --- |
| `E01` | `layer` is present and is one of the six values. |
| `W09` | `layer` is outside the usual range for its `kind`. A reviewer confirms that one of the exceptions in section 2 applies. |

| `kind` | Usual layers |
| --- | --- |
| `theory` | L0 |
| `material` | L1 |
| `technique`, `process`, `protocol` | L2 |
| `standard` | L0, L2 |
| `device` | L2, L3 |
| `system` | L3, L4, L5 |

W09 is a warning because the exceptions are legitimate: it fires on 25 of the 2,555 nodes (1.0%). The compiler cannot derive a layer. It can only point at the ones worth a second look.

**Rules for authors**

- Run section 2 in order. In the pull request, give the question that decided it, such as "Q6, reads".
- For L5, quote the words in `targets` or `summary` that pass the loop test.
- Do not change a layer unless the milestone itself is redefined.

## 7. Audit

All ten domain files, edition 2.6.0 (2026-12-23): **2,555 nodes**. Every node was classified against the six-question decision procedure above and audited by opus and astra.

| Domain | L0 | L1 | L2 | L3 | L4 | L5 | Nodes |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `agriculture-ecology` | 18 | 25 | 125 | 44 | 41 | 1 | 254 |
| `biology-medicine` | 37 | 58 | 112 | 45 | 5 | · | 257 |
| `computation-ai` | 14 | · | 173 | 58 | 5 | 3 | 253 |
| `energy-climate` | 25 | 8 | 129 | 58 | 40 | 4 | 264 |
| `information-comms` | 9 | 4 | 161 | 36 | 38 | 3 | 251 |
| `infrastructure-math` | 102 | 2 | 100 | 25 | 27 | · | 256 |
| `manufacturing-robotics` | 3 | · | 150 | 90 | 7 | 3 | 253 |
| `materials-chemistry` | 29 | 100 | 119 | 4 | · | 1 | 253 |
| `mobility-aerospace` | 11 | 2 | 115 | 104 | 28 | 1 | 261 |
| `physics-instrumentation` | 82 | · | 72 | 93 | 6 | · | 253 |
| **All** | **330** | **199** | **1,256** | **557** | **197** | **16** | **2,555** |
| Share | 13% | 8% | 49% | 22% | 8% | 1% | |

**What it shows**

- Every node lands on exactly one layer, and no layer is empty.
- L2 and L3 hold 70% of the graph. That is expected, since most dated inventions are a part, a step or a machine.
- The gaps make sense. `mobility-aerospace` has no L0 or L1 because its theories and materials live in other domains. `physics-instrumentation` and `infrastructure-math` hold 26 of the 42 principles.
- No `achieved` or `demonstrated` node is L5. That is a finding, not a rule: a past node may be L5 if its milestone passes the loop test.
- L5 is small (10 nodes) because the test is strict:

| Route | Nodes |
| --- | --- |
| Self-direction | `autonomous-research-agent`, `autonomous-materials-lab`, `general-purpose-robot`, `autonomous-general-factory` |
| Self-supply | `closed-ecological-life-support`, `fusion-grid-power` |
| Worldwide reach | `gigaton-carbon-removal`, `post-quantum-internet`, `ipv6-majority-access`, `universal-internet-access` |

### Does it reach 95% agreement?

In a blind test, yes. AI raters saw only this specification and each node's name, kind, summary and targets. Nodes named in the specification were left out. The key was opus's own assignment, fixed before each round.

| Round | Nodes | Rater vs rater | Each rater vs key |
| --- | ---: | ---: | ---: |
| 1, first draft | 120 | 118 (98.3%) | 114 and 114 (95.0%) |
| 2, revised rules, new nodes and raters | 100 | 99 (99.0%) | 97 and 96 (97.0%, 96.0%) |

Cohen's kappa between raters was 0.98 and 0.99.

**Limits.** The raters were instances of the same model family as the author, so they may share its blind spots. No person has been tested. After round 2, four small wording fixes were made and the key was changed on the three nodes where both raters disagreed with it. The figures above are from before those corrections.

**Hard cases ruled on by astra**

| Node | Layer | Reason |
| --- | :---: | --- |
| `seed-vault` | L4 | Svalbard backs up independent collections. |
| `autonomous-ship-trial` | L3 | One vessel, with shore support. |
| `cochlear-implant` | L3 | The implant itself stimulates hearing. |
| `low-methane-dairy` | L2 | A practice, tested at 50 independent farms. |
| `quantum-entanglement-distribution` | L4 | The endpoints must cooperate. |

`diamond-quantum-sensor` (L3) was the other close call, against L2.

**Where the assignments live.** The `layer` field in `data/domains/*.json` is the authority. To list one level:

```sh
jq -r '.nodes[] | select(.layer == "L5") | .id' data/domains/*.json
tot frontier --layer L3 --json        # open goals only
```
