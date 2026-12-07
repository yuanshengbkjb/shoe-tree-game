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

function SceneObject({ sceneId, object, pulse, clueFound, entered, playing, enabled = true, onActivate }) {
  const active = playing || (pulse?.sceneId === sceneId && pulse.objectId === object.id);
  const className = [
    'scene-object',
    `object-${object.kind}`,
    active ? 'is-reacting' : '',
    clueFound && object.clueTarget ? 'is-discovered' : '',
  ].filter(Boolean).join(' ');
  const press = (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (enabled) onActivate(object);
    }
  };

  return (
    <g
      className={className}
      transform={`translate(${object.x} ${object.y})`}
      role="button"
      tabIndex={entered && enabled ? 0 : -1}
      aria-label={`Touch the ${object.label}`}
      aria-pressed={Boolean(playing || (clueFound && object.clueTarget))}
      aria-disabled={!enabled}
      onClick={() => { if (enabled) onActivate(object); }}
      onKeyDown={press}
    >
      <ObjectIllustration object={object} active={active} />
      <rect className="object-hit-area" x={object.hitArea?.x ?? 0} y={object.hitArea?.y ?? 0} width={object.hitArea?.w ?? object.w} height={object.hitArea?.h ?? object.h} />
    </g>
  );
}

function ObjectIllustration({ object, active }) {
  const { kind } = object;

  if (object.art?.layers) return object.art.layers.map(({ src, state, x, y, width, height }) => (
    <image key={src} className={`interactive-art prop-${state}`} href={src} x={x} y={y} width={width} height={height} preserveAspectRatio="none" />
  ));

  if (['church-clock', 'church-notice', 'church-door'].includes(kind)) {
    const art = object.art;
    // Crop transparent padding in SVG so both generated states share the same scene bounds.
    if (kind === 'church-clock') return (
      <g className="church-prop">
        <svg x={art.x} y={art.y} width={art.width} height={art.height} viewBox={art.crop} preserveAspectRatio="none" overflow="hidden">
          <image href={art.dial} width={art.sourceWidth} height={art.sourceHeight} />
        </svg>
        <g className="church-clock-hands">
          <path className="church-clock-hour" d="M835 293l-0.5-13 1.5 0 0.5 13z" />
          <path className="church-clock-minute" d="M835 293l-0.3-18.5 1.3-0.5 0.4 19z" />
          <circle className="church-clock-pin" cx="835.5" cy="293" r="1.5" />
        </g>
      </g>
    );
    return (
      <g className="church-prop">
        <svg className="church-prop-idle" x={art.x} y={art.y} width={art.width} height={art.height} viewBox={art.crop} preserveAspectRatio="none" overflow="hidden">
          <image href={art.src} width={art.sourceWidth} height={art.sourceHeight} />
        </svg>
        <svg className="church-prop-active" x={art.x} y={art.y} width={art.width} height={art.height} viewBox={art.openCrop} preserveAspectRatio="none" overflow="hidden">
          <image href={art.open} width={art.sourceWidth} height={art.sourceHeight} />
        </svg>
        {kind === 'church-door' && <path className="church-door-gap" d="M835 692 L835 850" />}
      </g>
    );
  }

  if (object.art) {
    const art = object.art;
    if (kind === 'cottage-window') return (
      <g>
        <svg className="cottage-window-closed" x={art.x} y={art.y} width={art.width} height={art.height} viewBox={art.closedCrop} preserveAspectRatio="none" overflow="hidden">
          <image className="interactive-art" href={art.src} width="1671" height="941" />
        </svg>
        <svg className="cottage-window-open" x={art.x} y={art.y} width={art.width} height={art.height} viewBox={art.openCrop} preserveAspectRatio="none" overflow="hidden">
          <image className="interactive-art" href={art.open} width="1671" height="941" />
        </svg>
      </g>
    );
    if (kind === 'journal') return (
      <g>
        <image className="interactive-art cottage-journal-closed" href={art.src} x={art.x} y={art.y} width={art.width} height={art.height} preserveAspectRatio="none" />
        <image className="interactive-art cottage-journal-open" href={art.open} x={art.x} y={art.y} width={art.width} height={art.height} preserveAspectRatio="none" />
      </g>
    );
    if (kind === 'south-door') return (
      <g>
        <image className="interactive-art final-door-closed" href={art.src} x={art.x} y={art.y} width={art.width} height={art.height} preserveAspectRatio="none" />
        <image className="interactive-art final-door-open" href={art.open} x={art.x} y={art.y} width={art.width} height={art.height} preserveAspectRatio="none" />
      </g>
    );
    if (kind === 'rose') return (
      <g>
        <image className="interactive-art rose-taut" href={art.src} x={art.x} y={art.y} width={art.width} height={art.height} preserveAspectRatio="none" />
        <image className="interactive-art rose-loose" href="./images/handdrawn/interactive/rose-bush-loose.png" x={art.x} y={art.y} width={art.width} height={art.height} preserveAspectRatio="none" />
      </g>
    );
    if (art.gif) return (
      <g>
        <image className="interactive-art playground-still" href={art.src} x={art.x} y={art.y} width={art.width} height={art.height} preserveAspectRatio="none" />
        {active && <image className="interactive-art playground-gif" href={art.gif} x={art.x} y={art.y} width={art.width} height={art.height} preserveAspectRatio="none" />}
      </g>
    );
    if (art.reveal) return (
      <g>
        <image className="interactive-art" href={art.src} x={art.x} y={art.y} width={art.width} height={art.height} preserveAspectRatio="none" />
        {active && <image className="interactive-art glass-message" href={art.reveal} x={art.x} y={art.y} width={art.width} height={art.height} preserveAspectRatio="none" />}
      </g>
    );
    return <image className={`interactive-art ${kind === 'closing-bell' ? 'final-bell' : kind === 'key' ? 'cottage-key' : ''}`} href={art.src} x={art.x} y={art.y} width={art.width} height={art.height} preserveAspectRatio="none" />;
  }

  if (kind === 'shoe') {
    return (
      <g className="shoe-parts">
        {object.parts.map((part) => (
          <g
            key={part.src}
            className="shoe-swing"
            style={{
              '--swing-origin': `${(part.anchorX / 1672) * 100}% ${(part.anchorY / 941) * 100}%`,
              '--swing-delay': `${part.delay}ms`,
            }}
          >
            <image className="shoe-artwork" href={part.src} x={part.x} y={part.y} width={part.width} height={part.height} preserveAspectRatio="xMidYMid meet" />
          </g>
        ))}
      </g>
    );
  }

  if (kind === 'tag') {
    return (
      <g className="tag-swing">
        <image className="tag-artwork" href="./images/handdrawn/hanging-paper-note.png" x="693.5" y="150" width="67" height="98" preserveAspectRatio="none" />
      </g>
    );
  }

  if (kind === 'programme') {
    return (
      <g className={`programme-curl ${active ? 'corner-lifting' : ''}`}>
        <image href="./images/handdrawn/programme-torn-corner.png" x="220" y="288" width="70" height="70" preserveAspectRatio="none" />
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
  const [entered, setEntered] = useState(false);
  const [documentVisible, setDocumentVisible] = useState(() => !document.hidden);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [audioNotice, setAudioNotice] = useState('');
  const [pulse, setPulse] = useState(null);
  const [caption, setCaption] = useState('');
  const [captionLeaving, setCaptionLeaving] = useState(false);
  const [titleCard, setTitleCard] = useState(false);
  const [titleLeaving, setTitleLeaving] = useState(false);
  const [noteOpen, setNoteOpen] = useState(false);
  const [storyCardExpanded, setStoryCardExpanded] = useState(false);
  const [programmeOpen, setProgrammeOpen] = useState(false);
  const [gramophoneOpen, setGramophoneOpen] = useState(false);
  const [rosterOpen, setRosterOpen] = useState(false);
  const [gateOpen, setGateOpen] = useState(false);
  const [transitioning, setTransitioning] = useState(false);
  const [activatedObjects, setActivatedObjects] = useState([]);
  const [finalePhase, setFinalePhase] = useState(0);
  const [cottageWindowOpen, setCottageWindowOpen] = useState(false);
  const soundscape = useMemo(() => createSoundscape(), []);
  const timers = useRef([]);
  const captionToken = useRef(0);
  const titleToken = useRef(0);
  const scene = sceneContent[progress.activeScene];
  const clueFound = progress.discoveredClues.includes(scene.id);
  const trackObjects = scene.requireAllObjects || scene.id === 'playground' || scene.id === 'yew-maze';
  const clueVisible = clueFound || (scene.requireAllObjects && scene.objects.some((object) => object.clueTarget && activatedObjects.includes(object.id)));
  const activeIndex = SCENE_IDS.indexOf(scene.id);
  const showPrints = clueFound || (pulse?.sceneId === 'north-gate' && pulse.objectId === 'shoe-pair');
  const hintText = !caption && !clueFound
    ? scene.id === 'keeper-cottage' && finalePhase === 1 ? 'Take the south gate key from the hook.'
      : scene.id === 'south-gate' && finalePhase === 1 ? 'Ring the closing bell beside the gate.'
        : scene.prompt
    : '';

  useEffect(() => {
    try {
      window.localStorage.setItem(SAVE_KEY, serializeProgress(progress));
    } catch {
      setAudioNotice('Progress will only last for this visit.');
    }
  }, [progress]);

  useEffect(() => {
    const updateVisibility = () => setDocumentVisible(!document.hidden);
    document.addEventListener('visibilitychange', updateVisibility);
    return () => document.removeEventListener('visibilitychange', updateVisibility);
  }, []);

  useEffect(() => {
    if (!noteOpen && !programmeOpen && !gramophoneOpen && !rosterOpen) return undefined;
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') {
        setNoteOpen(false);
        setProgrammeOpen(false);
        setGramophoneOpen(false);
        setRosterOpen(false);
        soundscape.stopGramophone();
      }
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [noteOpen, programmeOpen, gramophoneOpen, rosterOpen, soundscape]);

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
    setTitleCard(true);
    setTitleLeaving(false);
    const token = ++titleToken.current;
    schedule(() => {
      if (titleToken.current === token) setTitleLeaving(true);
    }, 3400);
    schedule(() => {
      if (titleToken.current === token) {
        setTitleCard(false);
        setTitleLeaving(false);
      }
    }, 4300);
    soundscape.setScene(scene.id);
    const available = soundscape.setEnabled(true);
    setSoundEnabled(available);
    if (!available) setAudioNotice('This browser can\u2019t play sound.');
  }

  function dismissTitleCard() {
    if (!titleCard || titleLeaving) return;
    titleToken.current += 1;
    setTitleLeaving(true);
    schedule(() => {
      setTitleCard(false);
      setTitleLeaving(false);
    }, 720);
  }

  function toggleSound() {
    const next = !soundEnabled;
    const available = soundscape.setEnabled(next);
    if (!available) {
      setAudioNotice('This browser can\u2019t play sound.');
      return;
    }
    setSoundEnabled(next);
    setAudioNotice('');
  }

  function handleObject(object) {
    if (!entered) return;
    if (scene.id === 'keeper-cottage') {
      if (object.kind === 'cottage-window') {
        if (cottageWindowOpen) return;
        setCottageWindowOpen(true);
      } else if (finalePhase !== (object.clueTarget ? 1 : 0)) return;
      else setFinalePhase(finalePhase + 1);
      if (soundEnabled && object.soundCue) soundscape.playCue(object.soundCue);
      const token = ++captionToken.current;
      setCaption(object.response);
      setCaptionLeaving(false);
      if (object.kind === 'journal') schedule(() => setNoteOpen(true), 900);
      if (object.clueTarget) schedule(() => setProgress((current) => discoverClue(current, scene.id)), 1250);
      schedule(() => { if (captionToken.current === token) setCaption(''); }, 3600);
      return;
    }
    if (scene.id === 'south-gate') {
      if (finalePhase !== (object.clueTarget ? 1 : 0)) return;
      setFinalePhase(finalePhase + 1);
      if (soundEnabled && object.soundCue) soundscape.playCue(object.soundCue);
      const token = ++captionToken.current;
      setCaption(object.response);
      setCaptionLeaving(false);
      if (object.clueTarget) schedule(() => setProgress((current) => discoverClue(current, scene.id)), 2600);
      schedule(() => { if (captionToken.current === token) setCaption(''); }, 3600);
      return;
    }
    if (trackObjects) {
      if (activatedObjects.includes(object.id)) {
        if (object.kind === 'roster') setRosterOpen(true);
        if (object.kind === 'rose') setNoteOpen(true);
        return;
      }
      const next = [...activatedObjects, object.id];
      setActivatedObjects(next);
      if (soundEnabled && object.soundCue) soundscape.playCue(object.soundCue);
      const token = ++captionToken.current;
      setCaption(object.response);
      setCaptionLeaving(false);
      if (object.kind === 'roster') setRosterOpen(true);
      if (object.kind === 'rose') schedule(() => {
        if (captionToken.current === token) setNoteOpen(true);
      }, 900);
      if (next.length === scene.objects.length) {
        setProgress((current) => discoverClue(current, scene.id));
        if (soundEnabled && scene.id === 'playground') soundscape.playCue('playground-footsteps');
      }
      schedule(() => { if (captionToken.current === token) setCaption(''); }, 3600);
      return;
    }
    const cycle = (pulse?.cycle ?? 0) + 1;
    const token = ++captionToken.current;
    const hold = object.clueTarget ? 4200 : 4800;
    const cue = object.soundCue !== undefined ? object.soundCue : scene.soundCue;
    setPulse({ sceneId: scene.id, objectId: object.id, cycle });
    if (object.kind === 'gramophone') setGramophoneOpen(true);
    if (object.opensNote) {
      if (soundEnabled && cue) soundscape.playCue(cue);
      schedule(() => setNoteOpen(true), 320);
      return;
    }
    if (object.kind === 'programme') schedule(() => setProgrammeOpen(true), 650);
    setCaption(object.response || 'Somewhere in the park, something answers.');
    setCaptionLeaving(false);
    if (soundEnabled && cue) soundscape.playCue(cue);

    if (object.clueTarget) {
      schedule(() => {
        setProgress((current) => discoverClue(current, scene.id));
      }, 760);
    }
    schedule(() => {
      if (captionToken.current === token) setCaptionLeaving(true);
    }, hold);
    schedule(() => {
      if (captionToken.current === token) {
        setCaption('');
        setCaptionLeaving(false);
      }
    }, hold + 950);
  }

  function handleSceneChange(sceneId) {
    if (!canOpenScene(progress, sceneId)) return;
    setStoryCardExpanded(false);
    setTransitioning(true);
    soundscape.stopSamples();
    soundscape.setScene(sceneId);
    captionToken.current += 1;
    setActivatedObjects([]);
    setFinalePhase(0);
    setCottageWindowOpen(false);
    setNoteOpen(false);
    setProgrammeOpen(false);
    setGramophoneOpen(false);
    setRosterOpen(false);
    setCaption('');
    setCaptionLeaving(false);
    setPulse(null);
    setProgress((current) => openScene(current, sceneId));
    schedule(() => setTransitioning(false), 950);
  }

  function restartPark() {
    setStoryCardExpanded(false);
    soundscape.stopSamples();
    soundscape.setScene(SCENE_IDS[0]);
    captionToken.current += 1;
    setFinalePhase(0);
    setCottageWindowOpen(false);
    setCaption('');
    setPulse(null);
    setProgress(createInitialProgress());
  }

  return (
    <main
      className={`park-game handdrawn-scene scene-${scene.id} finale-phase-${finalePhase} ambient-${scene.ambient} ${entered ? 'is-entered' : ''} ${entered && documentVisible ? 'is-running' : ''} ${transitioning ? 'is-transitioning' : ''}`}
    >
      <svg className="park-world" viewBox="0 0 1672 941" preserveAspectRatio="none" role="group" aria-label={scene.title} aria-hidden={!entered}>
        <defs>
          <filter id="repair-feather" x="0" y="0" width="1672" height="941" filterUnits="userSpaceOnUse">
            <feGaussianBlur stdDeviation="5" />
          </filter>
          <mask id="gate-clean-mask" x="0" y="0" width="1672" height="941" maskUnits="userSpaceOnUse" maskContentUnits="userSpaceOnUse">
            <rect width="1672" height="941" fill="black" />
            <path className="repair-region" d="M686 72Q710 68 731 77L728 149Q738 153 744 169Q741 190 723 199Q692 208 670 193Q659 184 661 168Q670 154 686 149Z M786 139Q810 134 834 146L839 228Q849 243 843 263Q837 281 820 287Q799 286 786 274Q778 261 785 243Z" fill="white" filter="url(#repair-feather)" />
          </mask>
        </defs>
        <image className="park-painting" href={scene.background ?? scene.image} x="0" y="0" width="1672" height="941" preserveAspectRatio="none" role="img" aria-label={scene.imageDescription} />
        {scene.id === 'south-gate' && (
          <g className="finale-background-art" aria-hidden="true">
            <image className="final-keeper" href="./images/handdrawn/finale/10-lantern-keeper.png" x="1160" y="485" width="175" height="265" preserveAspectRatio="none" />
            <image className="final-shoe final-shoe-russet" href="./images/handdrawn/finale/10-shoes-russet.png" x="250" y="105" width="300" height="200" preserveAspectRatio="none" />
            <image className="final-shoe final-shoe-tan" href="./images/handdrawn/finale/10-shoes-tan.png" x="425" y="265" width="280" height="187" preserveAspectRatio="none" />
            <image className="final-shoe final-shoe-dark" href="./images/handdrawn/finale/10-shoes-dark.png" x="620" y="245" width="220" height="247" preserveAspectRatio="none" />
          </g>
        )}
        {scene.cleanImage && <image className="park-painting scene-clean-patch" href={scene.cleanImage} x="0" y="0" width="1672" height="941" preserveAspectRatio="none" mask="url(#gate-clean-mask)" aria-hidden="true" />}
        {scene.id === 'north-gate' && (
          <g className="gate-interaction" role="button" tabIndex={entered ? 0 : -1} aria-label={gateOpen ? 'Park gates are open' : 'Open the park gates'} aria-pressed={gateOpen}
            onClick={() => setGateOpen(true)} onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); setGateOpen(true); } }}>
            <image className={`gate-state ${gateOpen ? 'is-hidden' : ''}`} href="./images/handdrawn/gate-closed.png" x="50" y="420" width="708" height="420" preserveAspectRatio="none" aria-hidden="true" />
            <image className={`gate-state ${gateOpen ? '' : 'is-hidden'}`} href="./images/handdrawn/gate-open.png" x="70" y="420" width="660" height="420" preserveAspectRatio="none" aria-hidden="true" />
            <rect className="gate-hit-area" x="145" y="490" width="555" height="320" />
          </g>
        )}
        <rect className="paint-grade" width="1672" height="941" />
        {scene.id === 'playground' && clueFound && <image className="playground-prints" href="./images/handdrawn/interactive/playground-bootprints.png" x="770" y="650" width="560" height="260" preserveAspectRatio="none" aria-hidden="true" />}
        {showPrints && scene.id === 'north-gate' && (
          <g className="prints-reveal">
            {[
              { x: 930, y: 704, angle: 75, scale: 0.72 },
              { x: 972, y: 684, angle: 81, scale: 0.68 },
              { x: 1015, y: 695, angle: 76, scale: 0.65 },
              { x: 1058, y: 669, angle: 82, scale: 0.62 },
              { x: 1101, y: 667, angle: 78, scale: 0.59 },
            ].map(({ x, y, angle, scale }, step) => {
              return (
                <g key={step} transform={`translate(${x} ${y}) rotate(${angle}) scale(${scale})`}>
                  <image
                    className="wet-print-art"
                    href="./images/handdrawn/wet-boot-print.png"
                    x="-22"
                    y="-33"
                    width="44"
                    height="66"
                    transform={step % 2 ? 'scale(-1 1)' : undefined}
                    preserveAspectRatio="none"
                  />
                </g>
              );
            })}
          </g>
        )}
        {scene.objects.map((object) => (
          <SceneObject
            key={trackObjects || ['branch', 'cottage-window', 'journal', 'key', 'south-door', 'closing-bell'].includes(object.kind) ? object.id : `${scene.id}-${pulse?.cycle ?? 0}-${object.id}`}
            sceneId={scene.id}
            object={object}
            pulse={pulse}
            clueFound={clueFound}
            entered={entered}
            playing={trackObjects && activatedObjects.includes(object.id) || scene.id === 'keeper-cottage' && (object.kind === 'cottage-window' ? cottageWindowOpen : finalePhase >= (object.clueTarget ? 2 : 1)) || scene.id === 'south-gate' && finalePhase >= (object.clueTarget ? 2 : 1)}
            enabled={scene.id === 'keeper-cottage' ? object.kind === 'cottage-window' ? !cottageWindowOpen : finalePhase === (object.clueTarget ? 1 : 0) : scene.id === 'south-gate' ? finalePhase === (object.clueTarget ? 1 : 0) : true}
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
        <div className="chapter-readout" aria-live="polite">
          <h1 className="chapter-title">{scene.title}</h1>
          <span className="chapter-meta">Scene {scene.number} of {TOTAL_SCENES}</span>
        </div>
        <button className="sound-control" type="button" onClick={toggleSound} disabled={!entered} aria-pressed={soundEnabled} aria-label={soundEnabled ? 'Mute sound' : 'Unmute sound'}>
          {soundEnabled ? <span className="handdrawn-sound-mark" aria-hidden="true" /> : <SoundGlyph enabled={soundEnabled} />}
          <span>{soundEnabled ? 'Sound on' : 'Sound off'}</span>
        </button>
      </header>

      {noteOpen && scene.note && (
        <div className="note-veil" role="presentation" onClick={() => setNoteOpen(false)}>
          <article className="note-sheet" role="dialog" aria-modal="true" aria-labelledby="note-title" onClick={(event) => event.stopPropagation()}>
            <img className="note-paper-art" src="./images/handdrawn/journal-page.png" alt="" aria-hidden="true" />
            <button className="note-close" type="button" aria-label="Close the note" onClick={() => setNoteOpen(false)}>×</button>
            <p className="note-mark">{scene.note.mark}</p>
            <h2 className="note-title" id="note-title">{scene.note.title}</h2>
            <p className="note-body">{scene.note.body}</p>
            <p className="note-foot">{scene.note.foot}</p>
          </article>
        </div>
      )}

      {programmeOpen && scene.id === 'bandstand' && (
        <div className="note-veil" role="presentation" onClick={() => setProgrammeOpen(false)}>
          <article className="programme-sheet" role="dialog" aria-modal="true" aria-labelledby="programme-title" onClick={(event) => event.stopPropagation()}>
            <img className="programme-paper-art" src="./images/handdrawn/autumn-programme-open.png" alt="" aria-hidden="true" />
            <button className="programme-close" type="button" aria-label="Close the programme" onClick={() => setProgrammeOpen(false)}>×</button>
            <p className="programme-mark">2 November 1947</p>
            <h2 id="programme-title">Autumn Fete<br />Programme</h2>
            <p className="programme-item">Bandstand · Waltz</p>
            <p className="programme-end">Nine o’clock — the band goes home</p>
          </article>
        </div>
      )}

      {rosterOpen && scene.id === 'cricket-pavilion' && (
        <div className="note-veil" role="presentation" onClick={() => setRosterOpen(false)}>
          <div className="roster-sheet" role="dialog" aria-modal="true" aria-label="Keeper’s duty roster" onClick={(event) => event.stopPropagation()}>
            <img src="./images/handdrawn/interactive/07-duty-roster-readable-en.png" alt="Duty roster: the old south gate is not yet checked" />
            <button className="roster-close" type="button" aria-label="Close the roster" onClick={() => setRosterOpen(false)}>×</button>
          </div>
        </div>
      )}

      {gramophoneOpen && scene.id === 'bandstand' && (
        <div className="note-veil" role="presentation" onClick={() => { setGramophoneOpen(false); soundscape.stopGramophone(); }}>
          <div className="gramophone-sheet" role="dialog" aria-modal="true" aria-label="Gramophone" onClick={(event) => event.stopPropagation()}>
            <button className="gramophone-close" type="button" aria-label="Close the gramophone" onClick={() => { setGramophoneOpen(false); soundscape.stopGramophone(); }}>×</button>
            <img src="./images/handdrawn/手绘留声机透明 gif.gif" alt="A gramophone turning" />
          </div>
        </div>
      )}

      {hintText && (
        <div className="scene-prompt" id="scene-prompt" aria-live="polite" aria-hidden={!entered}>
          <span className="prompt-pin" aria-hidden="true" />
          <span>{hintText}</span>
        </div>
      )}

      {caption && (
        <div className={`scene-caption ${captionLeaving ? 'is-leaving' : ''}`} role="status" aria-live="polite" aria-hidden={!entered}>
          <span className="caption-mark" aria-hidden="true" />
          <span>{caption}</span>
        </div>
      )}


      <section className={`story-ink north-gate-note ${clueVisible ? 'story-ink-found' : ''}`} aria-hidden={!entered}>
        <img className="ink-paper" src="./images/handdrawn/north-gate-note.png" alt="" />
        <div id="story-card-text" aria-live="polite" aria-atomic="true">
          {clueVisible
            ? <h2 className="ink-heading">{scene.clueTitle}</h2>
            : <p className="ink-heading">{scene.copy}</p>}
          {clueVisible && <p className="ink-copy">{scene.clue}</p>}
        </div>
        <button
          className="story-card-toggle"
          type="button"
          aria-label={storyCardExpanded ? 'Shrink story card' : 'Enlarge story card'}
          aria-expanded={storyCardExpanded}
          aria-controls="story-card-text"
          disabled={!entered}
          onClick={() => setStoryCardExpanded((expanded) => !expanded)}
        />
      </section>

      <nav className="route-line" aria-label="Park route progress" aria-hidden={!entered}>
        <div className="route-track">
          <span className="route-progress" style={{ width: `${(progress.discoveredClues.length / TOTAL_SCENES) * 100}%` }} />
          {Array.from({ length: TOTAL_SCENES }, (_, index) => {
          const sceneId = SCENE_IDS[index];
          const open = sceneId ? canOpenScene(progress, sceneId) : false;
          const destination = sceneId ? sceneContent[sceneId].title : 'Later stops';
          return (
            <button
              key={sceneId || `future-${index}`}
              className={`route-stop ${sceneId === scene.id ? 'stop-current' : ''} ${sceneId && progress.discoveredClues.includes(sceneId) ? 'stop-found' : ''} ${!sceneId ? 'stop-future' : ''}`}
              type="button"
              disabled={!entered || !open}
              onClick={() => sceneId && handleSceneChange(sceneId)}
              aria-label={`Scene ${String(index + 1).padStart(2, '0')}: ${destination}${open ? '' : ' — locked'}`}
              aria-current={sceneId === scene.id ? 'step' : undefined}
            >
              <span />
            </button>
          );
        })}
        </div>
      </nav>

      {clueFound && activeIndex < SCENE_IDS.length - 1 && (
        <button className="walk-on" type="button" aria-hidden={!entered} disabled={!entered} onClick={() => handleSceneChange(SCENE_IDS[activeIndex + 1])}>
          <span>Walk on</span><span aria-hidden="true">↗</span>
        </button>
      )}
      {clueFound && activeIndex === SCENE_IDS.length - 1 && (
        <button className="walk-on ending-action" type="button" aria-hidden={!entered} disabled={!entered} onClick={restartPark}>
          <span>Walk the park again</span><span aria-hidden="true">↶</span>
        </button>
      )}

      {!entered && (
        <div className="opening-screen" role="dialog" aria-modal="true" aria-labelledby="opening-title">
          <p className="opening-kicker">A British Park Ghost Story</p>
          <h1 id="opening-title">The park is closed.<br />Footsteps linger.</h1>
          <p className="opening-whisper">Behind the gates, someone is still walking.</p>
          <button className="enter-park" type="button" onClick={beginPark}>
            <span>Enter the park</span><span aria-hidden="true">↓</span>
          </button>
          <span className="opening-date">A local legend · November 1947</span>
        </div>
      )}
    </main>
  );
}
