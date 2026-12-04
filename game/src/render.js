// Starward Survey — everything you see.
// One file, one job: draw the Reach, the Kestrel, and every readout the
// crew would want — the HUD, the objectives, the log, and the banners
// that land when a discovery is made.

import { HUD_H, PANEL_W, PANEL_X, VIEW_H, VIEW_W } from './config.js';
import { surveyProgress } from './world.js';

const FONT = "'Segoe UI', 'Helvetica Neue', Arial, sans-serif";

// The camera holds the whole Reach in frame: a fixed scale, centred on
// a point between the ship and the star so the map always reads as one.
export function makeCamera() {
  return { x: 0, y: 0, scale: 0.27 };
}

export function updateCamera(cam, ship) {
  const wantX = (ship.x + 0) / 2;
  const wantY = (ship.y + 0) / 2;
  cam.x += (wantX - cam.x) * 0.04;
  cam.y += (wantY - cam.y) * 0.04;
  // Keep the frame inside the Reach so no world's label is cut off.
  const halfW = PANEL_X / 2 / cam.scale;
  const halfH = (VIEW_H - HUD_H) / 2 / cam.scale;
  cam.x = Math.max(-2100 + halfW, Math.min(2100 - halfW, cam.x));
  cam.y = Math.max(-2100 + halfH, Math.min(2100 - halfH, cam.y));
}

function toScreen(cam, x, y) {
  return {
    x: PANEL_X / 2 + (x - cam.x) * cam.scale,
    y: HUD_H + (VIEW_H - HUD_H) / 2 + (y - cam.y) * cam.scale,
  };
}

function fromScreen(cam, sx, sy) {
  return {
    x: cam.x + (sx - PANEL_X / 2) / cam.scale,
    y: cam.y + (sy - (HUD_H + (VIEW_H - HUD_H) / 2)) / cam.scale,
  };
}

