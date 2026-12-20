#!/usr/bin/env node
// Checks the translated string files against the English source (strings/values/strings.xml).
//
//   node check.mjs            checks every strings/values-*/strings.xml
//   node check.mjs values-ja  checks one (or more) folder(s)
//
// Errors (exit code 1): a name the source does not have, a placeholder that differs from the
// source, an apostrophe or double quote that is not escaped, a bare ampersand, a plurals block
// without "other". A string the source has and the translation lacks is only reported: the app
// shows it in English.

import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "strings");
const sourceFile = join(root, "values", "strings.xml");

// Names that stay as they are in the source and are not expected in a translation.
const notTranslated = new Set(["app_name", "page_indicator"]);

function parse(text, file) {
  const entries = new Map();
  const problems = [];
  const stringRe = /<string\s+name="([^"]+)"([^>]*)>([\s\S]*?)<\/string>/g;
  const pluralsRe = /<plurals\s+name="([^"]+)"[^>]*>([\s\S]*?)<\/plurals>/g;
  const itemRe = /<item\s+quantity="([^"]+)"\s*>([\s\S]*?)<\/item>/g;
  let m;
  while ((m = stringRe.exec(text))) {
    const [, name, attrs, value] = m;
    if (entries.has(name)) problems.push(`${file}: "${name}" appears twice`);
    entries.set(name, { kind: "string", value, translatable: !/translatable="false"/.test(attrs) });
  }
  while ((m = pluralsRe.exec(text))) {
    const [, name, body] = m;
    if (entries.has(name)) problems.push(`${file}: "${name}" appears twice`);
    const items = new Map();
    let i;
    while ((i = itemRe.exec(body))) items.set(i[1], i[2]);
    entries.set(name, { kind: "plurals", items, translatable: true });
  }
  // Anything that looks like a resource but was not picked up is a sign of broken markup.
  const opened = (text.match(/<string\s/g) || []).length + (text.match(/<plurals\s/g) || []).length;
  if (opened !== entries.size) problems.push(`${file}: ${opened} resources opened but ${entries.size} read; a tag is probably broken`);
  return { entries, problems };
}

const placeholderRe = /%(\d+\$)?[sdf%]/g;
const placeholders = (value) => (value.match(placeholderRe) || []).filter((p) => p !== "%%").sort().join(" ");

function checkValue(value, where, source, problems, subset = false) {
  if (/(^|[^\\])'/.test(value)) problems.push(`${where}: apostrophe must be written \\'`);
  if (/(^|[^\\])"/.test(value)) problems.push(`${where}: double quote must be written \\"`);
  if (/&(?!(amp|lt|gt|quot|apos|#\d+|#x[0-9a-fA-F]+);)/.test(value)) problems.push(`${where}: bare & must be written &amp;`);
  if (/<(?!\/?(b|i|u|br)\b)/.test(value)) problems.push(`${where}: a bare < must be written &lt;`);
  if (source === undefined) return;
  const own = placeholders(value), theirs = placeholders(source);
  if (subset ? !own.split(" ").every((p) => p === "" || theirs.split(" ").includes(p)) : own !== theirs) {
    problems.push(`${where}: placeholders [${own}] differ from the source [${theirs}]`);
  }
}

function checkFolder(folder, source) {
  const file = join(root, folder, "strings.xml");
  if (!existsSync(file)) return [`${folder}: no strings.xml`];
  const text = readFileSync(file, "utf8");
  const { entries, problems } = parse(text, folder);
  let missing = 0;
  for (const [name, entry] of source.entries) {
    if (!entry.translatable || notTranslated.has(name)) continue;
    if (!entries.has(name)) missing++;
  }
  for (const [name, entry] of entries) {
    const original = source.entries.get(name);
    const where = `${folder}: "${name}"`;
    if (!original) { problems.push(`${where} is not in the source`); continue; }
    if (original.kind !== entry.kind) { problems.push(`${where} is a ${entry.kind} but the source has a ${original.kind}`); continue; }
    if (entry.kind === "string") {
      checkValue(entry.value, where, original.value, problems);
    } else {
      if (!entry.items.has("other")) problems.push(`${where} needs an item with quantity="other"`);
      // "other" carries every placeholder; a form for one thing may leave the number out ("Free for the first month").
      const sample = original.items.get("other");
      for (const [quantity, value] of entry.items) checkValue(value, `${where} (${quantity})`, sample, problems, quantity !== "other");
    }
  }
  const done = source.entries.size - [...source.entries.values()].filter((e) => !e.translatable).length - notTranslated.size - missing;
  console.log(`${folder}: ${done} translated, ${missing} still in English${problems.length ? `, ${problems.length} problem(s)` : ""}`);
  return problems;
}

const source = parse(readFileSync(sourceFile, "utf8"), "values");
const sourceProblems = [...source.problems];
for (const [name, entry] of source.entries) {
  if (entry.kind === "string") checkValue(entry.value, `values: "${name}"`, undefined, sourceProblems);
  else for (const [quantity, value] of entry.items) checkValue(value, `values: "${name}" (${quantity})`, undefined, sourceProblems);
}

const folders = process.argv.length > 2
  ? process.argv.slice(2).map((f) => f.replace(/^strings[\\/]/, "").replace(/[\\/]strings\.xml$/, ""))
  : readdirSync(root).filter((f) => f.startsWith("values-")).sort();
const problems = [...sourceProblems, ...folders.flatMap((folder) => checkFolder(folder, source))];
for (const p of problems) console.error(p);
process.exit(problems.length ? 1 : 0);
