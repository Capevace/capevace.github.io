// The "WSL" Start menu entry: the MS-DOS Prompt app, started straight in its Linux shell
import React from "react";
import type { AppProps } from "../registry";
import TerminalApp from "./index";

export default function LinuxApp(props: AppProps) {
  return <TerminalApp {...props} linux />;
}
