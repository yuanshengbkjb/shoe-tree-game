import { useEffect, useMemo, useRef, useState } from 'react';
import { createSoundscape } from './audio.js';
import { sceneContent } from './scene-content.js';
import {
  canOpenScene,
  createInitialProgress,
  discoverClue,
  openScene,
  restoreProgress,
  SCENE_IDS,
  serializeProgress,
  TOTAL_SCENES,
} from './progression.js';

const SAVE_KEY = 'shoe-tree.progress.v2';
const LEAF_POSITIONS = [
  ['12%', '23%', '4.8s', '0.4s'],
  ['28%', '12%', '6.2s', '1.7s'],
  ['48%', '29%', '5.5s', '2.5s'],
  ['71%', '17%', '7.1s', '0.8s'],
  ['87%', '37%', '6.4s', '2.9s'],
];

function readSavedProgress() {
  try {
    return restoreProgress(window.localStorage.getItem(SAVE_KEY));
  } catch {
    return createInitialProgress();
  }
}

function SceneObject({ sceneId, object, pulse, clueFound, entered, onActivate }) {
  const active = pulse?.sceneId === sceneId && pulse.objectId === object.id;
  const neighboringSwing = pulse?.sceneId === sceneId && object.kind === 'shoe';
  const className = [
    'scene-object',
    `object-${object.kind}`,
    object.tone ? `shoe-tone-${object.tone}` : '',
    active ? 'is-reacting' : '',
    neighboringSwing && !active ? 'is-answering' : '',
    clueFound && object.clueTarget ? 'is-discovered' : '',
  ].filter(Boolean).join(' ');
  const press = (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onActivate(object);
    }
  };

  return (
    <g
      className={className}
      transform={`translate(${object.x} ${object.y})`}
      style={object.swingDelay !== undefined ? { '--swing-delay': `${object.swingDelay}ms` } : undefined}
      role="button"
      tabIndex={entered ? 0 : -1}
      aria-label={`Touch ${object.label}`}
      aria-pressed={Boolean(clueFound && object.clueTarget)}
      onClick={() => onActivate(object)}
      onKeyDown={press}
    >
      <ObjectIllustration object={object} active={active} clueFound={clueFound} />
      <rect className="object-hit-area" width={object.w} height={object.h} />
    </g>
  );
}

function ObjectIllustration({ object, active, clueFound }) {
  const { w, h, kind } = object;

  if (kind === 'shoe') {
    return (
      <g className="shoe-pivot">
        <image
          className="shoe-art"
          href="/images/hanging-boot.png"
          width={w}
          height={h}
          transform={object.flip ? `translate(${w} 0) scale(-1 1)` : undefined}
          preserveAspectRatio="xMidYMid meet"
        />
        {object.tag && (
          <g className={`shoe-tag ${active || clueFound ? 'tag-falls' : ''}`} transform={`translate(${w * 0.56} ${h * 0.63})`}>
            <path d="M0 0h31l-3 35H4z" />
            <circle cx="16" cy="5" r="2" />
            <text x="7" y="23">47</text>
          </g>
        )}
      </g>
    );
  }

  if (kind === 'gramophone') {
    return (
      <g className={`gramophone-overlay ${active ? 'record-turns' : ''}`} transform={`translate(${w * 0.22} ${h * 0.19})`}>
        <g className="record-face">
          <ellipse className="record-disc" cx={w * 0.31} cy={h * 0.58} rx={w * 0.27} ry={h * 0.18} />
          <ellipse className="record-groove" cx={w * 0.31} cy={h * 0.58} rx={w * 0.21} ry={h * 0.135} />
          <ellipse className="record-groove" cx={w * 0.31} cy={h * 0.58} rx={w * 0.15} ry={h * 0.096} />
          <path className="record-mark" d={`M${w * 0.41} ${h * 0.43}l${w * 0.025} ${h * 0.08}`} />
          <ellipse className="record-label" cx={w * 0.31} cy={h * 0.58} rx={w * 0.075} ry={h * 0.052} />
        </g>
        <path className="record-arm" d={`M${w * 0.52} ${h * 0.4}q${w * 0.15} ${-h * 0.22} ${w * 0.1} ${h * 0.03}l${-w * 0.14} ${h * 0.16}`} />
        <g className="crank-turner">
          <path className="crank-handle" d={`M${w * 0.54} ${h * 0.63}L${w * 0.69} ${h * 0.5}L${w * 0.68} ${h * 0.4}`} />
          <circle className="crank-knob" cx={w * 0.68} cy={h * 0.4} r="4" />
        </g>
      </g>
    );
  }

  return null;
}

