// Mounts the program windows (AppLayer, its own chunk) only once a program
// has been opened, so booting the desktop and page transitions don't pay for it.
import React, { Suspense, useRef } from "react";
import { useApps } from "./store";

const AppLayer = React.lazy(() => import("./AppLayer").then((m) => ({ default: m.AppLayer })));

/** If the program layer's chunk can't load, the desktop carries on without it */
class Quiet extends React.Component<{ children: React.ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(e: unknown) {
    console.warn("MateffyOS programs failed to load", e);
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

export const AppsMount: React.FC = () => {
  const { wins } = useApps();
  const used = useRef(false);
  if (wins.length) used.current = true;
  if (!used.current) return null;
  return (
    <Quiet>
      <Suspense fallback={null}>
        <AppLayer />
      </Suspense>
    </Quiet>
  );
};
