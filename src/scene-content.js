export const sceneContent = {
  'north-gate': {
    id: 'north-gate',
    number: '01',
    title: 'The North Gate',
    kicker: 'A LOCAL LEGEND / AUTUMN, AFTER CLOSING',
    image: '/images/north-gate.jpg',
    imageDescription:
      'A hand-painted iron gate opens onto a wet park path. A bare oak nearby is crowded with old shoes.',
    opening:
      'The iron gate stands ajar. Fresh footprints cross the gravel and disappear beneath the bare oak.',
    hotspotLabel: 'Inspect the footprints',
    hotspotDescription: 'A trail of muddy footprints begins beneath the shoe tree.',
    clueTitle: 'They lead in. None lead out.',
    clue:
      'The newest prints are still wet. Above them, every pair of shoes faces deeper into the park.',
    soundCue: 'gate',
    nextSceneId: 'bandstand',
    nextLabel: 'Follow the prints',
    hotspotPosition: { left: '42%', top: '77%' },
  },
  bandstand: {
    id: 'bandstand',
    number: '02',
    title: 'The Bandstand',
    kicker: 'THE CLOSING ROUTE / FIELD NOTE 02',
    image: '/images/bandstand.jpg',
    imagePosition: 'left center',
    imageDescription:
      'An empty Victorian bandstand holds a silent gramophone. A faded autumn fete programme is pinned to a post.',
    opening:
      'A waltz drifts from the empty bandstand. The gramophone has not turned in years.',
    hotspotLabel: 'Read the old programme',
    hotspotDescription: 'A faded programme is pinned beneath the bandstand roof.',
    clueTitle: 'The last dance never ended.',
    clue:
      'The final Autumn Fête is dated 1947. Beneath the tune, a second pair of footsteps keeps time.',
    soundCue: 'bandstand',
    hotspotPosition: { left: '20%', top: '38%' },
  },
};
