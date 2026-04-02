import React, { useRef, useState, useEffect } from "react";
import { useLocation, useRoute } from "wouter";
import { RetroScene, type SceneMode } from "./components/RetroScene";
import { Logo } from "./components/Logo";
import { AboutContent } from "./components/AboutContent";
import { ContactContent } from "./components/ContactContent";
import { ProjectsContent } from "./components/ProjectsContent";
import { DevCoordinatePicker } from "./components/DevCoordinatePicker";
import type { Project } from "./components/ProjectCard";
import { projectsData as modalProjectsData } from "./data/projects";
import "./assets/style.css";

// Project data for RetroScene cards (visual display in scene)
const sceneProjectsData: Project[] = [
  {
    id: "struktur",
    title: "Struktur",
    description: "Structured data extraction engine for parsing complex documents",
    link: "#",
  },
  {
    id: "open-storage",
    title: "Open Storage",
    description: "File abstraction layer for S3 and other providers with CLI, API & Web UI",
    link: "#",
  },
  {
    id: "beer-robot",
    title: "Beer Robot",
    description: "Robotic arm that grabs beers from a crate and opens them",
    link: "#",
  },
  {
    id: "imocore",
    title: "Imocore",
    description: "Modern commercial real estate management database tool",
    link: "#",
  },
  {
    id: "music-ai",
    title: "Music AI",
    description: "AI-powered music library management application",
    link: "#",
  },
];

const App: React.FC = () => {
  const audioRef = useRef<HTMLAudioElement>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const sourceRef = useRef<MediaElementAudioSourceNode | null>(null);
  const [isMuted, setIsMuted] = useState(true);
  const [hasStarted, setHasStarted] = useState(false);
  const [frequencyData, setFrequencyData] = useState<Uint8Array>(new Uint8Array(0));
  const [location, setLocation] = useLocation();
  const [isAbout] = useRoute("/about");
  const [isContact] = useRoute("/contact");
  const [isProjects] = useRoute("/projects");
  const showAbout = isAbout;
  const showContact = isContact;
  const showProjects = isProjects;
  const isContentPage = showAbout || showContact || showProjects;
  const sceneMode: SceneMode = showProjects ? "projects" : "servers";
  const svgRef = useRef<SVGSVGElement>(null);

  // Dev mode: check URL for ?dev query param
  const isDevMode = typeof window !== 'undefined' && window.location.search.includes('dev');

  // Initialize Web Audio API - only once when audio element is available
  useEffect(() => {
    if (!audioRef.current || sourceRef.current) return;

    try {
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      const analyser = audioContext.createAnalyser();
      analyser.fftSize = 64;
      analyser.smoothingTimeConstant = 0.8;

      const source = audioContext.createMediaElementSource(audioRef.current);
      source.connect(analyser);
      analyser.connect(audioContext.destination);

      audioContextRef.current = audioContext;
      analyserRef.current = analyser;
      sourceRef.current = source;
    } catch (error) {
      console.error('Failed to initialize audio context:', error);
    }

    // Don't close the audio context on cleanup - we want it to persist
    // The browser will clean it up when the page is closed
  }, []);

  // Update frequency data when audio is playing
  useEffect(() => {
    if (isMuted || !analyserRef.current) return;

    const analyser = analyserRef.current;
    const bufferLength = analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);

    let animationId: number;
    const updateFrequencyData = () => {
      analyser.getByteFrequencyData(dataArray);
      setFrequencyData(new Uint8Array(dataArray));
      animationId = requestAnimationFrame(updateFrequencyData);
    };

    updateFrequencyData();
    return () => cancelAnimationFrame(animationId);
  }, [isMuted]);

  const toggleAudio = async () => {
    if (!audioRef.current) return;

    if (!hasStarted) {
      // First time - start playing from beginning
      audioRef.current.currentTime = 0;
      audioRef.current.volume = 0.5;
      audioRef.current.muted = false;
      
      // Resume AudioContext if suspended (browser autoplay policy)
      if (audioContextRef.current?.state === 'suspended') {
        try {
          await audioContextRef.current.resume();
        } catch (e) {
          console.error('Failed to resume audio context:', e);
        }
      }
      
      try {
        await audioRef.current.play();
        setHasStarted(true);
        setIsMuted(false);
      } catch (e) {
        console.error('Failed to play audio:', e);
      }
    } else {
      // Just toggle mute
      audioRef.current.muted = !isMuted;
      setIsMuted(!isMuted);
    }
  };

  const handleAboutClick = (e: React.MouseEvent) => {
    e.preventDefault();
    setLocation("/about");
  };

  const handleContactClick = (e: React.MouseEvent) => {
    e.preventDefault();
    setLocation("/contact");
  };

  const handleProjectsClick = (e: React.MouseEvent) => {
    e.preventDefault();
    setLocation("/projects");
  };

  const handleCloseAbout = () => {
    setLocation("/");
  };

  const handleCloseContact = () => {
    setLocation("/");
  };

  const handleCloseProjects = () => {
    setLocation("/");
  };

  return (
    <div className="w-full h-screen relative overflow-hidden bg-neutral-900">
      <audio loop ref={audioRef}>
        <source src="/assets/bg.mp3" type="audio/mpeg" />
      </audio>
      <RetroScene 
        frequencyData={frequencyData} 
        isMuted={isMuted} 
        isExiting={isContentPage}
        mode={sceneMode}
        projects={sceneProjectsData}
        svgRef={svgRef}
      />
      <Logo isVisible={true} />
      <AboutContent isVisible={showAbout} onClose={handleCloseAbout} />
      <ContactContent isVisible={showContact} onClose={handleCloseContact} />
      <ProjectsContent isVisible={showProjects} onClose={handleCloseProjects} projects={modalProjectsData} />
      <nav className={`absolute top-0 right-0 px-8 py-8 md:px-18 md:py-14 ${showProjects ? 'z-30' : ''}`}>
        <ul className="flex flex-col md:flex-row text-right md:text-left md:justify-center md:items-center gap-2 md:gap-10 font-mono font-semibold [&_a]:opacity-50 [&_a]:hover:opacity-100">
          <li>
            <a href="/about" onClick={handleAboutClick}>About</a>
          </li>
          <li>
            <a href="/projects" onClick={handleProjectsClick}>Projects</a>
          </li>
          <li>
            <a href="https://mateffy.org">Research</a>
          </li>
          <li>
            <a href="/contact" onClick={handleContactClick}>Contact</a>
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
      {isDevMode && <DevCoordinatePicker targetSvgRef={svgRef} />}
    </div>
  );
};

export default App;