function SoundGlyph({ enabled }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 10v4h4l5 4V6l-5 4H4Z" />
      {enabled ? <path d="M16 9c1.6 1.7 1.6 4.3 0 6m2.5-8.5a8 8 0 0 1 0 11" /> : <path d="m17 9 4 6m0-6-4 6" />}
    </svg>
  );
}

export default function App() {
  const [progress, setProgress] = useState(readSavedProgress);
  const [isCompact, setIsCompact] = useState(() => window.innerWidth <= 700);
  const [entered, setEntered] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [audioNotice, setAudioNotice] = useState('');
  const [pulse, setPulse] = useState(null);
  const [caption, setCaption] = useState('');
  const [transitioning, setTransitioning] = useState(false);
  const soundscape = useMemo(() => createSoundscape(), []);
  const timers = useRef([]);
  const scene = sceneContent[progress.activeScene];
  const clueFound = progress.discoveredClues.includes(scene.id);
  const activeIndex = SCENE_IDS.indexOf(scene.id);
  const showPrints = clueFound || (pulse?.sceneId === 'north-gate' && pulse.objectId === 'shoe-tagged');
  const viewBox = isCompact && scene.id === 'bandstand' ? '64 0 440 900' : '0 0 1600 900';

  useEffect(() => {
    function updateViewport() {
      setIsCompact(window.innerWidth <= 700);
    }

    window.addEventListener('resize', updateViewport);
    return () => window.removeEventListener('resize', updateViewport);
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(SAVE_KEY, serializeProgress(progress));
    } catch {
      setAudioNotice('Progress will last for this visit only.');
    }
  }, [progress]);

  useEffect(() => () => {
    timers.current.forEach((timer) => window.clearTimeout(timer));
    soundscape.dispose();
  }, [soundscape]);

  function schedule(callback, delay) {
    const timer = window.setTimeout(callback, delay);
    timers.current.push(timer);
  }

  function beginPark() {
    setEntered(true);
    const available = soundscape.setEnabled(true);
    setSoundEnabled(available);
    if (!available) setAudioNotice('Sound is not available in this browser.');
  }

  function toggleSound() {
    const next = !soundEnabled;
    const available = soundscape.setEnabled(next);
    if (!available) {
      setAudioNotice('Sound is not available in this browser.');
      return;
    }
    setSoundEnabled(next);
    setAudioNotice('');
  }

  function handleObject(object) {
    if (!entered) return;
    const cycle = (pulse?.cycle ?? 0) + 1;
    setPulse({ sceneId: scene.id, objectId: object.id, cycle });
    setCaption(object.response || 'The park answers from somewhere nearby.');
    if (soundEnabled) soundscape.playCue(scene.soundCue);

    schedule(() => {
      setCaption('');
      if (object.clueTarget) {
        setProgress((current) => discoverClue(current, scene.id));
      }
    }, object.clueTarget ? 760 : 2100);
  }

  function handleSceneChange(sceneId) {
    if (!canOpenScene(progress, sceneId)) return;
    setTransitioning(true);
    setCaption('');
    setPulse(null);
    setProgress((current) => openScene(current, sceneId));
    schedule(() => setTransitioning(false), 950);
  }

  function handlePointerMove(event) {
    if (event.pointerType !== 'mouse') return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - bounds.left) / bounds.width - 0.5) * -10;
    const y = ((event.clientY - bounds.top) / bounds.height - 0.5) * -8;
    event.currentTarget.style.setProperty('--look-x', `${x.toFixed(1)}px`);
    event.currentTarget.style.setProperty('--look-y', `${y.toFixed(1)}px`);
  }

  function handlePointerLeave(event) {
    event.currentTarget.style.setProperty('--look-x', '0px');
    event.currentTarget.style.setProperty('--look-y', '0px');
  }

  return (
    <main
      className={`park-game ambient-${scene.ambient} ${entered ? 'is-entered' : ''} ${transitioning ? 'is-transitioning' : ''} ${pulse?.sceneId === scene.id && scene.id === 'north-gate' ? 'shoes-roused' : ''}`}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
    >
      <svg className="park-world" viewBox={viewBox} preserveAspectRatio={scene.mobileFocus} role="group" aria-label={scene.title} aria-hidden={!entered}>
        <image className="park-painting" href={scene.image} x="0" y="0" width="1600" height="900" preserveAspectRatio="none" role="img" aria-label={scene.imageDescription} />
        <rect className="paint-grade" width="1600" height="900" />
        {showPrints && scene.id === 'north-gate' && (
          <g className="prints-reveal">
            {[0, 1, 2, 3, 4].map((step) => {
              const x = 1030 + step * 37;
              const y = 702 + (step % 2) * 22;
              return (
                <path
                  key={step}
                  d={`M${x - 8} ${y + 13}C${x - 12} ${y + 6},${x - 10} ${y - 11},${x - 5} ${y - 18}Q${x} ${y - 25},${x + 5} ${y - 18}C${x + 10} ${y - 11},${x + 12} ${y + 6},${x + 8} ${y + 13}Q${x} ${y + 23},${x - 8} ${y + 13}Z`}
                  transform={`rotate(-12 ${x} ${y})`}
                />
              );
            })}
          </g>
        )}
        {scene.id === 'bandstand' && (clueFound || pulse?.sceneId === 'bandstand') && (
          <g transform="translate(116 178)">
            <g className={`fete-program ${pulse?.sceneId === 'bandstand' ? 'programme-lifting' : ''}`}>
              <path className="programme-paper" d="M0 0l148 7l-7 190l-136 -8z" />
              <path className="programme-rule" d="M18 52l110 5m-113 19l105 4m-107 17l91 4" />
              <text className="programme-title" x="17" y="34">AUTUMN FÊTE</text>
              <text className="programme-date" x="18" y="145">2 NOV 1947</text>
              <path className="programme-fold" d="M125 6l23 1l-1 27z" />
            </g>
          </g>
        )}
        {scene.objects.map((object) => (
          <SceneObject
            key={`${scene.id}-${pulse?.cycle ?? 0}-${object.id}`}
            sceneId={scene.id}
            object={object}
            pulse={pulse}
            clueFound={clueFound}
            entered={entered}
            onActivate={handleObject}
          />
        ))}
      </svg>

      <div className="scene-vignette" aria-hidden="true" />
      <div className="paper-grain" aria-hidden="true" />
      <div className="mist-layer mist-back" aria-hidden="true" />
      <div className="mist-layer mist-front" aria-hidden="true" />
      <div className="falling-leaves" aria-hidden="true">
        {LEAF_POSITIONS.map(([left, top, duration, delay], index) => (
          <span key={index} style={{ left, top, '--leaf-duration': duration, '--leaf-delay': delay }} />
        ))}
      </div>

      <header className="game-header" aria-hidden={!entered}>
        <div className="park-mark">
          <span className="park-mark-ring" aria-hidden="true">ST</span>
          <span>THE SHOE TREE</span>
        </div>
        <div className="chapter-readout" aria-live="polite">
          <h1 className="chapter-title">{scene.title}</h1>
          <span className="readout-rule" aria-hidden="true" />
          <span>{scene.number} <i>/</i> 10</span>
        </div>
        <button className="sound-control" type="button" onClick={toggleSound} disabled={!entered} aria-pressed={soundEnabled} aria-label={soundEnabled ? 'Turn sound off' : 'Turn sound on'}>
          <SoundGlyph enabled={soundEnabled} />
          <span>{soundEnabled ? 'SOUND ON' : 'SOUND OFF'}</span>
        </button>
      </header>

      <div className="scene-prompt" id="scene-prompt" aria-live="polite" aria-hidden={!entered}>
        <span className="prompt-pin" aria-hidden="true" />
          <span>{caption || (clueFound ? `FRAGMENT FOUND / ${scene.number}` : scene.prompt)}</span>
      </div>

      <section className={`story-ink ${clueFound ? 'story-ink-found' : ''}`} aria-live="polite" aria-atomic="true" aria-hidden={!entered}>
        {clueFound
          ? <h2 className="ink-heading">{scene.clueTitle}</h2>
          : <p className="ink-heading">{scene.copy}</p>}
        {clueFound && <p className="ink-copy">{scene.clue}</p>}
      </section>

      <nav className="route-line" aria-label="Unlocked park locations" aria-hidden={!entered}>
        <span className="route-progress" style={{ width: `${(progress.discoveredClues.length / TOTAL_SCENES) * 100}%` }} />
        {Array.from({ length: TOTAL_SCENES }, (_, index) => {
          const sceneId = SCENE_IDS[index];
          const open = sceneId ? canOpenScene(progress, sceneId) : false;
          const destination = sceneId ? sceneContent[sceneId].title : 'A later park location';
          return (
            <button
              key={sceneId || `future-${index}`}
              className={`route-stop ${sceneId === scene.id ? 'stop-current' : ''} ${sceneId && progress.discoveredClues.includes(sceneId) ? 'stop-found' : ''} ${!sceneId ? 'stop-future' : ''}`}
              type="button"
              disabled={!entered || !open}
              onClick={() => sceneId && handleSceneChange(sceneId)}
              aria-label={`${String(index + 1).padStart(2, '0')} ${destination}${open ? '' : ', locked'}`}
              aria-current={sceneId === scene.id ? 'step' : undefined}
            >
              <span />
            </button>
          );
        })}
        <span className="route-ending" aria-hidden="true">· · ·</span>
      </nav>

      {clueFound && activeIndex < SCENE_IDS.length - 1 && (
        <button className="walk-on" type="button" aria-hidden={!entered} disabled={!entered} onClick={() => handleSceneChange(SCENE_IDS[activeIndex + 1])}>
          <span>WALK ON</span><span aria-hidden="true">↗</span>
        </button>
      )}
      {clueFound && activeIndex === SCENE_IDS.length - 1 && (
        <button className="walk-on ending-action" type="button" aria-hidden={!entered} disabled={!entered} onClick={() => handleSceneChange('north-gate')}>
          <span>RETRACE YOUR STEPS</span><span aria-hidden="true">↶</span>
        </button>
      )}
      {audioNotice && <span className="audio-notice" role="status">{audioNotice}</span>}

      {!entered && (
        <div className="opening-screen" role="dialog" aria-modal="true" aria-labelledby="opening-title">
          <p className="opening-kicker">A PARK AFTER CLOSING</p>
          <h1 id="opening-title">The Park<br />is Closed.</h1>
          <p className="opening-whisper">Someone is still walking.</p>
          <button className="enter-park" type="button" onClick={beginPark}>
            <span>ENTER THE PARK</span><span aria-hidden="true">↓</span>
          </button>
          <span className="opening-date">A LOCAL LEGEND · NOVEMBER, 1947</span>
        </div>
      )}
    </main>
  );
}
