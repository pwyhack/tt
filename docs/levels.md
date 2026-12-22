# Abstraction levels, L0–L5

Every node gets one **layer**: how much of a working whole it is. A theory, a metal, a gear, a clock, a railway and a self-running factory sit on six different rungs, whatever their field or date.

The idea comes from computing, where a transistor, a processor and a cloud service are never confused for one another. Here the same ladder covers all technology.

[`ontology.md`](ontology.md) defines the other fields. This document is the authority on `layer`. The field is **proposed**: it is not yet in the schema or the data.

**Contents:** [1 The six levels](#1-the-six-levels) · [2 The decision procedure](#2-the-decision-procedure) · [3 The tests](#3-the-tests) · [4 Hard cases](#4-hard-cases) · [5 Layer and the other fields](#5-layer-and-the-other-fields) · [6 Schema proposal](#6-schema-proposal) · [7 Audit](#7-audit) · [8 Seed assignments](#8-seed-assignments)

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

- **Not a date.** L5 does not mean "future". Most frontier nodes sit on L1–L4, and a node keeps its layer when its forecast comes true.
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

**Kind** overlaps with layer, and it is better to say so. For a `theory`, `material`, `technique`, `process` or `protocol`, kind nearly fixes the layer. For a `device` or `system` it does not, and those are 293 of the 543 nodes. A transistor and a tokamak are both devices; a radar set, a national grid and a self-running factory are all systems. That split is what layer adds.

**Tier** is editorial. In the seed assignment, tier 0 nodes appear on all six layers.

**Status** changes when a forecast resolves. Layer does not. Of the 94 future nodes, 84 sit below L5.

## 6. Schema proposal

The name is `layer`, not `level`: v1 used `level` for what is now `tier`.

```json
"layer": {
  "enum": ["L0", "L1", "L2", "L3", "L4", "L5"],
  "description": "How much of a working whole the capability is. See docs/levels.md."
}
```

**Rules for the compiler**

| Code | Rule |
| --- | --- |
| `E01` (extended) | `layer` is present and is one of the six values. |
| `W09` (new) | `layer` is outside the usual range for its `kind`. A reviewer confirms that one of the exceptions in section 2 applies. |

| `kind` | Usual layers |
| --- | --- |
| `theory` | L0 |
| `material` | L1 |
| `technique`, `process`, `protocol` | L2 |
| `standard` | L0, L2 |
| `device` | L2, L3 |
| `system` | L3, L4, L5 |

W09 is a warning because the exceptions are legitimate: it would fire on 25 of the 543 seed assignments (5%). The compiler cannot derive a layer. It can only point at the ones worth a second look.

**Rollout order.** `Node` in `src/model.rs` rejects unknown fields, so data must not gain `layer` before the code accepts it.

1. Ratify this document.
2. Add `layer` as optional to `src/model.rs` and `schema/tree.schema.json`.
3. Fill all nodes from section 8, each domain by its own author.
4. Make it required and turn on `W09`.
5. Add the Layer filter and grouping to the UI.

**Rules for authors**

- Run section 2 in order. In the pull request, give the question that decided it, such as "Q6, reads".
- For L5, quote the words in `targets` or `summary` that pass the loop test.
- Do not change a layer unless the milestone itself is redefined.

## 7. Audit

All ten domain files, read on 2026-12-22: 543 nodes. The classification is by opus and awaits astra's review.

| Domain | L0 | L1 | L2 | L3 | L4 | L5 | Nodes |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `materials-chemistry` | 4 | 21 | 28 | 1 | · | 1 | 55 |
| `energy-climate` | 2 | 3 | 23 | 11 | 13 | 2 | 54 |
| `biology-medicine` | 5 | 12 | 18 | 17 | 1 | · | 53 |
| `agriculture-ecology` | 1 | 7 | 17 | 18 | 11 | 1 | 55 |
| `physics-instrumentation` | 12 | · | 17 | 25 | 2 | · | 56 |
| `computation-ai` | 3 | · | 26 | 25 | 1 | 1 | 56 |
| `information-comms` | 1 | 2 | 21 | 9 | 19 | 3 | 55 |
| `manufacturing-robotics` | · | · | 25 | 23 | 4 | 2 | 54 |
| `mobility-aerospace` | · | · | 9 | 32 | 10 | · | 51 |
| `infrastructure-math` | 14 | 2 | 25 | 8 | 5 | · | 54 |
| **All** | **42** | **47** | **209** | **169** | **66** | **10** | **543** |
| Share | 8% | 9% | 38% | 31% | 12% | 2% | |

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

In a blind test, yes. AI raters saw only this specification and each node's name, kind, summary and targets. Nodes named in the specification were left out. The key is opus's own assignment, fixed before each round.

| Round | Nodes | Rater vs rater | Each rater vs key |
| --- | ---: | ---: | ---: |
| 1, first draft | 120 | 118 (98.3%) | 114 and 114 (95.0%) |
| 2, revised rules, new nodes and raters | 100 | 99 (99.0%) | 97 and 96 (97.0%, 96.0%) |

Cohen's kappa between raters was 0.98 and 0.99.

**Limits.** The raters were instances of the same model family as the author, so they may share its blind spots. No person has been tested. After round 2, four small wording fixes were made and the key was changed on the three nodes where both raters disagreed with it. The figures above are from before those corrections.

**Least certain assignments:** `diamond-quantum-sensor` (L2 or L3), `seed-vault` (L3 or L4), `autonomous-ship-trial` (L3 or L4), `cochlear-implant` (raters said L2 before the rule on implants was added), `low-methane-dairy` (L2 or L4), `quantum-entanglement-distribution` (L2 or L4).

## 8. Seed assignments

The proposed layer of every node, for review and then for copying into the data. Once `layer` is in the data files, they are the authority and this section should be deleted.

### `materials-chemistry`

- **L0** (4): oxygen-chemistry, periodic-table, superconductivity, density-functional-theory
- **L1** (21): tin-bronze, roman-concrete, porcelain, gunpowder, portland-cement, synthetic-dye, bakelite, stainless-steel, polyethylene, carbon-fiber, rare-earth-magnet, high-temperature-superconductor, metal-organic-framework, metamaterial, vitrimer, hydride-superconductor, low-carbon-cement, recyclable-thermoset, programmable-metamaterial, low-pressure-hydrogen-storage, ambient-superconductor
- **L2** (28): birch-tar-adhesive, pottery, lime-plaster, copper-smelting, lost-wax-casting, bronze-casting, glassmaking, latex-rubber-processing, ironworking, cast-iron, crucible-steel, glassblowing, distillation, zinc-distillation, mineral-acids, coke-smelting, lead-chamber-process, water-electrolysis, vulcanized-rubber, bessemer-steel, electrolytic-aluminum, contact-process, synthetic-ammonia, catalytic-cracking, direct-reduced-iron, float-glass, hydrogen-reduced-steel, electrochemical-ammonia
- **L3** (1): electric-arc-furnace
- **L5** (1): autonomous-materials-lab

### `energy-climate`

- **L0** (2): photovoltaic-effect, greenhouse-warming-theory
- **L1** (3): coal-fuel, petroleum, lfp-battery
- **L2** (23): controlled-fire, fire-making, stone-lamp, percussion-well-drilling, leyden-jar, separate-condenser, voltaic-pile, fuel-cell, lead-acid-battery, incandescent-bulb, power-transformer, hydraulic-fracturing, silicon-solar-cell, led, lithium-ion-battery, carbon-capture-storage, perovskite-solar-cell, direct-air-capture, fusion-ignition, sodium-ion-battery, tandem-solar-module, solid-state-ev-battery, low-cost-electrolytic-hydrogen
- **L3** (11): water-wheel, water-powered-bellows, windmill, steam-engine, electric-motor, refrigeration, dynamo, steam-turbine, wind-turbine, nuclear-reactor, tokamak
- **L4** (13): electric-grid, alternating-current, hydroelectric, geothermal-power, pumped-hydro-storage, hvdc-transmission, nuclear-power, grid-battery-storage, enhanced-geothermal, multi-day-iron-air-storage, superhot-rock-geothermal, factory-built-reactor, superconducting-transmission
- **L5** (2): fusion-grid-power, gigaton-carbon-removal

### `biology-medicine`

- **L0** (5): anatomical-atlas, blood-circulation, germ-theory, dna-structure, human-genome
- **L1** (12): insulin-therapy, penicillin, monoclonal-antibodies, induced-pluripotent-stem-cell, kidney-organoid, car-t-therapy, mrna-vaccine, malaria-vaccine, edited-blood-therapy, multi-organ-gene-editing, islet-replacement, durable-malaria-protection
- **L2** (18): variolation, vaccination, anesthesia, antiseptic-surgery, electrocardiography, x-ray-imaging, blood-typing, matched-transfusion, electroencephalography, randomized-clinical-trial, organ-transplant, dna-synthesis, recombinant-dna, dna-sequencing, pcr, single-cell-sequencing, crispr, amyloid-blood-test
- **L3** (17): stethoscope, hemodialysis, cochlear-implant, clinical-ultrasound, implantable-pacemaker, ct-scanner, mri, implanted-brain-interface, continuous-glucose-monitor, automated-insulin-delivery, alphafold, speech-neuroprosthesis, home-speech-implant, chronic-high-bandwidth-bci, wearable-dialysis, predictive-virtual-cell, bioengineered-kidney
- **L4** (1): multicancer-mortality-screen

### `agriculture-ecology`

- **L0** (1): mendelian-inheritance
- **L1** (7): high-yield-crops, gm-crops, flood-tolerant-rice, perennial-rice, enhanced-photosynthesis-crop, resilient-perennial-rice, nitrogen-fixing-cereal
- **L2** (17): hearth-cooking, grain-grinding, bread-baking, agriculture, domestication, fermentation, cheesemaking, plough, canning, crop-rotation, pasteurization, frozen-food, hybrid-maize, microwave-meal, space-crop-lighting, wolf-restoration, low-methane-dairy
- **L3** (18): bow-and-arrow, granary, seed-drill, mechanical-reaper, refrigerated-shipping, tractor, combine-harvester, microwave-oven, seed-bank, drip-irrigation, land-imaging, controlled-environment-agriculture, robotic-milking, satellite-steering, orbital-salad, microwave-preservation, autonomous-tillage, laser-weeding
- **L4** (11): irrigation, forest-payments, mosquito-nets, seed-vault, managed-deer-harvest, reef-restoration, autonomous-grain-harvest, low-waste-dairy-chain, water-efficient-maize, gene-drive-vector-control, forest-recovery-contracts
- **L5** (1): closed-ecological-life-support

### `physics-instrumentation`

- **L0** (12): optics-theory, newtonian-mechanics, thermodynamics, electromagnetic-induction, maxwell-electromagnetism, piezoelectricity, special-relativity, general-relativity, quantum-mechanics, nuclear-fission, nuclear-magnetic-resonance, optical-second
- **L2** (17): eyeglasses, spectroscopy, x-ray-crystallography, neutron-scattering, maser, laser, lidar, ccd-image-sensor, mems-accelerometer, chirped-pulse-amplification, laser-cooling, atom-interferometry, optical-frequency-comb, attosecond-pulses, thorium-nuclear-laser-excitation, quantum-gravity-survey, single-molecule-x-ray-imaging
- **L3** (25): water-clock, compass, mechanical-clock, telescope, microscope, vacuum-pump, mercury-thermometer, marine-chronometer, cathode-ray-tube, quartz-clock, cyclotron, electron-microscope, radar, atomic-clock, particle-collider, scanning-tunneling-microscope, optical-lattice-clock, diamond-quantum-sensor, x-ray-free-electron-laser, quantum-inertial-navigation, tabletop-attosecond-metrology, nuclear-optical-clock, compact-neutron-source, plasma-accelerator-light-source, muon-collider
- **L4** (2): gravitational-wave-detection, space-gravitational-wave-observatory

### `computation-ai`

- **L0** (3): turing-machine, switching-logic, landauer-limit
- **L2** (26): vacuum-triode, transistor, stored-program, perceptron, integrated-circuit, mosfet, time-sharing, touchscreen, computer-mouse, dram, gui, flash-memory, backpropagation, convolutional-network, quantum-algorithm, superconducting-qubit, silicon-photonics, gpu-computing, deep-learning, transformer, rlhf, quantum-error-correction, autonomous-chip-design, quantum-chemistry-simulation, scalable-ai-oversight, near-landauer-logic
- **L3** (25): abacus, antikythera-mechanism, slide-rule, pascaline, analytical-engine, tabulating-machine, electronic-computer, compiler, hard-disk, microprocessor, unix, chip-design-automation, personal-computer, linux, graphics-processor, verified-kernel, neuromorphic-chip, ai-accelerator, large-language-model, chat-assistant, neuromorphic-inference, fault-tolerant-quantum-computer, photonic-ai-accelerator, verified-operating-system, monolithic-3d-computer
- **L4** (1): cloud-computing
- **L5** (1): autonomous-research-agent

### `information-comms`

- **L0** (1): mobile-2030-framework
- **L1** (2): paper, fiber-optics
- **L2** (21): figurative-art, writing, alphabet, woodblock-printing, movable-type, photography, ascii-network, led-display, ethernet, public-key-crypto, mail-transfer, tcp-ip, domain-name-system, sms, ipv6, wifi, tls, digital-video-coding, delay-tolerant-networking, post-quantum-cryptography, microled-interconnect
- **L3** (9): printing-press, typewriter, telephone, phonograph, motion-pictures, mobile-phone, smartphone, random-access-dna-storage, dna-archival-storage
- **L4** (19): scientific-journal, optical-telegraph, telegraph, transatlantic-cable, wireless-telegraphy, radio-broadcasting, television, communication-satellite, packet-switching, email, quantum-entanglement-distribution, world-wide-web, search-engine, deep-space-laser-link, sixth-generation-mobile, cross-border-mobile-alerts, deep-space-optical-network, lunar-relay-network, quantum-repeater-network
- **L5** (3): post-quantum-internet, ipv6-majority-access, universal-internet-access

### `manufacturing-robotics`

- **L2** (25): stone-tools, stone-flaking, hafted-tools, timber-joints, ground-edge-axe, twisted-cord, eyed-needle, spindle-whorl, flying-shuttle, interchangeable-parts, gauge-blocks, czochralski, photolithography, planar-process, atomic-layer-deposition, stereolithography, powder-bed-fusion, material-extrusion, atom-positioning, orbital-printing, printed-engine-parts, euv-lithography, high-na-patterning, closed-loop-metal-printing, atomically-precise-manufacturing
- **L3** (23): loom, pattern-loom, water-frame, cylinder-boring, power-loom, screw-cutting-lathe, jacquard-control, lockstitch-machine, numerical-control, industrial-robot, computer-controlled-arm, mobile-robot, cnc-machining, space-manipulator, surgical-teleoperation, collaborative-robot, warehouse-robot, robot-disassembly, autonomous-suturing, vision-language-robot, mixed-device-recovery, autonomous-surgical-step, orbital-assembly
- **L4** (4): factory-system, assembly-line, high-na-volume-fab, orbital-manufacturing
- **L5** (2): general-purpose-robot, autonomous-general-factory

### `mobility-aerospace`

- **L2** (9): wheel, horse-riding, pneumatic-tire, wing-testing, three-axis-glider, orbital-docking, orbital-repair, orbital-fluid-transfer, mars-oxygen
- **L3** (32): dugout-boat, sailing, chariot, gunpowder-rocket, hot-air-balloon, steam-locomotive, steamship, four-stroke-engine, electric-railway, safety-bicycle, automobile, diesel-engine, powered-flight, liquid-fuel-rocket, turbojet, jet-airliner, artificial-satellite, human-spaceflight, lunar-soft-landing, space-shuttle, mars-rover, ion-propulsion, autonomous-road-trial, electric-vehicle, composite-airliner, reusable-rocket, autonomous-ship-trial, orbital-product-return, fully-reusable-heavy-launch, autonomous-cargo-shipping, unrestricted-driverless-car, electric-cargo-tug
- **L4** (10): shipping-container, high-speed-rail, moon-landing, space-station, satellite-navigation, orbital-propellant-depot, driverless-high-speed-rail, permanent-lunar-base, lunar-oxygen-production, crewed-mars-landing

### `infrastructure-math`

- **L0** (14): sexagesimal-place-value, geometry, place-value-zero, algebra, logarithms, analytic-geometry, probability-theory, calculus, fourier-analysis, boolean-algebra, matrix-algebra, predicate-logic, information-theory, np-completeness
- **L1** (2): reinforced-concrete, self-healing-concrete
- **L2** (25): tally-marks, mudbrick-construction, masonry-arch, least-squares, tunnelling-shield, water-chlorination, activated-sludge, statistical-experiment-design, prestressed-concrete, linear-programming, monte-carlo-method, error-correcting-codes, finite-element-method, reverse-osmosis, fast-fourier-transform, potable-water-reuse, base-isolation, seismic-metamaterial, concrete-3d-printing, autoformalized-mathematics, ai-open-conjecture-proofs, low-energy-desalination, brine-mineral-recovery, robotic-building-construction, rapid-tunneling
- **L3** (8): pound-lock, iron-bridge, elevator, skyscraper, tunnel-boring-machine, proof-assistant, structural-digital-twin, seismic-metamaterial-shield
- **L4** (5): urban-drainage, aqueduct, roman-roads, sanitary-sewer, automated-urban-water-reuse

To check that this list still covers the data exactly, run from the repository root:

```sh
python3 - <<'PY'
import glob, json, re
doc = open("docs/levels.md").read().split("## 8. Seed")[1]
seed = [i for row in re.findall(r"^- \*\*L[0-5]\*\* \(\d+\): (.+)$", doc, re.M) for i in row.split(", ")]
data = [n["id"] for f in glob.glob("data/domains/*.json") for n in json.load(open(f))["nodes"]]
print(len(seed), "seeded,", len(data), "in data; mismatched:", sorted(set(seed) ^ set(data)))
assert len(seed) == len(set(seed))
PY
```
