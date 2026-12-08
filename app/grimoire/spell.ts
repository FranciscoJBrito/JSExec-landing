export type SpellLine = { code: string; output?: string; kind?: "string" | "number" | "log" };

/** The snippet written in the grimoire, with the output WizardJS shows next to each line. */
export const SPELL: SpellLine[] = [
  { code: "// a small spell, in TypeScript" },
  { code: "type Familiar = { name: string }" },
  { code: "" },
  { code: 'const owl: Familiar = { name: "Nyx" }' },
  { code: "owl.name", output: "'Nyx'", kind: "string" },
  { code: "" },
  { code: "const cast = (s: string) => s.toUpperCase()" },
  { code: 'cast("ignis") + "!"', output: "'IGNIS!'", kind: "string" },
  { code: "" },
  { code: "[3, 5, 8].map(n => n * 7)", output: "[ 21, 35, 56 ]", kind: "number" },
  { code: "console.log(`✦ ${owl.name} awakens`)", output: "✦ Nyx awakens", kind: "log" },
];

const ROMAN: [number, string][] = [
  [10, "x"], [9, "ix"], [5, "v"], [4, "iv"], [1, "i"],
];

export function toRoman(n: number): string {
  let out = "";
  for (const [value, numeral] of ROMAN) {
    while (n >= value) {
      out += numeral;
      n -= value;
    }
  }
  return out;
}

export type Token = { text: string; type: "comment" | "string" | "number" | "keyword" | "type" | "fn" | "plain" };

const TOKEN_RE =
  /(\/\/.*$)|("[^"]*"|`[^`]*`|'[^']*')|(\b\d+\b)|(\b(?:const|type|let|return|string)\b)|(\b[A-Z][A-Za-z]*\b)|(\b[a-zA-Z_]\w*(?=\())/g;

/** Minimal highlighter for the editor view of the snippet. */
export function highlight(code: string): Token[] {
  const tokens: Token[] = [];
  let last = 0;
  for (const m of code.matchAll(TOKEN_RE)) {
    const index = m.index ?? 0;
    if (index > last) tokens.push({ text: code.slice(last, index), type: "plain" });
    const type: Token["type"] = m[1] ? "comment" : m[2] ? "string" : m[3] ? "number" : m[4] ? "keyword" : m[5] ? "type" : "fn";
    tokens.push({ text: m[0], type });
    last = index + m[0].length;
  }
  if (last < code.length) tokens.push({ text: code.slice(last), type: "plain" });
  return tokens;
}
