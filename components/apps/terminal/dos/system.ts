// System commands and jokes: VER, MEM, DATE, TIME, EDIT, FORMAT, drives, programs.
import { CLEAR, fg, RESET } from "../io";
import { clippoArt } from "../effects/clippo";
import { DosError } from "./paths";
import { dosDate } from "./listing";
import type { Command, DosContext } from "./types";

export const VERSION = "MateffyOS [Version 4.10.1998]";
export const BANNER = `\n${VERSION}\n(C) Copyright Mateffy Corp 1981-1998.\n`;

export const ver: Command = (ctx) => ctx.io.write(`\n${VERSION}\n`);

export const mem: Command = (ctx) =>
  ctx.io.write(`
Memory Type        Total  =   Used  +   Free
----------------  -------   -------   -------
Conventional         640K       38K      602K
Upper                155K      155K        0K
Reserved             384K      384K        0K
Extended (XMS)    64,512K   64,512K        0K
----------------  -------   -------   -------
Total memory      65,691K   65,089K      602K

Total under 1 MB     795K      193K      602K

Largest executable program size       602K (616,448 bytes)
MateffyOS is resident in the high memory area.
Most of the extended memory is in use by CLIPPO.COM.
`);

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export const date: Command = async (ctx, raw) => {
  const now = new Date();
  const shown = dosDate(now).slice(0, 6) + now.getFullYear();
  ctx.io.write(`Current date is ${WEEKDAYS[now.getDay()]} ${shown}\n`);
  const input = raw.trim() || (await ctx.io.readLine("Enter new date (mm-dd-yy): "));
  if (!input) return;
  if (!/^\d{1,2}[-/.]\d{1,2}[-/.]\d{2,4}$/.test(input)) throw new DosError("Invalid date");
  ctx.io.write("Time travel is not supported on this hardware.\n(Believe me, I tried to get back to 1998.)\n");
};

export const time: Command = async (ctx, raw) => {
  const d = new Date();
  const h = d.getHours() % 12 || 12;
  const cs = String(Math.floor(d.getMilliseconds() / 10)).padStart(2, "0");
  const t = `${String(h).padStart(2)}:${String(d.getMinutes()).padStart(2, "0")}:${String(d.getSeconds()).padStart(2, "0")}.${cs}${d.getHours() < 12 ? "a" : "p"}`;
  ctx.io.write(`Current time is ${t}\n`);
  const input = raw.trim() || (await ctx.io.readLine("Enter new time: "));
  if (!input) return;
  ctx.io.write("You can't change time. You can only spend it. Spend it wisely.\n");
};

export const edit: Command = async (ctx) => {
  const w = Math.min(44, ctx.io.cols() - 1);
  const inner = w - 2;
  const title = " MS-DOS Editor ";
  const side = Math.max(0, inner - title.length);
  const row = (s: string) => `\x1b[44;97m│${s.padEnd(inner).slice(0, inner)}│${RESET}\n`;
  ctx.io.write(
    `\x1b[44;97m┌${"─".repeat(Math.floor(side / 2))}${title}${"─".repeat(Math.ceil(side / 2))}┐${RESET}\n` +
      row(" This editor only edits one thing:") +
      row(" your expectations.") +
      row("") +
      row(" To read a file:  TYPE FILE.TXT") +
      row(" To write one:    COPY CON FILE.TXT") +
      row("                  (end with F6 or Ctrl+Z)") +
      row("") +
      row(" Press any key to return to DOS...") +
      `\x1b[44;97m└${"─".repeat(inner)}┘${RESET}\n`,
  );
  await ctx.io.readKey();
};

async function notReady(ctx: DosContext, drive: string) {
  for (;;) {
    ctx.io.write(`\nNot ready reading drive ${drive}\nAbort, Retry, Fail?`);
    let key = "";
    while (!/^[ARF]$/.test(key)) {
      key = (await ctx.io.readKey()).toUpperCase();
      if (key === "\x03") key = "A";
    }
    ctx.io.write(key + "\n");
    if (key === "A") return;
    if (key === "F") {
      ctx.state.invalidDrive = true;
      return;
    }
    await ctx.io.sleep(400); // "Retry": the drive still isn't there
  }
}

/** Typing a drive letter: C: works, the floppy and CD-ROM are empty, the rest don't exist. */
export async function changeDrive(ctx: DosContext, letter: string) {
  const d = letter.toUpperCase();
  if (d === "C") {
    ctx.state.invalidDrive = false;
    return;
  }
  if (d === "A" || d === "B" || d === "D") return notReady(ctx, d);
  throw new DosError("Invalid drive specification");
}

