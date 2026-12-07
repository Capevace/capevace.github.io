// One timeline for every route change. All cross-component timing lives
// here, in ms from the moment the route changes (the click), so the home
// scene, logo, wallpaper, hero, taskbar and windows move as one system.
//
//  home → desktop (/about, /projects, /research, /contact)
//    0      scene exit starts (RetroScene/RetroMac/hero, each ≤ SCENE_EXIT)
//    0      logo pieces leave the hero one by one  (LOGO_PIECE_OUT)
//    ~570   logo pieces come in at the corner      (LOGO_PIECE_IN)
//    120    wallpaper fades over the scene         (BACKDROP_IN)  → opaque at 720
//    620    taskbar slides up                      (BAR_IN)
//    790    windows pop out of their buttons, 60ms apart (WIN_POP)
//
//  desktop → desktop
//    0      windows minimize into their buttons, 45ms apart (WIN_MIN)
//    ~430   old taskbar buttons fade (GROUPS_OUT), new ones slide in
//    ~550   new windows pop out of their buttons
//    wallpaper, taskbar frame, nav icons and logo don't move
//
//  desktop → home / passport
//    0      taskbar drops + windows minimize       (BAR_OUT, WIN_MIN_LEAVE)
//    0      logo pieces leave the corner, then come in at the hero position
//    120    wallpaper fades out, scene re-enters   (BACKDROP_OUT, scene's own entrance)
//    ~260   desktop unmounts (everything is already invisible)

export type Stage = "home" | "desktop" | "passport";

/** Routes that are pages of the MateffyOS desktop */
export const DESKTOP_ROUTES = ["/about", "/projects", "/research", "/contact"] as const;

export const stageOf = (path: string): Stage =>
  DESKTOP_ROUTES.some((r) => path.startsWith(r)) ? "desktop" : path.startsWith("/passport") ? "passport" : "home";

export const TL = {
  /** upper bound for the home scene's exit choreography */
  SCENE_EXIT: 500,
  /** .logo-stage transform transition (CSS var --logo-glide); only used when motion is reduced */
  LOGO_GLIDE: 900,
  /** logo between hero and corner: its pieces leave one by one, then the logo
      jumps to the new place unseen and its pieces come in from the left */
  LOGO_PIECE_OUT: 300,
  LOGO_PIECE_OUT_STAGGER: 45,
  LOGO_PIECE_IN: 520,
  LOGO_PIECE_IN_STAGGER: 55,
  /** pixel wallpaper fading in over the scene / out again */
  BACKDROP_IN: { delay: 120, duration: 600 },
  BACKDROP_OUT: { delay: 120, duration: 520 },
  /** hero leaving with the scene */
  HERO_EXIT: 300,
  /** hero coming back: first visit waits for the scene, returns are quicker */
  HERO_IN: { first: 2400, returning: 600, duration: 900 },
  /** desktop boot from home: wait for the scene to clear and the logo to land */
  DESKTOP_BOOT: 620,
  /** direct load of an OS page: after fonts, a short beat before booting */
  DESKTOP_BOOT_DIRECT: 120,
  BAR_IN: 340,
  BAR_OUT: 240,
  /** windows pop this long after the taskbar starts sliding up */
  WIN_POP_AFTER_BAR: 170,
  WIN_POP_STAGGER: 60,
  WIN_MIN: 280,
  WIN_MIN_STAGGER: 45,
  WIN_MIN_LEAVE: 240,
  WIN_MIN_LEAVE_STAGGER: 30,
  GROUPS_OUT: 120,
  GROUPS_IN: 200,
  GROUPS_IN_STAGGER: 22,
} as const;
