import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type CSSProperties } from 'react';
import { GameCanvas, type GameCanvasHandle } from './game/GameCanvas';
import { getScores, saveScore } from './lib/scores';
import { isSupabaseConfigured } from './lib/supabase';
import { readSettings, subscribeSettings, writeSettings } from './lib/settings';
import { AVATARS, DEFAULT_AVATAR, type GameStatus, type PlayerAvatar, type ScoreEntry } from './types';

const AVATAR_KEY = 'dustbound:avatar:v1';
const NAME_KEY = 'dustbound:name:v1';
const BEST_KEY = 'dustbound:best:v1';
const ONBOARDED_KEY = 'dustbound:onboarded:v1';

function readAvatar(): PlayerAvatar {
  try {
    const saved = JSON.parse(localStorage.getItem(AVATAR_KEY) ?? 'null') as PlayerAvatar | null;
    const definition = saved && AVATARS.find((item) => item.id === saved.id);
    if (definition && definition.colors.includes(saved.color)) return saved;
  } catch { /* Use the default companion. */ }
  return DEFAULT_AVATAR;
}

function AvatarBadge({ avatar, size = 'normal' }: { avatar: PlayerAvatar; size?: 'normal' | 'small' }) {
  const definition = AVATARS.find((item) => item.id === avatar.id) ?? AVATARS[0];
  return <span className={`avatar-badge ${size}`} style={{ '--avatar-color': avatar.color } as CSSProperties}>{definition.emoji}</span>;
}

function scoreLabel(value: number): string {
  return Math.max(0, value).toString().padStart(5, '0');
}

