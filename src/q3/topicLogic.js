export const initial = {
  light: 75.78,
  temp: 0,
  angle: 0,
  sun: 100,
  branch: false,
  atoms: true,
  sample: 0,
  guess: -1,
  day: 0,
  test: false,
};
export const mass = (x) => (34.96885 * x + 36.9659 * (100 - x)) / 100;
export const current = (s) =>
  ((80 * s.sun) / 100) * Math.cos((Math.PI * s.angle) / 180);
export const dissolved = [31.6, 45.8, 63.9, 85.5];
export const peaks = [
  [
    [3320, 210, 58],
    [2960, 52, 23],
    [1050, 52, 51],
  ],
  [
    [2920, 51, 22],
    [1715, 32, 78],
    [1220, 52, 33],
  ],
  [
    [2960, 48, 50],
    [2860, 32, 33],
    [1460, 32, 24],
    [1380, 22, 20],
  ],
];
export function act(s, id, n) {
  if (id === "isotopes")
    return {
      ...s,
      light:
        n === "ButtonA" ? Math.min(100, s.light + 1) : Math.max(0, s.light - 1),
    };
  if (id === "soluble") return { ...s, temp: (s.temp + 1) % 4 };
  if (id === "solar") return { ...s, angle: (s.angle + 15) % 90 };
  if (id === "isomer") return { ...s, branch: !s.branch };
  if (id === "spectra") return { ...s, sample: Number(n.slice(-1)), guess: -1 };
  if (id === "rusting") return { ...s, day: (s.day + 1) % 8 };
  return { ...s, test: !s.test };
}
