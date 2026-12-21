// hud.js — lit instruments: altitude/speed tapes, compass, fuel, hull, screens.
import { altitudeFeet, phaseOf } from './flight.js';
import { project, clamp, COURSE } from './world.js';

const FONT = 'system-ui, "Segoe UI", sans-serif';

export function drawHud(ctx, view, state, now) {
  if (state.mode === 'title') return drawTitle(ctx, view, state, now);
  drawCompass(ctx, view, state);
  drawTape(ctx, view, state, 'left');
  drawTape(ctx, view, state, 'right');
  drawScoreBar(ctx, view, state);
  drawGauges(ctx, view, state);
  drawObjective(ctx, view, state, now);
  drawGuide(ctx, view, state, now);
  if (state.message && state.time < state.messageUntil) drawMessage(ctx, view, state);
  if (state.stall && state.mode === 'play') drawWarning(ctx, view, 'STALL — PUSH THE NOSE DOWN / ADD POWER', now);
  else if (state.fuel < 22 && state.mode === 'play') drawWarning(ctx, view, 'LOW FUEL — RINGS TOP YOU UP', now);
  else if (Math.abs(state.wind) > 0.55 && state.mode === 'play') {
    drawWarning(ctx, view, state.wind > 0 ? 'GUST FROM THE LEFT >>>' : '<<< GUST FROM THE RIGHT', now, '#9fe8ff');
  }
  if (state.paused) drawCentrePanel(ctx, view, 'PAUSED', ['P — resume', 'R — restart sortie']);
  if (state.mode === 'win' || state.mode === 'loss') drawDebrief(ctx, view, state);
}

function panel(ctx, x, y, w, h, radius = 14) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fillStyle = 'rgba(8,12,38,0.72)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(140,200,255,0.55)';
  ctx.lineWidth = 2;
  ctx.stroke();
}

