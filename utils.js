// Clamp a number `v` between the values `a` and `b`
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// Linearly interpolate between `a` and `b` by `t` (0 <= t <= 1)
export const lerp = (a, b, t) => a + (b - a) * t;

// Convert seconds (`sec`) into a time string in HH:MM:SS format
export const hms = (sec) => {
  const t = Math.max(0, Math.floor(sec || 0)); // Ensure non-negative integer seconds
  const hh = Math.floor(t / 3600);             // Hours
  const mm = Math.floor((t % 3600) / 60);      // Minutes
  const ss = t % 60;                           // Seconds
  return [hh, mm, ss]
    .map(n => String(n).padStart(2, '0'))      // Pad with zeroes to 2 digits
    .join(':');                                // Join as HH:MM:SS
};

// Alias for `hms` — converts seconds to HH:MM:SS
export const sToHMS = (s) => hms(s);

// Shorthand for `document.querySelector`, optionally scoped to a root element
export const $ = (s, root = document) => root.querySelector(s);

// Shorthand for `document.querySelectorAll` returning an array, optionally scoped
export const $$ = (s, root = document) => [...root.querySelectorAll(s)];
