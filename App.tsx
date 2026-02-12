import React, { useRef, useState } from "react";
import { RetroScene } from "./components/RetroScene";
import { Logo } from "./components/Logo";
import "./assets/style.css";

const App: React.FC = () => {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [isMuted, setIsMuted] = useState(true);
  const [hasStarted, setHasStarted] = useState(false);

  const toggleAudio = async () => {
    if (!audioRef.current) return;

    if (!hasStarted) {
      // First time - start playing from beginning
      audioRef.current.currentTime = 0;
      audioRef.current.volume = 0.5;
      audioRef.current.muted = false;
      await audioRef.current.play();
      setHasStarted(true);
      setIsMuted(false);
    } else {
      // Just toggle mute
      audioRef.current.muted = !isMuted;
      setIsMuted(!isMuted);
    }
  };

  return (
    <div className="w-full h-screen relative overflow-hidden bg-neutral-900">
      <audio loop ref={audioRef}>
        <source src="/assets/bg.mp3" type="audio/mpeg" />
      </audio>
      <RetroScene />
      <Logo />
      <nav className="absolute top-0 right-0 px-8 py-8 md:px-18 md:py-14">
        <ul className="flex flex-col md:flex-row text-right md:text-left md:justify-center md:items-center gap-2 md:gap-10 font-mono font-semibold [&_a]:opacity-50 [&_a]:hover:opacity-100">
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
          <li className="md:ml-0 text-right md:text-left flex items-center">
            <button
              onClick={toggleAudio}
              className="opacity-50 hover:opacity-100 transition-opacity flex items-center"
              aria-label={isMuted ? "Unmute audio" : "Mute audio"}
            >
              {isMuted ? (
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>
                  <line x1="23" y1="9" x2="17" y2="15"></line>
                  <line x1="17" y1="9" x2="23" y2="15"></line>
                </svg>
              ) : (
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>
                  <path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"></path>
                </svg>
              )}
            </button>
          </li>
        </ul>
      </nav>
    </div>
  );
};

export default App;
