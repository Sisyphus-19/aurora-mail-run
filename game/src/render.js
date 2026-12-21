// render.js — chase/cockpit view: aurora sky, snow peaks, rings, runway, plane.
import { project, clamp, lerp } from './world.js';

export function drawScene(ctx, view, state, now) {
  const { w, h } = view;
  const horizon = h * 0.44 + state.pitchVis * h * 0.05;
  drawSky(ctx, view, state, now, horizon);
  drawAurora(ctx, view, now);
  drawPeaks(ctx, view, state, horizon, state.course.peaksFar, '#26356e', '#dfe9ff', 0.16, 0.34);
  drawPeaks(ctx, view, state, horizon, state.course.peaksNear, '#141f4a', '#bcd2ff', 0.3, 0.46);
  drawGround(ctx, view, state, horizon, now);
  drawVillages(ctx, view, state);
  drawTrees(ctx, view, state);
  drawRunway(ctx, view, state, now);
  drawSpires(ctx, view, state);
  drawRings(ctx, view, state, now);
  drawParticles(ctx, view, state);
  drawSnowStreaks(ctx, view, state, now);
  if (state.camera === 'cockpit') drawCockpit(ctx, view, state, now);
  else drawPlane(ctx, view, state, now);
  drawVignette(ctx, view, state);
}

