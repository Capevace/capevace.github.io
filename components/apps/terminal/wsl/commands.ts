// Extra Linux commands for the WSL shell (pipe-friendly just-bash commands).
import { defineCommand, type CustomCommand } from "just-bash/browser";

/** Pipeline stdin is a latin1 byte string at runtime (the decoder isn't exported in the browser build). */
const decodeStdin = (stdin: unknown) => {
  const bytes = String(stdin ?? "");
  return new TextDecoder().decode(Uint8Array.from(bytes, (c) => c.charCodeAt(0)));
};

const ok = (stdout: string) => ({ stdout, stderr: "", exitCode: 0 });
const fail = (stderr: string, exitCode = 1) => ({ stdout: "", stderr, exitCode });

const FORTUNES = [
  "There's no place like 127.0.0.1.",
  "It works on my machine. Ship the machine.",
  "Lübeck tip: marzipan counts as breakfast.",
  "A clean build is just a dirty build that hasn't met you yet.",
  "Never deploy on a Friday. It's Friday somewhere.",
  "The S in IoT stands for security.",
  "Weeks of coding can save you hours of planning.",
  "640K ought to be enough for anybody. (Nobody said this. Everybody quotes it.)",
  "Real programmers count from 0. The rest of us start at C:\\.",
  "Clippo has noticed you are reading a fortune. Would you like help?",
  "If at first you don't succeed, call it version 1.0.",
  "There are 10 kinds of people: those who understand binary and those who don't.",
  "The best code is no code. The second best is code someone else maintains.",
  "Software research is just debugging with a literature review.",
  "Insert disk 2 of 47 and press any key to continue.",
];

function wrap(text: string, width: number): string[] {
  const lines: string[] = [];
  for (const para of text.split("\n")) {
    let line = "";
    for (const word of para.split(/\s+/).filter(Boolean)) {
      if (line && (line + " " + word).length > width) {
        lines.push(line);
        line = word;
      } else line = line ? line + " " + word : word;
    }
    lines.push(line);
  }
  return lines;
}

export function cowsay(text: string, eyes = "oo"): string {
  const lines = wrap(text || "Moo.", 36);
  const w = Math.max(...lines.map((l) => l.length));
  const bubble =
    lines.length === 1
      ? [`< ${lines[0]} >`]
      : lines.map((l, i) => {
          const [a, b] = i === 0 ? ["/", "\\"] : i === lines.length - 1 ? ["\\", "/"] : ["|", "|"];
          return `${a} ${l.padEnd(w)} ${b}`;
        });
  return [
    " " + "_".repeat(w + 2),
    ...bubble,
    " " + "-".repeat(w + 2),
    "        \\   ^__^",
    `         \\  (${eyes})\\_______`,
    "            (__)\\       )\\/\\",
    "                ||----w |",
    "                ||     ||",
    "",
  ].join("\n");
}

const LOGO = [
  "\x1b[95m __  __ \x1b[0m",
  "\x1b[95m|  \\/  |\x1b[0m",
  "\x1b[95m| \\  / |\x1b[0m",
  "\x1b[96m| |\\/| |\x1b[0m",
  "\x1b[96m| |  | |\x1b[0m",
  "\x1b[96m|_|  |_|\x1b[0m",
  "\x1b[93m~~~~~~~~\x1b[0m",
];

function neofetch(): string {
  const k = (s: string) => `\x1b[95m${s}\x1b[0m`;
  const info = [
    `\x1b[96mlukas\x1b[0m@\x1b[96mmateffyos\x1b[0m`,
    "---------------",
    `${k("OS")}: MateffyOS 98 SE x86`,
    `${k("Host")}: a browser tab near Lübeck`,
    `${k("Kernel")}: just-bash 3.6.2 (simulated)`,
    `${k("Uptime")}: since 1998, give or take`,
    `${k("Shell")}: bash (it's JavaScript all the way down)`,
    `${k("Terminal")}: wterm`,
    `${k("CPU")}: Pentium II @ 1337 MHz (turbo button: on)`,
    `${k("Memory")}: 640K / 640K`,
    `${k("Assistant")}: Clippo (always watching)`,
  ];
  const rows = Math.max(LOGO.length, info.length);
  const out: string[] = [];
  for (let i = 0; i < rows; i++) out.push(`${LOGO[i] ?? " ".repeat(8)}  ${info[i] ?? ""}`);
  return out.join("\n") + "\n";
}

const EDITORS: Record<string, string> = {
  vim: "vim: you would never find your way out. Try 'cat' instead.\n",
  vi: "vi: see 'vim'. Same exit problem, fewer colours.\n",
  nano: "nano: out of nanos. Try 'cat'.\n",
  emacs: "emacs: a fine operating system, but this one is already taken.\n",
};

export function extraCommands(history: () => string[]): CustomCommand[] {
  const cmds: CustomCommand[] = [
    defineCommand("cowsay", async (args, ctx) => {
      const eyes = args[0] === "-d" ? "xx" : "oo";
      const words = args.filter((a) => a !== "-d").join(" ");
      return ok(cowsay(words || decodeStdin(ctx.stdin).trim(), eyes));
    }),
    defineCommand("fortune", async () => ok(FORTUNES[Math.floor(Math.random() * FORTUNES.length)] + "\n")),
    defineCommand("neofetch", async () => ok(neofetch())),
    defineCommand("whoami", async () => ok("lukas\n")),
    defineCommand("hostname", async () => ok("mateffyos\n")),
    defineCommand("uname", async (args) =>
      ok(args.includes("-a") ? "MateffyOS mateffyos 4.10.1998-synthwave #1 SMP i686 GNU/Linux\n" : "MateffyOS\n"),
    ),
    defineCommand("git", async () => fail("fatal: not a git repository. The website lives in another castle.\n", 128)),
    defineCommand("history", async () =>
      ok(
        history()
          .map((l, i) => `${String(i + 1).padStart(5)}  ${l}`)
          .join("\n") + "\n",
      ),
    ),
    defineCommand("apt", async () => fail("E: Could not open lock file. Clippo is using it.\n", 100)),
    defineCommand("ping", async (args) =>
      args[0]?.toLowerCase() === "clippo"
        ? ok("PING clippo: 64 bytes, time=0.01ms. He's right behind you.\n")
        : fail(`ping: ${args[0] ?? ""}: Network is unreachable (this is a 1998 machine)\n`, 2),
    ),
  ];
  cmds.push(defineCommand("apt-get", async () => fail("E: Could not open lock file. Clippo is using it.\n", 100)));
  for (const [name, msg] of Object.entries(EDITORS)) cmds.push(defineCommand(name, async () => fail(msg)));
  return cmds;
}
