export const CONFIG = {
  logicalWidth: 1280,
  logicalHeight: 720,
  viewportWidth: 880,
  hudWidth: 400,
  tileSize: 46,
  playerSpeed: 5.5,
  wardenSpeed: 2.2,
  fogRadius: 5.5,
  shardsNeeded: 3, // three ember shards unseal the golden gate,
  wardenPenalty: 10
};

export const PALETTE = {
  night: '#0b1410',
  hedgeDark: '#1d4028',
  hedge: '#275c36',
  hedgeLight: '#35704a',
  leaf: '#4c9a5f',
  stoneA: '#8a7f63',
  stoneB: '#7c7157',
  parchment: '#efe3c2',
  ink: '#2b2118',
  brass: '#c9962e',
  gold: '#ffd94d',
  ember: '#ff8c3a',
  teal: '#2a7a8c',
  cream: '#f4ecd8',
  moth: '#e8e2d0',
  danger: '#e05a4e'
};

export const LEVELS = [
  {
    name: 'The Outer Hedge',
    cols: 39,
    rows: 27,
    wardens: 2,
    parTime: 150,
    parMoves: 260
  },
  {
    name: 'The Drowned Court',
    cols: 45,
    rows: 31,
    wardens: 3,
    parTime: 200,
    parMoves: 340
  },
  {
    name: 'The Heart of Thorns',
    cols: 51,
    rows: 35,
    wardens: 4,
    parTime: 260,
    parMoves: 430
  }
];
