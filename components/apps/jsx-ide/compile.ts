// In-browser compile step: sucrase strips TypeScript, turns JSX into
// react/jsx-runtime calls and imports into CommonJS (the preview harness
// provides `require`), keeping line numbers; then loops get guarded.
import { transform } from "sucrase";
import { guardLoops } from "./guard";

export type SourceFile = { name: string; code: string };
export type Problem = { file?: string; line?: number; col?: number; message: string; stack?: string; componentStack?: string; kind: "compile" | "runtime" };
export type Build =
  | { ok: true; modules: SourceFile[]; css: SourceFile[]; entry: string; ms: number }
  | { ok: false; problem: Problem; ms: number };

export const isScript = (name: string) => /\.(jsx?|tsx?)$/.test(name);
export const isCss = (name: string) => name.endsWith(".css");

export function compile(files: SourceFile[], entry: string): Build {
  const t0 = performance.now();
  const modules: SourceFile[] = [];
  const css: SourceFile[] = [];
  for (const f of files) {
    if (isCss(f.name)) {
      css.push(f);
      continue;
    }
    if (!isScript(f.name)) continue;
    const ts = /\.tsx?$/.test(f.name);
    const jsx = /x$/.test(f.name) || f.name.endsWith(".js");
    try {
      const out = transform(f.code, {
        transforms: [...(ts ? (["typescript"] as const) : []), ...(jsx ? (["jsx"] as const) : []), "imports"],
        jsxRuntime: "automatic",
        production: true,
        filePath: f.name,
      });
      modules.push({ name: f.name, code: guardLoops(out.code) });
    } catch (e) {
      const err = e as Error & { loc?: { line: number; column: number } };
      const message = String(err.message ?? e)
        .replace(/^Error transforming [^:]+: /, "")
        .replace(/ \(\d+:\d+\)$/, "");
      return {
        ok: false,
        problem: { kind: "compile", file: f.name, line: err.loc?.line, col: err.loc?.column, message: `SyntaxError: ${message}` },
        ms: performance.now() - t0,
      };
    }
  }
  return { ok: true, modules, css, entry, ms: performance.now() - t0 };
}
