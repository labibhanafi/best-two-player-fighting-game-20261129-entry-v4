// Ember Clash IV — the fighters' bodies. One job: paint each of the six
// fighters as a silhouette that reads apart at a glance — Kora's horned
// helm and hammer, Sable's plume and twin blades, Ghor's hunched bulk and
// iron gauntlets, Zia's crest and long spear, Rook's tower shield and
// Vex's chain whip — with the attack arm posed by the move's phase, so
// every move reads differently.
import { FIGHTER_STATES } from './fighter.js';

function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
function lerp(a, b, t) { return a + (b - a) * t; }

/** How far the attack arm is extended, from the move's phase: wind-up,
 * strike, recover. This is what makes each move read differently. */
export function swingAngleFor(f) {
  // A parry holds the guard arm high and still.
  if (f.state === FIGHTER_STATES.PARRY) return -1.4;
  if (f.state !== FIGHTER_STATES.ATTACK || !f.currentMove) return 0.15;
  const total = f.totalMoveFrames(f.currentMove);
  const p = clamp(f.moveFrame / Math.max(1, total), 0, 1);
  switch (f.currentMove) {
    case 'jab': return lerp(-0.9, 0.5, p);
    case 'heavy': return lerp(-1.6, 0.9, p);
    case 'low': return lerp(-0.4, 1.1, p);
    case 'overhead': return lerp(-2.2, 0.6, p);
    case 'throw': return lerp(-0.2, 0.8, p);
    default: return lerp(-1.8, 1.2, p);
  }
}

/** 0 at rest, 1 at the strike's full extension — spear thrusts and gauntlet
 * punches translate along the facing direction by this much. */
export function strikeExtension(f) {
  if (f.state !== FIGHTER_STATES.ATTACK || !f.currentMove) return 0;
  const total = f.totalMoveFrames(f.currentMove);
  const p = clamp(f.moveFrame / Math.max(1, total), 0, 1);
  return Math.sin(Math.min(1, p * 1.15) * Math.PI);
}

/** Paint one fighter, already translated to (centerX, groundY) and scaled
 * to face its direction. `pose` carries the shared body landmarks. */
export function paintFighter(ctx, f, pose) {
  switch (f.def.id) {
    case 'kora': paintKora(ctx, f, pose); break;
    case 'sable': paintSable(ctx, f, pose); break;
    case 'ghor': paintGhor(ctx, f, pose); break;
    case 'rook': paintRook(ctx, f, pose); break;
    case 'vex': paintVex(ctx, f, pose); break;
    default: paintZia(ctx, f, pose); break;
  }
}

