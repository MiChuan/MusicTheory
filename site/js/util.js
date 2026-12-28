export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (t) => {
  t = clamp(t);
  return t * t * (3 - 2 * t);
};
export const seg = (t, a, b) => clamp((t - a) / (b - a));
export const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
export const easeIn = (t) => Math.pow(clamp(t), 3);

// visible window helper: 0 before a, 1 between, 0 after b, with fades
export const win = (t, a, b, fade = 0.25) => {
  if (t < a - fade || t > b + fade) return 0;
  return Math.min(clamp((t - (a - fade)) / fade), clamp(((b + fade) - t) / fade));
};