function drawCompass(ctx, view, state) {
  const { w } = view;
  const cw = Math.min(w * 0.46, 520);
  const x = (w - cw) / 2;
  panel(ctx, x, 14, cw, 52, 12);
  const heading = ((state.heading % 360) + 360) % 360;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, 14, cw, 52, 12);
  ctx.clip();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let deg = -60; deg <= 60; deg += 15) {
    const value = Math.round(((heading + deg) % 360 + 360) % 360);
    const px = w / 2 + (deg / 60) * (cw / 2);
    const label = value === 0 ? 'N' : value === 90 ? 'E' : value === 180 ? 'S' : value === 270 ? 'W' : String(value);
    ctx.fillStyle = value % 90 === 0 ? '#ffd23e' : '#cfe4ff';
    ctx.font = `800 ${value % 90 === 0 ? 24 : 15}px ${FONT}`;
    ctx.fillText(label, px, 34);
    ctx.fillRect(px - 1, 52, 2, 8);
  }
  ctx.restore();
  ctx.fillStyle = '#ffd23e';
  ctx.beginPath();
  ctx.moveTo(w / 2 - 9, 14); ctx.lineTo(w / 2 + 9, 14); ctx.lineTo(w / 2, 28);
  ctx.closePath(); ctx.fill();
  ctx.font = `900 20px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`${String(Math.round(heading)).padStart(3, '0')}°`, w / 2, 84);
}

function drawTape(ctx, view, state, side) {
  const { w, h } = view;
  const isAlt = side === 'left';
  const tw = 104;
  const th = Math.min(h * 0.52, 430);
  const x = isAlt ? 16 : w - tw - 16;
  const y = h * 0.24;
  panel(ctx, x, y, tw, th, 14);
  const value = isAlt ? altitudeFeet(state) : Math.round(state.speed);
  const step = isAlt ? 500 : 20;
  const perUnit = isAlt ? th / 2600 : th / 130;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, tw, th, 14);
  ctx.clip();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const first = Math.floor((value - th / perUnit / 2) / step) * step;
  for (let v = first; v < value + th / perUnit / 2 + step; v += step) {
    if (v < 0) continue;
    const py = y + th / 2 - (v - value) * perUnit;
    ctx.strokeStyle = 'rgba(180,220,255,0.7)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + 10, py); ctx.lineTo(x + 30, py);
    ctx.moveTo(x + tw - 30, py); ctx.lineTo(x + tw - 10, py);
    ctx.stroke();
    ctx.fillStyle = '#cfe4ff';
    ctx.font = `700 16px ${FONT}`;
    ctx.fillText(String(v), x + tw / 2, py);
  }
  // Danger bands: ground on the alt tape, stall/overspeed on the speed tape.
  if (!isAlt) {
    ctx.fillStyle = 'rgba(255,60,60,0.35)';
    const stallY = y + th / 2 - (84 - value) * perUnit;
    ctx.fillRect(x, stallY, tw, y + th - stallY);
    const fastY = y + th / 2 - (190 - value) * perUnit;
    ctx.fillRect(x, y, tw, fastY - y);
  }
  ctx.restore();
  // Current value box.
  const by = y + th / 2 - 26;
  ctx.beginPath();
  ctx.roundRect(x - 4, by, tw + 8, 52, 10);
  ctx.fillStyle = '#ffd23e';
  ctx.fill();
  ctx.strokeStyle = '#7a5200';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#1a1402';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `900 30px ${FONT}`;
  ctx.fillText(String(value), x + tw / 2, by + 22);
  ctx.font = `800 13px ${FONT}`;
  ctx.fillText(isAlt ? 'ALTITUDE FT' : 'SPEED KT', x + tw / 2, by + 42);
}

function drawScoreBar(ctx, view, state) {
  const { w } = view;
  const bw = Math.min(w * 0.4, 460);
  const x = (w - bw) / 2;
  const y = view.h - 74;
  panel(ctx, x, y, bw, 58, 14);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd23e';
  ctx.font = `900 34px ${FONT}`;
  ctx.fillText(`SCORE ${state.score}`, w / 2, y + 24);
  ctx.fillStyle = '#cfe4ff';
  ctx.font = `800 16px ${FONT}`;
  const combo = state.combo > 1 ? `   COMBO ×${state.combo}` : '';
  ctx.fillText(`RINGS ${state.ringsHit}/${COURSE.ringCount}${combo}`, w / 2, y + 47);
}

function drawGauges(ctx, view, state) {
  const { w, h } = view;
  const gw = Math.min(w * 0.2, 230);
  const items = [
    { label: 'FUEL', value: state.fuel, color: state.fuel < 22 ? '#ff5040' : '#ffb03a', x: 16 },
    { label: 'HULL', value: state.hull, color: state.hull < 35 ? '#ff5040' : '#4dff9d', x: w - gw - 16 },
  ];
  for (const item of items) {
    const y = h - 66;
    panel(ctx, item.x, y, gw, 50, 12);
    ctx.fillStyle = '#ffffff';
    ctx.font = `900 16px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(item.label, item.x + 14, y + 16);
    ctx.textAlign = 'right';
    ctx.fillText(`${Math.max(0, Math.round(item.value))}%`, item.x + gw - 14, y + 16);
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.beginPath(); ctx.roundRect(item.x + 12, y + 28, gw - 24, 12, 6); ctx.fill();
    ctx.fillStyle = item.color;
    ctx.beginPath();
    ctx.roundRect(item.x + 12, y + 28, (gw - 24) * clamp(item.value / 100, 0, 1), 12, 6);
    ctx.fill();
  }
  // Throttle lever readout, bottom centre-left of the score bar.
  ctx.fillStyle = '#cfe4ff';
  ctx.font = `800 15px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText(`THROTTLE ${Math.round(state.throttle * 100)}%  ·  W/S`, w / 2, h - 88);
}

function drawObjective(ctx, view, state, now) {
  const { w } = view;
  const landing = phaseOf(state) === 'landing';
  const text = landing
    ? 'LAND ON THE LIT RUNWAY — SLOW · LOW · CENTRED'
    : `FLY THROUGH RING ${Math.min(state.nextRing + 1, COURSE.ringCount)} OF ${COURSE.ringCount}`;
  ctx.font = `900 ${Math.min(30, w * 0.026)}px ${FONT}`;
  const tw = ctx.measureText(text).width + 44;
  const x = (w - tw) / 2;
  const pulse = 0.82 + Math.sin(now * 0.006) * 0.18;
  ctx.save();
  ctx.globalAlpha = pulse;
  panel(ctx, x, 104, tw, 46, 23);
  ctx.fillStyle = landing ? '#4dff9d' : '#ffd23e';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, w / 2, 128);
  ctx.restore();
}

function drawGuide(ctx, view, state, now) {
  if (state.mode !== 'play') return;
  const landing = phaseOf(state) === 'landing';
  const target = landing
    ? { x: 0, alt: 0.1, z: state.course.runwayZ }
    : state.course.rings[state.nextRing];
  if (!target) return;
  const dz = target.z - state.dist;
  const p = project(state, view, target.x, target.alt, Math.max(dz, 60));
  const gx = clamp(p.x, 70, view.w - 70);
  const gy = clamp(p.y, 180, view.h - 150);
  const bob = Math.sin(now * 0.008) * 5;
  ctx.save();
  ctx.strokeStyle = landing ? '#4dff9d' : '#ffd23e';
  ctx.lineWidth = 4;
  ctx.shadowColor = ctx.strokeStyle;
  ctx.shadowBlur = 14;
  ctx.beginPath();
  ctx.moveTo(gx, gy - 22 + bob);
  ctx.lineTo(gx + 22, gy + bob);
  ctx.lineTo(gx, gy + 22 + bob);
  ctx.lineTo(gx - 22, gy + bob);
  ctx.closePath();
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = `900 17px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText(`${Math.max(0, Math.round(dz / 10))}m`, gx, gy + 44 + bob);
  ctx.restore();
  // Centre crosshair.
  ctx.strokeStyle = 'rgba(255,255,255,0.65)';
  ctx.lineWidth = 2;
  const cx = view.w / 2, cy = view.h * 0.44;
  ctx.beginPath();
  ctx.moveTo(cx - 26, cy); ctx.lineTo(cx - 8, cy);
  ctx.moveTo(cx + 8, cy); ctx.lineTo(cx + 26, cy);
  ctx.moveTo(cx, cy - 26); ctx.lineTo(cx, cy - 8);
  ctx.moveTo(cx, cy + 8); ctx.lineTo(cx, cy + 26);
  ctx.stroke();
}