export function screenToWorld(cam, sx, sy) {
  return fromScreen(cam, sx, sy);
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawStars(ctx, cam, system, time) {
  for (const s of system.stars) {
    const p = toScreen(cam, s.x, s.y);
    if (p.x < -4 || p.x > PANEL_X + 4 || p.y < HUD_H - 4 || p.y > VIEW_H + 4) continue;
    const tw = 0.55 + 0.45 * Math.sin(time * 1.7 + s.phase);
    ctx.globalAlpha = tw;
    ctx.fillStyle = s.warm ? '#ffd9a0' : '#dfeaff';
    ctx.beginPath();
    ctx.arc(p.x, p.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawNebulae(ctx, cam, system) {
  for (const n of system.nebulae) {
    const p = toScreen(cam, n.x, n.y);
    const r = n.r * cam.scale;
    const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
    g.addColorStop(0, n.color + '55');
    g.addColorStop(1, n.color + '00');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawStar(ctx, cam, system, time) {
  const p = toScreen(cam, system.star.x, system.star.y);
  const r = system.star.radius * cam.scale;
  const pulse = 1 + 0.03 * Math.sin(time * 0.8);
  const glow = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 4 * pulse);
  glow.addColorStop(0, 'rgba(255, 190, 90, 0.55)');
  glow.addColorStop(0.4, 'rgba(255, 150, 60, 0.18)');
  glow.addColorStop(1, 'rgba(255, 150, 60, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(p.x, p.y, r * 4 * pulse, 0, Math.PI * 2);
  ctx.fill();
  const body = ctx.createRadialGradient(p.x - r * 0.3, p.y - r * 0.3, r * 0.1, p.x, p.y, r);
  body.addColorStop(0, '#ffe9b0');
  body.addColorStop(0.6, '#ffb347');
  body.addColorStop(1, '#e07b28');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff3d0';
  ctx.font = `600 13px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('VESPER', p.x, p.y + r + 16);
}

function drawOrbits(ctx, cam, system) {
  ctx.strokeStyle = 'rgba(160, 190, 255, 0.16)';
  ctx.lineWidth = 1;
  for (const b of system.bodies) {
    const c = toScreen(cam, 0, 0);
    ctx.beginPath();
    ctx.arc(c.x, c.y, b.orbit * cam.scale, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawBody(ctx, cam, body, time) {
  const p = toScreen(cam, body.x, body.y);
  const r = Math.max(5, body.radius * cam.scale);
  if (p.x < -60 || p.x > PANEL_X + 60 || p.y < HUD_H - 60 || p.y > VIEW_H + 60) return;

  if (body.kind === 'station') {
    // Port Meridian: a ring station with a blinking dock light.
    ctx.strokeStyle = '#7fd4ff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#274b63';
    ctx.beginPath();
    ctx.arc(p.x, p.y, r * 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = Math.sin(time * 4) > 0 ? '#8dff9e' : '#2a6b45';
    ctx.beginPath();
    ctx.arc(p.x, p.y - r * 0.7, 2.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (body.kind === 'derelict') {
    // The Halcyon: a broken hull, drifting, lights dead.
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(body.angle * 0.4);
    ctx.fillStyle = '#8a8a96';
    ctx.fillRect(-r, -r * 0.32, r * 2, r * 0.64);
    ctx.fillStyle = '#5c5c68';
    ctx.fillRect(r * 0.1, -r * 0.2, r * 0.5, r * 0.4);
    ctx.strokeStyle = '#c9c9d4';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(-r, -r * 0.32, r * 2, r * 0.64);
    ctx.restore();
  } else if (body.kind === 'anomaly') {
    // The Beacon: a slow-pulsing diamond of pale light.
    const pulse = 0.7 + 0.3 * Math.sin(time * 2.2);
    const glow = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 3 * pulse);
    glow.addColorStop(0, 'rgba(230, 230, 255, 0.5)');
    glow.addColorStop(1, 'rgba(230, 230, 255, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r * 3 * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f2f2ff';
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - r * 1.2);
    ctx.lineTo(p.x + r * 0.7, p.y);
    ctx.lineTo(p.x, p.y + r * 1.2);
    ctx.lineTo(p.x - r * 0.7, p.y);
    ctx.closePath();
    ctx.fill();
  } else if (body.kind === 'comet') {
    // The Ghost Comet: pale green, with a long faint tail.
    const tail = ctx.createLinearGradient(p.x, p.y, p.x - r * 5, p.y + r * 2);
    tail.addColorStop(0, 'rgba(184, 240, 216, 0.5)');
    tail.addColorStop(1, 'rgba(184, 240, 216, 0)');
    ctx.fillStyle = tail;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - r * 0.5);
    ctx.lineTo(p.x - r * 5, p.y + r * 2);
    ctx.lineTo(p.x, p.y + r * 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#b8f0d8';
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Planets: a shaded disc with a band or two, so each reads as a place.
    const g = ctx.createRadialGradient(
      p.x - r * 0.35, p.y - r * 0.35, r * 0.1, p.x, p.y, r,
    );
    g.addColorStop(0, lighten(body.color, 70));
    g.addColorStop(0.55, body.color);
    g.addColorStop(1, darken(body.color, 55));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fill();
    if (body.kind === 'gas') {
      ctx.strokeStyle = 'rgba(255, 240, 200, 0.5)';
      ctx.lineWidth = 2;
      for (const f of [-0.45, 0, 0.45]) {
        ctx.beginPath();
        ctx.ellipse(p.x, p.y + r * f, r * 0.95, r * 0.16, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      // The Great Storm: one rust-red spot that never leaves.
      ctx.fillStyle = '#b85a30';
      ctx.beginPath();
      ctx.ellipse(p.x + r * 0.3, p.y + r * 0.25, r * 0.32, r * 0.18, 0.3, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
      ctx.beginPath();
      ctx.ellipse(p.x - r * 0.2, p.y - r * 0.45, r * 0.5, r * 0.18, -0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Scanned bodies wear a green survey ring; unscanned ones a faint one.
  ctx.strokeStyle = body.scanned ? '#8dff9e' : 'rgba(255, 255, 255, 0.35)';
  ctx.lineWidth = body.scanned ? 2 : 1;
  ctx.setLineDash(body.scanned ? [] : [4, 4]);
  ctx.beginPath();
  ctx.arc(p.x, p.y, r + 7, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = '#eef2ff';
  ctx.font = `600 12px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText(body.name.toUpperCase(), p.x, p.y + r + 18);
  if (body.scanned) {
    ctx.fillStyle = '#8dff9e';
    ctx.font = `600 11px ${FONT}`;
    ctx.fillText('✓ SURVEYED', p.x, p.y + r + 32);
  }
}

function lighten(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, (n >> 16) + amt);
  const g = Math.min(255, ((n >> 8) & 0xff) + amt);
  const b = Math.min(255, (n & 0xff) + amt);
  return `rgb(${r}, ${g}, ${b})`;
}

function darken(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, (n >> 16) - amt);
  const g = Math.max(0, ((n >> 8) & 0xff) - amt);
  const b = Math.max(0, (n & 0xff) - amt);
  return `rgb(${r}, ${g}, ${b})`;
}

function drawRoute(ctx, cam, ship) {
  if (!ship.target) return;
  const a = toScreen(cam, ship.x, ship.y);
  const b = toScreen(cam, ship.target.x, ship.target.y);
  ctx.strokeStyle = 'rgba(127, 212, 255, 0.55)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([6, 6]);
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.stroke();
  ctx.setLineDash([]);
  const dist = Math.round(Math.hypot(ship.target.x - ship.x, ship.target.y - ship.y));
  // The label rides beside the ship, and only while the target is far:
  // up close the panel already names it, and the label would sit on
  // the world's own name.
  if (dist > 400) {
    ctx.fillStyle = '#7fd4ff';
    ctx.font = `600 12px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText(`${ship.target.name.toUpperCase()} · ${dist}u`, a.x + 16, a.y - 28);
  }
}

// The Kestrel: a survey ship you know at a glance — a long hull, a
// dish on her back, and twin engine pods that glow when she burns.
function drawShip(ctx, cam, ship, time) {
  const p = toScreen(cam, ship.x, ship.y);
  for (const t of ship.trail) {
    const tp = toScreen(cam, t.x, t.y);
    ctx.globalAlpha = (t.life / 0.5) * 0.7;
    ctx.fillStyle = '#ffb347';
    ctx.beginPath();
    ctx.arc(tp.x, tp.y, 3.5 * (t.life / 0.5) + 1, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(ship.heading);
  if (ship.thrusting) {
    const flick = 14 + Math.random() * 8;
    const flame = ctx.createLinearGradient(-12, 0, -12 - flick, 0);
    flame.addColorStop(0, 'rgba(255, 220, 120, 0.95)');
    flame.addColorStop(1, 'rgba(255, 120, 40, 0)');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(-12, -5);
    ctx.lineTo(-12 - flick, 0);
    ctx.lineTo(-12, 5);
    ctx.closePath();
    ctx.fill();
  }
  // Hull.
  ctx.fillStyle = '#dfe6f2';
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(-8, -9);
  ctx.lineTo(-14, -5);
  ctx.lineTo(-14, 5);
  ctx.lineTo(-8, 9);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#7d8aa5';
  ctx.lineWidth = 1;
  ctx.stroke();
  // Cockpit.
  ctx.fillStyle = '#59c2ff';
  ctx.beginPath();
  ctx.arc(6, 0, 3.4, 0, Math.PI * 2);
  ctx.fill();
  // Survey dish on her back.
  ctx.strokeStyle = '#c7d2e8';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(-2, -8, 4.5, Math.PI, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // The ship's name tag, so the screenshots name her.
  ctx.fillStyle = '#eef2ff';
  ctx.font = `600 11px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('KESTREL', p.x, p.y + 26);
}

function drawScanRing(ctx, cam, ship, scan) {
  if (!scan) return;
  const p = toScreen(cam, scan.body.x, scan.body.y);
  const r = Math.max(10, (scan.body.radius + 26) * cam.scale);
  ctx.strokeStyle = 'rgba(141, 255, 158, 0.9)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(p.x, p.y, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * scan.progress);
  ctx.stroke();
  ctx.fillStyle = '#8dff9e';
  ctx.font = `700 13px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText(`SCANNING ${scan.body.name.toUpperCase()}… ${Math.round(scan.progress * 100)}%`, p.x, p.y - r - 28);
}

function drawHud(ctx, game) {
  const { ship, mission } = game;
  ctx.fillStyle = '#0b1020';
  ctx.fillRect(0, 0, VIEW_W, HUD_H);
  ctx.fillStyle = 'rgba(127, 212, 255, 0.25)';
  ctx.fillRect(0, HUD_H - 1, VIEW_W, 1);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#7fd4ff';
  ctx.font = `800 20px ${FONT}`;
  ctx.fillText('KESTREL', 18, 28);
  ctx.fillStyle = '#8a94b8';
  ctx.font = `600 11px ${FONT}`;
  ctx.fillText('VESPER REACH · SURVEY MISSION', 18, 46);

  let x = 250;
  const stat = (label, value, color, width = 120) => {
    ctx.fillStyle = '#8a94b8';
    ctx.font = `600 10px ${FONT}`;
    ctx.fillText(label, x, 20);
    ctx.fillStyle = color;
    ctx.font = `800 19px ${FONT}`;
    ctx.fillText(value, x, 44);
    x += width;
  };

  // Fuel with a bar under it: the one number every decision turns on.
  ctx.fillStyle = '#8a94b8';
  ctx.font = `600 10px ${FONT}`;
  ctx.fillText('FUEL', x, 20);
  const fuelW = 130;
  const fuelFrac = Math.max(0, ship.fuel / 100);
  ctx.fillStyle = '#1c2742';
  roundRect(ctx, x, 28, fuelW, 14, 4);
  ctx.fill();
  ctx.fillStyle = fuelFrac > 0.25 ? '#59c2ff' : '#ff5a5a';
  roundRect(ctx, x, 28, fuelW * fuelFrac, 14, 4);
  ctx.fill();
  ctx.fillStyle = '#eef2ff';
  ctx.font = `800 13px ${FONT}`;
  ctx.fillText(`${Math.ceil(ship.fuel)}`, x + fuelW + 8, 41);
  x += fuelW + 44;

  stat('TIME', `SOL ${mission.sol} / ${mission.sols}`, '#ffd166', 110);
  stat('SURVEY DATA', `${mission.data}`, '#8dff9e', 130);
  stat('HELIUM-3', `${mission.helium}`, '#d8a24a', 100);
  stat('RELICS', `${mission.relics}`, '#e8b4ff', 80);

  const prog = surveyProgress(game.system);
  ctx.fillStyle = '#8a94b8';
  ctx.font = `600 10px ${FONT}`;
  ctx.fillText('SURVEY', x, 20);
  ctx.fillStyle = '#eef2ff';
  ctx.font = `800 19px ${FONT}`;
  ctx.fillText(`${prog.pct}%`, x, 44);
  ctx.fillStyle = '#1c2742';
  roundRect(ctx, x, 50, 90, 5, 2);
  ctx.fill();
  ctx.fillStyle = '#8dff9e';
  roundRect(ctx, x, 50, 90 * (prog.done / prog.total), 5, 2);
  ctx.fill();
}

function drawPanel(ctx, game) {
  const { mission, log, ship } = game;
  ctx.fillStyle = '#0d1326';
  ctx.fillRect(PANEL_X, HUD_H, PANEL_W, VIEW_H - HUD_H);
  ctx.fillStyle = 'rgba(127, 212, 255, 0.25)';
  ctx.fillRect(PANEL_X, HUD_H, 1, VIEW_H - HUD_H);

  let y = HUD_H + 22;
  ctx.fillStyle = '#7fd4ff';
  ctx.font = `800 13px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText('OBJECTIVES', PANEL_X + 16, y);
  y += 22;
  const prog = surveyProgress(game.system);
  for (const b of game.system.bodies) {
    if (!b.survey || !b.revealed) continue;
    ctx.fillStyle = b.scanned ? '#8dff9e' : '#8a94b8';
    ctx.font = `600 13px ${FONT}`;
    ctx.fillText(`${b.scanned ? '✓' : '○'}  ${b.name}`, PANEL_X + 16, y);
    y += 20;
  }
  if (!game.system.bodies.find((b) => b.id === 'ghost').revealed) {
    ctx.fillStyle = '#5a6480';
    ctx.font = `600 13px ${FONT}`;
    ctx.fillText('?  Something out there…', PANEL_X + 16, y);
    y += 20;
  }
  y += 8;
  ctx.fillStyle = 'rgba(127, 212, 255, 0.25)';
  ctx.fillRect(PANEL_X + 16, y, PANEL_W - 32, 1);
  y += 24;

  // The log: what the Kestrel found, newest at the bottom.
  ctx.fillStyle = '#7fd4ff';
  ctx.font = `800 13px ${FONT}`;
  ctx.fillText('MISSION LOG', PANEL_X + 16, y);
  y += 22;
  const lines = log.entries.slice(-9);
  for (const e of lines) {
    ctx.fillStyle = e.kind === 'find' ? '#8dff9e' : e.kind === 'warn' ? '#ff8a8a' : '#8a94b8';
    ctx.font = `700 11px ${FONT}`;
    ctx.fillText(`SOL ${String(e.sol).padStart(2, '0')}`, PANEL_X + 16, y);
    ctx.fillStyle = '#dfe6f2';
    ctx.font = `400 12px ${FONT}`;
    const wrapped = wrapText(ctx, e.text, PANEL_W - 76);
    for (const line of wrapped) {
      ctx.fillText(line, PANEL_X + 62, y);
      y += 15;
    }
    y += 4;
  }

  // Target readout and the two buttons the mouse can press.
  const by = VIEW_H - 128;
  ctx.fillStyle = 'rgba(127, 212, 255, 0.25)';
  ctx.fillRect(PANEL_X + 16, by, PANEL_W - 32, 1);
  ctx.fillStyle = '#8a94b8';
  ctx.font = `600 11px ${FONT}`;
  ctx.fillText('TARGET', PANEL_X + 16, by + 20);
  ctx.fillStyle = '#eef2ff';
  ctx.font = `700 14px ${FONT}`;
  const targetName = ship.target ? ship.target.name.toUpperCase() : '— NONE —';
  ctx.fillText(targetName, PANEL_X + 16, by + 40);
  if (ship.target) {
    const dist = Math.round(Math.hypot(ship.target.x - ship.x, ship.target.y - ship.y));
    ctx.fillStyle = '#8a94b8';
    ctx.font = `400 12px ${FONT}`;
    ctx.fillText(`${dist}u away · click a world to retarget`, PANEL_X + 16, by + 58);
  } else {
    ctx.fillStyle = '#8a94b8';
    ctx.font = `400 12px ${FONT}`;
    ctx.fillText('Click a planet to fly there', PANEL_X + 16, by + 58);
  }

  drawButton(ctx, game.scanButton, mission.canScan ? '#1d7a3a' : '#233049', 'SCAN  [E]');
  drawButton(ctx, game.tugButton, '#5a3a1a', 'CALL TUG  [T]');
}

function drawButton(ctx, btn, color, label) {
  ctx.fillStyle = color;
  roundRect(ctx, btn.x, btn.y, btn.w, btn.h, 6);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.lineWidth = 1;
  roundRect(ctx, btn.x, btn.y, btn.w, btn.h, 6);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = `800 13px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText(label, btn.x + btn.w / 2, btn.y + btn.h / 2 + 5);
  ctx.textAlign = 'left';
}

function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const w of words) {
    const test = line ? line + ' ' + w : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function drawBanner(ctx, game) {
  const banner = game.banner;
  if (!banner || banner.age > 5) return;
  const alpha = banner.age < 4 ? 1 : 5 - banner.age;
  ctx.globalAlpha = alpha;
  const w = 620;
  const x = (PANEL_X - w) / 2;
  const y = HUD_H + 18;
  ctx.fillStyle = 'rgba(10, 20, 12, 0.88)';
  roundRect(ctx, x, y, w, 64, 8);
  ctx.fill();
  ctx.strokeStyle = '#8dff9e';
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, 64, 8);
  ctx.stroke();
  ctx.fillStyle = '#8dff9e';
  ctx.font = `800 13px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText(banner.title, PANEL_X / 2, y + 22);
  ctx.fillStyle = '#eef2ff';
  ctx.font = `400 14px ${FONT}`;
  ctx.fillText(banner.text, PANEL_X / 2, y + 45);
  ctx.textAlign = 'left';
  ctx.globalAlpha = 1;
}

function drawHint(ctx) {
  ctx.fillStyle = 'rgba(10, 14, 28, 0.75)';
  roundRect(ctx, 12, VIEW_H - 34, 560, 24, 6);
  ctx.fill();
  ctx.fillStyle = '#aab6d8';
  ctx.font = `600 12px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText('WASD / arrows — fly · Click a world — autopilot · E — scan · Space — brake · T — tug · M — mute', 22, VIEW_H - 18);
}

function drawTitle(ctx, game, time) {
  ctx.fillStyle = 'rgba(4, 6, 14, 0.72)';
  ctx.fillRect(0, HUD_H, PANEL_X, VIEW_H - HUD_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#7fd4ff';
  ctx.font = `600 15px ${FONT}`;
  ctx.fillText('A SURVEY OF THE VESPER REACH', PANEL_X / 2, 250);
  ctx.fillStyle = '#f2f5ff';
  ctx.font = `800 64px ${FONT}`;
  ctx.fillText('STARWARD SURVEY', PANEL_X / 2, 322);
  ctx.fillStyle = '#ffd166';
  ctx.font = `600 20px ${FONT}`;
  ctx.fillText('Voyage of the Kestrel', PANEL_X / 2, 356);
  ctx.fillStyle = '#c7d2e8';
  ctx.font = `400 16px ${FONT}`;
  ctx.fillText('Eight worlds and wonders wait out there. Twelve sols of fuel, time and nerve.', PANEL_X / 2, 396);
  ctx.fillText('Scan them all — and find what the Beacon is pointing at.', PANEL_X / 2, 420);
  const blink = 0.6 + 0.4 * Math.sin(time * 3);
  ctx.globalAlpha = blink;
  ctx.fillStyle = '#8dff9e';
  ctx.font = `800 20px ${FONT}`;
  ctx.fillText('PRESS ENTER TO LAUNCH', PANEL_X / 2, 486);
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#8a94b8';
  ctx.font = `600 13px ${FONT}`;
  ctx.fillText('WASD / arrows to fly · click a world for autopilot · E to scan · Space to brake', PANEL_X / 2, 524);
  ctx.textAlign = 'left';
}

function drawEnd(ctx, game) {
  const { mission } = game;
  const won = mission.outcome === 'complete';
  ctx.fillStyle = 'rgba(4, 6, 14, 0.78)';
  ctx.fillRect(0, HUD_H, PANEL_X, VIEW_H - HUD_H);
  const w = 560;
  const x = (PANEL_X - w) / 2;
  const y = 170;
  ctx.fillStyle = '#0d1326';
  roundRect(ctx, x, y, w, 380, 10);
  ctx.fill();
  ctx.strokeStyle = won ? '#8dff9e' : '#ff8a8a';
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, 380, 10);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = won ? '#8dff9e' : '#ff8a8a';
  ctx.font = `800 34px ${FONT}`;
  ctx.fillText(won ? 'SURVEY COMPLETE' : 'MISSION OVER', PANEL_X / 2, y + 58);
  ctx.fillStyle = '#eef2ff';
  ctx.font = `400 16px ${FONT}`;
  const sub = won
    ? 'Every world of the Vesper Reach is charted. The Kestrel comes home a legend.'
    : mission.reason;
  const subLines = wrapText(ctx, sub, w - 80);
  let sy = y + 92;
  for (const line of subLines) {
    ctx.fillText(line, PANEL_X / 2, sy);
    sy += 22;
  }
  const prog = surveyProgress(game.system);
  const rows = [
    ['Worlds surveyed', `${prog.done} / ${prog.total}  (${prog.pct}%)`],
    ['Survey data', `${mission.data}`],
    ['Helium-3 harvested', `${mission.helium}`],
    ['Relics recovered', `${mission.relics}`],
    ['Sols used', `${mission.sol} / ${mission.sols}`],
    ['FINAL SCORE', `${mission.score}`],
  ];
  let ry = y + 140;
  for (const [label, value] of rows) {
    const last = label === 'FINAL SCORE';
    ctx.fillStyle = last ? '#ffd166' : '#8a94b8';
    ctx.font = `${last ? '800' : '600'} ${last ? '20px' : '15px'} ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText(label, x + 40, ry);
    ctx.fillStyle = last ? '#ffd166' : '#eef2ff';
    ctx.textAlign = 'right';
    ctx.fillText(value, x + w - 40, ry);
    ctx.textAlign = 'left';
    ry += last ? 44 : 32;
  }
  ctx.fillStyle = '#8dff9e';
  ctx.font = `800 17px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('PRESS R TO FLY AGAIN', PANEL_X / 2, y + 336);
  ctx.textAlign = 'left';
}

// The one call the loop makes: draw the whole frame for the game state.
export function render(ctx, game, time) {
  const { cam, system, ship } = game;
  ctx.fillStyle = '#04060e';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  drawNebulae(ctx, cam, system);
  drawStars(ctx, cam, system, time);
  drawOrbits(ctx, cam, system);
  drawStar(ctx, cam, system, time);
  for (const body of system.bodies) {
    if (body.revealed) drawBody(ctx, cam, body, time);
  }
  drawRoute(ctx, cam, ship);
  drawShip(ctx, cam, ship, time);
  drawScanRing(ctx, cam, ship, game.scan);

  drawHud(ctx, game);
  drawPanel(ctx, game);
  drawBanner(ctx, game);
  if (game.state === 'title') drawTitle(ctx, game, time);
  if (game.state === 'complete' || game.state === 'failed') drawEnd(ctx, game);
  if (game.state === 'playing') drawHint(ctx);
}
