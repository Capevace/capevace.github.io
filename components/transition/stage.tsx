// The transition controller: which stage the app is in (home, desktop,
// passport) and which one it came from. Every animated participant
// reads this plus the shared timeline (./timeline) instead of keeping its own
// ad-hoc delays.
import React, { createContext, useContext, useRef } from "react";
import { stageOf, type Stage } from "./timeline";

export interface StageState {
  stage: Stage;
  /** previous stage (same as stage on first load) */
  prev: Stage;
  /** true until the first route change: first paint / prerendered HTML */
  initial: boolean;
}

const StageContext = createContext<StageState>({ stage: "home", prev: "home", initial: true });

export const StageProvider: React.FC<{ path: string; children: React.ReactNode }> = ({ path, children }) => {
  const stage = stageOf(path);
  const ref = useRef<StageState>({ stage, prev: stage, initial: true });
  if (ref.current.stage !== stage) ref.current = { stage, prev: ref.current.stage, initial: false };
  return <StageContext.Provider value={ref.current}>{children}</StageContext.Provider>;
};

export const useStage = () => useContext(StageContext);
