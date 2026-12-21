// flight.js — aircraft physics, ring scoring, fuel/hull, wind and the landing.
import { buildCourse, clamp, lerp, COURSE } from './world.js';

export function newFlight(seed) {
  return {
    mode: 'title', // title | play | win | loss
    paused: false,
    time: 0,
    dist: 0,
    x: 0,
    alt: 0.52,
    speed: 128, // knots
    throttle: 0.62,
    bank: 0,
    pitchVis: 0,
    heading: 42,
    fuel: 100,
    hull: 100,
    score: 0,
    combo: 0,
    bestCombo: 0,
    ringsHit: 0,
    ringsPerfect: 0,
    ringsMissed: 0,
    nextRing: 0,
    wind: 0,
    gustPhase: 0,
    stall: false,
    message: '',
    messageUntil: 0,
    messageKind: 'info',
    shake: 0,
    camera: 'chase', // chase | cockpit
    grade: '',
    endReason: '',
    particles: [],
    course: buildCourse(seed),
    events: [],
  };
}

export function altitudeFeet(state) { return Math.round(180 + state.alt * 4200); }
export function phaseOf(state) {
  return state.nextRing >= COURSE.ringCount ? 'landing' : 'rings';
}

function say(state, text, kind = 'info', seconds = 2.2) {
  state.message = text;
  state.messageKind = kind;
  state.messageUntil = state.time + seconds;
}

