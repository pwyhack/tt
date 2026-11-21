import { writeFile } from "node:fs/promises";
import { RELATIONS, TECHNOLOGIES } from "../src/data.ts";
import { DOMAINS } from "../src/ontology.ts";

const atlas = {
  schemaVersion: 1,
  domains: DOMAINS,
  technologies: TECHNOLOGIES,
  relations: RELATIONS,
};

await writeFile(new URL("../dist/atlas.json", import.meta.url), JSON.stringify(atlas, null, 2) + "\n");
