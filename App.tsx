import React, { useRef, useState, useEffect, useMemo, useDeferredValue } from "react";
import { useLocation, useRoute } from "wouter";
import { RetroScene, type SceneMode } from "./components/RetroScene";
import { Logo } from "./components/Logo";
import { Desktop } from "./components/os/Desktop";
import { StageProvider } from "./components/transition/stage";
import { ProjectsBackdrop } from "./components/ProjectsBackdrop";
import { Hero } from "./components/Hero";
import { SoundSystem } from "./components/sound/SoundSystem";

const SOUND_CHOICE_KEY = "mateffy:sound-choice";
import { metaFor } from "./components/seo";
import { pageview } from "./components/analytics";
import { NavIcons } from "./components/NavIcons";
import { markAppMounted } from "./components/projects/art";
import { DevCoordinatePicker } from "./components/DevCoordinatePicker";
import type { Project } from "./components/ProjectCard";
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
  /** Music volume. A gain node, not audio.volume: iOS Safari ignores that, so fades did nothing there */
  const gainRef = useRef<GainNode | null>(null);
  const setMusicVolume = (v: number) => {
    const g = gainRef.current;
    if (g) {
      g.gain.cancelScheduledValues(g.context.currentTime);
      g.gain.value = v;
    } else if (audioRef.current) audioRef.current.volume = v;
  };
  const sourceRef = useRef<MediaElementAudioSourceNode | null>(null);
  const [isMuted, setIsMuted] = useState(true);
  const [hasStarted, setHasStarted] = useState(false);
  const [location, setLocation] = useLocation();
  const [isAbout] = useRoute("/about");
  const [isContact] = useRoute("/contact");
  const [isProjects] = useRoute("/projects");
  const [isResearch] = useRoute("/research");
  const [isPrivacy] = useRoute("/privacy");
  const showAbout = isAbout;
  const showContact = isContact;
  const showProjects = isProjects;
  const isContentPage = showAbout || showContact || showProjects || isResearch || isPrivacy;
  // /about, /projects, /research and /contact share one MateffyOS desktop
  // (components/os): the backdrop, taskbar and nav stay put, only the windows change.
  const osPage = showAbout ? "about" : showProjects ? "projects" : isResearch ? "research" : showContact ? "contact" : isPrivacy ? "privacy" : null;
  const isOSPage = !!osPage;

  useEffect(markAppMounted, []);

  // Page views after client-side navigation (the first is counted on load)
  const firstLocation = useRef(true);
  useEffect(() => {
    if (firstLocation.current) {
      firstLocation.current = false;
      return;
    }
    pageview();
  }, [location]);

  // Keep the title and description in sync while navigating client-side
  useEffect(() => {
    const m = metaFor(location);
    document.title = m.title;
    document.querySelector('meta[name="description"]')?.setAttribute("content", m.description);
  }, [location]);

  // Once a content page was open, home re-enters with the faster "return" timing
  const visitedContentRef = useRef(isContentPage);
  useEffect(() => {
    if (isContentPage) visitedContentRef.current = true;
  }, [isContentPage]);
  // The scene's mode only matters while leaving home: freeze it while on a
  // content page, so switching /about ⇄ /projects doesn't re-render the scene.
  const sceneModeRef = useRef<SceneMode>(showProjects ? "projects" : "servers");
  const prevContentRef = useRef(isContentPage);
  if (isContentPage !== prevContentRef.current) {
    prevContentRef.current = isContentPage;
    if (isContentPage) sceneModeRef.current = showProjects ? "projects" : "servers";
  }
  const sceneMode = sceneModeRef.current;
  // The home scene is big: its exit/entrance re-render runs as a deferred
  // render right after the route change has committed, so the CSS/WAAPI
  // transitions (logo, wallpaper, desktop windows) are already running on the
  // compositor while React works on the scene.
  const sceneExiting = useDeferredValue(isContentPage);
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
      const gain = audioContext.createGain();
      gain.gain.value = 0;
      source.connect(analyser);
      analyser.connect(gain);
      gain.connect(audioContext.destination);
      gainRef.current = gain;

      audioContextRef.current = audioContext;
      analyserRef.current = analyser;
      sourceRef.current = source;
    } catch (error) {
      console.error('Failed to initialize audio context:', error);
    }

    // Don't close the audio context on cleanup - we want it to persist
    // The browser will clean it up when the page is closed
  }, []);

  // Hero buttons switch sound on as part of "booting" the desktop, but don't
  // start the synthwave track (we're leaving home anyway). The music is only
  // unlocked here and starts the next time the home page shows (SoundSystem).
  const mutedRef = useRef(isMuted);
  mutedRef.current = isMuted;
  const enableSoundQuietly = () => {
    const el = audioRef.current;
    // read through a ref: this runs from memoized handlers
    if (!el || !mutedRef.current) return;
    // the visitor turned sound off themselves this session: respect that
    try {
      if (sessionStorage.getItem(SOUND_CHOICE_KEY) === "off") return;
    } catch {
      /* storage blocked: fall through */
    }
    el.muted = false;
    setMusicVolume(0);
    if (audioContextRef.current?.state === "suspended") void audioContextRef.current.resume().catch(() => {});
    setHasStarted(true);
    setIsMuted(false);
  };

  // The sound button is the visitor's explicit choice; remember it for the
  // session so the hero/computer buttons don't switch sound back on.
  const toggleAudioByUser = () => {
    try {
      sessionStorage.setItem(SOUND_CHOICE_KEY, mutedRef.current ? "on" : "off");
    } catch {
      /* storage blocked */
    }
    void toggleAudio();
  };

  const toggleAudio = async () => {
    if (!audioRef.current) return;

    if (!hasStarted) {
      // First time - start playing from beginning
      audioRef.current.currentTime = 0;
      setMusicVolume(0.5);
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

  const handleResearchClick = (e: React.MouseEvent) => {
    e.preventDefault();
    setLocation("/research");
  };

  const handleProjectsClick = (e: React.MouseEvent) => {
    e.preventDefault();
    setLocation("/projects");
  };


  return (
    <StageProvider path={location}>
    <div className="w-full h-full relative overflow-hidden bg-neutral-900">
      <SoundSystem enabled={!isMuted} location={location} musicRef={audioRef} gainRef={gainRef} />
      <audio loop preload="none" ref={audioRef}>
        <source src="/assets/bg.mp3" type="audio/mpeg" />
      </audio>
      {/* Memoized: a route change between content pages must not re-render
          the (large) home scene, or the first frame of the transition waits */}
      {useMemo(
        () => (
          <RetroScene
            analyserRef={analyserRef}
            isMuted={isMuted}
            isExiting={sceneExiting}
            mode={sceneMode}
            projects={sceneProjectsData}
            svgRef={svgRef}
            onStartOS={() => {
              enableSoundQuietly();
              setLocation("/about");
            }}
            onProjects={() => {
              enableSoundQuietly();
              setLocation("/projects");
            }}
          />
        ),
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [isMuted, sceneExiting, sceneMode],
      )}
      <ProjectsBackdrop visible={isOSPage} />
      {useMemo(
        () => (
          <Hero
            isVisible={!isContentPage}
            isReturning={visitedContentRef.current}
            onStartOS={() => {
              enableSoundQuietly();
              setLocation("/about");
            }}
            onProjects={() => {
              enableSoundQuietly();
              setLocation("/projects");
            }}
          />
        ),
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [isContentPage],
      )}
      {useMemo(
        () => <Logo isVisible={true} onHome={() => setLocation("/")} onDark={isOSPage} isHero={!isContentPage} />,
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [isOSPage, isContentPage],
      )}
      <Desktop route={osPage} navigate={setLocation} />
      {!isContentPage && (
        <a
          href="/privacy"
          className="home-privacy-link"
          onClick={(e) => {
            if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
            e.preventDefault();
            setLocation("/privacy");
          }}
        >
          Privacy
        </a>
      )}
      {useMemo(
        () => (
          <NavIcons
            onAbout={handleAboutClick}
            onProjects={handleProjectsClick}
            onContact={handleContactClick}
            onResearch={handleResearchClick}
            isMuted={isMuted}
            onToggleSound={toggleAudioByUser}
            corner={isContentPage}
          />
        ),
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [isMuted, hasStarted, isContentPage],
      )}
      {isDevMode && <DevCoordinatePicker targetSvgRef={svgRef} />}
    </div>
    </StageProvider>
  );
};

export default App;
