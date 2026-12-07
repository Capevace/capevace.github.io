import { fg, RESET, type TermIO } from "../io";

const GLYPHS = Array.from("ｦｱｳｴｵｶｷｹｺｻｼｽｾｿﾀﾂﾃﾅﾆﾇﾈﾊﾋﾎﾏﾐﾑﾒﾓﾔﾕﾗﾘﾜ0123456789Z:.=*+-<>");
const glyph = () => GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
const at = (row: number, col: number) => `\x1b[${row + 1};${col + 1}H`;

/** "Wake up, Lukas..." and then digital rain until a key is pressed. */
export async function matrix(io: TermIO): Promise<void> {
  let stop = false;
  const signal = io.signal();
  signal.addEventListener("abort", () => (stop = true), { once: true });
  io.write("\x1b[?1049h\x1b[?25l\x1b[2J\x1b[H" + fg.brightGreen);

  for (const line of ["Wake up, Lukas...", "The Matrix has you...", "Follow the white rabbit.", ""]) {
    for (const ch of line) {
      if (stop) break;
      io.write(ch);
      await io.sleep(35);
    }
    io.write("\r\n");
    await io.sleep(stop ? 0 : 450);
  }

  void io.readKey().then(() => (stop = true));
  io.write("\x1b[2J");
  const cols = io.cols();
  const rows = io.rows();
  const trail = Math.max(6, Math.floor(rows * 0.6));
  const drops = Array.from({ length: cols }, () => -Math.floor(Math.random() * rows * 1.5));
  while (!stop) {
    let s = "";
    for (let x = 0; x < cols; x += 2) {
      const y = drops[x];
      if (y >= 0 && y < rows) s += at(y, x) + fg.white + glyph();
      if (y - 1 >= 0 && y - 1 < rows) s += at(y - 1, x) + fg.green + glyph();
      const tail = y - trail;
      if (tail >= 0 && tail < rows) s += at(tail, x) + " ";
      drops[x] = tail >= rows ? -Math.floor(Math.random() * rows) : y + 1;
    }
    io.write(s);
    await io.sleep(70);
  }
  io.write(RESET + "\x1b[2J\x1b[?25h\x1b[?1049l");
}
