// Colour gradients for the fractal, as lookup tables of [r, g, b].
const STOPS = {
  synthwave: ["#0b0320", "#2b1055", "#7a2fc0", "#d4418e", "#ff7ae0", "#ffd36b", "#fff6d6", "#2de2ff", "#0b0320"],
  fire: ["#000000", "#3b0300", "#a31b00", "#ff6a00", "#ffd000", "#ffffc0", "#ff6a00", "#3b0300", "#000000"],
  ocean: ["#000814", "#001d3d", "#003566", "#0a9396", "#94d2bd", "#e9f5db", "#0a9396", "#001d3d", "#000814"],
  mono: ["#000000", "#ffffff", "#000000"],
};

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

export function makePalette(name, size) {
  const stops = (STOPS[name] ?? STOPS.synthwave).map(rgb);
  return Array.from({ length: size }, (_, i) => {
    const t = (i / size) * (stops.length - 1);
    const k = Math.floor(t);
    const f = t - k;
    const a = stops[k];
    const b = stops[Math.min(k + 1, stops.length - 1)];
    return [0, 1, 2].map((j) => Math.round(a[j] + (b[j] - a[j]) * f));
  });
}
