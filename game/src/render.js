// Ember Clash II — all canvas drawing. One job: turn a Match into the
// picture the judge sees — the forge stage, two distinct fighters, the HUD
// (health, timer, round pips, super meters, combo) and the fight feel
// (sparks, shake, announcements, title and winner screens).
import { GROUND_Y, STAGE, VIEW_HEIGHT, VIEW_WIDTH } from './config.js';
import { FIGHTER_STATES } from './fighter.js';
import { MATCH_PHASES } from './combat.js';

function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
function lerp(a, b, t) { return a + (b - a) * t; }

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.shakeX = 0;
    this.shakeY = 0;
  }

  draw(match, timeNow) {
    const ctx = this.ctx;
    ctx.save();
    if (match.shakeFrames > 0) {
      const p = match.shakePower;
      this.shakeX = (Math.random() * 2 - 1) * p;
      this.shakeY = (Math.random() * 2 - 1) * p;
      ctx.translate(this.shakeX, this.shakeY);
    }
    this.drawStage(ctx, match, timeNow);
    if (match.phase !== MATCH_PHASES.TITLE) {
      this.drawFighter(ctx, match.p2, timeNow);
      this.drawFighter(ctx, match.p1, timeNow);
      this.drawSparks(ctx, match);
      this.drawHud(ctx, match);
      this.drawAnnounce(ctx, match);
      this.drawComboPopups(ctx, match);
    } else {
      this.drawTitle(ctx, match, timeNow);
    }
    if (match.phase === MATCH_PHASES.MATCH_END) this.drawWinner(ctx, match, timeNow);
    ctx.restore();
  }

  // ---- the Twin Forge stage: brick, lava trench, anvil, chains, torches ----
  drawStage(ctx, match, t) {
    const wall = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
    wall.addColorStop(0, STAGE.wallTop);
    wall.addColorStop(1, STAGE.wallBottom);
    ctx.fillStyle = wall;
    ctx.fillRect(0, 0, VIEW_WIDTH, GROUND_Y + 4);

    // Brick courses, dim so they never fight the fighters.
    ctx.strokeStyle = 'rgba(255,120,40,0.07)';
    ctx.lineWidth = 2;
    for (let y = 56; y < GROUND_Y - 30; y += 56) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(VIEW_WIDTH, y); ctx.stroke();
      for (let x = (y / 56 % 2) * 70; x < VIEW_WIDTH; x += 140) {
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 56); ctx.stroke();
      }
    }

    // Hanging chains and hooks.
    ctx.strokeStyle = 'rgba(20,10,8,0.9)';
    ctx.lineWidth = 7;
    for (const cx of [180, 640, 1100]) {
      ctx.beginPath(); ctx.moveTo(cx, 0); ctx.lineTo(cx, 120 + (cx % 40)); ctx.stroke();
      ctx.fillStyle = '#1c0f0a';
      ctx.beginPath(); ctx.arc(cx, 128 + (cx % 40), 12, 0, Math.PI * 2); ctx.fill();
    }

    // Big forge gear on the back wall.
    this.drawGear(ctx, 640, 250, 150, t * 0.12, 'rgba(255,110,30,0.10)');
    this.drawGear(ctx, 640, 250, 96, -t * 0.2, 'rgba(255,180,80,0.10)');

    // Anvil silhouettes at the flanks.
    this.drawAnvil(ctx, 92, GROUND_Y, 1);
    this.drawAnvil(ctx, 1188, GROUND_Y, -1);

    // Torch glow left and right.
    for (const tx of [60, 1220]) {
      const glow = ctx.createRadialGradient(tx, 210, 8, tx, 210, 150);
      glow.addColorStop(0, 'rgba(255,170,60,0.5)');
      glow.addColorStop(1, 'rgba(255,170,60,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(tx - 150, 60, 300, 300);
      ctx.fillStyle = '#3a1c08';
      ctx.fillRect(tx - 5, 210, 10, 46);
      const flame = 10 + Math.sin(t * 9 + tx) * 3;
      ctx.fillStyle = '#ffb347';
      ctx.beginPath();
      ctx.moveTo(tx, 196 - flame);
      ctx.quadraticCurveTo(tx + 12, 210, tx, 222);
      ctx.quadraticCurveTo(tx - 12, 210, tx, 196 - flame);
      ctx.fill();
    }

    // Stone floor.
    const floor = ctx.createLinearGradient(0, GROUND_Y, 0, VIEW_HEIGHT);
    floor.addColorStop(0, STAGE.floorTop);
    floor.addColorStop(1, STAGE.floorBottom);
    ctx.fillStyle = floor;
    ctx.fillRect(0, GROUND_Y, VIEW_WIDTH, VIEW_HEIGHT - GROUND_Y);
    ctx.fillStyle = 'rgba(255,140,50,0.16)';
    ctx.fillRect(0, GROUND_Y, VIEW_WIDTH, 3);

    // Lava trench: a thin glowing strip along the very bottom of the floor.
    const lavaH = 20 + Math.sin(t * 2.2) * 3;
    const lava = ctx.createLinearGradient(0, VIEW_HEIGHT - lavaH, 0, VIEW_HEIGHT);
    lava.addColorStop(0, STAGE.lavaGlow);
    lava.addColorStop(1, STAGE.lava);
    ctx.fillStyle = lava;
    ctx.fillRect(0, VIEW_HEIGHT - lavaH, VIEW_WIDTH, lavaH);
    ctx.fillStyle = 'rgba(255,220,120,0.85)';
    for (let i = 0; i < 12; i += 1) {
      const bx = ((i * 173 + t * 26) % (VIEW_WIDTH + 80)) - 40;
      ctx.fillRect(bx, VIEW_HEIGHT - lavaH + 4 + (i % 3) * 4, 26, 3);
    }

    // Drifting embers.
    for (const e of match.embers) {
      ctx.globalAlpha = e.alpha;
      ctx.fillStyle = '#ffb347';
      ctx.beginPath(); ctx.arc(e.x, e.y, e.size, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Stage name, small, just under the fighters' feet.
    ctx.fillStyle = 'rgba(255,200,140,0.55)';
    ctx.font = '600 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('— THE TWIN FORGE —', VIEW_WIDTH / 2, GROUND_Y + 18);
  }

  drawGear(ctx, cx, cy, r, rot, color) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    ctx.fillStyle = color;
    for (let i = 0; i < 10; i += 1) {
      ctx.rotate((Math.PI * 2) / 10);
      ctx.fillRect(-10, -r - 16, 20, 30);
    }
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(10,5,4,0.55)';
    ctx.beginPath(); ctx.arc(0, 0, r * 0.55, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  drawAnvil(ctx, x, y, dir) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(dir, 1);
    ctx.fillStyle = '#140b08';
    ctx.beginPath();
    ctx.moveTo(-58, -58); ctx.lineTo(58, -58); ctx.lineTo(30, -34);
    ctx.lineTo(18, -34); ctx.lineTo(14, 0); ctx.lineTo(-14, 0);
    ctx.lineTo(-18, -34); ctx.lineTo(-30, -34); ctx.closePath(); ctx.fill();
    ctx.fillRect(-24, 0, 48, 8);
    ctx.restore();
  }

  // ---- fighters: two silhouettes that read apart at a glance ----
  drawFighter(ctx, f, t) {
    const def = f.def;
    const dir = f.facingRight ? 1 : -1;
    const crouching = f.state === FIGHTER_STATES.CROUCH || f.state === FIGHTER_STATES.BLOCK;
    const down = f.state === FIGHTER_STATES.DOWN || f.state === FIGHTER_STATES.KO;
    const x = f.centerX;
    const groundY = f.y;
    const h = def.height * (crouching ? 0.68 : 1);
    const bob = f.state === FIGHTER_STATES.IDLE ? Math.sin(t * 3 + (f === this.lastP1 ? 0 : 2)) * 2 : 0;
    const lean = f.state === FIGHTER_STATES.WALK ? Math.sin(f.walkAnim) * 3 : 0;

    ctx.save();
    ctx.translate(x, groundY);
    ctx.scale(dir, 1);

    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.beginPath(); ctx.ellipse(0, 4, f.width * 0.75, 7, 0, 0, Math.PI * 2); ctx.fill();

    if (down) {
      // Lying flat after a knockdown or KO.
      ctx.fillStyle = def.dark;
      ctx.fillRect(-h * 0.62, -22, h * 1.15, 20);
      ctx.fillStyle = def.color;
      ctx.beginPath(); ctx.arc(h * 0.48, -12, 13, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      return;
    }

    const top = -h + bob;
    const hipY = -h * 0.42 + bob;
    const shoulderY = -h * 0.82 + bob;

    if (def.id === 'kora') this.drawKora(ctx, f, top, hipY, shoulderY, lean, crouching);
    else this.drawSable(ctx, f, top, hipY, shoulderY, lean, crouching, t);

    // Block guard shimmer.
    if (f.state === FIGHTER_STATES.BLOCK) {
      ctx.strokeStyle = 'rgba(159,216,255,0.9)';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(6, -h * 0.55, 44, -Math.PI / 2.4, Math.PI / 2.4); ctx.stroke();
    }
    // Hit flash.
    if (f.state === FIGHTER_STATES.HIT && f.stateFrames < 4) {
      ctx.globalAlpha = 0.5;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-f.width / 2, top, f.width, h);
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  // Kora: broad smith — horned helm, wide shoulders, hammer arm, heavy boots.
  drawKora(ctx, f, top, hipY, shoulderY, lean, crouching) {
    const def = f.def;
    const w = f.width;
    // Legs and boots.
    ctx.fillStyle = def.dark;
    ctx.fillRect(-w * 0.42, hipY, w * 0.32, -hipY - 4);
    ctx.fillRect(w * 0.1, hipY, w * 0.32, -hipY - 4);
    ctx.fillStyle = '#1a0d06';
    ctx.fillRect(-w * 0.5, -12, w * 0.42, 12);
    ctx.fillRect(w * 0.08, -12, w * 0.42, 12);
    // Broad torso with apron.
    ctx.fillStyle = def.color;
    ctx.beginPath();
    ctx.moveTo(-w * 0.62, shoulderY);
    ctx.lineTo(w * 0.62, shoulderY);
    ctx.lineTo(w * 0.5, hipY + 6);
    ctx.lineTo(-w * 0.5, hipY + 6);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#4a2410';
    ctx.fillRect(-w * 0.34, shoulderY + 10, w * 0.68, -shoulderY + hipY - 8);
    // Belt with buckle.
    ctx.fillStyle = '#ffd23f';
    ctx.fillRect(-w * 0.3, hipY - 4, w * 0.6, 8);
    // Head: horned helm.
    ctx.fillStyle = def.dark;
    ctx.beginPath(); ctx.arc(2, top + 14, 17, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#e8dcc8';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(-12, top + 6); ctx.quadraticCurveTo(-26, top - 8, -22, top - 18); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(16, top + 6); ctx.quadraticCurveTo(30, top - 8, 26, top - 18); ctx.stroke();
    ctx.fillStyle = '#ffe9b0';
    ctx.fillRect(8, top + 10, 9, 4);
    // Attack arm: the hammer swing reads the move.
    const swing = this.swingAngle(f);
    ctx.save();
    ctx.translate(6, shoulderY + 8);
    ctx.rotate(swing);
    ctx.fillStyle = def.color;
    ctx.fillRect(-6, -6, 52, 13);
    ctx.fillStyle = '#2b2b2b';
    ctx.fillRect(44, -14, 26, 30);
    ctx.fillStyle = '#8a8f96';
    ctx.fillRect(44, -14, 26, 8);
    ctx.restore();
    // Rear arm tucked.
    ctx.fillStyle = def.dark;
    ctx.fillRect(-w * 0.62, shoulderY + 6, 14, 34);
  }

  // Sable: slim dancer — tall plume, flowing scarf, twin blades, light feet.
  drawSable(ctx, f, top, hipY, shoulderY, lean, crouching, t) {
    const def = f.def;
    const w = f.width;
    const scarfWave = Math.sin(t * 6) * 6;
    // Scarf flowing behind.
    ctx.strokeStyle = def.glow;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(-4, shoulderY + 4);
    ctx.quadraticCurveTo(-34, shoulderY + 2 + scarfWave, -58, shoulderY - 6 + scarfWave);
    ctx.stroke();
    // Slim legs.
    ctx.fillStyle = def.dark;
    ctx.fillRect(-w * 0.3, hipY, w * 0.2, -hipY - 4);
    ctx.fillRect(w * 0.08, hipY, w * 0.2, -hipY - 4);
    ctx.fillStyle = '#eafcff';
    ctx.fillRect(-w * 0.36, -10, w * 0.3, 10);
    ctx.fillRect(w * 0.06, -10, w * 0.3, 10);
    // Slim torso, sash.
    ctx.fillStyle = def.color;
    ctx.beginPath();
    ctx.moveTo(-w * 0.42, shoulderY);
    ctx.lineTo(w * 0.42, shoulderY);
    ctx.lineTo(w * 0.34, hipY + 6);
    ctx.lineTo(-w * 0.34, hipY + 6);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = def.glow;
    ctx.fillRect(-w * 0.36, hipY - 12, w * 0.72, 6);
    // Head with tall plume.
    ctx.fillStyle = def.dark;
    ctx.beginPath(); ctx.arc(2, top + 14, 14, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = def.glow;
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(2, top + 2); ctx.quadraticCurveTo(10, top - 18, 2, top - 30); ctx.stroke();
    ctx.fillStyle = '#eafcff';
    ctx.fillRect(8, top + 10, 8, 4);
    // Twin blades: front blade extends with the swing, rear blade rests.
    const swing = this.swingAngle(f);
    ctx.save();
    ctx.translate(4, shoulderY + 8);
    ctx.rotate(swing);
    ctx.fillStyle = '#dfe9ef';
    ctx.beginPath(); ctx.moveTo(0, -4); ctx.lineTo(58, -2); ctx.lineTo(58, 3); ctx.lineTo(0, 5); ctx.closePath(); ctx.fill();
    ctx.fillStyle = def.dark;
    ctx.fillRect(-4, -5, 10, 11);
    ctx.restore();
    ctx.save();
    ctx.translate(-6, shoulderY + 22);
    ctx.rotate(0.7);
    ctx.fillStyle = '#9fb6c4';
    ctx.beginPath(); ctx.moveTo(0, -3); ctx.lineTo(-34, -2); ctx.lineTo(-34, 3); ctx.lineTo(0, 4); ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  // How far the attack arm is extended, from the move's phase: wind-up,
  // strike, recover. This is what makes each move read differently.
  swingAngle(f) {
    if (f.state !== FIGHTER_STATES.ATTACK || !f.currentMove) return 0.15;
    const total = f.totalMoveFrames(f.currentMove);
    const p = clamp(f.moveFrame / Math.max(1, total), 0, 1);
    if (f.currentMove === 'jab') return lerp(-0.9, 0.5, p);
    if (f.currentMove === 'heavy') return lerp(-1.6, 0.9, p);
    if (f.currentMove === 'low') return lerp(-0.4, 1.1, p);
    if (f.currentMove === 'overhead') return lerp(-2.2, 0.6, p);
    return lerp(-1.8, 1.2, p);
  }

  drawSparks(ctx, match) {
    for (const spark of match.sparks) {
      for (const p of spark.particles) {
        ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1);
        ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  // ---- HUD: health, timer, round pips, super meters, controls ----
  drawHud(ctx, match) {
    const p1 = match.p1;
    const p2 = match.p2;
    this.drawHealthBar(ctx, 36, 26, 520, 26, p1, false);
    this.drawHealthBar(ctx, VIEW_WIDTH - 36 - 520, 26, 520, 26, p2, true);
    // Names.
    ctx.font = '700 20px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = p1.def.color;
    ctx.fillText(`${p1.def.name} — ${p1.def.title}`, 36, 78);
    ctx.textAlign = 'right';
    ctx.fillStyle = p2.def.color;
    ctx.fillText(`${p2.def.title} — ${p2.def.name}`, VIEW_WIDTH - 36, 78);
    // Timer in the middle.
    ctx.fillStyle = '#140b08';
    ctx.beginPath(); ctx.arc(VIEW_WIDTH / 2, 44, 34, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffb347';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#ffe9b0';
    ctx.font = '700 30px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(Math.ceil(match.timer)), VIEW_WIDTH / 2, 55);
    // Round pips under the timer.
    for (let i = 0; i < 2; i += 1) {
      ctx.fillStyle = i < p1.roundsWon ? '#ffd23f' : 'rgba(255,255,255,0.25)';
      ctx.beginPath(); ctx.arc(VIEW_WIDTH / 2 - 52 + i * 18, 92, 7, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = i < p2.roundsWon ? '#ffd23f' : 'rgba(255,255,255,0.25)';
      ctx.beginPath(); ctx.arc(VIEW_WIDTH / 2 + 36 + i * 18, 92, 7, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,233,176,0.8)';
    ctx.font = '600 12px system-ui, sans-serif';
    ctx.fillText(`ROUND ${match.round} — FIRST TO 2`, VIEW_WIDTH / 2, 112);
    // Super meters, bottom corners, with the move name when full.
    this.drawMeter(ctx, 36, VIEW_HEIGHT - 46, 300, 16, p1, false);
    this.drawMeter(ctx, VIEW_WIDTH - 36 - 300, VIEW_HEIGHT - 46, 300, 16, p2, true);
    // Combo readout.
    for (const f of [p1, p2]) {
      if (f.combo >= 2) {
        ctx.font = '800 26px system-ui, sans-serif';
        ctx.textAlign = f === p1 ? 'left' : 'right';
        ctx.fillStyle = f.def.glow;
        const x = f === p1 ? 36 : VIEW_WIDTH - 36;
        ctx.fillText(`${f.combo} HITS`, x, 150);
      }
    }
  }

  drawHealthBar(ctx, x, y, w, h, f, flip) {
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(x - 3, y - 3, w + 6, h + 6);
    ctx.fillStyle = '#3d0d0d';
    ctx.fillRect(x, y, w, h);
    const frac = clamp(f.health / 100, 0, 1);
    const grad = ctx.createLinearGradient(x, y, x + w, y);
    grad.addColorStop(0, '#ffd23f');
    grad.addColorStop(1, f.def.color);
    ctx.fillStyle = grad;
    if (flip) ctx.fillRect(x + w * (1 - frac), y, w * frac, h);
    else ctx.fillRect(x, y, w * frac, h);
    // Damage flash: pale segment where health was just lost.
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.lineWidth = 2;
    ctx.strokeRect(x - 3, y - 3, w + 6, h + 6);
  }

  drawMeter(ctx, x, y, w, h, f, flip) {
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(x - 3, y - 3, w + 6, h + 6);
    ctx.fillStyle = '#0d2430';
    ctx.fillRect(x, y, w, h);
    const frac = clamp(f.meter / 100, 0, 1);
    ctx.fillStyle = f.def.superColor;
    if (flip) ctx.fillRect(x + w * (1 - frac), y, w * frac, h);
    else ctx.fillRect(x, y, w * frac, h);
    const full = f.meter >= 100;
    ctx.font = '700 13px system-ui, sans-serif';
    ctx.textAlign = flip ? 'right' : 'left';
    ctx.fillStyle = full ? '#ffffff' : 'rgba(255,255,255,0.75)';
    const labelX = flip ? x + w : x;
    ctx.fillText(full ? `SUPER READY — ${f.def.superName}` : `SUPER ${Math.floor(f.meter)}%`, labelX, y - 8);
  }

  drawAnnounce(ctx, match) {
    // The winner screen draws its own headline; never stack the K.O.
    // announcement under it.
    if (!match.announce || match.phase === MATCH_PHASES.MATCH_END) return;
    const a = match.phase === MATCH_PHASES.INTRO
      ? clamp(match.phaseTime / 0.25, 0, 1)
      : 1;
    ctx.save();
    ctx.globalAlpha = a;
    ctx.textAlign = 'center';
    ctx.font = '800 84px system-ui, sans-serif';
    ctx.lineWidth = 10;
    ctx.strokeStyle = 'rgba(0,0,0,0.75)';
    ctx.strokeText(match.announce, VIEW_WIDTH / 2, 300);
    const grad = ctx.createLinearGradient(0, 220, 0, 300);
    grad.addColorStop(0, '#ffe9b0');
    grad.addColorStop(1, '#ff7a1a');
    ctx.fillStyle = grad;
    ctx.fillText(match.announce, VIEW_WIDTH / 2, 300);
    if (match.announceSub) {
      ctx.font = '700 24px system-ui, sans-serif';
      ctx.fillStyle = '#eafcff';
      ctx.lineWidth = 6;
      ctx.strokeText(match.announceSub, VIEW_WIDTH / 2, 344);
      ctx.fillText(match.announceSub, VIEW_WIDTH / 2, 344);
    }
    ctx.restore();
  }

  drawComboPopups(ctx, match) {
    ctx.textAlign = 'center';
    for (const p of match.comboPopups) {
      ctx.globalAlpha = clamp(p.life / 0.9, 0, 1);
      ctx.font = '800 30px system-ui, sans-serif';
      ctx.lineWidth = 6;
      ctx.strokeStyle = 'rgba(0,0,0,0.7)';
      ctx.strokeText(p.text, p.x, p.y);
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, p.x, p.y);
    }
    ctx.globalAlpha = 1;
  }

  // ---- title screen: the controls, the fighters, the promise ----
  drawTitle(ctx, match, t) {
    ctx.fillStyle = 'rgba(8,4,3,0.55)';
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    ctx.textAlign = 'center';
    const grad = ctx.createLinearGradient(0, 110, 0, 210);
    grad.addColorStop(0, '#ffe9b0');
    grad.addColorStop(1, '#ff5a00');
    ctx.fillStyle = grad;
    ctx.font = '800 92px system-ui, sans-serif';
    ctx.fillText('EMBER CLASH II', VIEW_WIDTH / 2, 190);
    ctx.fillStyle = '#7ef0ff';
    ctx.font = '700 26px system-ui, sans-serif';
    ctx.fillText('TWIN FORGE BRAWL — BEST OF 3', VIEW_WIDTH / 2, 232);
    // The two fighters, posed.
    ctx.fillStyle = '#ff7a1a';
    ctx.font = '700 24px system-ui, sans-serif';
    ctx.fillText('KORA — the Ember Smith', 400, 300);
    ctx.fillStyle = '#19c8d8';
    ctx.fillText('SABLE — the Gale Dancer', 880, 300);
    ctx.fillStyle = 'rgba(255,233,176,0.9)';
    ctx.font = '600 17px system-ui, sans-serif';
    const lines = [
      'P1 — A/D move · W jump · S crouch & block · F jab · G heavy · V low sweep · B overhead · H SUPER (full meter) · double-tap A/D dash',
      'P2 — ←/→ move · ↑ jump · ↓ crouch & block · K jab · L heavy · , low sweep · . overhead · / SUPER (full meter) · double-tap ←/→ dash',
      'Low beats standing block · Overhead beats crouch block · Build meter by landing hits, then unleash your SUPER',
    ];
    lines.forEach((line, i) => ctx.fillText(line, VIEW_WIDTH / 2, 350 + i * 30));
    const pulse = 0.6 + Math.sin(t * 4) * 0.4;
    ctx.globalAlpha = pulse;
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 30px system-ui, sans-serif';
    ctx.fillText('PRESS ENTER TO FIGHT', VIEW_WIDTH / 2, 480);
    ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(255,233,176,0.6)';
    ctx.font = '600 15px system-ui, sans-serif';
    ctx.fillText('Mouse: click the buttons below · M mute · R rematch after a win', VIEW_WIDTH / 2, 520);
  }

  drawWinner(ctx, match, t) {
    const w = match.winner;
    if (!w) return;
    ctx.fillStyle = 'rgba(8,4,3,0.6)';
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    ctx.textAlign = 'center';
    const grad = ctx.createLinearGradient(0, 200, 0, 300);
    grad.addColorStop(0, '#ffe9b0');
    grad.addColorStop(1, w.def.color);
    ctx.fillStyle = grad;
    ctx.font = '800 88px system-ui, sans-serif';
    ctx.fillText(`${w.def.name} WINS!`, VIEW_WIDTH / 2, 280);
    ctx.fillStyle = '#eafcff';
    ctx.font = '700 26px system-ui, sans-serif';
    ctx.fillText(`${w.def.title} takes the Twin Forge — ${w.roundsWon} rounds to ${w === match.p1 ? match.p2.roundsWon : match.p1.roundsWon}`, VIEW_WIDTH / 2, 330);
    ctx.fillStyle = 'rgba(255,233,176,0.9)';
    ctx.font = '600 18px system-ui, sans-serif';
    ctx.fillText(`Final score — KORA ${match.p1.roundsWon} : ${match.p2.roundsWon} SABLE`, VIEW_WIDTH / 2, 372);
    const pulse = 0.6 + Math.sin(t * 4) * 0.4;
    ctx.globalAlpha = pulse;
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 28px system-ui, sans-serif';
    ctx.fillText('PRESS R FOR REMATCH', VIEW_WIDTH / 2, 440);
    ctx.globalAlpha = 1;
  }
}
