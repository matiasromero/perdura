// Worker B's signature on a diploma: the `d` of a line, to draw in a box of 200
// by 64. It comes from the name of whoever completed the path. The same name,
// with other capitals or its accents written another way, gives the same line
// in any browser. A drawing, not anybody's writing: a tall W, some humps, the
// loop of a B and a tail.
export function signature(name: string) {
  const random = numbers(name.normalize("NFC").toLowerCase());
  const between = (from: number, to: number) => from + (to - from) * random();
  const slant = between(0.08, 0.42);
  const tall = between(0.8, 1.2);
  const points: [number, number][] = [];
  // From the line it is written on: the higher, the more to the right.
  const to = (x: number, y: number) => points.push([x - y * slant, 40 + y]);

  // The W.
  to(4, between(-22, -12) * tall);
  to(between(9, 12), between(2, 7));
  to(between(15, 19), between(-20, -9) * tall);
  to(between(22, 26), between(2, 7));
  to(between(29, 35), between(-32, -22) * tall);
  let x = between(36, 42);
  to(x, between(-4, 2));

  // Two to six humps.
  const humps = 2 + Math.floor(random() * 5);
  const wide = (between(92, 116) - x) / humps;
  const height = between(5, 13);
  for (let hump = 0; hump < humps; hump++) {
    to(x + wide * between(0.35, 0.65), -height * between(0.7, 1.2));
    x += wide;
    to(x, between(-2, 3));
  }

  // The B.
  to(x + between(5, 8), between(-33, -25) * tall);
  to(x + between(0, 3), between(-19, -12));
  to(x + between(12, 18), between(-16, -9));
  to(x + between(4, 8), between(0, 4));
  to(x + between(20, 28), between(-6, 1));

  // One of three tails: back under it all, up, or through the letters.
  const tail = Math.floor(random() * 3);
  const end = Math.min(182, x + between(38, 60));
  if (tail === 0) {
    to(end, between(-12, -4));
    to(end - between(6, 14), between(8, 12));
    to(between(14, 60), between(12, 18));
  } else if (tail === 1) {
    to(end - between(8, 16), between(6, 11));
    to(end, between(-2, 4));
    to(end + between(4, 10), between(-20, -10));
  } else {
    to(end, between(-10, -3));
    to(end - between(20, 40), between(-24, -16));
    to(between(30, 70), between(-9, -3));
    to(between(16, 28), between(10, 16));
    to(end - between(10, 40), between(10, 16));
  }
  return curve(points);
}

// Numbers from 0 to 1 that look random and are always the same for a text:
// FNV-1a makes a number of it, and mulberry32 the rest from that one.
function numbers(text: string) {
  let seed = 2166136261;
  for (const letter of text) seed = Math.imul(seed ^ letter.codePointAt(0)!, 16777619);
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let mixed = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 2 ** 32;
  };
}

// A smooth line through the points: each piece leaves and arrives in the
// direction of the points around it (Catmull-Rom, as Béziers).
function curve(points: [number, number][]) {
  const write = (...values: number[]) => values.map((value) => value.toFixed(1)).join(" ");
  return points.slice(1).reduce(
    (line, [x, y], index) => {
      const [fromX, fromY] = points[index];
      const [beforeX, beforeY] = points[index - 1] ?? points[index];
      const [afterX, afterY] = points[index + 2] ?? points[index + 1];
      const pull = 0.19;
      return `${line}C${write(
        fromX + (x - beforeX) * pull,
        fromY + (y - beforeY) * pull,
        x - (afterX - fromX) * pull,
        y - (afterY - fromY) * pull,
        x,
        y,
      )}`;
    },
    `M${write(...points[0])}`,
  );
}
