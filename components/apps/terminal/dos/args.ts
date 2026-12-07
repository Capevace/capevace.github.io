import { DosError } from "./paths";

export interface Args {
  params: string[];
  /** Upper-cased switch bodies without the slash: "/A:H" → "A:H" */
  switches: string[];
}

/** Splits a DOS argument string: quotes group, "/X" are switches (even glued: DIR/W). */
export function parseArgs(raw: string): Args {
  const params: string[] = [];
  const switches: string[] = [];
  for (const tok of raw.match(/"[^"]*"?|[^\s"]+/g) ?? []) {
    if (tok.startsWith('"')) {
      params.push(tok.replace(/^"|"$/g, ""));
      continue;
    }
    const [first, ...rest] = tok.split("/");
    if (first) params.push(first);
    for (const sw of rest) if (sw) switches.push(sw.toUpperCase());
  }
  return { params, switches };
}

export const hasSwitch = (a: Args, letter: string) => a.switches.some((s) => s[0] === letter);
export const helpAsked = (raw: string) => /\/\?/.test(raw);

export function need(a: Args, n: number) {
  if (a.params.length < n) throw new DosError("Required parameter missing");
}
