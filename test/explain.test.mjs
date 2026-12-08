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

test("every keyword has a sentence, and each sentence names only parameters of its keyword", () => {
  const say = OpticsExplain.SAY;
  assert.deepEqual(Object.keys(say).filter((slug) => !catalogue.keywords[slug]), []);
  for (const kw of Object.values(catalogue.keywords)) {
    assert.ok(say[kw.slug], `${kw.slug} has no sentence`);
    for (const [, name] of say[kw.slug].matchAll(/\{(\w+)\}/g)) assert.ok(kw.params.some((p) => p.name === name), `${kw.slug}: {${name}}`);
  }
});

test("only the broken example has problems that show when it runs, each at its row", () => {
  for (const ex of loadExamples()) {
    const notes = OpticsExplain.notes(OpticsSuite.load(ex.files, catalogue)).map((n) => `${n.level} ${n.at.file}:${n.at.line}`);
    const expected = ex.slug === "broken" ? ["warn modules/modules.csv:6", "fail modules/modules.csv:7", "warn modules/modules.csv:8"] : [];
    assert.deepEqual(notes, expected, ex.slug);
  }
});

test("every parameter of every keyword has a row in the keyword reference", () => {
  const missing = Object.values(catalogue.keywords).flatMap((kw) => kw.params.filter((p) => !p.variadic && !kw.docs[p.name]).map((p) => `${kw.slug}.${p.name}`));
  assert.deepEqual(missing, []);
});

test("a header named like an object property is a column like any other", () => {
  const p = OpticsSuite.load(loadProject("test/fixtures/explain/odd-headers"), catalogue);
  assert.deepEqual(p.testCases.order.get("Odd headers keep every column").steps.map((s) => s.name), ["Odd Module", "Second Module"]);
  assert.deepEqual(p.files.find((f) => f.path === "test_cases.csv").csv.records[0].keys, ["test_case", "__proto__", "constructor", "test_step", "test_step#1"]);
  assert.deepEqual(p.elements.get("a").values.map((v) => v.v), ["//a"]);
});

test("a Read Data row names its variable first, and the page finds the file, the query and the variable there", () => {
  const ex = loadExamples().find((e) => e.slug === "data-driven");
  const p = OpticsSuite.load(ex.files, catalogue);
  const step = p.modules.get("Sign In As Gold Shopper").steps[0];
  const bound = OpticsExplain.bind(catalogue.keywords.read_data, OpticsSuite.splitStoreAs(step.params).params);
  assert.deepEqual(bound.map((b) => [b.name, b.value]), [["input_element", "${gold_email}"], ["file_path", "test_data/users.csv"], ["query", "tier == 'gold';select=email"]]);
  assert.deepEqual(OpticsExplain.provenance(p, "gold_email").map((f) => [f.kind, f.keyword, f.at.line]), [["defines", "Read Data", 7]]);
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

test("a module only a flow keyword runs binds name=value, and only a missing parameter is flagged", () => {
  const files = [
    { path: "test_cases.csv", text: "test_case,test_step\nT,Outer\n" },
    { path: "modules.csv", text: [
      "module_name,module_step,param_1,param_2",
      "Outer,Execute Module,module_name=Inner",
      "Outer,Execute Module,module_name=Short",
      "Outer,Invoke API,api_identifier=birch.login",
      "Inner,Enter Text,text=Hi,element=${a}",
      "Inner,Read Data,file_path=users.csv,input_element=${inner_user}",
      "Short,Enter Text,${a}",
      "Outer,Read Data,file_path=users.csv,input_element=${user}",
      "Outer,Read Data,${blank},file_path=",
      "Outer,Read Data,input_element=${named_first},file_path=users.csv",
      "Outer,Read Data,users.csv,input_element=${clash}",
    ].join("\n") + "\n" },
    { path: "elements.csv", text: "Element_Name,Element_ID\na,//a\n" },
    { path: "api.yaml", text: "api:\n  collections:\n    birch:\n      name: Birch\n      base_url: https://birch.example\n      apis:\n        login:\n          name: Log in\n          endpoint: /login\n" },
    { path: "users.csv", text: "email\nana@birch.example\n" },
  ];
  const p = OpticsSuite.load(files, catalogue);
  assert.deepEqual(OpticsExplain.notes(p).map((n) => `${n.level} ${n.at.file}:${n.at.line} ${n.text}`), [
    "fail modules.csv:7 Enter Text needs text. optics dry_run does not check a module that a flow keyword runs, so the step fails when it runs.",
  ]);
  assert.deepEqual(OpticsExplain.provenance(p, "user").map((f) => [f.kind, f.keyword, f.at.line]), [["defines", "Read Data", 8]]);
  assert.equal(OpticsExplain.recordAt(p, "users.csv", 0).readers.length, 3, "a blank file_path reads no file, and a clashing cell is no file_path");
  const reach = OpticsExplain.reach(p), unseen = (module, k) => OpticsExplain.unseenByDryRun(p, p.modules.get(module).steps[k], reach);
  assert.deepEqual(OpticsExplain.provenance(p, "named_first").map((f) => [f.kind, f.keyword]), [["defines", "Read Data"]], "a run sets it");
  assert.equal(unseen("Outer", 5), "named_first", "dry_run 1.11.7 defines the first cell as written");
  assert.equal(unseen("Outer", 3), "user", "a named variable that is not first");
  assert.equal(unseen("Outer", 4), null, "a run and dry_run read the same name");
  assert.equal(unseen("Inner", 1), null, "dry_run does not check a module that only a flow keyword runs");
  assert.equal(OpticsExplain.arg(catalogue.keywords.read_data, p.modules.get("Outer").steps[6].params, "input_element").v, "${clash}");
});