function drawSky(ctx, view, state, now, horizon) {
  const { w, h } = view;
  const g = ctx.createLinearGradient(0, 0, 0, horizon * 1.25);
  g.addColorStop(0, '#050722');
  g.addColorStop(0.45, '#101a4e');
  g.addColorStop(0.8, '#14506e');
  g.addColorStop(1, '#1d7f86');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, horizon + 2);
  // Stars with a slow twinkle.
  for (const s of state.course.stars) {
    const tw = 0.45 + 0.55 * Math.abs(Math.sin(now * 0.001 + s.tw));
    ctx.globalAlpha = tw;
    ctx.fillStyle = '#eaf2ff';
    ctx.beginPath();
    ctx.arc(s.x * w, s.y * h, s.r, 0, 6.29);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Big low moon, upper right.
  const mx = w * 0.83, my = h * 0.15, mr = Math.min(w, h) * 0.075;
  const glow = ctx.createRadialGradient(mx, my, mr * 0.4, mx, my, mr * 3.2);
  glow.addColorStop(0, 'rgba(255,244,200,0.5)');
  glow.addColorStop(1, 'rgba(255,244,200,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(mx - mr * 3.2, my - mr * 3.2, mr * 6.4, mr * 6.4);
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath(); ctx.arc(mx, my, mr, 0, 6.29); ctx.fill();
  ctx.fillStyle = 'rgba(214,192,130,0.55)';
  for (const [dx, dy, r] of [[-0.3, -0.15, 0.16], [0.25, 0.3, 0.12], [0.1, -0.4, 0.09]]) {
    ctx.beginPath(); ctx.arc(mx + dx * mr, my + dy * mr, r * mr, 0, 6.29); ctx.fill();
  }
}

function drawAurora(ctx, view, now) {
  const { w, h } = view;
  const bands = [
    { y: 0.1, amp: 0.045, color: 'rgba(64,255,170,', width: 0.13, speed: 0.00021, phase: 0 },
    { y: 0.17, amp: 0.055, color: 'rgba(80,220,255,', width: 0.1, speed: 0.00016, phase: 2.1 },
    { y: 0.06, amp: 0.035, color: 'rgba(255,110,210,', width: 0.07, speed: 0.00027, phase: 4.4 },
  ];
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const band of bands) {
    for (let layer = 0; layer < 3; layer++) {
      ctx.beginPath();
      const steps = 42;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const x = t * w;
        const y = h * (band.y + Math.sin(t * 5.2 + now * band.speed * 6.28 + band.phase) * band.amp
          + Math.sin(t * 11 + now * band.speed * 11) * band.amp * 0.35) + layer * h * 0.018;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      for (let i = steps; i >= 0; i--) {
        const t = i / steps;
        const x = t * w;
        const y = h * (band.y + band.width + Math.sin(t * 5.2 + now * band.speed * 6.28 + band.phase) * band.amp
          + Math.sin(t * 13 + now * band.speed * 9 + 1) * band.amp * 0.5) + layer * h * 0.018;
        ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fillStyle = `${band.color}${0.24 - layer * 0.06})`;
      ctx.fill();
    }
    // Vertical light rays hanging from the main band.
    if (band.phase === 0) {
      for (let i = 0; i < 30; i++) {
        const t = i / 29;
        const x = t * w + Math.sin(now * 0.0004 + i) * 6;
        const top = h * (band.y + Math.sin(t * 5.2 + now * band.speed * 6.28) * band.amp);
        const len = h * (0.1 + 0.07 * Math.sin(i * 2.7 + now * 0.001));
        const grad = ctx.createLinearGradient(0, top, 0, top + len);
        grad.addColorStop(0, 'rgba(90,255,190,0.20)');
        grad.addColorStop(1, 'rgba(90,255,190,0)');
        ctx.fillStyle = grad;
        ctx.fillRect(x, top, 3.5, len);
      }
    }
  }
  ctx.restore();
}

function drawPeaks(ctx, view, state, horizon, peaks, rock, snow, parallax, heightScale) {
  const { w, h } = view;
  const shift = -state.x * w * parallax;
  ctx.beginPath();
  ctx.moveTo(-w * 0.1, horizon + 2);
  for (const p of peaks) {
    const px = p.x * w * 1.2 - w * 0.1 + shift;
    const pw = p.w * w;
    const ph = p.h * h * heightScale;
    ctx.lineTo(px - pw, horizon + 2);
    ctx.lineTo(px, horizon - ph);
    ctx.lineTo(px + pw, horizon + 2);
  }
  ctx.lineTo(w * 1.1, horizon + 2);
  ctx.closePath();
  ctx.fillStyle = rock;
  ctx.fill();
  // Snow caps.
  ctx.fillStyle = snow;
  for (const p of peaks) {
    const px = p.x * w * 1.2 - w * 0.1 + shift;
    const pw = p.w * w;
    const ph = p.h * h * heightScale;
    const cap = ph * 0.34;
    ctx.beginPath();
    ctx.moveTo(px - pw * 0.34, horizon - ph + cap);
    ctx.lineTo(px, horizon - ph);
    ctx.lineTo(px + pw * 0.34, horizon - ph + cap);
    ctx.lineTo(px + pw * 0.12, horizon - ph + cap * 0.72);
    ctx.lineTo(px, horizon - ph + cap * 1.05);
    ctx.lineTo(px - pw * 0.14, horizon - ph + cap * 0.7);
    ctx.closePath();
    ctx.globalAlpha = 0.92;
    ctx.fill();
    ctx.globalAlpha = 1;
  }
}

function drawGround(ctx, view, state, horizon, now) {
  const { w, h } = view;
  const g = ctx.createLinearGradient(0, horizon, 0, h);
  g.addColorStop(0, '#5f8fc4');
  g.addColorStop(0.25, '#9fc2e4');
  g.addColorStop(1, '#dcefff');
  ctx.fillStyle = g;
  ctx.fillRect(0, horizon, w, h - horizon);
  // Perspective snow lanes rushing under the plane.
  ctx.strokeStyle = 'rgba(90,130,180,0.35)';
  ctx.lineWidth = 2;
  for (let lane = -6; lane <= 6; lane++) {
    ctx.beginPath();
    ctx.moveTo(w / 2 + lane * w * 0.035 - state.x * w * 0.04, horizon);
    ctx.lineTo(w / 2 + lane * w * 0.24 - state.x * w * 0.3, h);
    ctx.stroke();
  }
  const spacing = 260;
  const offset = state.dist % spacing;
  for (let i = 0; i < 12; i++) {
    const dz = i * spacing - offset + 60;
    if (dz < 10) continue;
    const p = project(state, view, 0, 0, dz);
    ctx.strokeStyle = `rgba(90,130,180,${0.1 + p.scale * 0.3})`;
    ctx.lineWidth = 1 + p.scale * 3;
    ctx.beginPath();
    ctx.moveTo(0, p.y);
    ctx.lineTo(w, p.y);
    ctx.stroke();
  }
  // Frozen river winding away, catching aurora light.
  ctx.beginPath();
  for (let i = 0; i <= 24; i++) {
    const dz = 40 + i * 110;
    const wx = Math.sin((state.dist + dz) * 0.0016) * 1.15 + 0.55;
    const p = project(state, view, wx, 0, dz);
    if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
  }
  ctx.strokeStyle = 'rgba(70,220,235,0.55)';
  ctx.lineWidth = Math.max(3, h * 0.012);
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 2;
  ctx.stroke();
  void now;
}

function drawVillages(ctx, view, state) {
  for (const v of state.course.villages) {
    const dz = v.z - state.dist;
    if (dz < -80 || dz > 2600) continue;
    const base = project(state, view, v.x, 0, dz);
    const s = base.scale;
    if (s < 0.03) continue;
    for (let i = 0; i < 7; i++) {
      const hx = base.x + Math.sin(v.seed + i * 2.4) * 90 * s;
      const hy = base.y - Math.abs(Math.cos(v.seed + i)) * 14 * s;
      const hw = 34 * s, hh = 22 * s;
      ctx.fillStyle = '#2a2f52';
      ctx.fillRect(hx - hw / 2, hy - hh, hw, hh);
      ctx.fillStyle = '#e8f1ff';
      ctx.beginPath();
      ctx.moveTo(hx - hw * 0.62, hy - hh);
      ctx.lineTo(hx, hy - hh * 1.65);
      ctx.lineTo(hx + hw * 0.62, hy - hh);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffd76a';
      ctx.shadowColor = '#ffb84d';
      ctx.shadowBlur = 12 * s;
      ctx.fillRect(hx - hw * 0.22, hy - hh * 0.72, hw * 0.18, hh * 0.3);
      ctx.fillRect(hx + hw * 0.08, hy - hh * 0.72, hw * 0.18, hh * 0.3);
      ctx.shadowBlur = 0;
    }
  }
}

function drawTrees(ctx, view, state) {
  for (const tree of state.course.trees) {
    const dz = tree.z - state.dist;
    if (dz < 20 || dz > 1900) continue;
    if (Math.abs(tree.x) < 0.42) continue; // keep the flight path clear
    const p = project(state, view, tree.x, 0, dz);
    const th = 120 * tree.s * p.scale;
    if (th < 4) continue;
    ctx.fillStyle = '#123a3a';
    for (let tier = 0; tier < 3; tier++) {
      const tw = th * (0.52 - tier * 0.13);
      const ty = p.y - tier * th * 0.3;
      ctx.beginPath();
      ctx.moveTo(p.x - tw / 2, ty);
      ctx.lineTo(p.x, ty - th * 0.52);
      ctx.lineTo(p.x + tw / 2, ty);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(240,248,255,0.85)';
    ctx.beginPath();
    ctx.moveTo(p.x - th * 0.09, p.y - th * 0.92);
    ctx.lineTo(p.x, p.y - th * 1.12);
    ctx.lineTo(p.x + th * 0.09, p.y - th * 0.92);
    ctx.closePath();
    ctx.fill();
  }
}

function drawRunway(ctx, view, state, now) {
  const dzNear = state.course.runwayZ - state.dist;
  const dzFar = dzNear + 1500;
  if (dzFar < -100 || dzNear > 3400) return;
  const halfW = 0.34;
  const nl = project(state, view, -halfW, 0, Math.max(dzNear, -40));
  const nr = project(state, view, halfW, 0, Math.max(dzNear, -40));
  const fl = project(state, view, -halfW, 0, dzFar);
  const fr = project(state, view, halfW, 0, dzFar);
  ctx.beginPath();
  ctx.moveTo(nl.x, nl.y); ctx.lineTo(nr.x, nr.y); ctx.lineTo(fr.x, fr.y); ctx.lineTo(fl.x, fl.y);
  ctx.closePath();
  ctx.fillStyle = '#232a44';
  ctx.fill();
  ctx.strokeStyle = '#f4f8ff';
  ctx.lineWidth = 3;
  ctx.stroke();
  // Threshold bars.
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 6; i++) {
    const t = i / 5;
    const bx = lerp(nl.x, nr.x, 0.08 + t * 0.84);
    const bw = (nr.x - nl.x) * 0.07;
    ctx.fillRect(bx - bw / 2, nl.y - 4, bw, Math.max(4, (nr.x - nl.x) * 0.035));
  }
  // Centreline dashes + edge lights.
  for (let i = 0; i < 12; i++) {
    const dz = dzNear + i * 125;
    if (dz < -30) continue;
    const c = project(state, view, 0, 0, dz);
    const l = project(state, view, -halfW, 0, dz);
    const r = project(state, view, halfW, 0, dz);
    ctx.fillStyle = '#ffe9a8';
    const dw = Math.max(2, 26 * c.scale);
    ctx.fillRect(c.x - dw / 2, c.y - 2, dw, Math.max(2, 30 * c.scale));
    const blink = 0.65 + 0.35 * Math.sin(now * 0.006 + i);
    for (const edge of [l, r]) {
      ctx.fillStyle = `rgba(255,190,70,${blink})`;
      ctx.shadowColor = '#ffaa33';
      ctx.shadowBlur = 16 * edge.scale;
      ctx.beginPath();
      ctx.arc(edge.x, edge.y - 4 * edge.scale, Math.max(2, 9 * edge.scale), 0, 6.29);
      ctx.fill();
      ctx.shadowBlur = 0;
    }
  }
  // Approach light gantry: green lights guiding you in.
  for (let i = 1; i <= 5; i++) {
    const dz = dzNear - i * 170;
    if (dz < 30) continue;
    const c = project(state, view, 0, 0, dz);
    ctx.fillStyle = '#4dff9d';
    ctx.shadowColor = '#2bff88';
    ctx.shadowBlur = 14 * c.scale;
    ctx.beginPath();
    ctx.arc(c.x, c.y, Math.max(2, 8 * c.scale), 0, 6.29);
    ctx.fill();
    ctx.shadowBlur = 0;
  }
}

function drawSpires(ctx, view, state) {
  for (const spire of state.course.spires) {
    const dz = spire.z - state.dist;
    if (dz < -40 || dz > 2400) continue;
    const base = project(state, view, spire.x, 0, dz);
    const tip = project(state, view, spire.x, spire.height, dz);
    const half = 95 * base.scale;
    if (half < 2) continue;
    const g = ctx.createLinearGradient(base.x - half, 0, base.x + half, 0);
    g.addColorStop(0, '#7fb6e8');
    g.addColorStop(0.5, '#eaf7ff');
    g.addColorStop(1, '#5d93cc');
    ctx.fillStyle = spire.hit ? '#8a6a7a' : g;
    ctx.beginPath();
    ctx.moveTo(base.x - half, base.y);
    ctx.lineTo(tip.x, tip.y);
    ctx.lineTo(base.x + half, base.y);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
}

function drawRings(ctx, view, state, now) {
  const rings = [...state.course.rings].sort((a, b) => b.z - a.z);
  for (const ring of rings) {
    const dz = ring.z - state.dist;
    if (dz < -160 || dz > 3000) continue;
    const p = project(state, view, ring.x, ring.alt, dz);
    const r = Math.max(4, ring.radius * view.h * 1.18 * p.scale);
    const isNext = ring.index === state.nextRing && ring.state === 'waiting';
    let color = '#39d5ff';
    if (isNext) color = '#ffd23e';
    if (ring.state === 'hit') color = '#4dff9d';
    if (ring.state === 'perfect') color = '#ffe97a';
    if (ring.state === 'missed') color = 'rgba(255,90,90,0.55)';
    const pulse = isNext ? 1 + Math.sin(now * 0.008) * 0.045 : 1;
    ctx.save();
    ctx.globalAlpha = dz < 0 ? clamp(1 + dz / 160, 0, 1) : 1;
    ctx.shadowColor = color;
    ctx.shadowBlur = (isNext ? 34 : 18) * p.scale + ring.flash * 40;
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(3, r * 0.13);
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, r * pulse, r * 0.88 * pulse, 0, 0, 6.29);
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = Math.max(1.5, r * 0.035);
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, r * pulse, r * 0.88 * pulse, 0, 0, 6.29);
    ctx.stroke();
    // Beacon lights around the rim.
    const lights = 10;
    for (let i = 0; i < lights; i++) {
      const a = (i / lights) * 6.283 + now * 0.0012;
      ctx.fillStyle = i % 2 ? '#ffffff' : color;
      ctx.beginPath();
      ctx.arc(p.x + Math.cos(a) * r * pulse, p.y + Math.sin(a) * r * 0.88 * pulse, Math.max(1.6, r * 0.045), 0, 6.29);
      ctx.fill();
    }
    if (isNext && r > 26) {
      ctx.fillStyle = '#fff6d8';
      ctx.font = `900 ${Math.max(15, r * 0.34)}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(ring.index + 1), p.x, p.y);
    }
    ctx.restore();
  }
}

function drawParticles(ctx, view, state) {
  const colors = { puff: 'rgba(255,255,255,', gold: 'rgba(255,210,62,', cyan: 'rgba(57,213,255,', ice: 'rgba(190,230,255,' };
  for (const p of state.particles) {
    const dz = p.z - state.dist;
    if (dz < -220 || dz > 900) continue;
    const s = project(state, view, p.x, p.alt, Math.max(dz, -80));
    ctx.fillStyle = `${colors[p.kind] || colors.puff}${clamp(p.life, 0, 0.85)})`;
    ctx.beginPath();
    ctx.arc(s.x, s.y, Math.max(2, (p.kind === 'puff' ? 26 : 12) * s.scale * (1.4 - p.life)), 0, 6.29);
    ctx.fill();
  }
}

function drawSnowStreaks(ctx, view, state, now) {
  const { w, h } = view;
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 2;
  const speedFactor = clamp(state.speed / 180, 0.3, 1.3);
  for (let i = 0; i < 34; i++) {
    const seed = i * 137.5;
    const x = ((seed * 7 + now * (0.12 + speedFactor * 0.2) * (1 + (i % 5) * 0.2)) % (w + 120)) - 60;
    const y = ((seed * 13) % h) + Math.sin(now * 0.002 + i) * 8;
    const len = 14 + speedFactor * 30 * (0.5 + (i % 4) * 0.25);
    ctx.globalAlpha = 0.16 + (i % 4) * 0.09;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - len, y + len * 0.22);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

// The hero: a big orange mail plane seen from behind-above, filling the frame.
function drawPlane(ctx, view, state, now) {
  const { w, h } = view;
  const shakeX = state.shake ? (Math.random() - 0.5) * 14 * state.shake : 0;
  const shakeY = state.shake ? (Math.random() - 0.5) * 10 * state.shake : 0;
  const cx = w / 2 + state.bank * w * 0.035 + shakeX;
  const cy = h * (0.76 - state.pitchVis * 0.035) + Math.sin(now * 0.003) * 4 + shakeY;
  const size = Math.min(w * 0.62, h * 0.92);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(state.bank * 0.5);
  ctx.scale(size / 600, size / 600);

  // Soft shadow glow under the plane.
  ctx.fillStyle = 'rgba(10,16,48,0.28)';
  ctx.beginPath();
  ctx.ellipse(0, 118, 270, 42, 0, 0, 6.29);
  ctx.fill();

  // Main wing (wide, orange with cream tips and mail stripes).
  const wing = ctx.createLinearGradient(-300, 0, 300, 0);
  wing.addColorStop(0, '#ff7a1a');
  wing.addColorStop(0.5, '#ffb03a');
  wing.addColorStop(1, '#ff7a1a');
  ctx.fillStyle = wing;
  ctx.beginPath();
  ctx.moveTo(-298, 26);
  ctx.quadraticCurveTo(-300, -16, -252, -22);
  ctx.lineTo(-58, -34);
  ctx.lineTo(58, -34);
  ctx.lineTo(252, -22);
  ctx.quadraticCurveTo(300, -16, 298, 26);
  ctx.quadraticCurveTo(296, 52, 250, 50);
  ctx.lineTo(58, 34);
  ctx.lineTo(-58, 34);
  ctx.quadraticCurveTo(-296, 52, -298, 26);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#8a3c08';
  ctx.lineWidth = 4;
  ctx.stroke();
  // Wing stripes + roundels.
  ctx.fillStyle = '#fff3da';
  ctx.fillRect(-292, 2, 52, 30);
  ctx.fillRect(240, 2, 52, 30);
  for (const sx of [-1, 1]) {
    ctx.fillStyle = '#1450a0';
    ctx.beginPath(); ctx.arc(sx * 168, 8, 30, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#ffd23e';
    ctx.beginPath(); ctx.arc(sx * 168, 8, 19, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#e63b2e';
    ctx.beginPath(); ctx.arc(sx * 168, 8, 9, 0, 6.29); ctx.fill();
  }
  // Navigation lights: red left, green right, blinking.
  const blink = Math.sin(now * 0.012) > 0 ? 1 : 0.25;
  for (const [sx, color] of [[-1, '#ff3b30'], [1, '#2bff88']]) {
    ctx.globalAlpha = blink;
    ctx.fillStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = 26;
    ctx.beginPath(); ctx.arc(sx * 294, 8, 11, 0, 6.29); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1;
  }

  // Tailplane + fin.
  ctx.fillStyle = '#f06414';
  ctx.beginPath();
  ctx.moveTo(-118, 128); ctx.lineTo(-104, 102); ctx.lineTo(-30, 96);
  ctx.lineTo(30, 96); ctx.lineTo(104, 102); ctx.lineTo(118, 128);
  ctx.quadraticCurveTo(60, 140, 0, 138);
  ctx.quadraticCurveTo(-60, 140, -118, 128);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#e63b2e';
  ctx.beginPath();
  ctx.moveTo(-13, 138); ctx.lineTo(-9, 62); ctx.quadraticCurveTo(0, 46, 12, 60);
  ctx.lineTo(16, 138); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#fff3da';
  ctx.font = '900 30px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('✉', 1, 108);

  // Fuselage: tapered body, nose up-frame.
  const body = ctx.createLinearGradient(-52, 0, 52, 0);
  body.addColorStop(0, '#d94f10');
  body.addColorStop(0.5, '#ff9a2e');
  body.addColorStop(1, '#d94f10');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(0, -178);
  ctx.quadraticCurveTo(46, -168, 50, -96);
  ctx.quadraticCurveTo(52, -20, 38, 62);
  ctx.quadraticCurveTo(28, 128, 12, 142);
  ctx.lineTo(-12, 142);
  ctx.quadraticCurveTo(-28, 128, -38, 62);
  ctx.quadraticCurveTo(-52, -20, -50, -96);
  ctx.quadraticCurveTo(-46, -168, 0, -178);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  // Cream cheatline + mail sacks strapped behind the cockpit.
  ctx.fillStyle = '#fff3da';
  ctx.beginPath();
  ctx.moveTo(-47, -40); ctx.lineTo(47, -40); ctx.lineTo(43, -14); ctx.lineTo(-43, -14);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#8a5a2b';
  for (const sx of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(sx * 34, 52, 21, 30, sx * 0.25, 0, 6.29);
    ctx.fill();
    ctx.strokeStyle = '#5d3a16'; ctx.lineWidth = 3; ctx.stroke();
  }
  // Cockpit glass with aurora reflection.
  const glass = ctx.createLinearGradient(-34, -140, 34, -60);
  glass.addColorStop(0, '#9ff5ff');
  glass.addColorStop(0.45, '#1d7fd6');
  glass.addColorStop(1, '#0b2f66');
  ctx.fillStyle = glass;
  ctx.beginPath();
  ctx.ellipse(0, -104, 33, 52, 0, 0, 6.29);
  ctx.fill();
  ctx.strokeStyle = '#5d2c06'; ctx.lineWidth = 4; ctx.stroke();
  ctx.strokeStyle = 'rgba(120,255,190,0.85)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(-22, -132);
  ctx.quadraticCurveTo(0, -146, 24, -124);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.beginPath(); ctx.ellipse(-13, -122, 8, 18, 0.5, 0, 6.29); ctx.fill();
  // Pilot helmet.
  ctx.fillStyle = '#ffd9b0';
  ctx.beginPath(); ctx.arc(0, -96, 15, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#7a3b12';
  ctx.beginPath(); ctx.arc(0, -102, 15, Math.PI, 6.29); ctx.fill();

  // Propeller blur disc at the nose.
  ctx.save();
  ctx.translate(0, -182);
  ctx.globalAlpha = 0.32;
  ctx.fillStyle = '#dfe9ff';
  ctx.beginPath(); ctx.ellipse(0, 0, 92, 17, 0, 0, 6.29); ctx.fill();
  ctx.globalAlpha = 0.85;
  ctx.rotate(Math.sin(now * 0.09) * 0.35);
  ctx.fillStyle = '#2b2f45';
  ctx.beginPath(); ctx.ellipse(0, 0, 88, 8, 0, 0, 6.29); ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#e63b2e';
  ctx.beginPath(); ctx.arc(0, -182, 13, 0, 6.29); ctx.fill();
  ctx.strokeStyle = '#7a1d14'; ctx.lineWidth = 3; ctx.stroke();

  // Skis.
  ctx.strokeStyle = '#3a2c1c';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  for (const sx of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(sx * 44, 96);
    ctx.lineTo(sx * 44, -58);
    ctx.quadraticCurveTo(sx * 44, -84, sx * 58, -92);
    ctx.stroke();
  }
  ctx.restore();
}

function drawCockpit(ctx, view, state, now) {
  const { w, h } = view;
  ctx.save();
  ctx.translate(w / 2, h);
  ctx.rotate(state.bank * 0.22);
  // Instrument coaming across the bottom, dials lit.
  ctx.fillStyle = '#171c33';
  ctx.beginPath();
  ctx.moveTo(-w * 0.62, 0);
  ctx.quadraticCurveTo(0, -h * 0.34, w * 0.62, 0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#ffb03a';
  ctx.lineWidth = 4;
  ctx.stroke();
  const dials = [
    { x: -0.3, label: 'ALT', value: (state.alt * 9 + 0.4) % 1 },
    { x: -0.1, label: 'SPD', value: state.speed / 220 },
    { x: 0.1, label: 'HDG', value: ((state.heading % 360) / 360) },
    { x: 0.3, label: 'FUEL', value: state.fuel / 100 },
  ];
  for (const dial of dials) {
    const dx = dial.x * w;
    const dy = -h * 0.13;
    const r = Math.min(w, h) * 0.062;
    ctx.fillStyle = '#0a0f26';
    ctx.beginPath(); ctx.arc(dx, dy, r, 0, 6.29); ctx.fill();
    ctx.strokeStyle = '#8fb4d8'; ctx.lineWidth = 3; ctx.stroke();
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * 6.283;
      ctx.strokeStyle = '#dfe9ff';
      ctx.beginPath();
      ctx.moveTo(dx + Math.cos(a) * r * 0.78, dy + Math.sin(a) * r * 0.78);
      ctx.lineTo(dx + Math.cos(a) * r * 0.92, dy + Math.sin(a) * r * 0.92);
      ctx.stroke();
    }
    const needle = -2.35 + clamp(dial.value, 0, 1) * 4.7;
    ctx.strokeStyle = '#ffd23e';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(dx, dy);
    ctx.lineTo(dx + Math.cos(needle) * r * 0.8, dy + Math.sin(needle) * r * 0.8);
    ctx.stroke();
    ctx.fillStyle = '#fff3da';
    ctx.font = `800 ${Math.max(11, r * 0.34)}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(dial.label, dx, dy + r * 0.62);
  }
  // Nose + prop arc peeking over the coaming.
  ctx.fillStyle = '#ff7a1a';
  ctx.beginPath();
  ctx.ellipse(0, -h * 0.235, w * 0.055, h * 0.045, 0, 0, 6.29);
  ctx.fill();
  ctx.globalAlpha = 0.3 + 0.12 * Math.sin(now * 0.09);
  ctx.fillStyle = '#dfe9ff';
  ctx.beginPath();
  ctx.ellipse(0, -h * 0.26, w * 0.16, h * 0.018, 0, 0, 6.29);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.restore();
}

function drawVignette(ctx, view, state) {
  const { w, h } = view;
  const g = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.42, w / 2, h / 2, Math.max(w, h) * 0.78);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, state.hull < 35 && state.mode === 'play' ? 'rgba(160,10,20,0.42)' : 'rgba(2,4,20,0.38)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}
