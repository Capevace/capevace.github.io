// The files on drive C: (mounted at /mnt/c in WSL) and in the Linux home.
// Most of the easter eggs live here.
import { fakeBinary } from "./binary";

export const DRIVE_ROOT = "/mnt/c";
export const HOME = "/home/lukas";

/** Paths (Unix form) that carry the DOS "hidden" attribute. */
export const HIDDEN = [
  "/mnt/c/IO.SYS",
  "/mnt/c/MSDOS.SYS",
  "/mnt/c/SECRETS/VAULT.TXT",
];

/** Directories that exist even though no file lives in them. */
export const EMPTY_DIRS = ["/mnt/c/WINDOWS/TEMP", "/tmp", "/etc"];

const README = `MATEFFYOS 98 - README.TXT
=========================

Welcome to the MS-DOS Prompt.

Things to try:
  DIR          see what's on this disk
  CD GAMES     go somewhere fun
  TYPE <file>  read a file
  HELP         list all commands
  WSL          when DOS isn't enough

Some files are shy. Real DOS users know how to make them show up.
`;

const AUTOEXEC = `@ECHO OFF
REM MateffyOS 98 startup file.
REM Do not edit unless you know what you're doing. (Nobody does.)
PROMPT $P$G
PATH C:\\WINDOWS;C:\\WINDOWS\\COMMAND;C:\\GAMES
SET BLASTER=A220 I5 D1 T4
SET SYNTHWAVE=ON
REM LH C:\\SYNTH\\NEON.EXE /GLOW:MAX
REM LH C:\\MOUSE\\MOUSE.COM   (who needs a mouse in a terminal)
ECHO.
ECHO Welcome back. Grab a coffee, the grid is still warming up.
`;

const CONFIG = `DEVICE=C:\\WINDOWS\\HIMEM.SYS
DEVICE=C:\\WINDOWS\\EMM386.EXE NOEMS
DOS=HIGH,UMB,VIBES
FILES=40
BUFFERS=30
LASTDRIVE=Z
COUNTRY=049,850,C:\\WINDOWS\\COMMAND\\COUNTRY.SYS
REM 049 = Germany. Lübeck, to be precise. Bring a jacket.
DEVICE=C:\\SYNTH\\NEON.SYS /PALMS:2 /SUN:SETTING
COFFEE=ON
REM BUGS=0   (wishful thinking, commented out)
`;

const MSDOS_SYS = `[Paths]
WinDir=C:\\WINDOWS
WinBootDir=C:\\WINDOWS
HostWinBootDrv=C

[Options]
BootGUI=1
Logo=1
BootMulti=0
Network=0
Clippo=1
;
;The following lines are required for compatibility with other programs.
;Do not remove them (MSDOS.SYS needs to be >1024 bytes).
${"abcdefghijklmnopqrs"
  .split("")
  .map((c) => ";" + "x".repeat(70) + c)
  .join("\n")}
;
;If you read this far, you deserve a cookie. Not a tracking one.
`;

const SECRETS_README = `      .--------.
     / .------. \\
    / /        \\ \\
    | |        | |
   _| |________| |_
 .' |_|        |_| '.
 '._____ ____ _____.'
 |     .'____'.     |
 '.__.'.'    '.'.__.'
 '.__  | VAULT |  __.'
 |   '.'.____.'.'   |
 '.____'.____.'____.'
 '.________________.'

 THE VAULT OF C:\\SECRETS
 -----------------------
 I'm in this very folder, yet DIR walks right past me.
 I'm no ghost. I'm just a little... attributed.
 Ask for it /A-ll and I'll show myself.
`;

const VAULT = `You found the vault. Inside:

  - 1x Lübeck marzipan loaf (slightly bitten)
  - the recipe for good software: small files, honest names, ship it
  - a note, scribbled on a floppy label:

      "the penguin keeps a diary.
       it lives in a subsystem, in a home that isn't yours."

Next: type WSL, then look around ~ (try ls -a).
`;

const WIN_INI = `[windows]
load=CLIPPO.COM
run=
Beep=yes

[Desktop]
Wallpaper=SUNSET.BMP
TileWallpaper=0
Pattern=(None)

[MateffyOS]
Owner=Lukas Mateffy
Location=Lübeck, Germany
Occupation=Software researcher; CTO at immocore
Theme=Synthwave
Car=Ferrari Testarossa (in the hero scene, not the garage)
`;

const GAMES_README = `GAMES - installed on this machine
---------------------------------
SNAKE.EXE     eat, grow, regret
CHESS.EXE     you vs. a machine that never gets tired
DOOM.EXE      rip and tear (shareware episode)
PINBALL.EXE   3D Pinball, Space Cadet. Yes, that one.

Run one by typing its name. Or use Start > Games like a civilised person.
`;

const LETTER = `Dear Clippo,

Yes, I am writing a letter. No, I do not need help with it.

Thank you for your continued interest in my typing. Please stop
appearing every time I open Notepad.

Kind regards,
Lukas

P.S. The answer to "Would you like help?" is still no.
`;

const TODO = `TODO.TXT
--------
[x] port my website to Windows 98 (nobody asked)
[x] give Clippo a job
[x] hide things in the file system
[ ] exit vim
[ ] never deploy on a Friday
`;

