import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { loadCatalogue, loadExamples, loadProject } from "../lib/explain.mjs";
import "../site/suite.js";
import "../site/suite-explain.js";

const { OpticsSuite, OpticsExplain } = globalThis;
const catalogue = loadCatalogue();
const goldens = JSON.parse(readFileSync("test/fixtures/explain/goldens.json", "utf8"));
const dirOf = (name) => (name.startsWith("examples/") ? `content/explain/${name}` : `test/fixtures/${name}`);

for (const [name, real] of Object.entries(goldens)) {
  test(`the explainer predicts real optics dry_run on ${name}`, () => {
    const result = OpticsSuite.dryRun(OpticsSuite.load(loadProject(dirOf(name)), catalogue));
    if (real.cases) {
      const predicted = result.cases.map((c) => ({ name: c.name, kind: c.kind, status: c.status, ...(c.failure ? { code: c.failure.code, message: c.failure.message } : {}) }));
      assert.deepEqual(predicted, real.cases);
    } else {
      assert.ok(result.abort, "dry_run stopped before running, so the explainer must too");
      assert.ok(real.output.includes(`Cannot start: ${result.abort.code}`));
      for (const line of result.abort.message.split("\n")) assert.ok(real.output.includes(line), line);
    }
  });
}

test("every example suite is in the goldens", () => {
  for (const ex of loadExamples()) assert.ok(goldens[`examples/${ex.slug}`], ex.slug);
});

test("the catalogue matches the keywords optics list prints", () => {
  assert.equal(Object.keys(catalogue.keywords).length, 59);
  assert.equal(catalogue.keywords.press_element.title, "Press Element");
});

test("only the broken example has problems that show when it runs, each at its row", () => {
  for (const ex of loadExamples()) {
    const notes = OpticsExplain.notes(OpticsSuite.load(ex.files, catalogue)).map((n) => `${n.level} ${n.at.file}:${n.at.line}`);
    const expected = ex.slug === "broken" ? ["warn modules/modules.csv:6", "fail modules/modules.csv:7", "warn modules/modules.csv:8"] : [];
    assert.deepEqual(notes, expected, ex.slug);
  }
});

test("a Read Data row names its variable first, and the page finds the file, the query and the variable there", () => {
  const ex = loadExamples().find((e) => e.slug === "data-driven");
  const p = OpticsSuite.load(ex.files, catalogue);
  const step = p.modules.get("Sign In As Gold Shopper").steps[0];
  const bound = OpticsExplain.bind(catalogue.keywords.read_data, OpticsSuite.splitStoreAs(step.params).params);
  assert.deepEqual(bound.map((b) => [b.name, b.value]), [["input_element", "${gold_email}"], ["file_path", "test_data/users.csv"], ["query", "tier == 'gold';select=email"]]);
  assert.deepEqual(OpticsExplain.provenance(p, "gold_email").map((f) => [f.kind, f.at.line]), [["Read Data", 7]]);
  assert.deepEqual(OpticsExplain.recordAt(p, "test_data/users.csv", 0).readers, [step]);
});

test("a cell past the header continues the last column, and only a column Optics does not read drops it", () => {
  const p = OpticsSuite.load(loadProject("test/fixtures/explain/csv-quirks"), catalogue);
  const extra = p.modules.get("Extra").steps[0];
  assert.deepEqual(extra.params.map((x) => [x.slot, x.past]), [["param_1", false], ["param_2", false], ["param_3", false], ["param_4", true]]);
  assert.deepEqual(p.testCases.order.get("Cells past the header add steps").steps.map((s) => s.name), ["First Step", "Second Step"]);
  assert.deepEqual(p.elements.get("late").values.map((v) => v.v), ["Late"]);
  const dropped = OpticsExplain.notes(p).filter((n) => /drops this cell/.test(n.text)).map((n) => `${n.at.file}:${n.at.line}`);
  assert.deepEqual(dropped, ["notes.csv:2"]);
});

test("store_as on a keyword that returns nothing passes dry_run and is flagged as failing when it runs", () => {
  const p = OpticsSuite.load(loadProject("test/fixtures/explain/variables"), catalogue);
  const flagged = OpticsExplain.notes(p).filter((n) => /returns no value/.test(n.text)).map((n) => `${n.level} ${n.at.file}:${n.at.line}`);
  assert.deepEqual(flagged, ["fail modules.csv:21"]);
});
