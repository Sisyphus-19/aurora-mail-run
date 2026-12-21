// shots.js — deterministic screenshot states (?shot=play|title|landing|win).
// Each preset is a real game state rendered by the same code as live play.
export function applyShot(state, name) {
  if (!name) return false;
  if (name === 'title') {
    state.mode = 'title';
    state.dist = 420;
    state.x = -0.12;
    state.alt = 0.55;
    state.bank = -0.18;
    return true;
  }
  if (name === 'play') {
    state.mode = 'play';
    state.dist = 1880;
    state.x = state.course.rings[2].x - 0.06;
    state.alt = state.course.rings[2].alt - 0.16;
    state.bank = 0.34;
    state.pitchVis = 0.12;
    state.speed = 146;
    state.throttle = 0.72;
    state.score = 1240;
    state.combo = 2;
    state.bestCombo = 2;
    state.ringsHit = 2;
    state.nextRing = 2;
    state.course.rings[0].state = 'perfect';
    state.course.rings[1].state = 'hit';
    state.fuel = 78;
    state.hull = 100;
    state.message = 'PERFECT +375';
    state.messageKind = 'perfect';
    state.time = 30;
    state.messageUntil = 9999;
    return true;
  }
  if (name === 'landing') {
    state.mode = 'play';
    state.dist = 9880;
    state.x = 0.08;
    state.alt = 0.15;
    state.bank = -0.1;
    state.pitchVis = -0.18;
    state.speed = 104;
    state.throttle = 0.34;
    state.score = 2860;
    state.ringsHit = 9;
    state.ringsPerfect = 4;
    state.nextRing = 10;
    state.course.rings.forEach((ring, i) => { ring.state = i === 6 ? 'missed' : 'hit'; });
    state.fuel = 34;
    state.hull = 76;
    return true;
  }
  if (name === 'win') {
    state.mode = 'win';
    state.dist = 10320;
    state.x = 0.02;
    state.alt = 0.08;
    state.speed = 96;
    state.score = 3420;
    state.ringsHit = 9;
    state.ringsPerfect = 5;
    state.bestCombo = 6;
    state.nextRing = 10;
    state.course.rings.forEach((ring, i) => { ring.state = i === 6 ? 'missed' : 'hit'; });
    state.fuel = 29;
    state.hull = 76;
    state.time = 74.2;
    state.grade = 'S — AURORA ACE';
    state.endReason = 'Mail delivered. The village lights come on below.';
    return true;
  }
  return false;
}
