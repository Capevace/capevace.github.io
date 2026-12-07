// The example projects: real files in this folder, imported as text.
import synthApp from "./synthwave/App.jsx?raw";
import synthCss from "./synthwave/styles.css?raw";
import fractalApp from "./fractal/App.jsx?raw";
import fractalPalette from "./fractal/palette.js?raw";
import fractalCss from "./fractal/styles.css?raw";
import fernApp from "./fern/App.jsx?raw";
import fernCss from "./fern/styles.css?raw";
import treeApp from "./tree/App.jsx?raw";
import treeCss from "./tree/styles.css?raw";
import flowApp from "./flow/App.jsx?raw";
import flowNoise from "./flow/noise.js?raw";
import flowCss from "./flow/styles.css?raw";
import lifeApp from "./life/App.jsx?raw";
import lifeCss from "./life/styles.css?raw";
import harmApp from "./harmonograph/App.jsx?raw";
import harmCss from "./harmonograph/styles.css?raw";
import todoApp from "./todo/App.tsx?raw";
import todoCounter from "./todo/Counter.tsx?raw";
import todoCss from "./todo/styles.css?raw";
import type { SourceFile } from "../compile";

export type Example = { id: string; title: string; entry: string; files: SourceFile[] };

const f = (name: string, code: string): SourceFile => ({ name, code });

export const EXAMPLES: Example[] = [
  { id: "synthwave", title: "Synthwave Sunset", entry: "App.jsx", files: [f("App.jsx", synthApp), f("styles.css", synthCss)] },
  {
    id: "fractal",
    title: "Mandelbrot & Julia",
    entry: "App.jsx",
    files: [f("App.jsx", fractalApp), f("palette.js", fractalPalette), f("styles.css", fractalCss)],
  },
  { id: "fern", title: "Barnsley Fern (IFS)", entry: "App.jsx", files: [f("App.jsx", fernApp), f("styles.css", fernCss)] },
  { id: "tree", title: "Fractal Tree in the Wind", entry: "App.jsx", files: [f("App.jsx", treeApp), f("styles.css", treeCss)] },
  { id: "flow", title: "Flow Field Particles", entry: "App.jsx", files: [f("App.jsx", flowApp), f("noise.js", flowNoise), f("styles.css", flowCss)] },
  { id: "life", title: "Game of Life", entry: "App.jsx", files: [f("App.jsx", lifeApp), f("styles.css", lifeCss)] },
  { id: "harmonograph", title: "Harmonograph (sliders)", entry: "App.jsx", files: [f("App.jsx", harmApp), f("styles.css", harmCss)] },
  { id: "todo", title: "React UI: Todo (TSX)", entry: "App.tsx", files: [f("App.tsx", todoApp), f("Counter.tsx", todoCounter), f("styles.css", todoCss)] },
];