// Kora: broad smith — horned helm, wide shoulders, hammer arm, heavy boots.
function paintKora(ctx, f, pose) {
  const def = f.def;
  const w = f.width;
  const { top, hipY, shoulderY } = pose;
  ctx.fillStyle = def.dark;
  ctx.fillRect(-w * 0.42, hipY, w * 0.32, -hipY - 4);
  ctx.fillRect(w * 0.1, hipY, w * 0.32, -hipY - 4);
  ctx.fillStyle = '#1a0d06';
  ctx.fillRect(-w * 0.5, -12, w * 0.42, 12);
  ctx.fillRect(w * 0.08, -12, w * 0.42, 12);
  // Broad torso with a smith's apron.
  ctx.fillStyle = def.color;
  ctx.beginPath();
  ctx.moveTo(-w * 0.62, shoulderY);
  ctx.lineTo(w * 0.62, shoulderY);
  ctx.lineTo(w * 0.5, hipY + 6);
  ctx.lineTo(-w * 0.5, hipY + 6);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#4a2410';
  ctx.fillRect(-w * 0.34, shoulderY + 10, w * 0.68, -shoulderY + hipY - 8);
  ctx.fillStyle = '#ffd23f';
  ctx.fillRect(-w * 0.3, hipY - 4, w * 0.6, 8);
  // Head: horned helm over a determined face.
  ctx.fillStyle = def.dark;
  ctx.beginPath(); ctx.arc(2, top + 14, 17, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#e8dcc8';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(-12, top + 6); ctx.quadraticCurveTo(-26, top - 8, -22, top - 18); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(16, top + 6); ctx.quadraticCurveTo(30, top - 8, 26, top - 18); ctx.stroke();
  ctx.fillStyle = '#ffe9b0';
  ctx.fillRect(8, top + 10, 9, 4);
  // The hammer arm: its swing reads the move.
  ctx.save();
  ctx.translate(6, shoulderY + 8);
  ctx.rotate(swingAngleFor(f));
  ctx.fillStyle = def.color;
  ctx.fillRect(-6, -6, 52, 13);
  ctx.fillStyle = '#2b2b2b';
  ctx.fillRect(44, -14, 26, 30);
  ctx.fillStyle = '#8a8f96';
  ctx.fillRect(44, -14, 26, 8);
  ctx.restore();
  ctx.fillStyle = def.dark;
  ctx.fillRect(-w * 0.62, shoulderY + 6, 14, 34);
}

// Sable: slim dancer — tall plume, flowing scarf, twin blades, light feet.
function paintSable(ctx, f, pose) {
  const def = f.def;
  const w = f.width;
  const { top, hipY, shoulderY, t } = pose;
  const scarfWave = Math.sin(t * 6) * 6;
  ctx.strokeStyle = def.glow;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(-4, shoulderY + 4);
  ctx.quadraticCurveTo(-34, shoulderY + 2 + scarfWave, -58, shoulderY - 6 + scarfWave);
  ctx.stroke();
  ctx.fillStyle = def.dark;
  ctx.fillRect(-w * 0.3, hipY, w * 0.2, -hipY - 4);
  ctx.fillRect(w * 0.08, hipY, w * 0.2, -hipY - 4);
  ctx.fillStyle = '#eafcff';
  ctx.fillRect(-w * 0.36, -10, w * 0.3, 10);
  ctx.fillRect(w * 0.06, -10, w * 0.3, 10);
  // Slim torso with a bright sash.
  ctx.fillStyle = def.color;
  ctx.beginPath();
  ctx.moveTo(-w * 0.42, shoulderY);
  ctx.lineTo(w * 0.42, shoulderY);
  ctx.lineTo(w * 0.34, hipY + 6);
  ctx.lineTo(-w * 0.34, hipY + 6);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = def.glow;
  ctx.fillRect(-w * 0.36, hipY - 12, w * 0.72, 6);
  // Head with a tall plume.
  ctx.fillStyle = def.dark;
  ctx.beginPath(); ctx.arc(2, top + 14, 14, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = def.glow;
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(2, top + 2); ctx.quadraticCurveTo(10, top - 18, 2, top - 30); ctx.stroke();
  ctx.fillStyle = '#eafcff';
  ctx.fillRect(8, top + 10, 8, 4);
  // Twin blades: the front blade rides the swing, the rear one rests.
  ctx.save();
  ctx.translate(4, shoulderY + 8);
  ctx.rotate(swingAngleFor(f));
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

// Ghor: the brute — hunched shoulders wider than the torso is tall, a bald
// dome with a heavy brow, and iron gauntlets that swell on the strike.
function paintGhor(ctx, f, pose) {
  const def = f.def;
  const w = f.width;
  const { top, hipY, shoulderY } = pose;
  const ext = strikeExtension(f);
  // Short, thick legs in ash-grey wraps.
  ctx.fillStyle = def.dark;
  ctx.fillRect(-w * 0.4, hipY, w * 0.3, -hipY - 4);
  ctx.fillRect(w * 0.12, hipY, w * 0.3, -hipY - 4);
  ctx.fillStyle = '#120a08';
  ctx.fillRect(-w * 0.48, -13, w * 0.44, 13);
  ctx.fillRect(w * 0.08, -13, w * 0.44, 13);
  // The hunch: a torso that leans forward over the fight.
  ctx.fillStyle = def.color;
  ctx.beginPath();
  ctx.moveTo(-w * 0.58, shoulderY + 16);
  ctx.lineTo(w * 0.66, shoulderY);
  ctx.lineTo(w * 0.56, hipY + 6);
  ctx.lineTo(-w * 0.48, hipY + 6);
  ctx.closePath(); ctx.fill();
  // Shoulder plates, cracked and riveted.
  ctx.fillStyle = def.dark;
  ctx.beginPath(); ctx.arc(w * 0.34, shoulderY + 4, 26, Math.PI, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(-w * 0.36, shoulderY + 12, 20, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillStyle = def.glow;
  ctx.fillRect(w * 0.3, shoulderY - 8, 5, 5);
  ctx.fillRect(-w * 0.4, shoulderY + 2, 5, 5);
  // Bald dome, heavy brow, jaw set forward.
  ctx.fillStyle = def.color;
  ctx.beginPath(); ctx.arc(14, top + 20, 16, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = def.dark;
  ctx.fillRect(2, top + 12, 26, 7);
  ctx.fillStyle = '#ffe9b0';
  ctx.fillRect(22, top + 22, 8, 4);
  ctx.fillStyle = def.dark;
  ctx.fillRect(16, top + 32, 16, 6);
  // Rear gauntlet hangs low and huge.
  ctx.fillStyle = '#2b2b2b';
  ctx.beginPath(); ctx.arc(-w * 0.42, hipY - 6, 17, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#8a8f96';
  ctx.fillRect(-w * 0.42 - 15, hipY - 24, 30, 8);
  // Front gauntlet: rides the swing and lunges on the strike.
  ctx.save();
  ctx.translate(10 + ext * 26, shoulderY + 16);
  ctx.rotate(swingAngleFor(f) * 0.8);
  ctx.fillStyle = def.color;
  ctx.fillRect(-8, -8, 40, 17);
  ctx.fillStyle = '#2b2b2b';
  ctx.beginPath(); ctx.arc(38, 0, 20 + ext * 5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#8a8f96';
  ctx.fillRect(22, -20 - ext * 5, 32, 9);
  ctx.fillStyle = def.glow;
  ctx.fillRect(30, -4, 14, 5);
  ctx.restore();
}

// Zia: the lancer — slim and tall, crested helm, a cape at her back, and a
// spear whose thrust carries the longest reach in the game.
function paintZia(ctx, f, pose) {
  const def = f.def;
  const w = f.width;
  const { top, hipY, shoulderY, t } = pose;
  const ext = strikeExtension(f);
  // Cape flowing behind, tip fluttering.
  const flutter = Math.sin(t * 5 + 1) * 5;
  ctx.fillStyle = def.dark;
  ctx.beginPath();
  ctx.moveTo(-6, shoulderY);
  ctx.quadraticCurveTo(-52, (shoulderY + hipY) / 2 + flutter, -44, hipY + 26 + flutter);
  ctx.lineTo(-14, hipY + 10);
  ctx.quadraticCurveTo(-20, shoulderY + 20, -6, shoulderY);
  ctx.fill();
  // Long legs, gold-trimmed boots.
  ctx.fillStyle = def.dark;
  ctx.fillRect(-w * 0.32, hipY, w * 0.22, -hipY - 4);
  ctx.fillRect(w * 0.1, hipY, w * 0.22, -hipY - 4);
  ctx.fillStyle = '#ffd23f';
  ctx.fillRect(-w * 0.38, -11, w * 0.32, 11);
  ctx.fillRect(w * 0.06, -11, w * 0.32, 11);
  // Slim torso with a storm sigil.
  ctx.fillStyle = def.color;
  ctx.beginPath();
  ctx.moveTo(-w * 0.44, shoulderY);
  ctx.lineTo(w * 0.44, shoulderY);
  ctx.lineTo(w * 0.36, hipY + 6);
  ctx.lineTo(-w * 0.36, hipY + 6);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = def.glow;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, shoulderY + 12);
  ctx.lineTo(-7, shoulderY + 30);
  ctx.lineTo(2, shoulderY + 30);
  ctx.lineTo(-4, shoulderY + 46);
  ctx.stroke();
  // Head: crested helm, plume sweeping back.
  ctx.fillStyle = def.dark;
  ctx.beginPath(); ctx.arc(2, top + 14, 15, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = def.glow;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-8, top + 2);
  ctx.quadraticCurveTo(-24, top - 12, -38, top - 8 + flutter * 0.4);
  ctx.stroke();
  ctx.fillStyle = '#eafcff';
  ctx.fillRect(9, top + 11, 8, 4);
  // The spear: two hands on the shaft, thrusting with the strike.
  ctx.save();
  ctx.translate(2 + ext * 34, shoulderY + 14);
  ctx.rotate(swingAngleFor(f) * 0.35);
  ctx.fillStyle = '#5a4028';
  ctx.fillRect(-52, -3, 148, 6);
  ctx.fillStyle = '#dfe9ef';
  ctx.beginPath();
  ctx.moveTo(96, -8); ctx.lineTo(126, 0); ctx.lineTo(96, 8); ctx.closePath(); ctx.fill();
  ctx.fillStyle = def.glow;
  ctx.fillRect(88, -5, 9, 10);
  // Hands on the shaft.
  ctx.fillStyle = def.color;
  ctx.beginPath(); ctx.arc(6, 0, 7, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(44, 0, 7, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // Rear arm back for balance.
  ctx.fillStyle = def.dark;
  ctx.save();
  ctx.translate(-8, shoulderY + 10);
  ctx.rotate(0.9);
  ctx.fillRect(-5, -5, 34, 10);
  ctx.restore();
}

// Rook: the bulwark — a walking wall. Massive pauldrons, a breastplate
// banded in gold, and a tower shield that covers his whole front. The
// shield arm bashes on the swing; on a throw both arms reach in to grab.
function paintRook(ctx, f, pose) {
  const def = f.def;
  const w = f.width;
  const { top, hipY, shoulderY } = pose;
  const ext = strikeExtension(f);
  // Thick armoured boots and greaves.
  ctx.fillStyle = def.dark;
  ctx.fillRect(-w * 0.42, hipY, w * 0.3, -hipY - 4);
  ctx.fillRect(w * 0.12, hipY, w * 0.3, -hipY - 4);
  ctx.fillStyle = '#241a08';
  ctx.fillRect(-w * 0.5, -13, w * 0.46, 13);
  ctx.fillRect(w * 0.06, -13, w * 0.46, 13);
  // The widest torso in the game, banded in gold.
  ctx.fillStyle = def.color;
  ctx.beginPath();
  ctx.moveTo(-w * 0.66, shoulderY);
  ctx.lineTo(w * 0.66, shoulderY);
  ctx.lineTo(w * 0.54, hipY + 6);
  ctx.lineTo(-w * 0.54, hipY + 6);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = def.glow;
  ctx.fillRect(-w * 0.58, shoulderY + 22, w * 1.16, 6);
  ctx.fillRect(-w * 0.58, hipY - 18, w * 1.16, 6);
  // Pauldrons like roof tiles.
  ctx.fillStyle = def.dark;
  ctx.beginPath(); ctx.arc(w * 0.42, shoulderY + 2, 30, Math.PI, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(-w * 0.44, shoulderY + 10, 24, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillStyle = def.glow;
  ctx.fillRect(w * 0.38, shoulderY - 12, 6, 6);
  ctx.fillRect(-w * 0.48, shoulderY - 2, 6, 6);
  // Helm: a small flat-topped helm with a gold crest.
  ctx.fillStyle = def.dark;
  ctx.fillRect(-12, top + 2, 30, 26);
  ctx.fillStyle = def.glow;
  ctx.fillRect(-4, top - 8, 14, 10);
  ctx.fillStyle = '#ffe9b0';
  ctx.fillRect(10, top + 14, 8, 4);
  // The tower shield: full front, gold boss in the middle. It bashes
  // forward on the swing and lunges on a throw.
  ctx.save();
  ctx.translate(16 + ext * 22, shoulderY + 8);
  ctx.rotate(swingAngleFor(f) * 0.5);
  ctx.fillStyle = '#3a2c10';
  ctx.beginPath();
  ctx.moveTo(-6, -52);
  ctx.lineTo(26, -52);
  ctx.lineTo(30, 30);
  ctx.lineTo(10, 62);
  ctx.lineTo(-6, 30);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = def.glow;
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.fillStyle = def.glow;
  ctx.beginPath(); ctx.arc(10, 4, 10, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // Rear fist, held low and ready.
  ctx.fillStyle = def.dark;
  ctx.beginPath(); ctx.arc(-w * 0.4, hipY - 10, 16, 0, Math.PI * 2); ctx.fill();
}

// Vex: the storm siren — slim and tall, magenta ribbons trailing, a
// sweeping crest of hair, and a chain whip whose spiked orb flies out
// with the strike and snaps back on the recovery.
function paintVex(ctx, f, pose) {
  const def = f.def;
  const w = f.width;
  const { top, hipY, shoulderY, t } = pose;
  const ext = strikeExtension(f);
  const ribbonWave = Math.sin(t * 7 + 2) * 7;
  // Ribbons trailing behind, tipped in glow.
  ctx.strokeStyle = def.glow;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(-4, shoulderY + 2);
  ctx.quadraticCurveTo(-36, shoulderY + ribbonWave, -62, shoulderY - 14 + ribbonWave);
  ctx.stroke();
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-2, shoulderY + 18);
  ctx.quadraticCurveTo(-30, hipY - 10 + ribbonWave, -52, hipY - 26 + ribbonWave);
  ctx.stroke();
  // Long legs, heeled boots.
  ctx.fillStyle = def.dark;
  ctx.fillRect(-w * 0.3, hipY, w * 0.2, -hipY - 4);
  ctx.fillRect(w * 0.08, hipY, w * 0.2, -hipY - 4);
  ctx.fillStyle = '#eafcff';
  ctx.fillRect(-w * 0.36, -10, w * 0.3, 10);
  ctx.fillRect(w * 0.06, -10, w * 0.3, 10);
  // Slim torso with a glowing storm sigil.
  ctx.fillStyle = def.color;
  ctx.beginPath();
  ctx.moveTo(-w * 0.44, shoulderY);
  ctx.lineTo(w * 0.44, shoulderY);
  ctx.lineTo(w * 0.36, hipY + 6);
  ctx.lineTo(-w * 0.36, hipY + 6);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = def.glow;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, shoulderY + 10);
  ctx.lineTo(-6, shoulderY + 28);
  ctx.lineTo(3, shoulderY + 28);
  ctx.lineTo(-3, shoulderY + 44);
  ctx.stroke();
  // Head: sweeping hair crest and a circlet.
  ctx.fillStyle = def.dark;
  ctx.beginPath(); ctx.arc(2, top + 14, 14, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = def.color;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-6, top + 4);
  ctx.quadraticCurveTo(-30, top - 16, -46, top - 6 + ribbonWave * 0.4);
  ctx.stroke();
  ctx.fillStyle = def.glow;
  ctx.fillRect(-8, top + 8, 16, 4);
  ctx.fillStyle = '#eafcff';
  ctx.fillRect(8, top + 10, 8, 4);
  // The chain whip: links unspooling from her hand, the spiked orb at
  // the end flying with the strike.
  ctx.save();
  ctx.translate(4, shoulderY + 10);
  ctx.rotate(swingAngleFor(f) * 0.4);
  ctx.strokeStyle = '#c9ccd4';
  ctx.lineWidth = 3;
  const chainLen = 34 + ext * 66;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(chainLen, -6 - ext * 8);
  ctx.stroke();
  ctx.fillStyle = '#8a8f96';
  for (let i = 1; i <= 4; i += 1) {
    ctx.beginPath(); ctx.arc((chainLen * i) / 5, (-6 - ext * 8) * (i / 5), 3, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = def.color;
  ctx.beginPath(); ctx.arc(chainLen + 6, -8 - ext * 8, 9 + ext * 3, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = def.glow;
  ctx.beginPath(); ctx.arc(chainLen + 6, -8 - ext * 8, 4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
