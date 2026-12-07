// Browser stand-in for node:zlib, which just-bash's browser bundle still
// imports for gzip/gunzip/zcat. Those commands then fail with a clear message
// instead of breaking the build. Wired up with a resolve.alias in vite.config.ts.
const unsupported = (): never => {
  throw new Error("gzip is not available in this browser (MateffyOS has no zlib, only vibes)");
};

export const gzipSync = unsupported;
export const gunzipSync = unsupported;
export const constants: Record<string, number> = {};
export default { gzipSync, gunzipSync, constants };
