// world.js — the night-mail course: aurora rings, ice spires, villages, runway.
export const COURSE = {
  ringCount: 10,
  firstRingZ: 750,
  ringGap: 880,
  runwayZ: 10250,
  finishZ: 10650,
};

function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function buildCourse(seed = 20261221) {
  const rand = mulberry(seed);
  const rings = [];
  let x = 0;
  let alt = 0.52;
  for (let i = 0; i < COURSE.ringCount; i++) {
    x = clamp(x + (rand() * 2 - 1) * 0.62, -0.72, 0.72);
    alt = clamp(alt + (rand() * 2 - 1) * 0.34, 0.24, 0.82);
    rings.push({
      index: i,
      z: COURSE.firstRingZ + i * COURSE.ringGap,
      x,
      alt,
      radius: 0.36 - i * 0.008,
      state: 'waiting', // waiting | hit | perfect | missed
      flash: 0,
    });
  }
  const spires = [];
  for (let i = 0; i < 16; i++) {
    spires.push({
      z: 1150 + i * 560 + rand() * 260,
      x: (rand() * 2 - 1) * 1.05,
      height: 0.3 + rand() * 0.34,
      hit: false,
    });
  }
  const villages = [];
  for (let i = 0; i < 9; i++) {
    villages.push({ z: 600 + i * 1150 + rand() * 400, x: (i % 2 ? 1 : -1) * (0.9 + rand() * 0.7), seed: rand() * 100 });
  }
  const trees = [];
  for (let i = 0; i < 220; i++) {
    trees.push({ z: rand() * 11200, x: (rand() * 2 - 1) * 2.4, s: 0.6 + rand() * 0.9 });
  }
  trees.sort((a, b) => b.z - a.z);
  const stars = [];
  for (let i = 0; i < 170; i++) stars.push({ x: rand(), y: rand() * 0.5, r: 0.6 + rand() * 1.7, tw: rand() * 6.28 });
  const peaksFar = [];
  for (let i = 0; i < 26; i++) peaksFar.push({ x: i / 25, h: 0.35 + rand() * 0.75, w: 0.08 + rand() * 0.08 });
  const peaksNear = [];
  for (let i = 0; i < 20; i++) peaksNear.push({ x: i / 19, h: 0.3 + rand() * 0.8, w: 0.1 + rand() * 0.09 });
  return { rings, spires, villages, trees, stars, peaksFar, peaksNear, runwayZ: COURSE.runwayZ };
}

export function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
export function lerp(a, b, t) { return a + (b - a) * t; }

// Perspective projection shared by render and guidance.
// dz = distance ahead; returns screen point + scale (1 = right at the plane).
export function project(state, view, wx, walt, dz) {
  const scale = 540 / (Math.max(dz, -60) + 540);
  const horizon = view.h * 0.44 + state.pitchVis * view.h * 0.05;
  // Ground-plane points drop toward the bottom of the frame as they near,
  // on top of the altitude offset, so the runway reads as a real strip.
  const groundDrop = walt === 0 ? view.h * 0.31 * Math.pow(scale, 1.5) * (0.4 + state.alt) : 0;
  return {
    x: view.w / 2 + (wx - state.x * 0.88) * view.w * 0.52 * scale,
    y: horizon + (state.alt - walt) * view.h * 0.62 * scale + groundDrop,
    scale,
    horizon,
  };
}