export function updateFlight(state, input, dt) {
  state.events.length = 0;
  if (state.mode !== 'play' || state.paused) return;
  state.time += dt;
  const course = state.course;

  // Wind builds as the sortie goes on; gusts push the plane sideways.
  state.gustPhase += dt * (0.5 + state.dist / 9000);
  const gustStrength = clamp(state.dist / 12000, 0, 0.85);
  state.wind = Math.sin(state.gustPhase * 1.7) * gustStrength + Math.sin(state.gustPhase * 4.3) * gustStrength * 0.35;

  // Bank and pitch answer the controls; heavier at low speed.
  const authority = clamp(state.speed / 130, 0.55, 1.25);
  state.bank = lerp(state.bank, input.axisX * 0.95, 1 - Math.pow(0.0018, dt));
  state.pitchVis = lerp(state.pitchVis, input.axisY, 1 - Math.pow(0.004, dt));
  state.x += (state.bank * 0.62 * authority + state.wind * 0.16) * dt;
  state.x = clamp(state.x, -1.25, 1.25);
  state.heading = 42 + state.bank * 38 + state.x * 6;

  // Throttle sets target speed; climbing bleeds speed, diving gains it.
  const boost = input.boost && state.fuel > 1 ? 26 : 0;
  const targetSpeed = 62 + state.throttle * 128 + boost - state.pitchVis * 16;
  state.speed = lerp(state.speed, targetSpeed, 1 - Math.pow(0.25, dt));
  state.stall = state.speed < 84;
  let climb = input.axisY * 0.42 * authority;
  if (state.stall) climb -= 0.34;
  state.alt = clamp(state.alt + climb * dt, 0.02, 1);

  const prevDist = state.dist;
  state.dist += state.speed * dt * 2.05;
  state.fuel -= dt * (0.85 + state.throttle * 1.55 + (input.boost ? 1.1 : 0));
  state.shake = Math.max(0, state.shake - dt * 2.4);

  // Exhaust / snow spray particles.
  if (Math.random() < 0.75) {
    state.particles.push({
      x: state.x + (Math.random() - 0.5) * 0.08, alt: state.alt - 0.03,
      z: state.dist - 12, life: 0.7, kind: 'puff',
    });
  }
  for (const p of state.particles) p.life -= dt;
  state.particles = state.particles.filter((p) => p.life > 0);

  // Rings: judged the moment the plane crosses the ring plane.
  for (const ring of course.rings) {
    ring.flash = Math.max(0, ring.flash - dt);
    if (ring.state === 'waiting' && prevDist < ring.z && state.dist >= ring.z) {
      const dx = (state.x - ring.x) / ring.radius;
      const da = (state.alt - ring.alt) / (ring.radius * 0.86);
      const err = Math.sqrt(dx * dx + da * da);
      if (err <= 1) {
        const perfect = err <= 0.42;
        ring.state = perfect ? 'perfect' : 'hit';
        ring.flash = 0.8;
        state.combo += 1;
        state.bestCombo = Math.max(state.bestCombo, state.combo);
        state.ringsHit += 1;
        if (perfect) state.ringsPerfect += 1;
        const points = (perfect ? 300 : 180) + state.combo * 25;
        state.score += points;
        state.fuel = Math.min(100, state.fuel + 4);
        say(state, perfect ? `PERFECT +${points}` : `RING +${points}`, perfect ? 'perfect' : 'good');
        state.events.push({ type: 'ring', perfect, combo: state.combo });
        burst(state, ring.x, ring.alt, ring.z, perfect ? 'gold' : 'cyan');
      } else {
        ring.state = 'missed';
        state.combo = 0;
        state.ringsMissed += 1;
        say(state, 'RING MISSED', 'bad');
        state.events.push({ type: 'miss' });
      }
      state.nextRing = Math.max(state.nextRing, ring.index + 1);
    }
  }

  // Ice spires scrape the hull if you cross one low and close.
  for (const spire of course.spires) {
    if (!spire.hit && prevDist < spire.z && state.dist >= spire.z) {
      if (Math.abs(state.x - spire.x) < 0.17 && state.alt < spire.height) {
        spire.hit = true;
        state.hull -= 24;
        state.combo = 0;
        state.shake = 1;
        say(state, 'ICE SPIRE! HULL -24', 'bad', 2.6);
        state.events.push({ type: 'scrape' });
        burst(state, state.x, state.alt, state.dist, 'ice');
      }
    }
  }

  if (state.fuel <= 0) return endFlight(state, false, 'Out of fuel over the snowfields.');
  if (state.hull <= 0) return endFlight(state, false, 'The mail plane broke up on the ice.');

  // Landing: cross the threshold slow, level and centred on the lit strip.
  if (prevDist < course.runwayZ && state.dist >= course.runwayZ) {
    const centred = Math.abs(state.x) < 0.3;
    const low = state.alt < 0.24;
    const slow = state.speed >= 72 && state.speed <= 128;
    if (centred && low && slow) {
      const smoothness = Math.round((1 - Math.abs(state.speed - 98) / 60) * 400) + Math.round(state.hull * 2) + Math.round(state.fuel * 2);
      state.score += Math.max(150, smoothness);
      return endFlight(state, true, 'Mail delivered. The village lights come on below.');
    }
    const why = !centred ? 'You touched down off the strip, in deep snow.'
      : !low ? 'Too high over the threshold — you overshot into the pines.'
      : state.speed > 128 ? 'Too fast: the skis dug in and the nose went over.'
      : 'Too slow: the wing dropped short of the strip.';
    return endFlight(state, false, why);
  }
}

function burst(state, x, alt, z, kind) {
  for (let i = 0; i < 26; i++) {
    state.particles.push({
      x: x + (Math.random() - 0.5) * 0.5,
      alt: alt + (Math.random() - 0.5) * 0.4,
      z: z + (Math.random() - 0.5) * 30,
      life: 0.5 + Math.random() * 0.6,
      kind,
    });
  }
}

function endFlight(state, won, reason) {
  state.mode = won ? 'win' : 'loss';
  state.endReason = reason;
  state.events.push({ type: 'land', good: won });
  if (won) {
    const s = state.score;
    state.grade = s >= 3400 ? 'S — AURORA ACE' : s >= 2700 ? 'A — NIGHT MAIL PILOT'
      : s >= 2000 ? 'B — STEADY HAND' : s >= 1300 ? 'C — DELIVERED' : 'D — LUCKY';
  } else {
    state.grade = state.ringsHit >= 7 ? 'B — BRAVE, BUT DOWN' : state.ringsHit >= 4 ? 'C — HALF THE MAIL' : 'D — SNOWED IN';
  }
}
