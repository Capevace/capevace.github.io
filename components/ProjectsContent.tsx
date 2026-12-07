// The /projects page is a window set on the shared MateffyOS desktop
// (components/os/Desktop.tsx + components/projects/RetroOS.tsx). This module
// only re-exports the Project type that data/projects.ts imports from here.
export type { Project } from "./projects/shared";
