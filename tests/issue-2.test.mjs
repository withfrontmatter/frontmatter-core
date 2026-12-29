import assert from "node:assert/strict";
import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";

import { scanProject } from "../dist/index.js";

async function scanFiles(files) {
  const root = await mkdtemp(path.join(tmpdir(), "frontmatter-core-issue-2-"));
  try {
    for (const [rel, content] of Object.entries(files)) {
      const full = path.join(root, rel);
      await mkdir(path.dirname(full), { recursive: true });
      await writeFile(full, content, "utf8");
    }
    return await scanProject({ root, outDir: path.join(root, ".frontmatter") });
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}

test("scanProject keeps '---' inside a quoted frontmatter value", async () => {
  const res = await scanFiles({
    "src/pages/post.md": [
      "---",
      'title: "Part 1 --- the beginning"',
      "draft: false",
      "---",
      "Body",
    ].join("\n"),
  });
  const fields = res.build.pages[0].fields.map(({ key, type }) => ({ key, type }));
  assert.deepEqual(fields, [
    { key: "title", type: "string" },
    { key: "draft", type: "boolean" },
  ]);
});

test("scanProject ignores a leading UTF-8 BOM", async () => {
  const res = await scanFiles({
    "src/pages/bom.md": "\uFEFF---\ntitle: Hello\n---\nBody\n",
  });
  assert.deepEqual(
    res.build.pages[0].fields.map(({ key, type, source }) => ({ key, type, source })),
    [{ key: "title", type: "string", source: "markdown" }],
  );
});

test("scanProject keeps Astro Props declared after an inline object type", async () => {
  const res = await scanFiles({
    "src/components/Hero.astro": [
      "---",
      "export interface Props {",
      "  title: string;",
      "  items: { label: string; href: string }[];",
      "  variant?: string;",
      "}",
      "---",
      "<h1>{title}</h1>",
    ].join("\n"),
  });
  const props = res.build.componentsIndex["src/components/Hero.astro"].exportedProps;
  assert.deepEqual(
    props.map(({ key, rawType, required }) => ({ key, rawType, required })),
    [
      { key: "title", rawType: "string", required: true },
      { key: "items", rawType: "{ label: string; href: string }[]", required: true },
      { key: "variant", rawType: "string", required: false },
    ],
  );
});
