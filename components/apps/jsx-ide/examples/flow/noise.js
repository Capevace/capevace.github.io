// 3D value noise: smooth random values in -1..1 that change gradually in
// x, y and z (we use z as time). Simpler than Perlin noise, but smooth enough.
const perm = new Uint8Array(512);
{
  const p = Array.from({ length: 256 }, (_, i) => i);
  let seed = 1337;
  for (let i = 255; i > 0; i--) {
    seed = (seed * 16807) % 2147483647;
    const j = seed % (i + 1);
    [p[i], p[j]] = [p[j], p[i]];
  }
  for (let i = 0; i < 512; i++) perm[i] = p[i & 255];
}

const fade = (t) => t * t * t * (t * (t * 6 - 15) + 10);
const lerp = (a, b, t) => a + (b - a) * t;
const val = (x, y, z) => perm[perm[perm[x & 255] + (y & 255)] + (z & 255)] / 127.5 - 1;

export function noise(x, y, z) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z);
  const u = fade(x - X), v = fade(y - Y), w = fade(z - Z);
  return lerp(
    lerp(lerp(val(X, Y, Z), val(X + 1, Y, Z), u), lerp(val(X, Y + 1, Z), val(X + 1, Y + 1, Z), u), v),
    lerp(lerp(val(X, Y, Z + 1), val(X + 1, Y, Z + 1), u), lerp(val(X, Y + 1, Z + 1), val(X + 1, Y + 1, Z + 1), u), v),
    w,
  );
}