const BASH_HISTORY = `ls
cd /mnt/c
cat AUTOEXEC.BAT
echo "DOS=HIGH,UMB,VIBES" >> CONFIG.SYS
cd ~
mkdir website && cd website
echo "<marquee>under construction</marquee>" > index.html
git init
git commit -m "initial commit"
git commit -m "fix"
git commit -m "fix the fix"
git commit -m "ok, actually fix"
git push --force
echo "clippo, i am NOT writing a letter"
sudo rm -rf / --no-preserve-root
# ...clippo talked me out of it
vim ~/.plan
:q
:q!
:wq
# how do you exit vim
cat ~/.plan
fortune | cowsay
neofetch
sudo make me a sandwich
exit
`;

const PLAN = `PLAN for MateffyOS 98
---------------------
[x] make the terminal work
[x] hide a vault in C:\\SECRETS
[x] keep a diary in .bash_history
[ ] figure out how to exit vim
[ ] find out what 'cmatrix' does in here
`;

const BASHRC = `# ~/.bashrc
export EDITOR=edit.com   # living dangerously
alias please='sudo'
alias yolo='git push --force'
PS1='\\u@mateffyos:\\w\\$ '
`;

const MOTD = `Welcome to the MateffyOS Subsystem for Linux (just-bash, simulated)

  * Your C: drive is mounted at /mnt/c
  * Type 'exit' to go back to DOS
  * Nothing you do in here leaves this browser tab
`;

const OS_RELEASE = `NAME="MateffyOS Subsystem for Linux"
VERSION="98 SE (Synthwave)"
ID=mateffyos
PRETTY_NAME="MateffyOS 98 SE"
HOME_URL="https://mateffy.me"
`;

type Seed = string | (() => string);
const C = DRIVE_ROOT;

/** All initial files. Binaries are lazy so their noise is only built when read. */
export const FILES: Record<string, Seed> = {
  [`${C}/README.TXT`]: README,
  [`${C}/AUTOEXEC.BAT`]: AUTOEXEC,
  [`${C}/CONFIG.SYS`]: CONFIG,
  [`${C}/IO.SYS`]: () => fakeBinary(7, ["IO.SYS v7.10", "Starting MateffyOS 98..."], 300),
  [`${C}/MSDOS.SYS`]: MSDOS_SYS,
  [`${C}/COMMAND.COM`]: () =>
    fakeBinary(42, ["Bad command or file name", "Abort, Retry, Fail?", "Lukas was here, 1998", "Specified COMMAND search directory bad"], 260),
  [`${C}/CLIPPO.COM`]: () =>
    fakeBinary(1337, [
      "IT LOOKS LIKE YOU'RE READING A BINARY FILE.",
      "WOULD YOU LIKE HELP?",
      "( ) Yes, run me instead",
      "( ) No, I enjoy hex soup",
    ]),
  [`${C}/SECRETS/README.TXT`]: SECRETS_README,
  [`${C}/SECRETS/VAULT.TXT`]: VAULT,
  [`${C}/GAMES/README.TXT`]: GAMES_README,
  [`${C}/GAMES/SNAKE.EXE`]: () => fakeBinary(11, ["SNAKE.EXE", "nom nom nom"]),
  [`${C}/GAMES/CHESS.EXE`]: () => fakeBinary(12, ["CHESS.EXE", "e4 e5 Nf3 Nc6 Bb5 a6", "resign is not an option"]),
  [`${C}/GAMES/DOOM.EXE`]: () => fakeBinary(13, ["DOOM.EXE", "IDDQD", "IDKFA", "Are you sure you want to quit this great game?"], 160),
  [`${C}/GAMES/PINBALL.EXE`]: () => fakeBinary(14, ["PINBALL.EXE", "Space Cadet", "hidden test: bmax"]),
  [`${C}/My Documents/LETTER.TXT`]: LETTER,
  [`${C}/My Documents/TODO.TXT`]: TODO,
  [`${C}/WINDOWS/WIN.INI`]: WIN_INI,
  [`${C}/WINDOWS/WIN.COM`]: () => fakeBinary(98, ["WIN.COM", "You are already in Windows. Look up."]),
  [`${C}/WINDOWS/COMMAND/EDIT.COM`]: () => fakeBinary(21, ["MS-DOS Editor", "Press ALT to activate menus"]),
  [`${C}/WINDOWS/COMMAND/FORMAT.COM`]: () => fakeBinary(22, ["FORMAT", "Proceed with Format (Y/N)?"]),
  [`${C}/WINDOWS/COMMAND/MEM.EXE`]: () => fakeBinary(23, ["MEM", "640K ought to be plenty"]),
  [`${HOME}/.bash_history`]: BASH_HISTORY,
  [`${HOME}/.plan`]: PLAN,
  [`${HOME}/.bashrc`]: BASHRC,
  "/etc/motd": MOTD,
  "/etc/os-release": OS_RELEASE,
  "/etc/hostname": "mateffyos\n",
};

/** Files from the 1998 install get the Windows 98 release date. */
export const INSTALL_DATE = new Date(1998, 5, 25, 16, 20);
