import { useEffect, useRef, useState, useCallback } from 'react';
import { Play, Pause, RotateCcw, Volume2, VolumeX, Shield, Zap, Sparkles, Trophy, Smartphone, Monitor, Clock, Magnet } from 'lucide-react';
import confetti from 'canvas-confetti';
import { AVATARS } from './types/game';
import CreatureAvatar from './components/CreatureAvatar';
import { fetchLeaderboard, submitScore, isSupabaseConfigured } from './lib/supabase';
import type { ScoreEntry } from './lib/supabase';
import { loadProfile, saveProfile as persistProfile, loadHighScore, saveHighScore } from './lib/storage';
import { aabbCollision, playerHitbox, obstacleHitbox, computeDifficulty, pickSpawnKind, getEnvironmentIndex, ENVIRONMENTS, POWER_UPS, pickPowerUp } from './game/engine';
import type { PowerUpKind } from './game/engine';
import { drawCreature } from './game/drawCreatures';

export default function App() {
  // Navigation State
  const [activeTab, setActiveTab] = useState<'home' | 'game' | 'avatar' | 'leaderboard'>('home');
  
  // Player Profile State
  const [playerName, setPlayerName] = useState<string>(() => loadProfile().name);
  const [selectedAvatarId, setSelectedAvatarId] = useState<string>(() => loadProfile().avatarId);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  
  // Game UI State
  const [gameState, setGameState] = useState<'menu' | 'playing' | 'paused' | 'gameover'>('menu');
  const [score, setScore] = useState<number>(0);
  const [highScore, setHighScore] = useState<number>(() => loadHighScore());
  const [coinsCollected, setCoinsCollected] = useState<number>(0);
  const [submitted, setSubmitted] = useState<boolean>(false);
  const [submitOk, setSubmitOk] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);
  
  // Leaderboard State
  const [leaderboard, setLeaderboard] = useState<ScoreEntry[]>([]);
  const [loadingLB, setLoadingLB] = useState<boolean>(false);

  // Live gameplay HUD state
  const [effectsUi, setEffectsUi] = useState<Record<PowerUpKind, number>>({ shield: 0, magnet: 0, warp: 0, double: 0 });
  const [envName, setEnvName] = useState<string>(ENVIRONMENTS[0].name);
  const [envBanner, setEnvBanner] = useState<string | null>(null);
  const envBannerTimeout = useRef<number | undefined>(undefined);

  // Canvas & Game Loop Refs
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const requestRef = useRef<number>(0);
  
  // Mutable Game Engine State (to avoid closure stale state in requestAnimationFrame)
  const gameRef = useRef({
    score: 0,
    highScore: highScore,
    coins: 0,
    speed: 6,
    isJumping: false,
    isCrouching: false,
    jumpVelocity: 0,
    gravity: 0.8,
    playerY: 0,
    playerBaseY: 0,
    playerWidth: 46,
    playerHeight: 52,
    obstacles: [] as any[],
    particles: [] as any[],
    stars: [] as any[],
    coinsList: [] as any[],
    powerUpsList: [] as any[],
    effects: { shield: 0, magnet: 0, warp: 0, double: 0 } as Record<PowerUpKind, number>,
    lastUiEffects: { shield: 0, magnet: 0, warp: 0, double: 0 } as Record<PowerUpKind, number>,
    envIndex: 0,
    spawnTimer: 0,
    gameSpeedMultiplier: 1,
    groundY: 0,
    paused: false,
    gameOver: false,
    lastUiScore: 0,
    lastUiTime: 0,
    avatar: AVATARS[0],
    soundOn: true
  });

  // Sync ref with state
  useEffect(() => {
    const avatarObj = AVATARS.find((a: any) => a.id === selectedAvatarId) || AVATARS[0];
    gameRef.current.avatar = avatarObj;
    gameRef.current.soundOn = soundEnabled;
    gameRef.current.highScore = highScore;
  }, [selectedAvatarId, soundEnabled, highScore]);

  // Load Leaderboard on demand
  const loadLBData = async () => {
    setLoadingLB(true);
    const data = await fetchLeaderboard();
    setLeaderboard(data);
    setLoadingLB(false);
  };

  useEffect(() => {
    if (activeTab === 'leaderboard') {
      loadLBData();
    }
  }, [activeTab]);

  // Save profile changes
  const saveProfile = (name: string, avatarId: string) => {
    const profile = persistProfile(name, avatarId);
    setPlayerName(profile.name);
    setSelectedAvatarId(profile.avatarId);
  };

  // Sound effects generator using Web Audio API
  const audioCtxRef = useRef<AudioContext | null>(null);
  const playSound = useCallback((type: 'jump' | 'score' | 'coin' | 'gameover' | 'click' | 'powerup' | 'shieldBreak') => {
    if (!soundEnabled) return;
    try {
      const AudioCtor = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtor) return;
      if (!audioCtxRef.current) audioCtxRef.current = new AudioCtor();
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') void ctx.resume();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);

      const now = ctx.currentTime;

      if (type === 'jump') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(150, now);
        osc.frequency.exponentialRampToValueAtTime(450, now + 0.15);
        gain.gain.setValueAtTime(0.15, now);
        gain.gain.linearRampToValueAtTime(0.01, now + 0.15);
        osc.start(now);
        osc.stop(now + 0.15);
      } else if (type === 'coin') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(600, now);
        osc.frequency.setValueAtTime(900, now + 0.08);
        gain.gain.setValueAtTime(0.12, now);
        gain.gain.linearRampToValueAtTime(0.01, now + 0.2);
        osc.start(now);
        osc.stop(now + 0.2);
      } else if (type === 'gameover') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(200, now);
        osc.frequency.linearRampToValueAtTime(60, now + 0.4);
        gain.gain.setValueAtTime(0.2, now);
        gain.gain.linearRampToValueAtTime(0.01, now + 0.4);
        osc.start(now);
        osc.stop(now + 0.4);
      } else if (type === 'click') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(400, now);
        gain.gain.setValueAtTime(0.08, now);
        gain.gain.linearRampToValueAtTime(0.01, now + 0.05);
        osc.start(now);
        osc.stop(now + 0.05);
      } else if (type === 'powerup') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(520, now);
        osc.frequency.setValueAtTime(660, now + 0.07);
        osc.frequency.setValueAtTime(880, now + 0.14);
        gain.gain.setValueAtTime(0.14, now);
        gain.gain.linearRampToValueAtTime(0.01, now + 0.3);
        osc.start(now);
        osc.stop(now + 0.3);
      } else if (type === 'shieldBreak') {
        osc.type = 'square';
        osc.frequency.setValueAtTime(300, now);
        osc.frequency.exponentialRampToValueAtTime(80, now + 0.25);
        gain.gain.setValueAtTime(0.16, now);
        gain.gain.linearRampToValueAtTime(0.01, now + 0.25);
        osc.start(now);
        osc.stop(now + 0.25);
      }
    } catch (e) {
      // AudioContext policy error ignore
    }
  }, [soundEnabled]);

  // Initialize Canvas Background Stars
  const initStars = (width: number, height: number) => {
    const stars = [];
    for (let i = 0; i < 70; i++) {
      stars.push({
        x: Math.random() * width,
        y: Math.random() * (height - 100),
        size: Math.random() * 2.5 + 0.5,
        speed: Math.random() * 0.5 + 0.2,
        alpha: Math.random() * 0.7 + 0.3
      });
    }
    gameRef.current.stars = stars;
  };

  // Start / Reset Game
  const startGame = () => {
    playSound('click');
    setGameState('playing');
    setScore(0);
    setCoinsCollected(0);
    setSubmitted(false);
    setSubmitOk(false);

    if (canvasRef.current) {
      const canvas = canvasRef.current;
      const groundY = canvas.height - 70;
      gameRef.current.groundY = groundY;
      gameRef.current.playerY = groundY - gameRef.current.playerHeight;
      gameRef.current.playerBaseY = groundY - gameRef.current.playerHeight;
      initStars(canvas.width, canvas.height);
    }

    gameRef.current.score = 0;
    gameRef.current.coins = 0;
    gameRef.current.speed = 6;
    gameRef.current.isJumping = false;
    gameRef.current.isCrouching = false;
    gameRef.current.jumpVelocity = 0;
    gameRef.current.obstacles = [];
    gameRef.current.particles = [];
    gameRef.current.coinsList = [];
    gameRef.current.powerUpsList = [];
    gameRef.current.effects = { shield: 0, magnet: 0, warp: 0, double: 0 };
    gameRef.current.lastUiEffects = { shield: 0, magnet: 0, warp: 0, double: 0 };
    gameRef.current.envIndex = 0;
    gameRef.current.spawnTimer = 0;
    gameRef.current.gameSpeedMultiplier = 1;
    gameRef.current.paused = false;
    gameRef.current.gameOver = false;

    setEffectsUi({ shield: 0, magnet: 0, warp: 0, double: 0 });
    setEnvName(ENVIRONMENTS[0].name);
    setEnvBanner(null);
  };

  // Jump Action
  const handleJump = useCallback(() => {
    if (gameState !== 'playing' || gameRef.current.paused) return;
    if (!gameRef.current.isJumping) {
      gameRef.current.isJumping = true;
      gameRef.current.jumpVelocity = -14.5;
      playSound('jump');

      // Add jump propulsion particles
      for (let i = 0; i < 8; i++) {
        gameRef.current.particles.push({
          x: 80 + Math.random() * 30,
          y: gameRef.current.playerY + gameRef.current.playerHeight,
          vx: (Math.random() - 0.5) * 3,
          vy: Math.random() * 2 + 1,
          size: Math.random() * 3 + 1,
          color: gameRef.current.avatar.color,
          alpha: 1
        });
      }
    }
  }, [gameState, playSound]);

  // Crouch Action
  const handleCrouch = useCallback((crouching: boolean) => {
    if (gameState !== 'playing' || gameRef.current.paused) return;
    if (crouching && !gameRef.current.isJumping) {
      gameRef.current.isCrouching = true;
      gameRef.current.playerHeight = 30;
      gameRef.current.playerY = gameRef.current.groundY - 30;
    } else {
      gameRef.current.isCrouching = false;
      gameRef.current.playerHeight = 52;
      if (!gameRef.current.isJumping) {
        gameRef.current.playerY = gameRef.current.groundY - 52;
      }
    }
  }, [gameState]);

  // Keyboard controls
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (e.code === 'Space' || e.code === 'ArrowUp') {
        e.preventDefault();
        if (gameState === 'menu' || gameState === 'gameover') {
          setActiveTab('game');
          startGame();
        } else {
          handleJump();
        }
      }
      if (e.code === 'ArrowDown') {
        e.preventDefault();
        handleCrouch(true);
      }
      if (e.code === 'KeyP' && gameState === 'playing') {
        gameRef.current.paused = !gameRef.current.paused;
        setGameState(gameRef.current.paused ? 'paused' : 'playing');
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (e.code === 'ArrowDown') {
        e.preventDefault();
        handleCrouch(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [gameState, handleJump, handleCrouch]);

  // Main Canvas Game Loop
  useEffect(() => {
    if (activeTab !== 'game' || gameState !== 'playing') return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Handle canvas resize responsiveness
    const updateCanvasSize = () => {
      const parent = canvas.parentElement;
      if (parent) {
        canvas.width = parent.clientWidth;
        canvas.height = 360;
        gameRef.current.groundY = canvas.height - 70;
        if (!gameRef.current.isJumping) {
          gameRef.current.playerY = gameRef.current.groundY - gameRef.current.playerHeight;
        }
        if (gameRef.current.stars.length === 0) {
          initStars(canvas.width, canvas.height);
        }
      }
    };
    updateCanvasSize();
    window.addEventListener('resize', updateCanvasSize);

    let lastTime = performance.now();

    const loop = (currentTime: number) => {
      const dt = Math.min((currentTime - lastTime) / 1000, 0.05);
      lastTime = currentTime;

      if (!gameRef.current.paused && !gameRef.current.gameOver) {
        // --- 1. UPDATE ---
        const g = gameRef.current;

        // Tick power-up timers (frame-rate independent)
        let effectsChanged = false;
        (Object.keys(g.effects) as PowerUpKind[]).forEach((k) => {
          if (g.effects[k] > 0) {
            g.effects[k] = Math.max(0, g.effects[k] - dt);
            if (Math.ceil(g.effects[k]) !== g.lastUiEffects[k]) {
              effectsChanged = true;
            }
          }
        });
        // Throttle HUD refresh of effect counters (~4/s)
        if (effectsChanged && currentTime - g.lastUiTime > 250) {
          g.lastUiTime = currentTime;
          g.lastUiEffects = {
            shield: Math.ceil(g.effects.shield),
            magnet: Math.ceil(g.effects.magnet),
            warp: Math.ceil(g.effects.warp),
            double: Math.ceil(g.effects.double),
          };
          setEffectsUi(g.lastUiEffects);
        }
        
        // Increase difficulty over time
        const difficulty = computeDifficulty(g.score);
        g.gameSpeedMultiplier = difficulty.multiplier;
        const currentSpeed = g.speed * g.gameSpeedMultiplier * (g.effects.warp > 0 ? 0.55 : 1);

        // Score increment (double flux doubles it)
        g.score += 0.15 * (g.effects.double > 0 ? 2 : 1);
        // Throttle React HUD updates (max ~10/s) to keep the render loop smooth
        if (Math.floor(g.score) !== g.lastUiScore && currentTime - g.lastUiTime > 100) {
          g.lastUiScore = Math.floor(g.score);
          g.lastUiTime = currentTime;
          setScore(g.lastUiScore);
        }

        // Environment shift every ENV_STEP points
        const envIdx = getEnvironmentIndex(g.score);
        if (envIdx !== g.envIndex) {
          g.envIndex = envIdx;
          const env = ENVIRONMENTS[envIdx];
          setEnvName(env.name);
          setEnvBanner(env.name);
          if (envBannerTimeout.current) window.clearTimeout(envBannerTimeout.current);
          envBannerTimeout.current = window.setTimeout(() => setEnvBanner(null), 2600);
        }

        // Player physics (jump & gravity)
        if (g.isJumping) {
          g.playerY += g.jumpVelocity;
          g.jumpVelocity += g.gravity;
          if (g.playerY >= g.groundY - g.playerHeight) {
            g.playerY = g.groundY - g.playerHeight;
            g.isJumping = false;
            g.jumpVelocity = 0;
          }
        }

        // Star background movement
        g.stars.forEach(star => {
          star.x -= star.speed * (currentSpeed * 0.3);
          if (star.x < 0) star.x = canvas.width;
        });

        // Obstacles spawn
        g.spawnTimer++;
        const spawnInterval = computeDifficulty(g.score).spawnInterval;
        if (g.spawnTimer > spawnInterval + Math.random() * 40) {
          g.spawnTimer = 0;
          const kind = pickSpawnKind(Math.random());
          if (kind === 'crystal') {
            // Ground Crystal / Obstacle
            g.obstacles.push({
              x: canvas.width + 50,
              y: g.groundY - 45,
              width: 32,
              height: 45,
              type: 'crystal',
              color: g.avatar.accentColor
            });
          } else if (kind === 'drone') {
            // Low Floating Drone (forces a crouch or a high jump)
            g.obstacles.push({
              x: canvas.width + 50,
              y: g.groundY - 75,
              width: 38,
              height: 28,
              type: 'drone',
              color: '#f43f5e'
            });
          } else {
            // Coin collectible
            g.coinsList.push({
              x: canvas.width + 50,
              y: g.groundY - 80 - Math.random() * 40,
              radius: 12,
              collected: false
            });
          }

          // Rare power-up drop, never at the very start of a run
          if (g.score > 60 && Math.random() < 0.18) {
            g.powerUpsList.push({
              x: canvas.width + 90,
              y: g.groundY - 90 - Math.random() * 45,
              kind: pickPowerUp(Math.random()) as PowerUpKind,
              size: 17,
            });
          }
        }

        // Update obstacles
        for (let i = g.obstacles.length - 1; i >= 0; i--) {
          const obs = g.obstacles[i];
          obs.x -= currentSpeed;

          // Collision detection (AABB with slight padding for fairness)
          const playerBox = playerHitbox(80, g.playerY, g.playerWidth, g.playerHeight);
          const obsBox = obstacleHitbox(obs.x, obs.y, obs.width, obs.height);

          if (aabbCollision(playerBox, obsBox)) {
            if (g.effects.shield > 0) {
              // Shield absorbs the impact: destroy the obstacle with a burst
              g.effects.shield = 0;
              setEffectsUi((prev) => ({ ...prev, shield: 0 }));
              playSound('shieldBreak');
              for (let p = 0; p < 18; p++) {
                g.particles.push({
                  x: obs.x + obs.width / 2,
                  y: obs.y + obs.height / 2,
                  vx: (Math.random() - 0.5) * 6,
                  vy: (Math.random() - 0.5) * 6,
                  size: Math.random() * 3 + 1.5,
                  color: '#38bdf8',
                  alpha: 1,
                });
              }
              g.obstacles.splice(i, 1);
              continue;
            }
            // Game Over!
            g.gameOver = true;
            playSound('gameover');
            setGameState('gameover');
            if (Math.floor(g.score) > g.highScore) {
              const newHigh = saveHighScore(g.score);
              setHighScore(newHigh);
              confetti({ particleCount: 100, spread: 70, origin: { y: 0.6 } });
            }
          }

          if (obs.x < -60) {
            g.obstacles.splice(i, 1);
          }
        }

        // Update coins
        for (let i = g.coinsList.length - 1; i >= 0; i--) {
          const coin = g.coinsList[i];
          coin.x -= currentSpeed;

          const playerCenterX = 80 + g.playerWidth / 2;
          const playerCenterY = g.playerY + g.playerHeight / 2;

          // Magnet power-up pulls nearby relics toward the player
          if (g.effects.magnet > 0) {
            const dx = playerCenterX - coin.x;
            const dy = playerCenterY - coin.y;
            const d = Math.hypot(dx, dy);
            if (d < 240 && d > 1) {
              coin.x += (dx / d) * 7;
              coin.y += (dy / d) * 7;
            }
          }

          // Check coin collection
          const dist = Math.hypot(playerCenterX - coin.x, playerCenterY - coin.y);

          if (!coin.collected && dist < coin.radius + 24) {
            coin.collected = true;
            g.coins += 10;
            setCoinsCollected(g.coins);
            playSound('coin');
          }

          if (coin.x < -30 || coin.collected) {
            g.coinsList.splice(i, 1);
          }
        }

        // Update power-ups
        for (let i = g.powerUpsList.length - 1; i >= 0; i--) {
          const pu = g.powerUpsList[i];
          pu.x -= currentSpeed;
          pu.y += Math.sin(currentTime / 300 + pu.x / 60) * 0.6;

          const playerBox = playerHitbox(80, g.playerY, g.playerWidth, g.playerHeight);
          const puBox = { x: pu.x - pu.size, y: pu.y - pu.size, width: pu.size * 2, height: pu.size * 2 };

          if (aabbCollision(playerBox, puBox)) {
            g.effects[pu.kind as PowerUpKind] = POWER_UPS[pu.kind as PowerUpKind].duration;
            g.lastUiEffects = {
              shield: Math.ceil(g.effects.shield),
              magnet: Math.ceil(g.effects.magnet),
              warp: Math.ceil(g.effects.warp),
              double: Math.ceil(g.effects.double),
            };
            setEffectsUi(g.lastUiEffects);
            playSound('powerup');
            const info = POWER_UPS[pu.kind as PowerUpKind];
            for (let p = 0; p < 14; p++) {
              g.particles.push({
                x: pu.x,
                y: pu.y,
                vx: (Math.random() - 0.5) * 5,
                vy: (Math.random() - 0.5) * 5,
                size: Math.random() * 3 + 1,
                color: info.color,
                alpha: 1,
              });
            }
            g.powerUpsList.splice(i, 1);
            continue;
          }

          if (pu.x < -40) {
            g.powerUpsList.splice(i, 1);
          }
        }

        // Update particles
        for (let i = g.particles.length - 1; i >= 0; i--) {
          const p = g.particles[i];
          p.x += p.vx;
          p.y += p.vy;
          p.alpha -= 0.03;
          if (p.alpha <= 0) {
            g.particles.splice(i, 1);
          }
        }
      }

      // --- 2. RENDER ---
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const g = gameRef.current;
      const env = ENVIRONMENTS[g.envIndex];

      // Environment-themed deep space gradient
      const bgGrad = ctx.createLinearGradient(0, 0, 0, canvas.height);
      bgGrad.addColorStop(0, env.skyTop);
      bgGrad.addColorStop(0.7, env.skyMid);
      bgGrad.addColorStop(1, env.skyBottom);
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Distant planet drifting with the world
      const planetY = canvas.height * 0.3;
      const planetX = canvas.width * 0.75 - ((performance.now() * 0.004 * (g.speed * g.gameSpeedMultiplier)) % (canvas.width * 1.6));
      ctx.fillStyle = env.planet;
      ctx.beginPath();
      ctx.arc(planetX, planetY, 46, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = env.planet;
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.ellipse(planetX, planetY, 70, 16, -0.35, 0, Math.PI * 2);
      ctx.stroke();

      // Draw Stars
      g.stars.forEach(star => {
        ctx.fillStyle = `rgba(255, 255, 255, ${star.alpha})`;
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
        ctx.fill();
      });

      // Draw Glowing Ground Horizon (environment colour)
      const gY = g.groundY;
      ctx.strokeStyle = env.ground;
      ctx.lineWidth = 3;
      ctx.shadowBlur = 15;
      ctx.shadowColor = env.accent;
      ctx.beginPath();
      ctx.moveTo(0, gY);
      ctx.lineTo(canvas.width, gY);
      ctx.stroke();
      ctx.shadowBlur = 0; // reset

      // Draw Grid lines on ground
      ctx.strokeStyle = env.accent;
      ctx.lineWidth = 1;
      const gridOffset = (performance.now() * 0.05 * (g.speed * g.gameSpeedMultiplier)) % 40;
      for (let x = -gridOffset; x < canvas.width; x += 40) {
        ctx.beginPath();
        ctx.moveTo(x, gY);
        ctx.lineTo(x - 20, canvas.height);
        ctx.stroke();
      }

      // Draw Obstacles
      gameRef.current.obstacles.forEach(obs => {
        ctx.save();
        ctx.shadowBlur = 12;
        ctx.shadowColor = obs.color;
        ctx.fillStyle = obs.color;
        
        if (obs.type === 'crystal') {
          // Futuristic Crystal Pillar
          ctx.beginPath();
          ctx.moveTo(obs.x + obs.width / 2, obs.y);
          ctx.lineTo(obs.x + obs.width, obs.y + obs.height * 0.7);
          ctx.lineTo(obs.x + obs.width * 0.7, obs.y + obs.height);
          ctx.lineTo(obs.x + obs.width * 0.3, obs.y + obs.height);
          ctx.lineTo(obs.x, obs.y + obs.height * 0.7);
          ctx.closePath();
          ctx.fill();

          // Inner glow
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.moveTo(obs.x + obs.width / 2, obs.y + 6);
          ctx.lineTo(obs.x + obs.width * 0.7, obs.y + obs.height * 0.7);
          ctx.lineTo(obs.x + obs.width / 2, obs.y + obs.height);
          ctx.closePath();
          ctx.fill();
        } else {
          // Hover Drone
          ctx.beginPath();
          ctx.ellipse(obs.x + obs.width / 2, obs.y + obs.height / 2, obs.width / 2, obs.height / 3, 0, 0, Math.PI * 2);
          ctx.fill();
          // Red sensor eye
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(obs.x + obs.width / 2, obs.y + obs.height / 2, 4, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      });

      // Draw Coins
      gameRef.current.coinsList.forEach(coin => {
        ctx.save();
        ctx.shadowBlur = 15;
        ctx.shadowColor = '#fbbf24';
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath();
        ctx.arc(coin.x, coin.y, coin.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fef3c7';
        ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('✦', coin.x, coin.y);
        ctx.restore();
      });

      // Draw Power-ups
      g.powerUpsList.forEach(pu => {
        const info = POWER_UPS[pu.kind as PowerUpKind];
        const bob = Math.sin(performance.now() / 300 + pu.x / 60) * 0.12 + 1;
        ctx.save();
        ctx.translate(pu.x, pu.y);
        ctx.scale(bob, bob);
        ctx.rotate(Math.PI / 4);
        ctx.shadowBlur = 18;
        ctx.shadowColor = info.color;
        ctx.fillStyle = '#0c0a09';
        ctx.strokeStyle = info.color;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(-pu.size, -pu.size, pu.size * 2, pu.size * 2, 6);
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        // Glyph
        ctx.save();
        ctx.translate(pu.x, pu.y);
        ctx.fillStyle = info.color;
        ctx.strokeStyle = info.color;
        ctx.lineWidth = 2.5;
        ctx.lineCap = 'round';
        if (pu.kind === 'shield') {
          ctx.beginPath();
          ctx.moveTo(0, -8);
          ctx.quadraticCurveTo(8, -6, 8, 0);
          ctx.quadraticCurveTo(8, 7, 0, 10);
          ctx.quadraticCurveTo(-8, 7, -8, 0);
          ctx.quadraticCurveTo(-8, -6, 0, -8);
          ctx.closePath();
          ctx.stroke();
        } else if (pu.kind === 'magnet') {
          ctx.beginPath();
          ctx.arc(0, -2, 7, Math.PI, 0);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(-7, -2);
          ctx.lineTo(-7, 7);
          ctx.moveTo(7, -2);
          ctx.lineTo(7, 7);
          ctx.stroke();
        } else if (pu.kind === 'warp') {
          ctx.beginPath();
          ctx.arc(0, 0, 8, 0, Math.PI * 2);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(0, -5);
          ctx.moveTo(0, 0);
          ctx.lineTo(4, 2);
          ctx.stroke();
        } else {
          ctx.font = 'bold 13px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('×2', 0, 1);
        }
        ctx.restore();
      });

      // Draw Particles
      g.particles.forEach(p => {
        ctx.fillStyle = p.color;
        ctx.globalAlpha = p.alpha;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      });

      // Draw Player creature
      const av = g.avatar;
      const px = 80;
      const py = g.playerY;
      const pw = g.playerWidth;
      const ph = g.playerHeight;

      ctx.save();
      ctx.shadowBlur = 20;
      ctx.shadowColor = av.glowColor;
      drawCreature(ctx, av.id, px, py, pw, ph, { color: av.color, accent: av.accentColor });
      ctx.restore();

      requestRef.current = requestAnimationFrame(loop);
    };

    requestRef.current = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(requestRef.current);
      window.removeEventListener('resize', updateCanvasSize);
    };
  }, [activeTab, gameState, playSound]);

  // Handle Score Submission to Supabase
  const handleScoreSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!playerName.trim()) return;
    saveProfile(playerName, selectedAvatarId);
    setSubmitting(true);
    const success = await submitScore({
      player_name: playerName,
      avatar_id: selectedAvatarId,
      score: score
    });
    setSubmitting(false);
    setSubmitted(true);
    setSubmitOk(success);
    if (success) {
      confetti({ particleCount: 80, spread: 60 });
    }
  };

  const currentAvatar = AVATARS.find((a: any) => a.id === selectedAvatarId) || AVATARS[0];

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col font-sans selection:bg-cyan-500 selection:text-black">
      
      {/* Top Header Navigation */}
      <header className="border-b border-zinc-800 bg-zinc-950/80 backdrop-blur-md sticky top-0 z-50 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3 cursor-pointer" onClick={() => { setActiveTab('home'); setGameState('menu'); }}>
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center shadow-lg shadow-cyan-500/20">
            <Sparkles className="w-6 h-6 text-black animate-pulse" />
          </div>
          <div>
            <h1 className="font-black tracking-wider text-lg bg-gradient-to-r from-cyan-400 via-blue-400 to-indigo-400 bg-clip-text text-transparent">
              STELLAR RUN
            </h1>
            <p className="text-xs text-zinc-400">Chroniques du Cosmos</p>
          </div>
        </div>

        {/* Nav Tabs */}
        <nav className="hidden md:flex items-center gap-1 bg-zinc-900/80 p-1.5 rounded-xl border border-zinc-800">
          <button
            onClick={() => { setActiveTab('home'); setGameState('menu'); }}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${activeTab === 'home' ? 'bg-cyan-500 text-black shadow-md shadow-cyan-500/20' : 'text-zinc-400 hover:text-white hover:bg-zinc-800'}`}
          >
            Accueil
          </button>
          <button
            onClick={() => { setActiveTab('game'); startGame(); }}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${activeTab === 'game' ? 'bg-cyan-500 text-black shadow-md shadow-cyan-500/20' : 'text-zinc-400 hover:text-white hover:bg-zinc-800'}`}
          >
            Jouer
          </button>
          <button
            onClick={() => { setActiveTab('avatar'); setGameState('menu'); }}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${activeTab === 'avatar' ? 'bg-cyan-500 text-black shadow-md shadow-cyan-500/20' : 'text-zinc-400 hover:text-white hover:bg-zinc-800'}`}
          >
            Avatars & Profil
          </button>
          <button
            onClick={() => { setActiveTab('leaderboard'); setGameState('menu'); }}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${activeTab === 'leaderboard' ? 'bg-cyan-500 text-black shadow-md shadow-cyan-500/20' : 'text-zinc-400 hover:text-white hover:bg-zinc-800'}`}
          >
            Classement
          </button>
        </nav>

        {/* Right controls */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => setSoundEnabled(!soundEnabled)}
            className="p-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-white transition-colors"
            title={soundEnabled ? "Désactiver le son" : "Activer le son"}
          >
            {soundEnabled ? <Volume2 className="w-5 h-5 text-cyan-400" /> : <VolumeX className="w-5 h-5" />}
          </button>

          <div 
            onClick={() => setActiveTab('avatar')}
            className="flex items-center gap-2 bg-zinc-900 border border-zinc-800 px-3 py-1.5 rounded-xl cursor-pointer hover:border-cyan-500/50 transition-colors"
          >
            <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ backgroundColor: currentAvatar.color + '33' }}>
              <CreatureAvatar avatar={currentAvatar} className="w-6 h-6" />
            </div>
            <span className="text-sm font-medium hidden sm:inline">{playerName}</span>
          </div>
        </div>
      </header>

      {/* Mobile Bottom Navigation Bar */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-zinc-950/90 backdrop-blur-md border-t border-zinc-800 flex justify-around p-3">
        <button
          onClick={() => { setActiveTab('home'); setGameState('menu'); }}
          className={`flex flex-col items-center gap-1 text-xs ${activeTab === 'home' ? 'text-cyan-400 font-bold' : 'text-zinc-400'}`}
        >
          <Sparkles className="w-5 h-5" />
          Accueil
        </button>
        <button
          onClick={() => { setActiveTab('game'); startGame(); }}
          className={`flex flex-col items-center gap-1 text-xs ${activeTab === 'game' ? 'text-cyan-400 font-bold' : 'text-zinc-400'}`}
        >
          <Play className="w-5 h-5" />
          Jouer
        </button>
        <button
          onClick={() => { setActiveTab('avatar'); setGameState('menu'); }}
          className={`flex flex-col items-center gap-1 text-xs ${activeTab === 'avatar' ? 'text-cyan-400 font-bold' : 'text-zinc-400'}`}
        >
          <Shield className="w-5 h-5" />
          Avatars
        </button>
        <button
          onClick={() => { setActiveTab('leaderboard'); setGameState('menu'); }}
          className={`flex flex-col items-center gap-1 text-xs ${activeTab === 'leaderboard' ? 'text-cyan-400 font-bold' : 'text-zinc-400'}`}
        >
          <Trophy className="w-5 h-5" />
          Scores
        </button>
      </div>

      {/* Main Content View Container */}
      <main className="flex-1 flex flex-col pb-20 md:pb-8">

        {/* HOME TAB */}
        {activeTab === 'home' && (
          <div className="flex-1 flex flex-col items-center justify-center px-6 py-12 text-center max-w-4xl mx-auto">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 text-sm font-medium mb-6">
              <Sparkles className="w-4 h-4 animate-spin" />
              <span>Nouvelle Expérience • Édition Stellaire</span>
            </div>

            <h1 className="text-5xl md:text-7xl font-black tracking-tight mb-6 bg-gradient-to-r from-cyan-400 via-blue-400 to-indigo-500 bg-clip-text text-transparent">
              Fendez le Cosmos à Pleine Vitesse
            </h1>

            <p className="text-lg md:text-xl text-zinc-400 max-w-2xl mb-10">
              Incarnez un éclaireur interstellaire, évitez les anomalies quantiques, collectez des reliques d'énergie et gravez votre nom dans le classement galactique.
            </p>

            <div className="flex flex-col sm:flex-row items-center gap-4 w-full justify-center mb-16">
              <button
                onClick={() => { setActiveTab('game'); startGame(); }}
                className="w-full sm:w-auto px-8 py-4 rounded-2xl bg-cyan-500 hover:bg-cyan-400 text-black font-bold text-lg shadow-xl shadow-cyan-500/25 transition-all transform hover:-translate-y-0.5 flex items-center justify-center gap-3"
              >
                <Play className="w-5 h-5 fill-black" />
                Lancer la Mission
              </button>
              <button
                onClick={() => setActiveTab('avatar')}
                className="w-full sm:w-auto px-8 py-4 rounded-2xl bg-zinc-900 hover:bg-zinc-800 text-white font-semibold text-lg border border-zinc-800 transition-all flex items-center justify-center gap-3"
              >
                <Shield className="w-5 h-5 text-cyan-400" />
                Choisir mon Avatar
              </button>
            </div>

            {/* Features Highlight Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full text-left">
              <div className="p-6 rounded-2xl bg-zinc-900/50 border border-zinc-800/80 backdrop-blur-sm">
                <div className="w-12 h-12 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400 mb-4">
                  <Zap className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-bold mb-2">Gameplay Fluide</h3>
                <p className="text-sm text-zinc-400">Contrôles précis au clavier ou au tactile, avec accélération progressive et obstacles dynamiques.</p>
              </div>

              <div className="p-6 rounded-2xl bg-zinc-900/50 border border-zinc-800/80 backdrop-blur-sm">
                <div className="w-12 h-12 rounded-xl bg-pink-500/10 border border-pink-500/20 flex items-center justify-center text-pink-400 mb-4">
                  <Sparkles className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-bold mb-2">Avatars Originaux</h3>
                <p className="text-sm text-zinc-400">Sélectionnez votre pilote parmi 6 entités cosmiques uniques dotées d'auras personnalisées.</p>
              </div>

              <div className="p-6 rounded-2xl bg-zinc-900/50 border border-zinc-800/80 backdrop-blur-sm">
                <div className="w-12 h-12 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 mb-4">
                  <Trophy className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-bold mb-2">Classement Mondial</h3>
                <p className="text-sm text-zinc-400">Propulsé par Supabase pour comparer vos scores en direct avec les meilleurs pilotes de la galaxie.</p>
              </div>
            </div>
          </div>
        )}

        {/* GAME TAB */}
        {activeTab === 'game' && (
          <div className="flex-1 flex flex-col items-center justify-center px-4 py-8 max-w-5xl mx-auto w-full">
            
            {/* Game Header HUD */}
            <div className="w-full flex items-center justify-between bg-zinc-900/80 border border-zinc-800 px-6 py-4 rounded-2xl mb-4 backdrop-blur-md">
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ backgroundColor: currentAvatar.color + '33' }}>
                    <CreatureAvatar avatar={currentAvatar} className="w-7 h-7" animated />
                  </div>
                  <div>
                    <div className="text-xs text-zinc-400">Pilote</div>
                    <div className="text-sm font-bold">{playerName}</div>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-6">
                <div>
                  <div className="text-xs text-zinc-400 text-center">Score</div>
                  <div className="text-2xl font-black text-cyan-400 font-mono">{score}</div>
                </div>
                <div>
                  <div className="text-xs text-zinc-400 text-center">Record</div>
                  <div className="text-xl font-bold text-amber-400 font-mono">{highScore}</div>
                </div>
                <div>
                  <div className="text-xs text-zinc-400 text-center">Reliques ✦</div>
                  <div className="text-xl font-bold text-yellow-400 font-mono">{coinsCollected}</div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    gameRef.current.paused = !gameRef.current.paused;
                    setGameState(gameRef.current.paused ? 'paused' : 'playing');
                  }}
                  className="p-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 transition-colors"
                >
                  {gameState === 'playing' ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
                </button>
                <button
                  onClick={startGame}
                  className="p-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 transition-colors"
                  title="Recommencer"
                >
                  <RotateCcw className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Live status strip: environment + active power-ups */}
            <div className="w-full flex flex-wrap items-center justify-between gap-3 mb-4 px-1">
              <div className="flex items-center gap-2 text-xs text-zinc-400">
                <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
                Environnement : <span className="text-zinc-200 font-semibold">{envName}</span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {(Object.keys(effectsUi) as PowerUpKind[]).filter((k) => effectsUi[k] > 0).map((k) => {
                  const info = POWER_UPS[k];
                  const Icon = k === 'shield' ? Shield : k === 'magnet' ? Magnet : k === 'warp' ? Clock : Zap;
                  return (
                    <span
                      key={k}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border"
                      style={{ color: info.color, borderColor: info.color + '66', backgroundColor: info.color + '14' }}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      {info.name}
                      <span className="font-mono opacity-80">{Math.ceil(effectsUi[k])}s</span>
                    </span>
                  );
                })}
                {Object.values(effectsUi).every((v) => v <= 0) && (
                  <span className="text-[11px] text-zinc-500">Aucun bonus actif</span>
                )}
              </div>
            </div>

            {/* Canvas Container */}
            <div className="relative w-full rounded-2xl overflow-hidden border border-zinc-800 bg-zinc-900 shadow-2xl">
              <canvas
                ref={canvasRef}
                onClick={handleJump}
                onTouchStart={handleJump}
                className="w-full h-[360px] block cursor-pointer touch-none"
              />

              {/* Environment change banner */}
              {envBanner && (
                <div className="absolute top-4 left-1/2 -translate-x-1/2 px-5 py-2.5 rounded-xl bg-black/70 backdrop-blur-md border border-cyan-500/40 text-cyan-300 text-sm font-bold tracking-wide animate-pulse pointer-events-none">
                  ✦ Nouvel environnement : {envBanner}
                </div>
              )}

              {/* PAUSED OVERLAY */}
              {gameState === 'paused' && (
                <div className="absolute inset-0 bg-black/80 backdrop-blur-sm flex flex-col items-center justify-center gap-4">
                  <h2 className="text-3xl font-black tracking-wide text-cyan-400">PARTIE EN PAUSE</h2>
                  <p className="text-sm text-zinc-400">Appuyez sur Reprendre ou P pour continuer</p>
                  <button
                    onClick={() => {
                      gameRef.current.paused = false;
                      setGameState('playing');
                    }}
                    className="px-6 py-3 rounded-xl bg-cyan-500 text-black font-bold hover:bg-cyan-400 transition-colors flex items-center gap-2"
                  >
                    <Play className="w-5 h-5 fill-black" />
                    Reprendre
                  </button>
                </div>
              )}

              {/* GAME OVER OVERLAY */}
              {gameState === 'gameover' && (
                <div className="absolute inset-0 bg-black/85 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center">
                  <div className="w-16 h-16 rounded-2xl bg-red-500/10 border border-red-500/30 flex items-center justify-center text-red-400 mb-4 animate-bounce">
                    <Shield className="w-8 h-8" />
                  </div>
                  <h2 className="text-3xl font-black tracking-wide text-red-500 mb-1">IMPACT DÉTECTÉ</h2>
                  <p className="text-sm text-zinc-400 mb-6">Votre vaisseau a percuté une anomalie cosmique.</p>

                  <div className="flex gap-6 mb-8 bg-zinc-900/80 border border-zinc-800 px-6 py-4 rounded-xl">
                    <div>
                      <div className="text-xs text-zinc-400">Score Final</div>
                      <div className="text-2xl font-black text-cyan-400 font-mono">{score}</div>
                    </div>
                    <div className="border-r border-zinc-800"></div>
                    <div>
                      <div className="text-xs text-zinc-400">Reliques</div>
                      <div className="text-2xl font-black text-amber-400 font-mono">{coinsCollected}</div>
                    </div>
                  </div>

                  {/* Score Submission Form */}
                  {!submitted ? (
                    <form onSubmit={handleScoreSubmit} className="flex flex-col sm:flex-row gap-3 w-full max-w-md mb-6">
                      <input
                        type="text"
                        value={playerName}
                        onChange={(e) => setPlayerName(e.target.value)}
                        placeholder="Votre Pseudonyme"
                        maxLength={20}
                        required
                        className="flex-1 bg-zinc-900 border border-zinc-800 px-4 py-3 rounded-xl text-white font-medium focus:outline-none focus:border-cyan-500"
                      />
                      <button
                        type="submit"
                        disabled={submitting}
                        className="px-6 py-3 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-black font-bold transition-all disabled:opacity-50"
                      >
                        {submitting ? 'Envoi...' : 'Enregistrer'}
                      </button>
                    </form>
                  ) : (
                    <div className={`px-6 py-3 rounded-xl text-sm font-semibold mb-6 border ${submitOk ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' : 'bg-amber-500/10 border-amber-500/30 text-amber-300'}`}>
                      {submitOk
                        ? '✓ Score enregistré dans le classement mondial !'
                        : '✓ Score sauvegardé localement · classement en ligne indisponible'}
                    </div>
                  )}

                  <div className="flex gap-4">
                    <button
                      onClick={startGame}
                      className="px-6 py-3 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-black font-bold transition-colors flex items-center gap-2"
                    >
                      <RotateCcw className="w-5 h-5" />
                      Rejouer
                    </button>
                    <button
                      onClick={() => setActiveTab('leaderboard')}
                      className="px-6 py-3 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-white font-semibold border border-zinc-800 transition-colors flex items-center gap-2"
                    >
                      <Trophy className="w-5 h-5 text-amber-400" />
                      Classement
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Game Controls Guide */}
            <div className="w-full mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-2xl bg-zinc-900/50 border border-zinc-800 flex items-center gap-4">
                <div className="p-3 rounded-xl bg-zinc-800 text-cyan-400">
                  <Monitor className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="font-bold text-sm">Commandes Clavier</h4>
                  <p className="text-xs text-zinc-400"><kbd className="px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-200">Espace</kbd> ou <kbd className="px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-200">↑</kbd> pour sauter • <kbd className="px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-200">↓</kbd> pour esquiver • <kbd className="px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-200">P</kbd> Pause</p>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-zinc-900/50 border border-zinc-800 flex items-center gap-4">
                <div className="p-3 rounded-xl bg-zinc-800 text-pink-400">
                  <Smartphone className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="font-bold text-sm">Commandes Tactiles</h4>
                  <p className="text-xs text-zinc-400">Touchez l'écran de jeu ou le bouton de saut pour propulser votre pilote vers le haut.</p>
                </div>
              </div>
            </div>

          </div>
        )}

        {/* AVATAR TAB */}
        {activeTab === 'avatar' && (
          <div className="flex-1 flex flex-col items-center px-6 py-10 max-w-5xl mx-auto w-full">
            <div className="text-center mb-10">
              <h2 className="text-3xl font-black mb-3">Galerie des Avatars & Profil</h2>
              <p className="text-zinc-400 max-w-lg mx-auto">
                Personnalisez votre identité de pilote interstellaire. Votre avatar sélectionné vous accompagnera dans toutes vos missions et s'affichera dans le classement.
              </p>
            </div>

            {/* Profile settings card */}
            <div className="w-full bg-zinc-900/80 border border-zinc-800 p-6 rounded-2xl mb-10 backdrop-blur-sm max-w-xl">
              <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">
                Pseudonyme du Pilote
              </label>
              <div className="flex gap-3">
                <input
                  type="text"
                  value={playerName}
                  onChange={(e) => setPlayerName(e.target.value)}
                  onBlur={() => saveProfile(playerName, selectedAvatarId)}
                  maxLength={20}
                  className="flex-1 bg-zinc-950 border border-zinc-800 px-4 py-3 rounded-xl text-white font-medium focus:outline-none focus:border-cyan-500"
                  placeholder="Entrez votre pseudo..."
                />
                <div className="px-5 py-3 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 flex items-center gap-2 text-sm font-bold">
                  <span>Enregistré</span>
                </div>
              </div>
            </div>

            {/* Avatars Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 w-full">
              {AVATARS.map((avatar: any) => {
                const isSelected = selectedAvatarId === avatar.id;
                return (
                  <div
                    key={avatar.id}
                    onClick={() => {
                      saveProfile(playerName, avatar.id);
                      playSound('click');
                    }}
                    className={`relative p-6 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between ${isSelected ? 'bg-zinc-900 border-cyan-500 shadow-xl shadow-cyan-500/10' : 'bg-zinc-900/40 border-zinc-800 hover:border-zinc-700'}`}
                  >
                    {isSelected && (
                      <div className="absolute top-4 right-4 px-3 py-1 rounded-full bg-cyan-500 text-black text-xs font-bold">
                        Actif
                      </div>
                    )}

                    <div>
                      <div className="w-20 h-20 rounded-2xl flex items-center justify-center mb-4 shadow-lg" style={{ backgroundColor: avatar.color + '1f', boxShadow: `0 0 24px ${avatar.glowColor}` }}>
                        <CreatureAvatar avatar={avatar} className="w-16 h-16" animated={isSelected} />
                      </div>
                      <h3 className="text-xl font-bold mb-1">{avatar.name}</h3>
                      <div className="text-xs font-semibold text-cyan-400 mb-3">{avatar.role}</div>
                      <p className="text-sm text-zinc-400 mb-6">{avatar.description}</p>
                    </div>

                    <button
                      className={`w-full py-3 rounded-xl font-bold text-sm transition-colors ${isSelected ? 'bg-cyan-500 text-black' : 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'}`}
                    >
                      {isSelected ? 'Avatar Sélectionné' : 'Sélectionner'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* LEADERBOARD TAB */}
        {activeTab === 'leaderboard' && (
          <div className="flex-1 flex flex-col items-center px-6 py-10 max-w-4xl mx-auto w-full">
            <div className="text-center mb-10">
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-400 text-sm font-medium mb-4">
                <Trophy className="w-4 h-4" />
                <span>Classement Galactique</span>
              </div>
              <h2 className="text-3xl font-black mb-3">Tableau d'Honneur</h2>
              <p className="text-zinc-400 max-w-md mx-auto">
                Les meilleurs pilotes de la galaxie. Supabase synchronise en temps réel les performances de tous les explorateurs.
              </p>
            </div>

            {/* Supabase Status Alert */}
            {!isSupabaseConfigured && (
              <div className="w-full mb-6 p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-sm flex items-center justify-between">
                <div>
                  <strong>Mode Local actif :</strong> Connectez Supabase dans <code className="bg-zinc-950 px-1.5 py-0.5 rounded text-xs">src/lib/supabase.ts</code> ou via les variables d'environnement pour activer le classement mondial en ligne.
                </div>
              </div>
            )}

            {/* Leaderboard Table */}
            <div className="w-full bg-zinc-900/80 border border-zinc-800 rounded-2xl overflow-hidden backdrop-blur-sm">
              <div className="px-6 py-4 border-b border-zinc-800 flex items-center justify-between text-xs font-semibold text-zinc-400 uppercase tracking-wider">
                <span>Rang &amp; Pilote</span>
                <span>Score</span>
              </div>

              {loadingLB ? (
                <div className="p-12 text-center text-zinc-400">Chargement des données stellaires...</div>
              ) : leaderboard.length === 0 ? (
                <div className="p-12 text-center text-zinc-400">Aucun score enregistré pour l'instant. Soyez le premier !</div>
              ) : (
                <div className="divide-y divide-zinc-800/80">
                  {leaderboard.map((entry, index) => {
                    const av = AVATARS.find((a: any) => a.id === entry.avatar_id) || AVATARS[0];
                    return (
                      <div key={entry.id || index} className="px-6 py-4 flex items-center justify-between hover:bg-zinc-800/40 transition-colors">
                        <div className="flex items-center gap-4">
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center font-black text-sm ${index === 0 ? 'bg-amber-400 text-black shadow-lg shadow-amber-400/30' : index === 1 ? 'bg-zinc-300 text-black' : index === 2 ? 'bg-amber-700 text-white' : 'bg-zinc-800 text-zinc-400'}`}>
                            {index + 1}
                          </div>

                          <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ backgroundColor: av.color + '26' }}>
                            <CreatureAvatar avatar={av} className="w-7 h-7" />
                          </div>

                          <div>
                            <div className="font-bold text-white">{entry.player_name}</div>
                            <div className="text-xs text-zinc-400">{av.name}</div>
                          </div>
                        </div>

                        <div className="text-xl font-black text-cyan-400 font-mono">
                          {entry.score}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="mt-8 flex gap-4">
              <button
                onClick={loadLBData}
                className="px-6 py-3 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-white font-semibold border border-zinc-800 transition-colors"
              >
                Actualiser le classement
              </button>
              <button
                onClick={() => { setActiveTab('game'); startGame(); }}
                className="px-6 py-3 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-black font-bold transition-colors"
              >
                Jouer une partie
              </button>
            </div>
          </div>
        )}

      </main>

      {/* Footer */}
      <footer className="border-t border-zinc-800/80 py-6 px-6 text-center text-xs text-zinc-500">
        <p>Stellar Run • Jeu Web Indépendant &amp; Cosmique • Optimisé pour Vercel &amp; Supabase</p>
      </footer>
    </div>
  );
}