export default function App() {
  const gameRef = useRef<GameCanvasHandle | null>(null);
  const [avatar, setAvatar] = useState<PlayerAvatar>(readAvatar);
  const [status, setStatus] = useState<GameStatus>('ready');
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(() => Number(localStorage.getItem(BEST_KEY) ?? 0));
  const [name, setName] = useState(() => localStorage.getItem(NAME_KEY) ?? '');
  const [scores, setScores] = useState<ScoreEntry[]>([]);
  const [scoreSource, setScoreSource] = useState<'online' | 'local'>('local');
  const [scoreError, setScoreError] = useState('');
  const [savedMessage, setSavedMessage] = useState('');
  const [saving, setSaving] = useState(false);
  const [showAvatars, setShowAvatars] = useState(false);
  const [settings, setSettings] = useState(() => readSettings());

  const currentAvatar = useMemo(() => AVATARS.find((item) => item.id === avatar.id) ?? AVATARS[0], [avatar.id]);

  const refreshScores = useCallback(async () => {
    const result = await getScores();
    setScores(result.scores);
    setScoreSource(result.source);
  }, []);

  useEffect(() => { void refreshScores(); }, [refreshScores]);
  useEffect(() => { localStorage.setItem(AVATAR_KEY, JSON.stringify(avatar)); }, [avatar]);
  useEffect(() => { localStorage.setItem(NAME_KEY, name); }, [name]);
  useEffect(() => subscribeSettings(setSettings), []);

  const handleStatus = useCallback((next: GameStatus) => setStatus(next), []);
  const handleScore = useCallback((next: number) => setScore(next), []);
  const handleGameOver = useCallback((finalScore: number) => {
    setScore(finalScore);
    setBest((previous) => Math.max(previous, finalScore));
    setSavedMessage('');
    setScoreError('');
  }, []);
  useEffect(() => { localStorage.setItem(BEST_KEY, String(best)); }, [best]);

  const startGame = () => {
    setSavedMessage('');
    setScoreError('');
    try { localStorage.setItem(ONBOARDED_KEY, '1'); } catch { /* Storage can be unavailable. */ }
    gameRef.current?.start();
  };
  const togglePause = () => {
    if (status === 'running') gameRef.current?.pause();
    else if (status === 'paused') gameRef.current?.resume();
  };

  const chooseAvatar = (id: PlayerAvatar['id']) => {
    const definition = AVATARS.find((item) => item.id === id);
    if (definition) setAvatar({ id, color: definition.colors[0] });
  };

  const submitScore = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (score <= 0 || saving) return;
    setSaving(true);
    setScoreError('');
    setSavedMessage('');
    try {
      const result = await saveScore({ name, score, avatar });
      setSavedMessage(result.source === 'online' ? 'Ton score est dans le classement mondial.' : 'Score conservé sur cet appareil.');
      if (result.warning) setScoreError(result.warning);
      await refreshScores();
    } catch {
      setScoreError('Impossible d’enregistrer ce score pour le moment.');
    } finally {
      setSaving(false);
    }
  };

  const isNewRunner = (() => {
    try { return localStorage.getItem(ONBOARDED_KEY) !== '1'; } catch { return true; }
  })();

  return (
    <div className="site-shell">
      <div className="ambient ambient-one" />
      <div className="ambient ambient-two" />
      <header className="topbar wrap">
        <a className="brand" href="#top" aria-label="Dustbound Run, accueil">
          <span className="brand-mark"><svg viewBox="0 0 34 34" aria-hidden="true"><path d="M6 24.5 12.5 8l5.2 11.1L22 11l6 13.5H6Z" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinejoin="round"/><path d="M10 24.5h15" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round"/></svg></span>
          <span className="brand-word">DUSTBOUND<span>RUN</span></span>
        </a>
        <nav className="top-nav" aria-label="Navigation principale">
          <a href="#play">Jouer</a><a href="#companions">Compagnons</a><a href="#leaderboard">Classement</a>
        </nav>
        <a className="top-cta" href="#play">Lancer une partie <span>↗</span></a>
      </header>

      <main id="top" className="wrap">
        <section className="hero-intro">
          <div className="hero-copy">
            <div className="eyebrow"><span className="live-dot" /> UNE PETITE AVENTURE SANS FIN</div>
            <h1>Find your<br /><em>next horizon.</em></h1>
            <p className="hero-description">Traverse les terres oubliées, esquive les fragments du monde et découvre jusqu’où ton compagnon peut courir.</p>
            <div className="hero-meta"><span><i className="meta-icon">✳</i> ARCADE RUNNER</span><span><i className="meta-icon">⌁</i> CLAVIER & TACTILE</span><span><i className="meta-icon">◷</i> 2 MIN POUR JOUER</span></div>
          </div>
          <div className="hero-art" aria-hidden="true">
            <div className="orbit orbit-a" /><div className="orbit orbit-b" /><div className="hero-planet"><span /></div>
            <div className="hero-spark spark-a">✦</div><div className="hero-spark spark-b">·</div>
            <div className="hero-art-caption"><span>FIELD NOTE 001</span><b>THE DUST SEA</b></div>
          </div>
        </section>

        <section className="play-layout" id="play">
          <div className="play-main">
            <div className="section-heading">
              <div><span className="section-kicker">01 / THE RUN</span><h2>Take the long way.</h2></div>
              <div className={`status-pill ${status}`}><span />{status === 'running' ? 'EN COURSE' : status === 'paused' ? 'EN PAUSE' : status === 'over' ? 'PARTIE TERMINÉE' : 'PRÊT À PARTIR'}</div>
            </div>
            <div className="game-card">
              <div className="game-card-top"><div className="world-label"><span className="world-pin" /> SECTEUR 01 <b>/</b> DUST SEA</div><div className="game-stats"><div><span>SCORE</span><strong>{scoreLabel(score)}</strong></div><div><span>PERSONNEL</span><strong>{scoreLabel(best)}</strong></div></div></div>
              <div className="canvas-wrap">
                <GameCanvas ref={gameRef} avatar={avatar} onStatus={handleStatus} onScore={handleScore} onGameOver={handleGameOver} />
                {status !== 'running' && (
                  <div className={`game-overlay ${status}`}>
                    {status === 'ready' && <><div className="overlay-icon">✦</div><span className="overlay-kicker">LE MONDE T’ATTEND</span><h3>Ready, {name.trim() || 'runner'}?</h3><p>Un saut au bon moment peut tout changer.</p>
                      {isNewRunner && <p className="overlay-hint">Première course ? Espace / ↑ pour sauter, ↓ pour t’abaisser sous les drones.</p>}
                      <button className="primary-button" onClick={startGame}>Commencer la course <span>→</span></button><small>ESPACE / ↑ POUR SAUTER</small></>}
                    {status === 'paused' && <><div className="overlay-icon">Ⅱ</div><span className="overlay-kicker">ON REPREND SON SOUFFLE</span><h3>Pause.</h3><p>Le désert peut attendre quelques secondes.</p><button className="primary-button" onClick={() => gameRef.current?.resume()}>Reprendre <span>→</span></button></>}
                    {status === 'over' && <><div className="overlay-icon game-over-icon">↗</div><span className="overlay-kicker">FIN DE L’EXPÉDITION</span><h3>Encore un horizon ?</h3><p>Tu as parcouru <b>{scoreLabel(score)}</b> points de poussière.</p><p className="overlay-guidance">Enregistre ton score ci-dessous pour figurer au classement.</p><button className="primary-button" onClick={startGame}>Rejouer <span>→</span></button><small className="overlay-shortcut">Espace / ↑ pour rejouer</small></>}
                  </div>
                )}
              </div>
              <div className="game-controls"><span><kbd>SPACE</kbd> / <kbd>↑</kbd> SAUTER</span><span><kbd>↓</kbd> / <kbd>S</kbd> S’ABAISSER</span><span><kbd>Échap</kbd> / <kbd>P</kbd> PAUSE</span><span className="touch-hint">TOUCHE L’ÉCRAN POUR SAUTER</span><button className="quiet-button duck-button" onPointerDown={() => gameRef.current?.duck(true)} onPointerUp={() => gameRef.current?.duck(false)} onPointerLeave={() => gameRef.current?.duck(false)} onPointerCancel={() => gameRef.current?.duck(false)} disabled={status !== 'running'}>Baisser <span>↓</span></button><button className="quiet-button" onClick={togglePause} disabled={status === 'ready' || status === 'over'}>{status === 'paused' ? 'Reprendre' : 'Pause'} <span>Ⅱ</span></button></div>
            </div>
            {status === 'over' && (
              <form className="save-score-card" onSubmit={submitScore}>
                <div className="save-score-copy"><span className="section-kicker">TON RÉSULTAT</span><h3>Garde une trace de ta course.</h3><p>Choisis un nom et partage ton score avec les autres runners.</p></div>
                <div className="save-score-fields"><label className="sr-only" htmlFor="player-name">Ton pseudonyme</label><input id="player-name" value={name} onChange={(event) => setName(event.target.value)} maxLength={18} placeholder="Ton pseudo" required /><button className="primary-button" type="submit" disabled={saving || score <= 0}>{saving ? 'Envoi…' : 'Enregistrer le score'} <span>→</span></button></div>
                {(savedMessage || scoreError) && <p className={scoreError ? 'form-feedback warning' : 'form-feedback'}>{scoreError || savedMessage}</p>}
              </form>
            )}
          </div>

          <aside className="side-column">
            <section className="side-card companion-card" id="companions">
              <div className="side-card-heading"><div><span className="section-kicker">02 / TON COMPAGNON</span><h3>Pick your spirit.</h3></div><span className="tiny-count">{AVATARS.length} AVATARS</span></div>
              <div className="selected-companion"><AvatarBadge avatar={avatar} /><div><strong>{currentAvatar.name}</strong><span>{currentAvatar.tagline}</span></div><button className="edit-button" onClick={() => setShowAvatars((value) => !value)} aria-expanded={showAvatars}>{showAvatars ? 'Fermer' : 'Modifier'} <span>↗</span></button></div>
              {showAvatars && (
                <div className="avatar-picker">
                  <p className="picker-label">CHOISIS TON PERSONNAGE</p>
                  <div className="avatar-grid">
                    {AVATARS.map((item) => <button key={item.id} className={`avatar-option ${avatar.id === item.id ? 'selected' : ''}`} onClick={() => chooseAvatar(item.id)} aria-label={`Choisir ${item.name}`} aria-pressed={avatar.id === item.id}><span>{item.emoji}</span><small>{item.name}</small></button>)}
                  </div>
                  <p className="picker-label color-label">SA COULEUR</p>
                  <div className="color-options">{currentAvatar.colors.map((color) => <button key={color} className={`color-swatch ${avatar.color === color ? 'selected' : ''}`} style={{ '--swatch': color } as CSSProperties} onClick={() => setAvatar((previous) => ({ ...previous, color }))} aria-label={`Choisir la couleur ${color}`} aria-pressed={avatar.color === color} />)}</div>
                </div>
              )}
              <p className="companion-note">Ton compagnon court avec toi et garde ses couleurs d’une visite à l’autre.</p>
            </section>

            <section className="side-card leaderboard-card" id="leaderboard">
              <div className="side-card-heading"><div><span className="section-kicker">03 / LE TABLEAU</span><h3>Top runners.</h3></div><span className="trophy">✳</span></div>
              <div className="leaderboard-source"><span className={scoreSource === 'online' ? 'source-dot online' : 'source-dot'} />{scoreSource === 'online' ? 'CLASSEMENT MONDIAL' : 'SCORES DE CET APPAREIL'}</div>
              {scores.length > 0 ? <div className="leader-list">{scores.slice(0, 7).map((entry, index) => <div className={`leader-row ${index === 0 ? 'first' : ''}`} key={entry.id}><span className="leader-rank">{String(index + 1).padStart(2, '0')}</span><AvatarBadge avatar={{ id: entry.avatar_id, color: entry.avatar_color }} size="small" /><span className="leader-name">{entry.player_name}</span><strong className="leader-score">{entry.score.toLocaleString('fr-FR')}</strong></div>)}</div> : <div className="empty-leaderboard"><span>✧</span><p>Le tableau est encore vierge.</p><small>Ta première course peut ouvrir la marche.</small></div>}
              <button className="refresh-button" onClick={() => void refreshScores()}>Actualiser le classement <span>↻</span></button>
              {!isSupabaseConfigured && <p className="local-note">Mode local actif · Supabase sera connecté après la création du projet.</p>}
            </section>

            <section className="side-card settings-card" aria-labelledby="settings-title">
              <div className="side-card-heading"><div><span className="section-kicker">04 / RÉGLAGES</span><h3 id="settings-title">Confort de jeu.</h3></div></div>
              <div className="settings-list">
                <div className="settings-row">
                  <div className="settings-row-text">
                    <strong>Réduire les effets animés</strong>
                    <span>Diminue les secousses et animations du jeu.</span>
                  </div>
                  <button
                    type="button"
                    className={`settings-switch ${settings.reducedMotion ? 'is-on' : ''}`}
                    role="switch"
                    aria-checked={settings.reducedMotion}
                    aria-label="Réduire les effets animés"
                    onClick={() => writeSettings({ ...settings, reducedMotion: !settings.reducedMotion })}
                  >
                    <span className="settings-switch-thumb" />
                  </button>
                </div>
                <div className="settings-row">
                  <div className="settings-row-text">
                    <strong>Couper le son</strong>
                    <span>{settings.muted ? 'Son coupé' : 'Son activé'}.</span>
                  </div>
                  <button
                    type="button"
                    className={`settings-switch ${settings.muted ? 'is-on' : ''}`}
                    role="switch"
                    aria-checked={settings.muted}
                    aria-label="Couper le son"
                    onClick={() => writeSettings({ ...settings, muted: !settings.muted })}
                  >
                    <span className="settings-switch-thumb" />
                  </button>
                </div>
              </div>
            </section>
          </aside>
        </section>

        <section className="bottom-strip"><div><span className="section-kicker">THE RULES ARE SIMPLE</span><strong>Run far. Stay curious. Try again.</strong></div><div className="bottom-facts"><span><b>01</b> Choisis ton esprit</span><span><b>02</b> Trouve ton rythme</span><span><b>03</b> Dépasse ton record</span></div></section>
      </main>
      <footer className="footer wrap"><a className="brand footer-brand" href="#top"><span className="brand-mark"><svg viewBox="0 0 34 34" aria-hidden="true"><path d="M6 24.5 12.5 8l5.2 11.1L22 11l6 13.5H6Z" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinejoin="round"/></svg></span><span className="brand-word">DUSTBOUND<span>RUN</span></span></a><span>FAIT POUR LES CURIEUX · © 2026</span><a href="#play">Retour à la course ↑</a></footer>
    </div>
  );
}
