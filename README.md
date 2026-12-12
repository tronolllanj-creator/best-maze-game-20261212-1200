[![make.fun · best-maze-game-20261212-1200](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/tronolllanj-creator/best-maze-game-20261212-1200/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/tronolllanj-creator/best-maze-game-20261212-1200/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)

# LANTERNWARD — The Sunken Hedge

**LANTERNWARD — The Sunken Hedge** is an original 2D top-down fog-of-war hedge maze at dusk maze exploration game built with plain ES modules and HTML5 Canvas. No build steps, external libraries, network calls, or kit starters.

## Story

You are the Lanternward, a hooded keeper carrying a brass lantern, navigating a twisting sunken hedge maze at dusk. Your mission is to find 3 glowing ember shards hidden deep within the labyrinth to unseal the golden exit gate, then escape into the night.

Beware the patrolling moth wardens! Touching one will startle you and send you back to the maze entrance with a +10 second time penalty.

## Gameplay & Features

- **Fog-of-War & Minimap:** The maze is veiled in darkness. As you move, your lantern illuminates your surroundings, and the parchment minimap on the right panel permanently fills in to track your exploration.
- **3 Ember Shards:** Collect all 3 shards scattered far from the entrance to power the golden exit gate.
- **Patrolling Wardens:** Ghostly moth wardens roam the corridors. Colliding with them triggers a warden warning, a buzzing chime, and a teleport back to the start.
- **Three Levels:** 
  1. *The Outer Hedge* (39x27)
  2. *The Drowned Court* (45x31)
  3. *The Heart of Thorns* (51x35)
- **Scoring & Par Ratings:** Every second and every cell step is counted. Beat the par time and par move counts across all three levels to earn up to 3 stars per level and achieve a high score saved to `localStorage`.

## Controls

| Action | Keys / Mouse ||
| :--- | :--- | :--- |
| **Move / Queue Step** | Arrow Keys / WASD ||
| **Auto-Walk** | Click any visible floor tile in viewport ||
| **Pause / Resume** | `P` or `Esc` ||
| **Restart Level** | `R` ||
| **Mute Audio** | `M` ||

## HUD & Layout

The game uses a fixed 1280×720 logical layout scaled cleanly to any window:
- **Left Viewport (880×720):** The scrolling maze viewport centered smoothly on the Lanternward.
- **Right Panel (400×400+):** Always-visible parchment-and-brass HUD showing game title, minimap, large legible stats (`TIME`, `MOVES`, `SHARDS`, `LEVEL`), exit status, and control legend.

## Development & Run Instructions

To run locally, serve the repository root using any static file server:

```bash
# Using Python
python3 -m http.server 8000

# Using Node.js (npx)
npx serve .
```

Then open `http://localhost:8000/game/` in your browser.

### URL Parameters
- `?seed=N`: Seed the procedural maze generation for deterministic runs.
- `?shot=start|play|rush|end`: Stage specific scenes for automated testing and screenshot capture.