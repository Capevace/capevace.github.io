import React, { useMemo } from "react";
import { RetroScene } from "./components/RetroScene";
import { Logo } from "./components/Logo";
import "./assets/style.css";

const App: React.FC = () => {
  return (
    <div className="w-full h-screen relative overflow-hidden bg-neutral-900">
      <RetroScene />
      <Logo />
      <nav className="absolute top-0 right-0 px-10 py-8">
        <ul className="flex justify-center items-center gap-10 font-mono font-semibold [&_a]:opacity-50 [&_a]:hover:opacity-100">
          <li>
            <a href="/about">About</a>
          </li>
          <li>
            <a href="/contact">Projects</a>
          </li>
          <li>
            <a href="https://mateffy.org">Research</a>
          </li>
          <li>
            <a href="/contact">Contact</a>
          </li>
        </ul>
      </nav>
    </div>
  );
};

export default App;
