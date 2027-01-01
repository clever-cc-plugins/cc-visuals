// The roles that colors have in a design system, and the contrast between those that meet.

import { contrast, over } from "./color.mjs";

export const REQUIRED = ["surface", "field", "text", "muted", "accent", "on-accent", "line"];
export const WEBSITE = ["link", "link-visited", "focus"];
// Beside these, a state such as "error" has the roles error-area, error-line and error-text.
export const OPTIONAL = ["raised", "brand", "on-brand", "line-soft", "accent-hover", "code-field", "code-text"];

// WCAG 2.2, 1.4.3 and 1.4.11, both level AA.
const TEXT = 4.5;
const SHAPE = 3;
const GROUNDS = ["surface", "field", "raised"];
const on = (fronts, backs, needed) => fronts.flatMap((front) => backs.map((back) => [front, back, needed]));
const PAIRS = [
  ...on(["text", "muted", "accent", "link", "link-visited"], GROUNDS, TEXT),
  ...on(["on-accent"], ["accent", "accent-hover"], TEXT),
  ...on(["on-brand"], ["brand"], TEXT),
  ...on(["code-text"], ["code-field"], TEXT),
  ...on(["line", "focus"], GROUNDS, SHAPE),
];
const statePairs = (roles) => Object.keys(roles).filter((role) => role.endsWith("-area")).map((area) => [area.replace(/area$/, "text"), area, TEXT]);

// The same for the text of the states in the tokens status.<state>.<mode>.<part>, in one mode and on one surface.
// `front` is the path of the text.
export function weakStates(tokens, mode, surface) {
  const states = [...tokens.keys()].map((path) => path.split(".")).filter(([group, , at, part, ...rest]) => group === "status" && at === mode && part === "text" && !rest.length);
  return states.flatMap(([, state]) => {
    const [text, area] = ["text", "area"].map((part) => tokens.get(`status.${state}.${mode}.${part}`));
    if (text.type !== "color" || area?.type !== "color") return [];
    return weakPairs({ surface, "state-area": area.css, "state-text": text.css }).map((pair) => ({ ...pair, front: `status.${state}.${mode}.text`, back: `status.${state}.${mode}.area` }));
  });
}

// `roles` maps the roles of one world and mode to hex colors. Everything lies on the surface, so
// translucent colors count as they are seen there. A contrast that is no number counts as too weak.
export function weakPairs(roles) {
  return [...PAIRS, ...statePairs(roles)].filter(([front, back]) => roles[front] && roles[back]).flatMap(([front, back, needed]) => {
    const ground = over(roles[back], roles.surface);
    const ratio = contrast(over(roles[front], ground), ground);
    return ratio >= needed ? [] : [{ front, back, ratio, needed }];
  });
}
