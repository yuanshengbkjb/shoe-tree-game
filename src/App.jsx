import { useEffect, useMemo, useState } from 'react';
import { createSoundscape } from './audio.js';
import { sceneContent } from './scene-content.js';
import {
  canOpenScene,
  createInitialProgress,
  discoverClue,
  openScene,
  TOTAL_SCENES,
} from './progression.js';

export default function App() {
  const [progress, setProgress] = useState(createInitialProgress);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [audioNotice, setAudioNotice] = useState('');
  const soundscape = useMemo(() => createSoundscape(), []);
  const scene = sceneContent[progress.activeScene];
  const clueFound = progress.discoveredClues.includes(scene.id);
  const nextSceneIsOpen = scene.nextSceneId
    ? canOpenScene(progress, scene.nextSceneId)
    : false;

  useEffect(() => () => soundscape.dispose(), [soundscape]);

  function handleSoundToggle() {
    const nextEnabled = !soundEnabled;
    const available = soundscape.setEnabled(nextEnabled);

    if (!available) {
      setAudioNotice('Sound is not available in this browser.');
      return;
    }

    setSoundEnabled(nextEnabled);
    setAudioNotice('');
  }

  function handleInvestigate() {
    setProgress((current) => discoverClue(current));
    if (soundEnabled) soundscape.playCue(scene.soundCue);
  }

  function handleSceneChange(sceneId) {
    setProgress((current) => openScene(current, sceneId));
    if (soundEnabled && sceneContent[sceneId]) {
      soundscape.playCue(sceneContent[sceneId].soundCue);
    }
  }

  return (
    <main className="page-frame min-h-[100dvh] md:grid md:grid-cols-[minmax(0,1.55fr)_minmax(350px,0.82fr)]">
      <section className="scene-stage" aria-label={scene.title}>
        <div
          key={scene.id}
          className="scene-art scene-enter"
          style={{
            backgroundImage: `url("${scene.image}")`,
            backgroundPosition: scene.imagePosition || 'center',
          }}
          aria-hidden="true"
        />
        <div className="scene-shade" aria-hidden="true" />
        <div className="scene-grain" aria-hidden="true" />
        <p className="sr-only">{scene.imageDescription}</p>

        <header className="stage-header">
          <span className="stage-location">PUBLIC GARDENS</span>
          <span className="stage-weather">LATE AUTUMN · AFTER CLOSING</span>
        </header>

        <div className="scene-coordinate" aria-hidden="true">
          <span>{scene.number}</span>
          <span className="coordinate-rule" />
          <span>OF {String(TOTAL_SCENES).padStart(2, '0')}</span>
        </div>

        <button
          className={`scene-hotspot ${clueFound ? 'is-found' : ''}`}
          style={scene.hotspotPosition}
          onClick={handleInvestigate}
          aria-label={clueFound ? 'Read the discovered clue again' : scene.hotspotDescription}
          aria-expanded={clueFound}
          aria-controls="clue-entry"
        >
          <span className="hotspot-ring" aria-hidden="true" />
          <span className="hotspot-label">
            {clueFound ? 'CLUE RECORDED' : scene.hotspotLabel}
          </span>
        </button>

        <div className="stage-caption" aria-hidden="true">
          <span>FIELD NOTE {scene.number}</span>
          <span className="caption-line" />
          <span>{scene.title.toUpperCase()}</span>
        </div>
      </section>

      <aside className="story-panel">
        <header className="panel-header">
          <button
            className="wordmark"
            type="button"
            onClick={() => handleSceneChange('north-gate')}
            aria-label="Return to The North Gate"
          >
            <span className="wordmark-mark" aria-hidden="true">ST</span>
            <span>THE SHOE TREE</span>
          </button>
          <button
            className={`sound-toggle ${soundEnabled ? 'sound-on' : ''}`}
            type="button"
            onClick={handleSoundToggle}
            aria-pressed={soundEnabled}
          >
            <span className="sound-bars" aria-hidden="true"><i /><i /><i /></span>
            SOUND {soundEnabled ? 'ON' : 'OFF'}
          </button>
        </header>

        <div className="story-content" id="top">
          <p className="eyebrow">{scene.kicker}</p>
          <h1>{scene.title}</h1>
          <p className="story-intro">{scene.opening}</p>

          <div id="clue-entry" className={`clue-entry ${clueFound ? 'clue-entry-open' : ''}`} aria-live="polite">
            {clueFound ? (
              <>
                <p className="clue-label">DISCOVERED FRAGMENT / {scene.number}</p>
                <h2>{scene.clueTitle}</h2>
                <p className="clue-copy">{scene.clue}</p>
              </>
            ) : (
              <>
                <span className="margin-mark" aria-hidden="true">01</span>
                <p className="clue-invitation">There is something on the path worth a closer look.</p>
                <p className="clue-hint">Select the marked footprints in the illustration.</p>
              </>
            )}
          </div>

          {audioNotice && <p className="audio-notice" role="status">{audioNotice}</p>}

          {scene.nextSceneId ? (
            <div className="scene-action-wrap">
              <button
                className="primary-action"
                type="button"
                onClick={() => handleSceneChange(scene.nextSceneId)}
                disabled={!nextSceneIsOpen}
              >
                <span>{scene.nextLabel}</span>
                <span className="action-arrow" aria-hidden="true">→</span>
              </button>
              {!nextSceneIsOpen && (
                <p className="locked-note">The Bandstand opens when the prints are examined.</p>
              )}
            </div>
          ) : (
            <button
              className="text-action"
              type="button"
              onClick={() => handleSceneChange('north-gate')}
            >
              <span aria-hidden="true">←</span> RETURN TO THE NORTH GATE
            </button>
          )}
        </div>

        <footer className="panel-footer">
          <div className="route-labels">
            <span>THE CLOSING ROUTE</span>
            <span>{String(progress.discoveredClues.length).padStart(2, '0')} / {String(TOTAL_SCENES).padStart(2, '0')}</span>
          </div>
          <div className="route-track" role="progressbar" aria-label="Story progress" aria-valuemin="0" aria-valuemax={TOTAL_SCENES} aria-valuenow={progress.discoveredClues.length}>
            <span style={{ width: `${Math.max(4, (progress.discoveredClues.length / TOTAL_SCENES) * 100)}%` }} />
          </div>
          <div className="route-stops">
            <span className={progress.activeScene === 'north-gate' ? 'stop-active' : 'stop-found'}>
              01 <b>North Gate</b>
            </span>
            <span className={canOpenScene(progress, 'bandstand') ? 'stop-open' : 'stop-locked'}>
              02 <b>Bandstand</b>
            </span>
            <span className="route-ellipsis">· · ·</span>
          </div>
          <p className="footer-note">SOMEONE IS STILL WALKING.</p>
        </footer>
      </aside>
    </main>
  );
}
