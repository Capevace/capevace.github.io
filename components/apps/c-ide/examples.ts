// Example programs for the C IDE. Short, fun, and done in a blink (Life
// animates for a couple of seconds; Guess waits for you).

export type Example = { id: string; name: string; source: string };

export const EXAMPLES: Example[] = [
  {
    id: "hello",
    name: "Hello, World",
    source: `/*
 * hello.c - the classic.
 * Compile & Run with Ctrl+Enter (Cmd+Enter on a Mac).
 */
#include <stdio.h>

int main(void) {
    printf("Hello, World!\\n");
    printf("Greetings from C, compiled to WebAssembly\\n");
    printf("right here in your browser.\\n");

    for (int i = 3; i > 0; i--)
        printf("%d... ", i);
    printf("liftoff!\\n");
    return 0;
}
`,
  },
  {
    id: "fizzbuzz",
    name: "FizzBuzz",
    source: `/*
 * fizzbuzz.c - the interview question, 1 to 30.
 * Multiples of 3 say Fizz, of 5 say Buzz, of both say FizzBuzz.
 */
#include <stdio.h>

int main(void) {
    for (int i = 1; i <= 30; i++) {
        if (i % 15 == 0)      printf("FizzBuzz\\n");
        else if (i % 3 == 0)  printf("Fizz\\n");
        else if (i % 5 == 0)  printf("Buzz\\n");
        else                  printf("%d\\n", i);
    }
    return 0;
}
`,
  },
  {
    id: "primes",
    name: "Prime sieve",
    source: `/*
 * primes.c - the Sieve of Eratosthenes.
 * Cross out every multiple of every prime; what survives is prime.
 */
#include <stdio.h>
#include <stdbool.h>
#include <string.h>

#define LIMIT 500

int main(void) {
    static bool composite[LIMIT + 1];
    memset(composite, 0, sizeof composite);

    for (int i = 2; i * i <= LIMIT; i++)
        if (!composite[i])
            for (int j = i * i; j <= LIMIT; j += i)
                composite[j] = true;

    int count = 0;
    for (int i = 2; i <= LIMIT; i++) {
        if (composite[i]) continue;
        printf("%4d", i);
        if (++count % 10 == 0) printf("\\n");
    }
    printf("\\n\\n%d primes up to %d\\n", count, LIMIT);
    return 0;
}
`,
  },
  {
    id: "mandelbrot",
    name: "Mandelbrot (ASCII)",
    source: `/*
 * mandelbrot.c - the Mandelbrot set in ASCII art.
 * Each character is a point c on the complex plane; we iterate
 * z = z*z + c: points that never escape are in the set (blank),
 * the rest are shaded by how quickly they fly off.
 */
#include <stdio.h>

#define W 56
#define H 22
#define MAX_ITER 200

int main(void) {
    const char *shades = ".,-~:;=!*#$@";
    for (int y = 0; y < H; y++) {
        for (int x = 0; x < W; x++) {
            double cr = -2.2 + 3.0 * x / W;
            double ci = -1.2 + 2.4 * y / H;
            double zr = 0, zi = 0;
            int n = 0;
            while (n < MAX_ITER && zr * zr + zi * zi < 4.0) {
                double t = zr * zr - zi * zi + cr;
                zi = 2 * zr * zi + ci;
                zr = t;
                n++;
            }
            int shade = n / 2 > 11 ? 11 : n / 2;
            putchar(n == MAX_ITER ? ' ' : shades[shade]);
        }
        putchar('\\n');
    }
    return 0;
}
`,
  },
  {
    id: "life",
    name: "Game of Life",
    source: `/*
 * life.c - Conway's Game of Life, animated.
 * A cell is born with 3 neighbours and survives with 2 or 3;
 * the board wraps around at the edges.
 * "\\033[2J\\033[H" clears the console between generations.
 */
#include <stdio.h>
#include <string.h>
#include <time.h>

#define W 40
#define H 16
#define GENERATIONS 60
#define DELAY_MS 50

static char grid[H][W], next[H][W];

static void sleep_ms(long ms) {          /* busy-wait on the clock */
    struct timespec a, b;
    clock_gettime(CLOCK_REALTIME, &a);
    do clock_gettime(CLOCK_REALTIME, &b);
    while ((b.tv_sec - a.tv_sec) * 1000 + (b.tv_nsec - a.tv_nsec) / 1000000 < ms);
}

static int neighbours(int y, int x) {
    int n = 0;
    for (int dy = -1; dy <= 1; dy++)
        for (int dx = -1; dx <= 1; dx++)
            if (dy || dx)
                n += grid[(y + dy + H) % H][(x + dx + W) % W];
    return n;
}

int main(void) {
    /* the "acorn": 7 cells that take 5206 generations to settle down
       (on an endless board; ours wraps around, so it gets crowded) */
    const char *seed[] = { ".#.....", "...#...", "##..###" };
    for (int y = 0; y < 3; y++)
        for (int x = 0; x < 7; x++)
            grid[6 + y][16 + x] = seed[y][x] == '#';

    for (int gen = 1; gen <= GENERATIONS; gen++) {
        printf("\\033[2J\\033[HGeneration %d\\n", gen);
        for (int y = 0; y < H; y++) {
            for (int x = 0; x < W; x++)
                putchar(grid[y][x] ? '#' : '.');
            putchar('\\n');
        }
        for (int y = 0; y < H; y++)
            for (int x = 0; x < W; x++) {
                int n = neighbours(y, x);
                next[y][x] = n == 3 || (grid[y][x] && n == 2);
            }
        memcpy(grid, next, sizeof grid);
        sleep_ms(DELAY_MS);
    }
    return 0;
}
`,
  },
  {
    id: "list",
    name: "Linked list",
    source: `/*
 * list.c - structs, pointers and malloc: a singly linked list.
 * Build it, reverse it in place, then free every node.
 */
#include <stdio.h>
#include <stdlib.h>

struct node {
    int value;
    struct node *next;
};

static struct node *push(struct node *head, int value) {
    struct node *n = malloc(sizeof *n);
    n->value = value;
    n->next = head;
    return n;
}

static struct node *reverse(struct node *head) {
    struct node *prev = NULL;
    while (head) {
        struct node *next = head->next;
        head->next = prev;
        prev = head;
        head = next;
    }
    return prev;
}

static void print(const char *label, const struct node *n) {
    printf("%-9s", label);
    for (; n; n = n->next)
        printf("[%d]%s", n->value, n->next ? " -> " : "\\n");
}

int main(void) {
    struct node *list = NULL;
    for (int i = 1; i <= 6; i++)
        list = push(list, i * i);

    print("built:", list);
    list = reverse(list);
    print("reversed:", list);

    int freed = 0;
    while (list) {
        struct node *next = list->next;
        free(list);
        list = next;
        freed++;
    }
    printf("freed %d nodes of %d bytes each\\n", freed, (int)sizeof(struct node));
    return 0;
}
`,
  },
  {
    id: "hanoi",
    name: "Towers of Hanoi",
    source: `/*
 * hanoi.c - recursion: move a tower of disks from peg A to peg C,
 * one disk at a time, never a larger disk on a smaller one.
 * Moving n disks = move n-1 out of the way, move 1, move n-1 back on top.
 */
#include <stdio.h>

static int moves = 0;

static void hanoi(int n, char from, char to, char via) {
    if (n == 0) return;
    hanoi(n - 1, from, via, to);
    printf("%3d: disk %d  %c -> %c\\n", ++moves, n, from, to);
    hanoi(n - 1, via, to, from);
}

int main(void) {
    int disks = 4;
    hanoi(disks, 'A', 'C', 'B');
    printf("\\n%d disks took %d moves (2^%d - 1)\\n", disks, moves, disks);
    return 0;
}
`,
  },
  {
    id: "guess",
    name: "Guess the number (stdin)",
    source: `/*
 * guess.c - reads from stdin: type into the console below.
 * Ctrl+D sends end of input.
 */
#include <stdio.h>
#include <stdlib.h>
#include <time.h>

int main(void) {
    srand((unsigned)time(NULL));
    int secret = rand() % 100 + 1, guess, tries = 0;

    printf("I'm thinking of a number from 1 to 100.\\n");
    for (;;) {
        printf("Your guess? ");
        if (scanf("%d", &guess) != 1) {
            printf("\\nGiving up? It was %d.\\n", secret);
            return 1;
        }
        tries++;
        if (guess < secret)      printf("Higher!\\n");
        else if (guess > secret) printf("Lower!\\n");
        else break;
    }
    printf("Got it in %d %s!\\n", tries, tries == 1 ? "try" : "tries");
    return 0;
}
`,
  },
];

export const exampleById = (id: string) => EXAMPLES.find((e) => e.id === id) ?? null;
