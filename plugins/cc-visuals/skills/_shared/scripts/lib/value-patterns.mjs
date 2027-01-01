// The patterns and targets in the lines of a mapping. They are compared step by step, never as a regular expression, so
// that none can run endlessly.

import { safe } from "./import-tokens.mjs";
import { stepsOf } from "./read-values.mjs";
import { GROUP_TYPES } from "./tokens.mjs";

// Splits at a sign, except where a backslash stands before it. The backslashes stay.
function splitAt(text, sign) {
  const parts = [""];
  for (let i = 0; i < text.length; i++) {
    if (text[i] === sign) parts.push("");
    else parts[parts.length - 1] += text[i] === "\\" ? text.slice(i, ++i + 1) : text[i];
  }
  return parts;
}
const unescaped = (step) => stepsOf(step)[0];

// A step as a function from a name to what it stands for: a text, `true` for a literal name, or nothing if it does not fit.
function readStep(step) {
  if (step === "*") return (name) => name;
  const signs = step.replace(/\\[^]/g, "").match(/[*{}]/g) ?? [];
  if (!signs.length) {
    const own = unescaped(step);
    return (name) => name === own || undefined;
  }
  if (signs.join("") === "{}" && step[0] === "{" && step.endsWith("}") && !step.endsWith("\\}")) {
    const names = new Set(splitAt(step.slice(1, -1), ",").map(unescaped));
    return (name) => (names.has(name) ? name : undefined);
  }
  if (signs.join("") === "*") {
    const [before, after] = splitAt(step, "*").map(unescaped);
    return (name) => (name.length > before.length + after.length && name.startsWith(before) && name.endsWith(after) ? name.slice(before.length, name.length - after.length) : undefined);
  }
  throw new Error(`"${step.slice(0, 60)}" cannot be read; a step is a name, *, a name with one *, or {a,b}, and ** stands at the end only. For one of these signs in a name, put a backslash before it`);
}

// Gives a function from a path to the parts that $1 to $9 stand for, each a list of steps, or to nothing. Its `parts` is
// their number, and its `path` the only one that fits, if there are none.
export function readPattern(text) {
  const steps = splitAt(text, ".");
  const isDeep = steps.at(-1) === "**";
  if (isDeep) steps.pop();
  const readers = steps.map(readStep);
  const match = (path) => {
    if (isDeep ? path.length <= readers.length : path.length !== readers.length) return;
    const parts = [];
    for (const [i, read] of readers.entries()) {
      const part = read(path[i]);
      if (part === undefined) return;
      if (part !== true) parts.push([part]);
    }
    return isDeep ? [...parts, path.slice(readers.length)] : parts;
  };
  const isWild = (step) => /[*{]/.test(step.replace(/\\[^]/g, ""));
  const parts = steps.filter(isWild).length + Number(isDeep);
  return Object.assign(match, { parts, path: parts ? undefined : steps.map(unescaped) });
}

const NAME = /^[a-z][a-z0-9-]*$/;
const isMode = (name) => name === "light" || name === "dark";
// The groups whose names have a fixed form. In all others any name will do.
const FORMS = {
  role: ["role.<world>.<light or dark>.<role>, in lowercase letters, digits and hyphens", ([world, mode, role, ...more]) => NAME.test(world) && isMode(mode) && NAME.test(role ?? "") && !more.length],
  status: ["status.<state>.<light or dark>.<part>", ([, mode, part, ...more]) => isMode(mode) && part !== undefined && !more.length],
  size: ["size.web.<level>.<phone or desktop>", ([web, level, ...more]) => web === "web" && level !== undefined && more.length > 0 && ["phone", "desktop"].includes(more.at(-1))],
};

// Why a path is no name for a token of a design system, or nothing.
export function whyNoTarget([group, ...names]) {
  const name = [group, ...names].join(".");
  if (!Object.hasOwn(GROUP_TYPES, group)) return `"${name}" is in no group of the format; they are ${Object.keys(GROUP_TYPES).join(", ")}`;
  if (names.includes("")) return `"${name}" has an empty step`;
  const [form, fits] = Object.hasOwn(FORMS, group) ? FORMS[group] : [`${group}.<name>`, () => names.length > 0];
  return fits(names) ? undefined : `"${name}" does not have the form ${form}`;
}

// Gives a function from the parts of a pattern to the path of the target. A part that is a whole step keeps its steps.
export function readTarget(text, most) {
  const steps = text.split(".");
  for (const [sign, number] of text.matchAll(/\$([1-9])/g)) if (number > most) throw new Error(`${sign} stands for nothing, because "from" has ${most || "no"} part${most === 1 ? "" : "s"} with *, ** or {a,b}`);
  if (/[{}*\\$]/.test(text.replace(/\$[1-9]/g, ""))) throw new Error(`"${text.slice(0, 60)}" is no name of a token; $1 to $9 are the only signs with a meaning here, and { } * \\ cannot be used`);
  return (parts) =>
    steps.flatMap((step) => {
      const own = (number) => parts[number - 1].map(safe);
      return /^\$[1-9]$/.test(step) ? own(step[1]) : [step.replace(/\$([1-9])/g, (_, number) => own(number).join("-"))];
    });
}
