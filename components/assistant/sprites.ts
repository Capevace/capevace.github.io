// Clippo's poses: pixel-art sprites in public/assistant/ (223×249, shown at
// half size, so they're 2x assets; ~6 KB each as 40-colour lossless WebP).
//
// How they were made (Gemini image generation, model `gemini-3-pro-image`,
// 1:1, solid #00FF00 background), then chroma-keyed, cropped to one shared
// bounding box so the poses line up, box-downscaled 4× with a hard alpha
// threshold, and quantized to 40 colours (ImageMagick):
//
// 1. idle (text only):
//    "Pixel art game sprite of an ORIGINAL cartoon mascot: a grumpy, depressed
//    anthropomorphic paperclip office assistant, a parody of 90s desktop
//    helpers (do NOT copy Microsoft's Clippy: this is a different character).
//    Design: one bent steel wire paperclip body in cool silver with a
//    lavender-purple sheen, thick dark-purple pixel outline; big heavy-lidded
//    half-closed tired eyes with dark under-eye bags, unibrow-ish frown
//    eyebrows, a few stubble dots, a tiny loosened magenta necktie knotted
//    around the wire, thin wire arms, slouching posture. Pose: idle, standing
//    slumped, holding a lit cigarette in one hand with a thin wavy grey smoke
//    wisp rising, bored and unimpressed expression, facing three-quarter to
//    the left. Style: crisp 90s pixel art, limited palette (silver, purple
//    #7a2fc0, magenta #ff7ae0, orange ember #ff9e6d, dark outline #1e1433),
//    hard pixel edges, no anti-aliasing, no gradients, full body visible,
//    centered, character fills about 80% of the image height. Background:
//    solid flat pure green #00FF00 everywhere, no shadow, no ground, no text,
//    no frame, no border."
//
// 2. every other pose, with idle.png attached as the reference image:
//    "Redraw EXACTLY the same character as the reference image (same paperclip
//    wire body, same purple-silver colors, same eyes on the wire tips, same
//    magenta necktie, same cigarette, same pixel size and outline, same scale
//    and position in frame), only change the pose/expression as described.
//    Crisp 90s pixel art, hard pixel edges, no anti-aliasing. Background:
//    solid flat pure green #00FF00 everywhere, no shadow, no text, no frame."
//    + one of:
//    sigh:    "SIGHING. Eyes closed, eyelids heavy, exhaling a big puffy grey
//              cloud of cigarette smoke from the top, whole body slumped and
//              sagging even more, utterly fed up."
//    talk:    "TALKING / RANTING. Eyes half-open and annoyed, eyebrows angled
//              down, a small open mouth (dark pixel oval) on the wire below
//              the eyes, gesturing with the cigarette hand raised, smoke trailing."
//    eyeroll: "EYE-ROLL. Both pupils rolled all the way up so mostly white
//              shows, deeply unimpressed, cigarette held loosely, thin smoke wisp."
//    wave:    "SARCASTIC WAVE. The free wire end raised in a limp, half-hearted
//              wave, deadpan bored half-closed eyes, cigarette in the other
//              hand with smoke wisp."
//    think:   "THINKING. Eyes looking up and to the side, cigarette held to
//              the wire like taking a drag, the smoke curling up into the
//              shape of a pixel question mark."
//    sulk:    "SULKING (just got dismissed). Eyes looking down, one small blue
//              pixel tear, eyebrows sad, body drooping, cigarette pointing
//              down with the smoke drooping too."
//    cool:    "COOL. Wearing black pixel sunglasses with a magenta-to-orange
//              synthwave gradient reflection over both eyes, a smug little
//              smirk, cigarette held cool in the hand with a smoke wisp."
//    cough:   "COUGHING FIT. Eyes squeezed shut with tears, body bent forward
//              and shaking, little grey smoke puffs bursting out around the top."
//    angry:   "ANGRY. Eyebrows sharply angled down, eyes narrowed and furious,
//              wire body slightly red-tinged at the top, a small angry red
//              steam puff, cigarette crushed in the hand."
//    beer:    "DRINKING BEER. Instead of the cigarette, holding a small brown
//              pixel beer bottle with a yellow label raised as a toast."
//    walk:    "WALKING AWAY. Turned to the right, mid-step walking out of
//              frame, slouched, cigarette in hand trailing smoke, in profile."
//    (prop prompts for the last five start with "...same scale and position
//    in frame), only change the pose/expression/props as described.")

export type Pose = "idle" | "sigh" | "talk" | "eyeroll" | "wave" | "think" | "sulk" | "cool" | "cough" | "angry" | "beer" | "walk";
export const POSES: Pose[] = ["idle", "sigh", "talk", "eyeroll", "wave", "think", "sulk", "cool", "cough", "angry", "beer", "walk"];
export const spriteUrl = (p: Pose) => `/assistant/clippo-${p}.webp`;
export const SPRITE = { w: 223, h: 249 };

let warmed = false;
/** Decode every pose once, so swapping poses never flashes */
export function warmSprites() {
  if (warmed || typeof Image === "undefined") return;
  warmed = true;
  for (const p of POSES) {
    const img = new Image();
    img.src = spriteUrl(p);
    void img.decode?.().catch(() => undefined);
  }
}
