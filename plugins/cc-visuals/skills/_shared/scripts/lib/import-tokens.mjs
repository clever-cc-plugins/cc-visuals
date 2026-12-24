// Turns the tokens.json of a Claude design system into DTCG tokens.

const KNOWN = new Set(["name", "version", "color", "type", "spacing", "radius"]);
// Names come from a file, so containers must not inherit anything.
const container = () => Object.create(null);
const safe = (name) => name.replace(/[.{}$]/g, "-"); // Not allowed in DTCG names.

function color(value) {
  const alias = value.match(/^\{(.+)\}$/)?.[1];
  if (alias) return { alias };
  let hex = value.match(/^#([0-9a-f]{3,8})$/i)?.[1];
  const rgb = value.match(/^rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)\s*(?:[,/]\s*([\d.]+)\s*)?\)$/i);
  if (rgb) hex = [...rgb.slice(1, 4).map(Number), ...(rgb[4] ? [Math.round(rgb[4] * 255)] : [])].map((n) => n.toString(16).padStart(2, "0")).join("");
  if (!hex) return null;
  if (hex.length < 6) hex = [...hex].map((c) => c + c).join("");
  const channel = (i) => Number((parseInt(hex.slice(i, i + 2), 16) / 255).toFixed(4));
  return {
    colorSpace: "srgb",
    components: [0, 2, 4].map(channel),
    ...(hex.length === 8 ? { alpha: channel(6) } : {}),
    hex: `#${hex.slice(0, 6).toLowerCase()}`,
  };
}

function dimension(value) {
  const match = String(value).match(/^(-?[\d.]+)(px|rem)?$/);
  return match ? { value: Number(match[1]), unit: match[2] ?? "px" } : null;
}

const families = (css) => css.split(",").map((name) => name.trim().replace(/^["']|["']$/g, "")).filter(Boolean);

export function importClaudeTokens(json) {
  const ignored = Object.keys(json).filter((key) => !KNOWN.has(key));
  const tokens = container();
  const described = (token, usage) => (usage ? { ...token, $description: usage } : token);

  const themes = (json.color?.themes ?? []).map((t) => t.id);
  for (const theme of themes) {
    const group = container();
    for (const { name, value, usage } of json.color.tokens ?? []) {
      const raw = typeof value === "string" ? value : (value?.[theme] ?? value?.[themes[0]]);
      const result = typeof raw === "string" ? color(raw) : null;
      if (!result) ignored.push(`color.${theme}.${name}: ${raw}`);
      else group[safe(name)] = described({ $type: "color", $value: result.alias ? `{color.${safe(theme)}.${safe(result.alias)}}` : result }, usage);
    }
    (tokens.color ??= container())[safe(theme)] = group;
  }

  for (const family of ["spacing", "radius"])
    for (const { name, value, usage } of json[family]?.tokens ?? []) {
      const result = dimension(value);
      if (result) (tokens[family] ??= container())[safe(name)] = described({ $type: "dimension", $value: result }, usage);
      else ignored.push(`${family}.${name}: ${value}`);
    }

  for (const group of json.type?.groups ?? [])
    for (const style of group.styles ?? []) {
      const css = json.type.families?.[style.family ?? group.family];
      const size = dimension(style.fontSize);
      const line = typeof style.lineHeight === "number" ? style.lineHeight : dimension(style.lineHeight);
      const sameUnit = typeof line === "number" || line?.unit === size?.unit;
      if (!css || !size || !line || !sameUnit || typeof style.fontWeight !== "number") {
        ignored.push(`type.${group.name}.${style.name}`);
        continue;
      }
      const lineHeight = typeof line === "number" ? line : Number((line.value / size.value).toFixed(3));
      ((tokens.type ??= container())[safe(group.name)] ??= container())[safe(style.name)] = {
        $type: "typography",
        $value: { fontFamily: families(css), fontSize: size, fontWeight: style.fontWeight, lineHeight },
      };
    }
  return { tokens, ignored };
}