function drawMessage(ctx, view, state) {
  const colors = { perfect: '#ffe97a', good: '#4dff9d', bad: '#ff6a5e', info: '#ffffff' };
  ctx.save();
  ctx.font = `900 ${Math.min(54, view.w * 0.05)}px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0,0,0,0.8)';
  ctx.shadowBlur = 16;
  ctx.fillStyle = colors[state.messageKind] || '#fff';
  ctx.fillText(state.message, view.w / 2, view.h * 0.3);
  ctx.restore();
}

function drawWarning(ctx, view, text, now, color = '#ff5040') {
  if (Math.sin(now * 0.012) < -0.35) return;
  ctx.font = `900 ${Math.min(30, view.w * 0.027)}px ${FONT}`;
  const tw = ctx.measureText(text).width + 40;
  const x = (view.w - tw) / 2;
  panel(ctx, x, view.h * 0.2, tw, 46, 12);
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, view.w / 2, view.h * 0.2 + 24);
}

function drawCentrePanel(ctx, view, title, lines) {
  const pw = Math.min(view.w * 0.62, 560);
  const ph = 120 + lines.length * 38;
  const x = (view.w - pw) / 2;
  const y = (view.h - ph) / 2;
  panel(ctx, x, y, pw, ph, 20);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23e';
  ctx.font = `900 44px ${FONT}`;
  ctx.fillText(title, view.w / 2, y + 58);
  ctx.fillStyle = '#eaf2ff';
  ctx.font = `700 22px ${FONT}`;
  lines.forEach((line, i) => ctx.fillText(line, view.w / 2, y + 112 + i * 38));
}

function drawTitle(ctx, view, state, now) {
  const { w, h } = view;
  ctx.fillStyle = 'rgba(4,6,28,0.34)';
  ctx.fillRect(0, 0, w, h);
  ctx.textAlign = 'center';
  ctx.save();
  ctx.shadowColor = 'rgba(64,255,170,0.8)';
  ctx.shadowBlur = 30;
  ctx.fillStyle = '#ffffff';
  ctx.font = `900 ${Math.min(96, w * 0.085)}px ${FONT}`;
  ctx.fillText('AURORA MAIL RUN', w / 2, h * 0.17);
  ctx.restore();
  ctx.fillStyle = '#ffd23e';
  ctx.font = `900 ${Math.min(34, w * 0.032)}px ${FONT}`;
  ctx.fillText('10 RINGS OVER THE SNOW  ·  THEN LAND THE MAIL', w / 2, h * 0.17 + Math.min(58, w * 0.05));
  const pw = Math.min(w * 0.78, 760);
  const ph = 214;
  const x = (w - pw) / 2;
  const y = h - ph - 26;
  panel(ctx, x, y, pw, ph, 20);
  ctx.fillStyle = '#eaf2ff';
  ctx.font = `700 ${Math.min(22, w * 0.02)}px ${FONT}`;
  const lines = [
    '← → bank · ↑ ↓ climb / dive · W / S throttle · Space boost',
    'Mouse or touch steers · C cockpit · P pause · M mute',
    'Gold ring is next. Rings refill fuel. Dodge ice spires.',
    'Land slow (72–128 kt), low, centred on the lit runway.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, w / 2, y + 40 + i * 34));
  const blink = 0.65 + Math.sin(now * 0.007) * 0.35;
  ctx.save();
  ctx.globalAlpha = blink;
  ctx.fillStyle = '#4dff9d';
  ctx.font = `900 ${Math.min(32, w * 0.03)}px ${FONT}`;
  ctx.fillText('PRESS ENTER OR CLICK TO FLY', w / 2, y + ph - 22);
  ctx.restore();
  void state;
}

function drawDebrief(ctx, view, state) {
  const won = state.mode === 'win';
  ctx.fillStyle = 'rgba(4,6,28,0.45)';
  ctx.fillRect(0, 0, view.w, view.h);
  const pw = Math.min(view.w * 0.7, 680);
  const ph = Math.min(view.h * 0.72, 520);
  const x = (view.w - pw) / 2;
  const y = (view.h - ph) / 2;
  panel(ctx, x, y, pw, ph, 24);
  ctx.textAlign = 'center';
  ctx.fillStyle = won ? '#4dff9d' : '#ff6a5e';
  ctx.font = `900 ${Math.min(62, view.w * 0.06)}px ${FONT}`;
  ctx.fillText(won ? 'MAIL DELIVERED!' : 'DOWN IN THE SNOW', view.w / 2, y + 74);
  ctx.fillStyle = '#ffd23e';
  ctx.font = `900 ${Math.min(40, view.w * 0.038)}px ${FONT}`;
  ctx.fillText(state.grade, view.w / 2, y + 130);
  ctx.fillStyle = '#eaf2ff';
  ctx.font = `700 ${Math.min(24, view.w * 0.023)}px ${FONT}`;
  const lines = [
    state.endReason,
    `Score ${state.score}   ·   Rings ${state.ringsHit}/${COURSE.ringCount} (${state.ringsPerfect} perfect)`,
    `Best combo ×${state.bestCombo}   ·   Fuel ${Math.max(0, Math.round(state.fuel))}%   ·   Hull ${Math.max(0, Math.round(state.hull))}%`,
    `Flight time ${state.time.toFixed(1)}s`,
  ];
  lines.forEach((line, i) => ctx.fillText(line, view.w / 2, y + 186 + i * 42));
  ctx.fillStyle = '#4dff9d';
  ctx.font = `900 ${Math.min(30, view.w * 0.028)}px ${FONT}`;
  ctx.fillText('PRESS R OR ENTER TO FLY AGAIN', view.w / 2, y + ph - 36);
}