export const format: Command = async (ctx, raw) => {
  const drive = /([a-z]):/i.exec(raw)?.[1]?.toUpperCase();
  if (!drive) throw new DosError("Required parameter missing");
  if (drive === "A" || drive === "B") {
    ctx.io.write(`Insert new diskette for drive ${drive}:\nand press ENTER when ready...`);
    await ctx.io.readKey();
    return notReady(ctx, drive);
  }
  if (drive !== "C") throw new DosError("Invalid drive specification");
  ctx.io.write("\nWARNING, ALL DATA ON NON-REMOVABLE DISK\nDRIVE C: WILL BE LOST!\nProceed with Format (Y/N)?");
  const key = (await ctx.io.readKey()).toUpperCase();
  ctx.io.write((key >= " " ? key : "") + "\n");
  if (key !== "Y") return;
  ctx.io.write("\nFormatting 1,337.42M\n");
  const signal = ctx.io.signal();
  for (let p = 0; p <= 100; p += 3 + Math.floor(Math.random() * 5)) {
    if (signal.aborted) return;
    ctx.io.write(`\r${String(p).padStart(3)} percent completed.`);
    await ctx.io.sleep(110);
  }
  ctx.io.write("\r100 percent completed.\nFormat complete.\n");
  await ctx.io.sleep(900);
  ctx.io.write(
    `\n${fg.yellow}...just kidding.${RESET} Nothing was harmed.\nClippo hid all your files under the desk when he saw you typing.\n`,
  );
};

export const clippo: Command = async (ctx) => {
  ctx.io.write(
    "\n" + clippoArt(["It looks like you're using", "the command line.", "", "Would you like help? (Y/N)"]),
  );
  const key = (await ctx.io.readKey()).toUpperCase();
  if (key === "Y") {
    ctx.io.write("\nGreat! I'll meet you on the desktop.\n");
    ctx.hooks.summonClippo();
    return;
  }
  ctx.io.write("\nFine. I'll be on the desktop if you change your mind.\n");
};

const GAMES: Record<string, { id: string; text: string }> = {
  "SNAKE.EXE": { id: "snake", text: "Loading SNAKE.EXE... watch your tail." },
  "CHESS.EXE": { id: "chess", text: "Loading CHESS.EXE... the machine never gets tired." },
  "DOOM.EXE": { id: "doom", text: "DOOM requires 4 MB of RAM. You have 640K.\nLoading anyway. Rip and tear." },
  "PINBALL.EXE": { id: "pinball", text: "Loading 3D Pinball... Space Cadet, report to the launch tube." },
};

/** Runs an executable file that isn't a built-in command. */
export async function runProgram(ctx: DosContext, path: string, file: string): Promise<void> {
  const name = file.toUpperCase();
  if (name === "CLIPPO.COM") return void (await clippo(ctx, ""));
  if (name === "WIN.COM") return void ctx.io.write("You're already running MateffyOS. Look up.\n");
  if (name === "COMMAND.COM") return void ctx.io.write(BANNER);
  const game = GAMES[name];
  if (game && path.toUpperCase().includes("/GAMES/")) {
    ctx.io.write(game.text + "\n");
    await ctx.io.sleep(500);
    ctx.hooks.launchApp(game.id);
    return;
  }
  ctx.io.write("This program cannot be run in DOS mode.\n");
}

export const cls: Command = (ctx) => ctx.io.write(CLEAR);

export const HELP: [string, string][] = [
  ["ATTRIB", "Displays or changes file attributes."],
  ["CD", "Displays the name of or changes the current directory."],
  ["CLS", "Clears the screen."],
  ["COPY", "Copies one or more files to another location."],
  ["DATE", "Displays or sets the date."],
  ["DEL", "Deletes one or more files."],
  ["DELTREE", "Deletes a directory and everything in it."],
  ["DIR", "Displays a list of files and subdirectories."],
  ["ECHO", "Displays messages, or turns command echoing on or off."],
  ["EDIT", "Starts the MS-DOS Editor. Sort of."],
  ["EXIT", "Quits the MS-DOS Prompt."],
  ["FORMAT", "Formats a disk. Please don't."],
  ["MD", "Creates a directory."],
  ["MEM", "Displays the amount of used and free memory."],
  ["MOVE", "Moves files and renames directories."],
  ["PATH", "Displays or sets a search path for executable files."],
  ["PROMPT", "Changes the command prompt ($P$G)."],
  ["RD", "Removes a directory."],
  ["REN", "Renames a file."],
  ["SET", "Displays, sets, or removes environment variables."],
  ["TIME", "Displays or sets the system time."],
  ["TREE", "Graphically displays the folder structure."],
  ["TYPE", "Displays the contents of a text file."],
  ["VER", "Displays the MateffyOS version."],
  ["VOL", "Displays the disk volume label and serial number."],
  ["WSL", "Starts the Windows Subsystem for Linux."],
];

function wrapWords(text: string, width: number): string[] {
  const lines = [""];
  for (const word of text.split(" ")) {
    const cur = lines[lines.length - 1];
    if (cur && cur.length + 1 + word.length > width) lines.push(word);
    else lines[lines.length - 1] = cur ? `${cur} ${word}` : word;
  }
  return lines;
}

export const help: Command = (ctx, raw) => {
  const which = raw.trim().toUpperCase();
  const rows = which ? HELP.filter(([c]) => c === which) : HELP;
  if (which && !rows.length) throw new DosError(`Help not available for ${which}`);
  if (!which) ctx.io.write("For more information on a command, type HELP command-name\n");
  const width = Math.max(20, ctx.io.cols() - 10);
  ctx.io.write(rows.map(([c, d]) => `${c.padEnd(9)}${wrapWords(d, width).join("\n" + " ".repeat(9))}\n`).join(""));
};
