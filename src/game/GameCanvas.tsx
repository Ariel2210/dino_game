import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef } from 'react';
import type { AvatarId, GameStatus, PlayerAvatar } from '../types';
import { readSettings, subscribeSettings } from '../lib/settings';
import { playSfx, unlockAudio } from '../lib/audio';
import { nextPattern, type SpawnStep } from './patterns';

const WIDTH = 960;
const HEIGHT = 360;
const GROUND = 292;

interface Obstacle { x: number; width: number; height: number; kind: 'crystal' | 'monolith' | 'drone'; passed: boolean }
interface Particle { x: number; y: number; vx: number; vy: number; life: number; maxLife: number; size: number }
interface Runner { y: number; vy: number; onGround: boolean; runCycle: number; ducking: boolean }

export interface GameCanvasHandle {
  start: () => void;
  pause: () => void;
  resume: () => void;
  duck: (held: boolean) => void;
}

interface Props {
  avatar: PlayerAvatar;
  onStatus: (status: GameStatus) => void;
  onScore: (score: number) => void;
  onGameOver: (score: number) => void;
}

function roundedRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function drawAvatar(ctx: CanvasRenderingContext2D, avatarId: AvatarId, color: string, x: number, bottom: number, cycle: number, airborne: boolean, ducking: boolean): void {
  const gait = airborne || ducking ? 0 : Math.sin(cycle * 2.4);
  const gait2 = airborne || ducking ? 0 : Math.sin(cycle * 2.4 + 1.2);
  const bob = airborne || ducking ? 0 : Math.sin(cycle) * 2.2 + gait2 * 0.35;
  const top = bottom - 57 + bob;
  const tilt = airborne || ducking ? 0 : gait * 0.045;
  ctx.save();
  if (ducking) {
    ctx.translate(0, bottom);
    ctx.scale(1, 0.62);
    ctx.translate(0, -bottom);
  }
  ctx.translate(x, top);
  ctx.rotate(tilt);
  ctx.fillStyle = 'rgba(8, 12, 24, .20)';
  ctx.beginPath(); ctx.ellipse(28, 63 - bob, 25, 5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = color;
  if (avatarId === 'comet') {
    ctx.beginPath(); ctx.moveTo(7, 34); ctx.quadraticCurveTo(0, 16, 18, 8); ctx.quadraticCurveTo(42, -3, 52, 18); ctx.quadraticCurveTo(62, 38, 45, 51); ctx.quadraticCurveTo(20, 61, 7, 34); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.moveTo(10, 42); ctx.lineTo(-7, 54); ctx.lineTo(18, 48); ctx.fill();
  } else if (avatarId === 'ember') {
    ctx.beginPath(); ctx.moveTo(6, 53); ctx.quadraticCurveTo(0, 31, 11, 17); ctx.lineTo(18, 23); ctx.lineTo(28, 2); ctx.lineTo(36, 20); ctx.lineTo(49, 10); ctx.quadraticCurveTo(62, 43, 46, 54); ctx.quadraticCurveTo(24, 65, 6, 53); ctx.fill();
  } else if (avatarId === 'moss') {
    ctx.beginPath(); ctx.ellipse(28, 33, 22, 28, -.22, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(18,54,45,.45)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(28, 52); ctx.quadraticCurveTo(36, 28, 28, 13); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(16, 18, 10, 5, -.6, 0, Math.PI * 2); ctx.fill();
  } else if (avatarId === 'byte') {
    roundedRect(ctx, 7, 7, 43, 48, 11); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.25)'; roundedRect(ctx, 13, 13, 31, 8, 4); ctx.fill();
    ctx.strokeStyle = color; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(15, 54); ctx.lineTo(11, 62); ctx.moveTo(42, 54); ctx.lineTo(46, 62); ctx.stroke();
  } else if (avatarId === 'luna') {
    ctx.beginPath(); ctx.arc(28, 31, 26, -.9, 2.45); ctx.quadraticCurveTo(47, 54, 53, 33); ctx.quadraticCurveTo(43, 4, 28, 5); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.3)'; ctx.beginPath(); ctx.arc(20, 19, 5, 0, Math.PI * 2); ctx.fill();
  } else if (avatarId === 'pebble') {
    ctx.beginPath(); ctx.moveTo(6, 49); ctx.lineTo(10, 19); ctx.lineTo(26, 7); ctx.lineTo(48, 14); ctx.lineTo(54, 43); ctx.lineTo(42, 57); ctx.lineTo(15, 57); ctx.closePath(); ctx.fill();
  } else if (avatarId === 'volt') {
    ctx.beginPath(); ctx.moveTo(32, 2); ctx.lineTo(8, 34); ctx.lineTo(25, 34); ctx.lineTo(18, 61); ctx.lineTo(51, 23); ctx.lineTo(33, 23); ctx.closePath(); ctx.fill();
  } else {
    ctx.beginPath(); ctx.ellipse(28, 34, 23, 25, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = color; ctx.beginPath(); ctx.arc(17, 10, 9, 0, Math.PI * 2); ctx.arc(39, 10, 9, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#17212a';
  if (avatarId !== 'volt') {
    ctx.beginPath(); ctx.ellipse(20, 32, 2.5, 3.5, 0, 0, Math.PI * 2); ctx.ellipse(36, 32, 2.5, 3.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#17212a'; ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(28, 37, 5, .15, Math.PI - .15); ctx.stroke();
  }
  if (avatarId === 'sprout') {
    ctx.fillStyle = '#9ddd73'; ctx.beginPath(); ctx.ellipse(25, 1, 8, 4, -.6, 0, Math.PI * 2); ctx.ellipse(34, 0, 7, 4, .55, 0, Math.PI * 2); ctx.fill();
  }
  if (avatarId === 'comet') {
    ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.beginPath(); ctx.arc(45, 15, 3, 0, Math.PI * 2); ctx.fill();
  }
  if (avatarId === 'byte') {
    ctx.fillStyle = '#17212a'; roundedRect(ctx, 15, 26, 9, 5, 2); roundedRect(ctx, 34, 26, 9, 5, 2); ctx.fill();
  }
  ctx.strokeStyle = color; ctx.lineWidth = 5; ctx.lineCap = 'round';
  const foot = gait * 5.2;
  const foot2 = gait2 * 2.2;
  ctx.beginPath(); ctx.moveTo(18, 53); ctx.lineTo(14 + (airborne ? 0 : foot), 61 + (airborne ? 0 : foot2 * 0.25)); ctx.moveTo(38, 53); ctx.lineTo(42 - (airborne ? 0 : foot), 61 - (airborne ? 0 : foot2 * 0.25)); ctx.stroke();
  ctx.restore();
}

function drawObstacle(ctx: CanvasRenderingContext2D, item: Obstacle, elapsed: number): void {
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(item.x + item.width * 0.5, GROUND + 2, Math.max(10, item.width * 0.42), 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  if (item.kind === 'crystal') {
    const gradient = ctx.createLinearGradient(item.x, GROUND - item.height, item.x + item.width, GROUND);
    gradient.addColorStop(0, '#ffbc87'); gradient.addColorStop(1, '#fa718f');
    ctx.fillStyle = gradient;
    ctx.beginPath(); ctx.moveTo(item.x + item.width / 2, GROUND - item.height); ctx.lineTo(item.x + item.width, GROUND - 12); ctx.lineTo(item.x + item.width - 8, GROUND); ctx.lineTo(item.x + 7, GROUND); ctx.lineTo(item.x, GROUND - 10); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(60,20,30,0.65)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.32)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(item.x + item.width / 2, GROUND - item.height + 8); ctx.lineTo(item.x + 15, GROUND - 4); ctx.stroke();
  } else if (item.kind === 'monolith') {
    ctx.fillStyle = '#6d7296'; roundedRect(ctx, item.x, GROUND - item.height, item.width, item.height, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(20,22,40,0.75)'; ctx.lineWidth = 2; roundedRect(ctx, item.x, GROUND - item.height, item.width, item.height, 7); ctx.stroke();
    ctx.fillStyle = 'rgba(177,183,255,.55)'; roundedRect(ctx, item.x + 7, GROUND - item.height + 9, 5, item.height - 18, 3); ctx.fill();
    ctx.fillStyle = '#b4a8ff'; ctx.beginPath(); ctx.arc(item.x + item.width / 2, GROUND - item.height + 13, 3, 0, Math.PI * 2); ctx.fill();
  } else {
    const bob = Math.sin(elapsed * 3 + item.x) * 5;
    ctx.translate(0, bob);
    ctx.fillStyle = '#98d9d1'; roundedRect(ctx, item.x, GROUND - item.height - 9, item.width, 21, 10); ctx.fill();
    ctx.strokeStyle = 'rgba(12,30,40,0.75)'; ctx.lineWidth = 2; roundedRect(ctx, item.x, GROUND - item.height - 9, item.width, 21, 10); ctx.stroke();
    ctx.fillStyle = '#192a36'; ctx.beginPath(); ctx.arc(item.x + 13, GROUND - item.height + 1, 3, 0, Math.PI * 2); ctx.arc(item.x + item.width - 13, GROUND - item.height + 1, 3, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#98d9d1'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(item.x + 10, GROUND - item.height + 10); ctx.lineTo(item.x + 2, GROUND - item.height + 18); ctx.moveTo(item.x + item.width - 10, GROUND - item.height + 10); ctx.lineTo(item.x + item.width - 2, GROUND - item.height + 18); ctx.stroke();
  }
  ctx.restore();
}

export const GameCanvas = forwardRef<GameCanvasHandle, Props>(function GameCanvas({ avatar, onStatus, onScore, onGameOver }, ref) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const avatarRef = useRef(avatar);
  const statusRef = useRef<GameStatus>('ready');
  const settingsRef = useRef(readSettings());
  const runner = useRef<Runner>({ y: GROUND, vy: 0, onGround: true, runCycle: 0, ducking: false });
  const duckHeld = useRef(false);
  const obstacles = useRef<Obstacle[]>([]);
  const particles = useRef<Particle[]>([]);
  const distance = useRef(0);
  const score = useRef(0);
  const speed = useRef(370);
  const spawnTimer = useRef(1.05);
  const elapsed = useRef(0);
  const lastFrame = useRef(0);
  const lastScoreEmit = useRef(0);
  const traumaRef = useRef(0);
  const freezeRemainingRef = useRef(0);
  const squashRef = useRef(0);
  const shakeTimeRef = useRef(0);
  const patternQueueRef = useRef<SpawnStep[]>([]);
  const lastMilestoneRef = useRef(0);

  useEffect(() => { avatarRef.current = avatar; }, [avatar]);

  useEffect(() => {
    const unsubscribe = subscribeSettings((next) => {
      settingsRef.current = next;
    });
    return unsubscribe;
  }, []);

  const setStatus = useCallback((status: GameStatus) => {
    statusRef.current = status;
    onStatus(status);
  }, [onStatus]);

  const start = useCallback(() => {
    unlockAudio();
    runner.current = { y: GROUND, vy: 0, onGround: true, runCycle: 0, ducking: false };
    duckHeld.current = false;
    obstacles.current = [];
    particles.current = [];
    distance.current = 0;
    score.current = 0;
    speed.current = 370;
    spawnTimer.current = 0.8;
    elapsed.current = 0;
    lastScoreEmit.current = 0;
    traumaRef.current = 0;
    freezeRemainingRef.current = 0;
    squashRef.current = 0;
    shakeTimeRef.current = 0;
    patternQueueRef.current = [];
    lastMilestoneRef.current = 0;
    onScore(0);
    setStatus('running');
  }, [onScore, setStatus]);

  const pause = useCallback(() => { if (statusRef.current === 'running') setStatus('paused'); }, [setStatus]);
  const resume = useCallback(() => { if (statusRef.current === 'paused') setStatus('running'); }, [setStatus]);
  const duck = useCallback((held: boolean) => { duckHeld.current = held; }, []);
  useImperativeHandle(ref, () => ({ start, pause, resume, duck }), [start, pause, resume, duck]);

  const jump = useCallback(() => {
    if (statusRef.current !== 'running' || !runner.current.onGround || duckHeld.current) return;
    unlockAudio();
    runner.current.vy = -690;
    runner.current.onGround = false;
    if (!settingsRef.current.muted) {
      playSfx('jump');
    }
    if (!settingsRef.current.reducedMotion) {
      traumaRef.current = Math.min(1, traumaRef.current + 0.12);
      squashRef.current = -0.16;
    }
    for (let i = 0; i < 7; i += 1) particles.current.push({ x: 148 + Math.random() * 18, y: GROUND - 3, vx: -40 - Math.random() * 100, vy: -20 - Math.random() * 65, life: .35, maxLife: .35, size: 2 + Math.random() * 3 });
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    let frame = 0;

    const draw = (dt: number) => {
      const t = elapsed.current;
      const running = statusRef.current === 'running';
      const reducedMotion = settingsRef.current.reducedMotion;
      let simDt = dt;
      if (freezeRemainingRef.current > 0) {
        freezeRemainingRef.current = Math.max(0, freezeRemainingRef.current - dt);
        simDt = 0;
      }
      if (running) {
        const wasOnGround = runner.current.onGround;
        runner.current.ducking = duckHeld.current && runner.current.onGround;
        if (duckHeld.current && !runner.current.onGround && runner.current.vy < 520) runner.current.vy += 900 * simDt;
        elapsed.current += simDt;
        const currentSpeed = speed.current;
        distance.current += currentSpeed * simDt;
        score.current = Math.floor(distance.current / 8);
        speed.current = Math.min(740, 370 + score.current * 0.065);
        runner.current.vy += 1850 * simDt;
        runner.current.y += runner.current.vy * simDt;
        if (runner.current.y >= GROUND) {
          runner.current.y = GROUND;
          runner.current.vy = 0;
          runner.current.onGround = true;
          if (!wasOnGround && !reducedMotion) {
            squashRef.current = 0.2;
            traumaRef.current = Math.min(1, traumaRef.current + 0.22);
          }
          if (!wasOnGround) {
            if (!settingsRef.current.muted) {
              playSfx('land');
            }
          }
        } else {
          runner.current.onGround = false;
        }
        runner.current.runCycle += simDt * (currentSpeed / 40);
        spawnTimer.current -= simDt;
        if (spawnTimer.current <= 0) {
          if (patternQueueRef.current.length === 0) {
            const seq = nextPattern(score.current);
            patternQueueRef.current = seq.slice(1);
            const first = seq[0];
            if (first) {
              const kind = first.kind;
              const dimensions = kind === 'crystal'
                ? { width: 30 + Math.random() * 12, height: 38 + Math.random() * 25 }
                : kind === 'monolith'
                  ? { width: 28 + Math.random() * 15, height: 48 + Math.random() * 24 }
                  : { width: 58, height: 50 + Math.random() * 8 };
              obstacles.current.push({ x: WIDTH + 30, width: dimensions.width, height: dimensions.height, kind, passed: false });
              spawnTimer.current = score.current < 60
                ? Math.max(0.68, 1.32 - score.current / 2000) + Math.random() * 0.35
                : Math.max(0.95, first.delay);
            } else {
              spawnTimer.current = Math.max(0.68, 1.32 - score.current / 2000) + Math.random() * 0.35;
            }
          } else {
            const step = patternQueueRef.current.shift();
            if (step) {
              const kind = step.kind;
              const dimensions = kind === 'crystal'
                ? { width: 30 + Math.random() * 12, height: 38 + Math.random() * 25 }
                : kind === 'monolith'
                  ? { width: 28 + Math.random() * 15, height: 48 + Math.random() * 24 }
                  : { width: 58, height: 50 + Math.random() * 8 };
              obstacles.current.push({ x: WIDTH + 30, width: dimensions.width, height: dimensions.height, kind, passed: false });
              spawnTimer.current = score.current < 60
                ? Math.max(0.68, 1.32 - score.current / 2000) + Math.random() * 0.35
                : Math.max(0.95, step.delay);
            } else {
              spawnTimer.current = Math.max(0.68, 1.32 - score.current / 2000) + Math.random() * 0.35;
            }
          }
        }
        obstacles.current.forEach((obstacle) => { obstacle.x -= currentSpeed * simDt; });
        obstacles.current = obstacles.current.filter((obstacle) => obstacle.x + obstacle.width > -20);
        const playerBox = runner.current.ducking
          ? { x: 145 + 8, y: GROUND - 24, w: 38, h: 24 }
          : { x: 145 + 8, y: runner.current.y - 51 + 7, w: 38, h: 45 };
        for (const obstacle of obstacles.current) {
          const obstacleY = obstacle.kind === 'drone' ? GROUND - obstacle.height - 3 : GROUND - obstacle.height + 8;
          const obstacleBox = { x: obstacle.x + 4, y: obstacleY, w: obstacle.width - 8, h: obstacle.kind === 'drone' ? 22 : obstacle.height - 8 };
          if (playerBox.x < obstacleBox.x + obstacleBox.w && playerBox.x + playerBox.w > obstacleBox.x && playerBox.y < obstacleBox.y + obstacleBox.h && playerBox.y + playerBox.h > obstacleBox.y) {
            setStatus('over');
            onGameOver(score.current);
            if (!settingsRef.current.muted) {
              playSfx('over');
            }
            if (!reducedMotion) {
              traumaRef.current = Math.min(1, traumaRef.current + 0.85);
              freezeRemainingRef.current = 0.07;
            }
            for (let i = 0; i < 18; i += 1) particles.current.push({ x: 166, y: runner.current.y - 25, vx: (Math.random() - 0.5) * 230, vy: (Math.random() - 0.5) * 230, life: 0.6, maxLife: 0.6, size: 2 + Math.random() * 4 });
            break;
          }
        }
        const milestoneNow = Math.floor(score.current / 400);
        if (milestoneNow > lastMilestoneRef.current) {
          lastMilestoneRef.current = milestoneNow;
          if (!settingsRef.current.muted) {
            playSfx('milestone');
          }
        }
        if (t - lastScoreEmit.current > 0.1) { lastScoreEmit.current = t; onScore(score.current); }
      }

      if (!reducedMotion && traumaRef.current > 0) {
        traumaRef.current = Math.max(0, traumaRef.current - 1.4 * dt);
      } else if (reducedMotion) {
        traumaRef.current = 0;
      }
      const trauma = traumaRef.current;
      const shake = trauma * trauma;
      let shakeX = 0;
      let shakeY = 0;
      if (!reducedMotion && shake > 0) {
        shakeTimeRef.current += dt;
        const st = shakeTimeRef.current;
        shakeX = (Math.sin(st * 1.7) + Math.sin(st * 0.9)) * 4 * shake;
        shakeY = (Math.sin(st * 2.3) + Math.sin(st * 1.3)) * 2.5 * shake;
        if (shakeX > 8) shakeX = 8;
        if (shakeX < -8) shakeX = -8;
        if (shakeY > 5) shakeY = 5;
        if (shakeY < -5) shakeY = -5;
      } else {
        shakeX = 0;
        shakeY = 0;
      }

      ctx.clearRect(0, 0, WIDTH, HEIGHT);
      ctx.save();
      ctx.translate(shakeX, shakeY);

      const scoreNow = score.current;
      const biomeSpan = 400;
      const blend = 80;
      const phase = Math.floor(scoreNow / biomeSpan);
      const local = scoreNow - phase * biomeSpan;
      let tBlend = (local - (biomeSpan - blend)) / blend;
      if (tBlend < 0) tBlend = 0;
      if (tBlend > 1) tBlend = 1;
      const p0 = phase % 3;
      const p1 = (phase + 1) % 3;
      const skyPal = [
        { r0: 29, g0: 36, b0: 64, r1: 52, g1: 58, b1: 89, r2: 102, g2: 82, b2: 105 },
        { r0: 26, g0: 44, b0: 70, r1: 48, g1: 86, b1: 92, r2: 120, g2: 128, b2: 120 },
        { r0: 52, g0: 30, b0: 36, r1: 92, g1: 56, b1: 52, r2: 140, g2: 96, b2: 88 },
      ];
      const mesaFarPal = [
        { r: 60, g: 69, b: 97 },
        { r: 56, g: 82, b: 78 },
        { r: 90, g: 62, b: 60 },
      ];
      const mesaMidPal = [
        { r: 81, g: 80, b: 108 },
        { r: 78, g: 98, b: 92 },
        { r: 112, g: 84, b: 86 },
      ];
      const groundPal = [
        { r: 40, g: 43, b: 67 },
        { r: 38, g: 56, b: 58 },
        { r: 58, g: 44, b: 50 },
      ];
      const sky0 = skyPal[p0];
      const sky1 = skyPal[p1];
      const sr0 = Math.round(sky0.r0 + (sky1.r0 - sky0.r0) * tBlend);
      const sg0 = Math.round(sky0.g0 + (sky1.g0 - sky0.g0) * tBlend);
      const sb0 = Math.round(sky0.b0 + (sky1.b0 - sky0.b0) * tBlend);
      const sr1 = Math.round(sky0.r1 + (sky1.r1 - sky0.r1) * tBlend);
      const sg1 = Math.round(sky0.g1 + (sky1.g1 - sky0.g1) * tBlend);
      const sb1 = Math.round(sky0.b1 + (sky1.b1 - sky0.b1) * tBlend);
      const sr2 = Math.round(sky0.r2 + (sky1.r2 - sky0.r2) * tBlend);
      const sg2 = Math.round(sky0.g2 + (sky1.g2 - sky0.g2) * tBlend);
      const sb2 = Math.round(sky0.b2 + (sky1.b2 - sky0.b2) * tBlend);
      const mf0 = mesaFarPal[p0];
      const mf1 = mesaFarPal[p1];
      const mfR = Math.round(mf0.r + (mf1.r - mf0.r) * tBlend);
      const mfG = Math.round(mf0.g + (mf1.g - mf0.g) * tBlend);
      const mfB = Math.round(mf0.b + (mf1.b - mf0.b) * tBlend);
      const mm0 = mesaMidPal[p0];
      const mm1 = mesaMidPal[p1];
      const mmR = Math.round(mm0.r + (mm1.r - mm0.r) * tBlend);
      const mmG = Math.round(mm0.g + (mm1.g - mm0.g) * tBlend);
      const mmB = Math.round(mm0.b + (mm1.b - mm0.b) * tBlend);
      const gr0c = groundPal[p0];
      const gr1c = groundPal[p1];
      const grR = Math.round(gr0c.r + (gr1c.r - gr0c.r) * tBlend);
      const grG = Math.round(gr0c.g + (gr1c.g - gr0c.g) * tBlend);
      const grB = Math.round(gr0c.b + (gr1c.b - gr0c.b) * tBlend);

      const sky = ctx.createLinearGradient(0, 0, 0, HEIGHT);
      sky.addColorStop(0, `rgb(${sr0},${sg0},${sb0})`);
      sky.addColorStop(0.58, `rgb(${sr1},${sg1},${sb1})`);
      sky.addColorStop(1, `rgb(${sr2},${sg2},${sb2})`);
      ctx.fillStyle = sky; ctx.fillRect(0, 0, WIDTH, HEIGHT);
      const glow = ctx.createRadialGradient(740, 90, 10, 740, 90, 220);
      glow.addColorStop(0, 'rgba(255,191,140,0.28)'); glow.addColorStop(1, 'rgba(255,191,140,0)');
      ctx.fillStyle = glow; ctx.fillRect(500, -80, 460, 320);
      for (let i = 0; i < 32; i += 1) {
        const sx = (i * 137 + (running ? distance.current * (0.025 + (i % 3) * 0.009) : 0)) % WIDTH;
        const sy = 25 + ((i * 67) % 145);
        ctx.fillStyle = `rgba(239,232,221,${0.2 + (i % 4) * 0.13})`;
        ctx.beginPath(); ctx.arc(WIDTH - sx, sy, i % 5 === 0 ? 2 : 1, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = '#f7c995'; ctx.beginPath(); ctx.arc(760, 93, 35, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,231,196,0.12)'; ctx.beginPath(); ctx.arc(760, 93, 55, 0, Math.PI * 2); ctx.fill();
      const parallaxShiftFar = running ? distance.current * 0.03 : 0;
      const parallaxShiftMidFar = running ? distance.current * 0.08 : 0;
      ctx.fillStyle = `rgb(${Math.max(0, mfR - 18)},${Math.max(0, mfG - 16)},${Math.max(0, mfB - 14)})`;
      ctx.beginPath();
      ctx.moveTo((-parallaxShiftFar % WIDTH + WIDTH) % WIDTH - WIDTH, 255);
      ctx.lineTo((-parallaxShiftFar % WIDTH + WIDTH) % WIDTH - 40, 205);
      ctx.lineTo((-parallaxShiftFar % WIDTH + WIDTH) % WIDTH + 30, 240);
      ctx.lineTo((-parallaxShiftFar % WIDTH + WIDTH) % WIDTH + 140, 190);
      ctx.lineTo((-parallaxShiftFar % WIDTH + WIDTH) % WIDTH + 260, 250);
      ctx.lineTo((-parallaxShiftFar % WIDTH + WIDTH) % WIDTH + 380, 200);
      ctx.lineTo((-parallaxShiftFar % WIDTH + WIDTH) % WIDTH + 520, 255);
      ctx.lineTo((-parallaxShiftFar % WIDTH + WIDTH) % WIDTH + 700, 195);
      ctx.lineTo((-parallaxShiftFar % WIDTH + WIDTH) % WIDTH + 860, 248);
      ctx.lineTo((-parallaxShiftFar % WIDTH + WIDTH) % WIDTH + WIDTH + 120, 210);
      ctx.lineTo((-parallaxShiftFar % WIDTH + WIDTH) % WIDTH + WIDTH + 120, 300);
      ctx.lineTo((-parallaxShiftFar % WIDTH + WIDTH) % WIDTH - WIDTH, 300);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = `rgb(${mfR},${mfG},${mfB})`;
      ctx.beginPath(); ctx.moveTo(0, 240); ctx.lineTo(90, 175); ctx.lineTo(150, 210); ctx.lineTo(245, 143); ctx.lineTo(340, 232); ctx.lineTo(465, 170); ctx.lineTo(580, 229); ctx.lineTo(710, 165); ctx.lineTo(830, 218); ctx.lineTo(960, 155); ctx.lineTo(960, 300); ctx.lineTo(0, 300); ctx.closePath(); ctx.fill();
      ctx.fillStyle = `rgb(${Math.max(0, mmR - 10)},${Math.max(0, mmG - 8)},${Math.max(0, mmB - 6)})`;
      ctx.beginPath();
      const m2x = (-parallaxShiftMidFar % (WIDTH + 120) + (WIDTH + 120)) % (WIDTH + 120) - 60;
      ctx.moveTo(m2x, 280);
      ctx.quadraticCurveTo(m2x + 120, 235, m2x + 260, 275);
      ctx.quadraticCurveTo(m2x + 420, 305, m2x + 620, 250);
      ctx.quadraticCurveTo(m2x + 760, 220, m2x + 980, 265);
      ctx.lineTo(m2x + 980, 360); ctx.lineTo(m2x, 360);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = `rgb(${mmR},${mmG},${mmB})`;
      ctx.beginPath(); ctx.moveTo(0, 270); ctx.quadraticCurveTo(210, 220, 390, 276); ctx.quadraticCurveTo(610, 320, 960, 246); ctx.lineTo(960, 360); ctx.lineTo(0, 360); ctx.closePath(); ctx.fill();
      const dustDrift = reducedMotion ? 0 : (running ? elapsed.current * 18 : 0);
      ctx.fillStyle = 'rgba(220,210,190,0.35)';
      for (let i = 0; i < 10; i += 1) {
        const baseX = (i * 97 + 13) % WIDTH;
        const dx = reducedMotion ? 0 : Math.sin(elapsed.current * 0.7 + i * 1.3) * 6;
        const x = (baseX - (running ? distance.current * 0.12 : 0) - dustDrift * (0.15 + (i % 3) * 0.05) + dx + WIDTH * 2) % WIDTH;
        const y = 60 + ((i * 53) % 170);
        ctx.beginPath(); ctx.arc(x, y, 1 + (i % 3), 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = `rgb(${grR},${grG},${grB})`;
      ctx.fillRect(0, GROUND + 2, WIDTH, HEIGHT - GROUND);
      ctx.strokeStyle = 'rgba(255,213,169,0.55)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, GROUND + 1); ctx.lineTo(WIDTH, GROUND + 1); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,218,185,0.18)'; ctx.lineWidth = 2;
      for (let i = 0; i < 22; i += 1) {
        const x = (i * 71 - (running ? distance.current * 0.9 : 0) % 71 + WIDTH) % WIDTH;
        ctx.beginPath(); ctx.moveTo(x, GROUND + 27 + (i % 3) * 13); ctx.lineTo(x + 13 + i % 5 * 3, GROUND + 27 + (i % 3) * 13); ctx.stroke();
      }
      for (let i = 0; i < 8; i += 1) {
        const x = (i * 157 - (running ? distance.current * 0.22 : 0) % 157 + WIDTH) % WIDTH;
        ctx.strokeStyle = 'rgba(198,197,151,0.48)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, GROUND); ctx.lineTo(x, GROUND - 12); ctx.moveTo(x, GROUND - 5); ctx.lineTo(x - 6, GROUND - 11); ctx.moveTo(x, GROUND - 8); ctx.lineTo(x + 7, GROUND - 15); ctx.stroke();
      }
      for (let i = 0; i < obstacles.current.length; i += 1) {
        drawObstacle(ctx, obstacles.current[i], elapsed.current);
      }

      if (!reducedMotion) {
        squashRef.current += (0 - squashRef.current) * Math.min(1, simDt * 12);
        if (squashRef.current > -0.001 && squashRef.current < 0.001) squashRef.current = 0;
      } else {
        squashRef.current = 0;
      }
      const squash = squashRef.current;
      ctx.save();
      ctx.translate(145, runner.current.y);
      ctx.scale(1 - squash, 1 + squash);
      ctx.translate(-145, -runner.current.y);
      drawAvatar(ctx, avatarRef.current.id, avatarRef.current.color, 145, runner.current.y, runner.current.runCycle, !runner.current.onGround, runner.current.ducking);
      ctx.restore();

      const partDt = simDt;
      particles.current = particles.current.filter((p) => p.life > 0);
      for (const particle of particles.current) {
        particle.x += particle.vx * partDt;
        particle.y += particle.vy * partDt;
        particle.vy += 240 * partDt;
        particle.life -= partDt;
        ctx.globalAlpha = Math.max(0, particle.life / particle.maxLife);
        ctx.fillStyle = '#f8c58b';
        ctx.beginPath();
        ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      const vignette = ctx.createLinearGradient(0, 0, 0, HEIGHT);
      vignette.addColorStop(0, 'rgba(10,14,27,0.04)');
      vignette.addColorStop(1, 'rgba(12,13,25,0.26)');
      ctx.fillStyle = vignette;
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
      ctx.restore();
    };

    const loop = (time: number) => {
      const dt = lastFrame.current ? Math.min((time - lastFrame.current) / 1000, .035) : 0;
      lastFrame.current = time;
      draw(dt);
      frame = window.requestAnimationFrame(loop);
    };
    frame = window.requestAnimationFrame(loop);

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.code === 'Escape') {
        if (statusRef.current === 'running') {
          event.preventDefault();
          setStatus('paused');
        } else if (statusRef.current === 'paused') {
          event.preventDefault();
          setStatus('running');
        }
        return;
      }
      if (event.code === 'KeyP') {
        if (statusRef.current === 'running') { event.preventDefault(); setStatus('paused'); }
        else if (statusRef.current === 'paused') { event.preventDefault(); setStatus('running'); }
        return;
      }
      if (event.code === 'ArrowDown' || event.code === 'KeyS') {
        const target = event.target as HTMLElement | null;
        if (target && (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement || target.isContentEditable)) return;
        event.preventDefault();
        duckHeld.current = true;
        return;
      }
      if (event.code === 'Space' || event.code === 'ArrowUp' || event.code === 'KeyW') {
        const target = event.target as HTMLElement | null;
        const editing = Boolean(target && (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement || target.isContentEditable));
        if (editing) return;
        if (statusRef.current === 'over') {
          if (target?.closest('button, a, select')) return;
          event.preventDefault();
          start();
          return;
        }
        if (statusRef.current === 'running') { event.preventDefault(); jump(); }
      }
    };
    const onKeyUp = (event: KeyboardEvent) => {
      if (event.code === 'ArrowDown' || event.code === 'KeyS') duckHeld.current = false;
    };
    const onBlur = () => { duckHeld.current = false; };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [onGameOver, onScore, jump, setStatus, start]);

  return <canvas ref={canvasRef} className="game-canvas" width={WIDTH} height={HEIGHT} aria-label="Jeu de course DUSTBOUND RUN. Espace ou touche l'écran pour sauter, flèche bas pour s'abaisser sous les drones." onPointerDown={() => jump()} />;
});
