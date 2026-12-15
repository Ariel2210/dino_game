import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import type { AvatarId, GameStatus, PlayerAvatar } from '../types';

const WIDTH = 960;
const HEIGHT = 360;
const GROUND = 292;

interface Obstacle { x: number; width: number; height: number; kind: 'crystal' | 'monolith' | 'drone'; passed: boolean }
interface Particle { x: number; y: number; vx: number; vy: number; life: number; maxLife: number; size: number }
interface Runner { y: number; vy: number; onGround: boolean; runCycle: number }

export interface GameCanvasHandle {
  start: () => void;
  pause: () => void;
  resume: () => void;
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

function drawAvatar(ctx: CanvasRenderingContext2D, avatarId: AvatarId, color: string, x: number, bottom: number, cycle: number, airborne: boolean): void {
  const bob = airborne ? 0 : Math.sin(cycle) * 2.2;
  const top = bottom - 57 + bob;
  ctx.save();
  ctx.translate(x, top);
  ctx.fillStyle = 'rgba(8, 12, 24, .20)';
  ctx.beginPath(); ctx.ellipse(28, 63 - bob, 25, 5, 0, 0, Math.PI * 2); ctx.fill();

  // Soft silhouette and original, procedural character shapes.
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

  // Face details vary just enough to keep each little companion recognizable.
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
  // tiny feet animate while running
  ctx.strokeStyle = color; ctx.lineWidth = 5; ctx.lineCap = 'round';
  const foot = Math.sin(cycle * 2.4) * 5;
  ctx.beginPath(); ctx.moveTo(18, 53); ctx.lineTo(14 + (airborne ? 0 : foot), 61); ctx.moveTo(38, 53); ctx.lineTo(42 - (airborne ? 0 : foot), 61); ctx.stroke();
  ctx.restore();
}

function drawObstacle(ctx: CanvasRenderingContext2D, item: Obstacle, elapsed: number): void {
  ctx.save();
  if (item.kind === 'crystal') {
    const gradient = ctx.createLinearGradient(item.x, GROUND - item.height, item.x + item.width, GROUND);
    gradient.addColorStop(0, '#ffbc87'); gradient.addColorStop(1, '#fa718f');
    ctx.fillStyle = gradient;
    ctx.beginPath(); ctx.moveTo(item.x + item.width / 2, GROUND - item.height); ctx.lineTo(item.x + item.width, GROUND - 12); ctx.lineTo(item.x + item.width - 8, GROUND); ctx.lineTo(item.x + 7, GROUND); ctx.lineTo(item.x, GROUND - 10); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.32)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(item.x + item.width / 2, GROUND - item.height + 8); ctx.lineTo(item.x + 15, GROUND - 4); ctx.stroke();
  } else if (item.kind === 'monolith') {
    ctx.fillStyle = '#6d7296'; roundedRect(ctx, item.x, GROUND - item.height, item.width, item.height, 7); ctx.fill();
    ctx.fillStyle = 'rgba(177,183,255,.55)'; roundedRect(ctx, item.x + 7, GROUND - item.height + 9, 5, item.height - 18, 3); ctx.fill();
    ctx.fillStyle = '#b4a8ff'; ctx.beginPath(); ctx.arc(item.x + item.width / 2, GROUND - item.height + 13, 3, 0, Math.PI * 2); ctx.fill();
  } else {
    const bob = Math.sin(elapsed * 3 + item.x) * 5;
    ctx.translate(0, bob);
    ctx.fillStyle = '#98d9d1'; roundedRect(ctx, item.x, GROUND - item.height - 9, item.width, 21, 10); ctx.fill();
    ctx.fillStyle = '#192a36'; ctx.beginPath(); ctx.arc(item.x + 13, GROUND - item.height + 1, 3, 0, Math.PI * 2); ctx.arc(item.x + item.width - 13, GROUND - item.height + 1, 3, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#98d9d1'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(item.x + 10, GROUND - item.height + 10); ctx.lineTo(item.x + 2, GROUND - item.height + 18); ctx.moveTo(item.x + item.width - 10, GROUND - item.height + 10); ctx.lineTo(item.x + item.width - 2, GROUND - item.height + 18); ctx.stroke();
  }
  ctx.restore();
}

export const GameCanvas = forwardRef<GameCanvasHandle, Props>(function GameCanvas({ avatar, onStatus, onScore, onGameOver }, ref) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const avatarRef = useRef(avatar);
  const statusRef = useRef<GameStatus>('ready');
  const runner = useRef<Runner>({ y: GROUND, vy: 0, onGround: true, runCycle: 0 });
  const obstacles = useRef<Obstacle[]>([]);
  const particles = useRef<Particle[]>([]);
  const distance = useRef(0);
  const score = useRef(0);
  const speed = useRef(350);
  const spawnTimer = useRef(1.05);
  const elapsed = useRef(0);
  const lastFrame = useRef(0);
  const lastScoreEmit = useRef(0);

  useEffect(() => { avatarRef.current = avatar; }, [avatar]);

  const setStatus = (status: GameStatus) => {
    statusRef.current = status;
    onStatus(status);
  };

  const start = () => {
    runner.current = { y: GROUND, vy: 0, onGround: true, runCycle: 0 };
    obstacles.current = [];
    particles.current = [];
    distance.current = 0;
    score.current = 0;
    speed.current = 350;
    spawnTimer.current = 0.8;
    elapsed.current = 0;
    lastScoreEmit.current = 0;
    onScore(0);
    setStatus('running');
  };

  const pause = () => { if (statusRef.current === 'running') setStatus('paused'); };
  const resume = () => { if (statusRef.current === 'paused') setStatus('running'); };
  useImperativeHandle(ref, () => ({ start, pause, resume }), []);

  const jump = () => {
    if (statusRef.current !== 'running' || !runner.current.onGround) return;
    runner.current.vy = -690;
    runner.current.onGround = false;
    for (let i = 0; i < 7; i += 1) particles.current.push({ x: 148 + Math.random() * 18, y: GROUND - 3, vx: -40 - Math.random() * 100, vy: -20 - Math.random() * 65, life: .35, maxLife: .35, size: 2 + Math.random() * 3 });
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    let frame = 0;

    const draw = (dt: number) => {
      const t = elapsed.current;
      const running = statusRef.current === 'running';
      if (running) {
        elapsed.current += dt;
        const currentSpeed = speed.current;
        distance.current += currentSpeed * dt;
        score.current = Math.floor(distance.current / 8);
        speed.current = Math.min(700, 350 + score.current * .055);
        runner.current.vy += 1850 * dt;
        runner.current.y += runner.current.vy * dt;
        if (runner.current.y >= GROUND) { runner.current.y = GROUND; runner.current.vy = 0; runner.current.onGround = true; }
        runner.current.runCycle += dt * (currentSpeed / 40);
        spawnTimer.current -= dt;
        if (spawnTimer.current <= 0) {
          const kind = (['crystal', 'monolith', 'drone'] as const)[Math.floor(Math.random() * 3)];
          const dimensions = kind === 'crystal' ? { width: 30 + Math.random() * 12, height: 38 + Math.random() * 25 } : kind === 'monolith' ? { width: 28 + Math.random() * 15, height: 48 + Math.random() * 24 } : { width: 58, height: 92 + Math.random() * 12 };
          obstacles.current.push({ x: WIDTH + 30, ...dimensions, kind, passed: false });
          spawnTimer.current = Math.max(.72, 1.45 - score.current / 1800) + Math.random() * .45;
        }
        obstacles.current.forEach((obstacle) => { obstacle.x -= currentSpeed * dt; });
        obstacles.current = obstacles.current.filter((obstacle) => obstacle.x + obstacle.width > -20);
        const playerBox = { x: 145 + 8, y: runner.current.y - 51 + 7, w: 38, h: 45 };
        for (const obstacle of obstacles.current) {
          const obstacleY = obstacle.kind === 'drone' ? GROUND - obstacle.height - 3 : GROUND - obstacle.height + 8;
          const obstacleBox = { x: obstacle.x + 4, y: obstacleY, w: obstacle.width - 8, h: obstacle.kind === 'drone' ? 22 : obstacle.height - 8 };
          if (playerBox.x < obstacleBox.x + obstacleBox.w && playerBox.x + playerBox.w > obstacleBox.x && playerBox.y < obstacleBox.y + obstacleBox.h && playerBox.y + playerBox.h > obstacleBox.y) {
            setStatus('over');
            onGameOver(score.current);
            for (let i = 0; i < 18; i += 1) particles.current.push({ x: 166, y: runner.current.y - 25, vx: (Math.random() - .5) * 230, vy: (Math.random() - .5) * 230, life: .6, maxLife: .6, size: 2 + Math.random() * 4 });
            break;
          }
        }
        if (t - lastScoreEmit.current > .1) { lastScoreEmit.current = t; onScore(score.current); }
      }

      ctx.clearRect(0, 0, WIDTH, HEIGHT);
      const sky = ctx.createLinearGradient(0, 0, 0, HEIGHT);
      sky.addColorStop(0, '#1d2440'); sky.addColorStop(.58, '#343a59'); sky.addColorStop(1, '#665269');
      ctx.fillStyle = sky; ctx.fillRect(0, 0, WIDTH, HEIGHT);
      // Distant glow and stars
      const glow = ctx.createRadialGradient(740, 90, 10, 740, 90, 220);
      glow.addColorStop(0, 'rgba(255,191,140,.28)'); glow.addColorStop(1, 'rgba(255,191,140,0)');
      ctx.fillStyle = glow; ctx.fillRect(500, -80, 460, 320);
      for (let i = 0; i < 32; i += 1) {
        const sx = (i * 137 + (running ? distance.current * (.025 + (i % 3) * .009) : 0)) % WIDTH;
        const sy = 25 + ((i * 67) % 145);
        ctx.fillStyle = `rgba(239,232,221,${.2 + (i % 4) * .13})`;
        ctx.beginPath(); ctx.arc(WIDTH - sx, sy, i % 5 === 0 ? 2 : 1, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = '#f7c995'; ctx.beginPath(); ctx.arc(760, 93, 35, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,231,196,.12)'; ctx.beginPath(); ctx.arc(760, 93, 55, 0, Math.PI * 2); ctx.fill();
      // distant mesas
      ctx.fillStyle = '#3c4561'; ctx.beginPath(); ctx.moveTo(0, 240); ctx.lineTo(90, 175); ctx.lineTo(150, 210); ctx.lineTo(245, 143); ctx.lineTo(340, 232); ctx.lineTo(465, 170); ctx.lineTo(580, 229); ctx.lineTo(710, 165); ctx.lineTo(830, 218); ctx.lineTo(960, 155); ctx.lineTo(960, 300); ctx.lineTo(0, 300); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#51506c'; ctx.beginPath(); ctx.moveTo(0, 270); ctx.quadraticCurveTo(210, 220, 390, 276); ctx.quadraticCurveTo(610, 320, 960, 246); ctx.lineTo(960, 360); ctx.lineTo(0, 360); ctx.closePath(); ctx.fill();
      // ground
      ctx.fillStyle = '#282b43'; ctx.fillRect(0, GROUND + 2, WIDTH, HEIGHT - GROUND);
      ctx.strokeStyle = 'rgba(255,213,169,.55)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, GROUND + 1); ctx.lineTo(WIDTH, GROUND + 1); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,218,185,.18)'; ctx.lineWidth = 2;
      for (let i = 0; i < 22; i += 1) {
        const x = (i * 71 - (running ? distance.current * .9 : 0) % 71 + WIDTH) % WIDTH;
        ctx.beginPath(); ctx.moveTo(x, GROUND + 27 + (i % 3) * 13); ctx.lineTo(x + 13 + i % 5 * 3, GROUND + 27 + (i % 3) * 13); ctx.stroke();
      }
      // small desert plants
      for (let i = 0; i < 8; i += 1) {
        const x = (i * 157 - (running ? distance.current * .22 : 0) % 157 + WIDTH) % WIDTH;
        ctx.strokeStyle = 'rgba(198,197,151,.48)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, GROUND); ctx.lineTo(x, GROUND - 12); ctx.moveTo(x, GROUND - 5); ctx.lineTo(x - 6, GROUND - 11); ctx.moveTo(x, GROUND - 8); ctx.lineTo(x + 7, GROUND - 15); ctx.stroke();
      }
      obstacles.current.forEach((obstacle) => drawObstacle(ctx, obstacle, elapsed.current));
      drawAvatar(ctx, avatarRef.current.id, avatarRef.current.color, 145, runner.current.y, runner.current.runCycle, !runner.current.onGround);

      particles.current = particles.current.filter((p) => p.life > 0);
      for (const particle of particles.current) {
        particle.x += particle.vx * dt; particle.y += particle.vy * dt; particle.vy += 240 * dt; particle.life -= dt;
        ctx.globalAlpha = Math.max(0, particle.life / particle.maxLife); ctx.fillStyle = '#f8c58b';
        ctx.beginPath(); ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
      // foreground vignette
      const vignette = ctx.createLinearGradient(0, 0, 0, HEIGHT);
      vignette.addColorStop(0, 'rgba(10,14,27,.04)'); vignette.addColorStop(1, 'rgba(12,13,25,.26)');
      ctx.fillStyle = vignette; ctx.fillRect(0, 0, WIDTH, HEIGHT);
    };

    const loop = (time: number) => {
      const dt = lastFrame.current ? Math.min((time - lastFrame.current) / 1000, .035) : 0;
      lastFrame.current = time;
      draw(dt);
      frame = window.requestAnimationFrame(loop);
    };
    frame = window.requestAnimationFrame(loop);

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.code === 'KeyP') {
        if (statusRef.current === 'running') { event.preventDefault(); setStatus('paused'); }
        else if (statusRef.current === 'paused') { event.preventDefault(); setStatus('running'); }
        return;
      }
      if (event.code === 'Space' || event.code === 'ArrowUp' || event.code === 'KeyW') {
        if (statusRef.current === 'running') { event.preventDefault(); jump(); }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => { window.cancelAnimationFrame(frame); window.removeEventListener('keydown', onKeyDown); };
  }, [onGameOver, onScore, onStatus]);

  return <canvas ref={canvasRef} className="game-canvas" width={WIDTH} height={HEIGHT} aria-label="Jeu de course DUSTBOUND RUN. Appuie sur Espace ou touche l'écran pour sauter." onPointerDown={() => jump()} />;
});
