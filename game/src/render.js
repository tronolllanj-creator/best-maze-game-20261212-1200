import { CONFIG, PALETTE } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_LEVEL_COMPLETE = 'levelComplete';
export const SCREEN_WIN = 'win';

const TILE_SIZE = 46;
const VIEW_WIDTH = 880;
const VIEW_HEIGHT = 720;
const HUD_WIDTH = 400;
const TOTAL_WIDTH = 1280;

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function draw(state, screen) {
    ctx.save();
    ctx.clearRect(0, 0, TOTAL_WIDTH, VIEW_HEIGHT);

    // Draw Maze Viewport (left 880x720)
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    ctx.clip();

    drawViewport(state);

    ctx.restore();

    // Draw Right HUD Panel (400x720)
    ctx.save();
    ctx.translate(VIEW_WIDTH, 0);
    drawHud(state);
    ctx.restore();

    // Draw Overlays over Viewport Only
    if (screen === SCREEN_TITLE) {
      drawTitleOverlay(state);
    } else if (screen === SCREEN_PAUSED) {
      drawPausedOverlay(state);
    } else if (screen === SCREEN_LEVEL_COMPLETE) {
      drawLevelCompleteOverlay(state);
    } else if (screen === SCREEN_WIN) {
      drawWinOverlay(state);
    }

    ctx.restore();
  }

  return { draw };

  function drawViewport(state) {
    const cols = state.cols;
    const rows = state.rows;
    const grid = state.grid;
    const explored = state.explored;

    // Camera tracking player px, py
    const px = state.player.px !== undefined ? state.player.px : state.player.x;
    const py = state.player.py !== undefined ? state.player.py : state.player.y;
    const targetCamX = px * TILE_SIZE + TILE_SIZE / 2 - VIEW_WIDTH / 2;
    const targetCamY = py * TILE_SIZE + TILE_SIZE / 2 - VIEW_HEIGHT / 2;

    const maxCamX = cols * TILE_SIZE - VIEW_WIDTH;
    const maxCamY = rows * TILE_SIZE - VIEW_HEIGHT;
    const camX = Math.max(0, Math.min(maxCamX, targetCamX));
    const camY = Math.max(0, Math.min(maxCamY, targetCamY));

    ctx.fillStyle = PALETTE.night;
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);

    ctx.save();
    ctx.translate(-Math.floor(camX), -Math.floor(camY));

    const startCol = Math.floor(camX / TILE_SIZE);
    const endCol = Math.min(cols, Math.ceil((camX + VIEW_WIDTH) / TILE_SIZE));
    const startRow = Math.floor(camY / TILE_SIZE);
    const endRow = Math.min(rows, Math.ceil((camY + VIEW_HEIGHT) / TILE_SIZE));

    // 1. Floor & Walls
    for (let r = startRow; r < endRow; r++) {
      for (let c = startCol; c < endCol; c++) {
        const idx = r * cols + c;
        const isWall = grid[idx] === 1;
        const isExp = explored[idx] === 1;

        const dx = c * TILE_SIZE;
        const dy = r * TILE_SIZE;

        if (!isExp) {
          ctx.fillStyle = PALETTE.night;
          ctx.fillRect(dx, dy, TILE_SIZE, TILE_SIZE);
          continue;
        }

        // Draw Floor
        if (!isWall) {
          ctx.fillStyle = (c + r) % 2 === 0 ? PALETTE.stoneA : PALETTE.stoneB;
          ctx.fillRect(dx, dy, TILE_SIZE, TILE_SIZE);

          // Subtle tile cracks / texture
          if ((c * 3 + r * 7) % 5 === 0) {
            ctx.strokeStyle = 'rgba(0,0,0,0.15)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(dx + 8, dy + 12);
            ctx.lineTo(dx + 20, dy + 28);
            ctx.stroke();
          }
          // Puddle occasional
          if ((c * 11 + r * 13) % 29 === 0) {
            ctx.fillStyle = 'rgba(70, 110, 100, 0.35)';
            ctx.beginPath();
            ctx.ellipse(dx + 23, dy + 23, 10, 6, 0.4, 0, Math.PI * 2);
            ctx.fill();
          }
        } else {
          // Hedge Wall as layered leafy blobs
          drawHedgeWall(ctx, c, r, dx, dy);
        }
      }
    }

    // 2. Exit Gate
    const exit = state.exit;
    const exitDx = exit.x * TILE_SIZE;
    const exitDy = exit.y * TILE_SIZE;
    if (explored[exit.y * cols + exit.x]) {
      drawExitGate(ctx, exitDx, exitDy, state.gateOpen);
    }

    // 3. Shards
    for (const sh of state.shards) {
      if (!sh.taken && explored[sh.y * cols + sh.x]) {
        drawShard(ctx, sh.x * TILE_SIZE + TILE_SIZE / 2, sh.y * TILE_SIZE + TILE_SIZE / 2, state);
      }
    }

    // 4. Wardens
    for (const w of state.wardens) {
      const wcol = Math.floor(w.px !== undefined ? w.px : w.x);
      const wrow = Math.floor(w.py !== undefined ? w.py : w.y);
      if (wcol >= 0 && wcol < cols && wrow >= 0 && wrow < rows && explored[wrow * cols + wcol]) {
        drawWarden(ctx, (w.px !== undefined ? w.px : w.x) * TILE_SIZE + TILE_SIZE / 2, (w.py !== undefined ? w.py : w.y) * TILE_SIZE + TILE_SIZE / 2, w);
      }
    }

    // 5. Player
    drawPlayer(ctx, px * TILE_SIZE + TILE_SIZE / 2, py * TILE_SIZE + TILE_SIZE / 2, state.player);

    // 6. Particles & Fireflies
    if (state.particles) {
      for (const p of state.particles) {
        ctx.fillStyle = p.color || PALETTE.gold;
        ctx.globalAlpha = p.life;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size || 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    }

    if (state.fireflies) {
      for (const f of state.fireflies) {
        ctx.fillStyle = PALETTE.gold;
        ctx.globalAlpha = 0.6 + Math.sin(f.phase) * 0.4;
        ctx.beginPath();
        ctx.arc(f.x, f.y, 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    }

    ctx.restore();

    // 7. Fog of War & Lantern Glow Overlays
    drawFogAndLighting(ctx, state, camX, camY);

    // 8. Compass Arrow to Exit at Viewport Edge
    drawCompassArrow(ctx, state);

    // 9. Message Banner
    if (state.message && state.messageTime > 0) {
      drawMessageBanner(ctx, state.message);
    }
  }

  function drawHedgeWall(ctx, c, r, dx, dy) {
    // Seed variation based on c, r
    const seed = (c * 73856093) ^ (r * 19349663);
    const variant = Math.abs(seed) % 3;

    ctx.fillStyle = PALETTE.hedgeDark;
    ctx.fillRect(dx, dy, TILE_SIZE, TILE_SIZE);

    ctx.fillStyle = variant === 0 ? PALETTE.hedge : (variant === 1 ? PALETTE.hedgeLight : PALETTE.hedgeDark);
    // Layered leafy blobs
    ctx.beginPath();
    ctx.arc(dx + 12, dy + 14, 14, 0, Math.PI * 2);
    ctx.arc(dx + 32, dy + 16, 15, 0, Math.PI * 2);
    ctx.arc(dx + 22, dy + 32, 16, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = PALETTE.leaf;
    ctx.beginPath();
    ctx.arc(dx + 18, dy + 18, 9, 0, Math.PI * 2);
    ctx.arc(dx + 30, dy + 28, 8, 0, Math.PI * 2);
    ctx.fill();

    // Leaf speckles
    ctx.fillStyle = '#68b87c';
    ctx.fillRect(dx + 10, dy + 10, 3, 3);
    ctx.fillRect(dx + 28, dy + 12, 3, 3);
    ctx.fillRect(dx + 18, dy + 28, 3, 3);
    ctx.fillRect(dx + 34, dy + 34, 3, 3);

    // Occasional pale flower
    if ((seed % 17 === 0)) {
      ctx.fillStyle = PALETTE.cream;
      ctx.beginPath();
      ctx.arc(dx + 22, dy + 18, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawExitGate(ctx, dx, dy, open) {
    // Golden arch gate
    ctx.fillStyle = PALETTE.brass;
    ctx.fillRect(dx + 4, dy + 2, 38, 8);
    ctx.fillRect(dx + 2, dy + 8, 8, 38);
    ctx.fillRect(dx + 36, dy + 8, 8, 38);

    if (open) {
      // Light shaft
      const grad = ctx.createLinearGradient(dx, dy, dx, dy + 46);
      grad.addColorStop(0, 'rgba(255, 217, 77, 0.6)');
      grad.addColorStop(1, 'rgba(255, 217, 77, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(dx + 8, dy + 8, 30, 38);

      // Open bars retracted at top
      ctx.fillStyle = PALETTE.gold;
      ctx.fillRect(dx + 10, dy + 4, 6, 8);
      ctx.fillRect(dx + 20, dy + 4, 6, 8);
      ctx.fillRect(dx + 30, dy + 4, 6, 8);
    } else {
      // Bars down
      ctx.strokeStyle = PALETTE.gold;
      ctx.lineWidth = 3;
      for (let i = 12; i < 38; i += 8) {
        ctx.beginPath();
        ctx.moveTo(dx + i, dy + 8);
        ctx.lineTo(dx + i, dy + 44);
        ctx.stroke();
      }
    }
  }

  function drawShard(ctx, x, y, state) {
    const time = state.time || 0;
    const floatY = Math.sin(time * 4 + x) * 4;
    ctx.save();
    ctx.translate(x, y + floatY);

    // Glow
    const grad = ctx.createRadialGradient(0, 0, 2, 0, 0, 18);
    grad.addColorStop(0, 'rgba(255, 140, 58, 0.8)');
    grad.addColorStop(1, 'rgba(255, 140, 58, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, 18, 0, Math.PI * 2);
    ctx.fill();

    // Crystal diamond
    ctx.fillStyle = PALETTE.ember;
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(7, 0);
    ctx.lineTo(0, 10);
    ctx.lineTo(-7, 0);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = PALETTE.gold;
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.lineTo(3, 0);
    ctx.lineTo(0, 6);
    ctx.lineTo(-3, 0);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  function drawWarden(ctx, x, y, w) {
    ctx.save();
    ctx.translate(x, y);

    const wingAngle = Math.sin(Date.now() * 0.02) * 0.8;

    // Wings
    ctx.fillStyle = 'rgba(232, 226, 208, 0.6)';
    ctx.save();
    ctx.rotate(wingAngle);
    ctx.beginPath();
    ctx.ellipse(-12, -4, 12, 6, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.rotate(-wingAngle);
    ctx.beginPath();
    ctx.ellipse(12, -4, 12, 6, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Body (moth)
    ctx.fillStyle = PALETTE.moth;
    ctx.beginPath();
    ctx.ellipse(0, 0, 7, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    // Red glowing eyes
    ctx.fillStyle = PALETTE.danger;
    ctx.beginPath();
    ctx.arc(-3, -8, 2, 0, Math.PI * 2);
    ctx.arc(3, -8, 2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawPlayer(ctx, x, y, player) {
    ctx.save();
    ctx.translate(x, y);

    const bob = player.walking ? Math.sin(Date.now() * 0.02) * 3 : 0;
    const flip = player.dir === 'left' ? -1 : 1;
    ctx.scale(flip, 1);

    // Soft shadow
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.beginPath();
    ctx.ellipse(0, 20 + bob, 10, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    // Hooded Cloak (teal)
    ctx.fillStyle = PALETTE.teal;
    ctx.beginPath();
    ctx.arc(0, 2 + bob, 12, Math.PI, Math.PI * 2);
    ctx.lineTo(10, 18 + bob);
    ctx.lineTo(-10, 18 + bob);
    ctx.closePath();
    ctx.fill();

    // Cream hood trim / face shadow
    ctx.fillStyle = PALETTE.cream;
    ctx.beginPath();
    ctx.arc(0, -2 + bob, 8, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = PALETTE.night;
    ctx.beginPath();
    ctx.arc(2, -2 + bob, 4, 0, Math.PI * 2);
    ctx.fill();

    // Brass Lantern hanging from hand
    ctx.save();
    ctx.translate(12, 6 + bob);
    ctx.fillStyle = PALETTE.brass;
    ctx.fillRect(-3, -4, 6, 10);

    // Lantern flame glow
    ctx.fillStyle = PALETTE.gold;
    ctx.beginPath();
    ctx.arc(0, 1, 3 + Math.sin(Date.now() * 0.03) * 1, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.restore();
  }

  function drawFogAndLighting(ctx, state, camX, camY) {
    // We draw exploration fog over the viewport
    const cols = state.cols;
    const rows = state.rows;
    const explored = state.explored;

    const px = (state.player.px !== undefined ? state.player.px : state.player.x) * TILE_SIZE + TILE_SIZE / 2;
    const py = (state.player.py !== undefined ? state.player.py : state.player.y) * TILE_SIZE + TILE_SIZE / 2;

    ctx.save();
    ctx.translate(-Math.floor(camX), -Math.floor(camY));

    const startCol = Math.floor(camX / TILE_SIZE);
    const endCol = Math.min(cols, Math.ceil((camX + VIEW_WIDTH) / TILE_SIZE));
    const startRow = Math.floor(camY / TILE_SIZE);
    const endRow = Math.min(rows, Math.ceil((camY + VIEW_HEIGHT) / TILE_SIZE));

    for (let r = startRow; r < endRow; r++) {
      for (let c = startCol; c < endCol; c++) {
        const idx = r * cols + c;
        const isExp = explored[idx] === 1;
        const dx = c * TILE_SIZE;
        const dy = r * TILE_SIZE;

        if (!isExp) {
          ctx.fillStyle = 'rgba(11, 20, 16, 0.95)';
          ctx.fillRect(dx, dy, TILE_SIZE, TILE_SIZE);
        } else {
          // Check distance to player for visibility / dimming
          const cx = dx + TILE_SIZE / 2;
          const cy = dy + TILE_SIZE / 2;
          const dist = Math.hypot(cx - px, cy - py);

          if (dist > 5.5 * TILE_SIZE) {
            // Explored but out of current lantern sight -> dimmed
            ctx.fillStyle = 'rgba(11, 20, 16, 0.55)';
            ctx.fillRect(dx, dy, TILE_SIZE, TILE_SIZE);
          }
        }
      }
    }

    // Warm lantern radial glow around player
    const grad = ctx.createRadialGradient(px, py, 20, px, py, 260);
    grad.addColorStop(0, 'rgba(255, 217, 77, 0.15)');
    grad.addColorStop(0.5, 'rgba(255, 140, 58, 0.08)');
    grad.addColorStop(1, 'rgba(11, 20, 16, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(camX, camY, VIEW_WIDTH, VIEW_HEIGHT);

    ctx.restore();
  }

  function drawCompassArrow(ctx, state) {
    const exit = state.exit;
    const px = (state.player.px !== undefined ? state.player.px : state.player.x) * TILE_SIZE + TILE_SIZE / 2;
    const py = (state.player.py !== undefined ? state.player.py : state.player.y) * TILE_SIZE + TILE_SIZE / 2;

    const exitX = exit.x * TILE_SIZE + TILE_SIZE / 2;
    const exitY = exit.y * TILE_SIZE + TILE_SIZE / 2;

    const angle = Math.atan2(exitY - py, exitX - px);

    // Draw gold compass arrow near top-right of viewport
    ctx.save();
    ctx.translate(VIEW_WIDTH - 40, 40);
    ctx.rotate(angle);

    ctx.fillStyle = PALETTE.gold;
    ctx.beginPath();
    ctx.moveTo(15, 0);
    ctx.lineTo(-10, -8);
    ctx.lineTo(-5, 0);
    ctx.lineTo(-10, 8);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = PALETTE.brass;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.restore();
  }

  function drawMessageBanner(ctx, message) {
    ctx.save();
    ctx.fillStyle = 'rgba(11, 20, 16, 0.85)';
    ctx.fillRect(VIEW_WIDTH / 2 - 220, 20, 440, 44);

    ctx.strokeStyle = PALETTE.brass;
    ctx.lineWidth = 2;
    ctx.strokeRect(VIEW_WIDTH / 2 - 220, 20, 440, 44);

    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 16px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(message, VIEW_WIDTH / 2, 42);
    ctx.restore();
  }

  function drawHud(state) {
    // Parchment background
    ctx.fillStyle = PALETTE.parchment;
    ctx.fillRect(0, 0, HUD_WIDTH, VIEW_HEIGHT);

    // Brass border left edge
    ctx.fillStyle = PALETTE.brass;
    ctx.fillRect(0, 0, 6, VIEW_HEIGHT);
    ctx.fillRect(6, 0, 2, VIEW_HEIGHT);

    const ink = PALETTE.ink;
    ctx.fillStyle = ink;

    // Title
    ctx.font = 'bold 22px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('LANTERNWARD', HUD_WIDTH / 2 + 3, 35);

    ctx.font = '12px monospace';
    ctx.fillText('— The Sunken Hedge —', HUD_WIDTH / 2 + 3, 55);

    // Divider line
    ctx.strokeStyle = PALETTE.brass;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(25, 70);
    ctx.lineTo(HUD_WIDTH - 25, 70);
    ctx.stroke();

    // Minimap (352x264 approx, centered x=24..376, y=85..349)
    const mapX = 24;
    const mapY = 85;
    const mapW = 352;
    const mapH = 264;

    ctx.fillStyle = PALETTE.night;
    ctx.fillRect(mapX, mapY, mapW, mapH);
    ctx.strokeStyle = PALETTE.brass;
    ctx.lineWidth = 2;
    ctx.strokeRect(mapX, mapY, mapW, mapH);

    drawMiniMap(ctx, state, mapX, mapY, mapW, mapH);

    ctx.fillStyle = ink;
    ctx.font = '11px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('MAP — fills as you explore', HUD_WIDTH / 2 + 3, mapY + mapH + 16);

    // Big Stats Panel
    const statsY = mapY + mapH + 32;
    ctx.fillStyle = 'rgba(201, 150, 46, 0.15)';
    ctx.fillRect(20, statsY, HUD_WIDTH - 40, 130);
    ctx.strokeStyle = PALETTE.brass;
    ctx.lineWidth = 1;
    ctx.strokeRect(20, statsY, HUD_WIDTH - 40, 130);

    ctx.fillStyle = ink;
    ctx.font = 'bold 30px monospace';
    ctx.textAlign = 'left';

    const mm = Math.floor((state.time || 0) / 60).toString().padStart(2, '0');
    const ss = Math.floor((state.time || 0) % 60).toString().padStart(2, '0');

    ctx.fillText(`TIME  ${mm}:${ss}`, 35, statsY + 35);
    ctx.fillText(`MOVES ${state.moves || 0}`, 35, statsY + 75);
    ctx.fillText(`SHARDS ${state.shardsGot || 0} / 3`, 35, statsY + 115);

    // Level & Exit status
    const infoY = statsY + 145;
    ctx.font = 'bold 13px monospace';
    ctx.fillText(`LEVEL ${state.level || 1} — ${getLevelName(state.level)}`, 30, infoY);

    ctx.font = 'bold 12px monospace';
    ctx.fillStyle = state.gateOpen ? '#1d7038' : PALETTE.danger;
    const exitText = state.gateOpen ? 'EXIT OPEN — follow the gold star' : 'EXIT SEALED — find 3 ember shards';
    ctx.fillText(exitText, 30, infoY + 22);

    // Legend
    ctx.fillStyle = ink;
    ctx.font = '11px monospace';
    ctx.fillText('LEGEND:', 30, infoY + 50);
    ctx.fillText('★ Exit   ◆ Shard   ● Warden   ⊙ You', 30, infoY + 68);

    // Controls at bottom
    ctx.font = '10px monospace';
    ctx.fillText('Controls: Arrows/WASD or click to walk', 24, VIEW_HEIGHT - 18); // inside the HUD panel
  }

  function getLevelName(level) {
    if (level === 2) return 'The Drowned Court';
    if (level === 3) return 'The Heart of Thorns';
    return 'The Outer Hedge';
  }

  function drawMiniMap(ctx, state, mx, my, mw, mh) {
    const cols = state.cols;
    const rows = state.rows;
    const grid = state.grid;
    const explored = state.explored;

    const cellW = mw / cols;
    const cellH = mh / rows;

    ctx.save();
    ctx.translate(mx, my);

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const idx = r * cols + c;
        if (explored[idx] === 1) {
          if (grid[idx] === 1) {
            ctx.fillStyle = '#1d4028';
          } else {
            ctx.fillStyle = PALETTE.parchment;
          }
          ctx.fillRect(c * cellW, r * cellH, cellW + 0.5, cellH + 0.5);
        }
      }
    }

    // Draw Exit Star (Always visible on minimap as requested)
    const exit = state.exit;
    ctx.fillStyle = PALETTE.gold;
    ctx.beginPath();
    ctx.arc(exit.x * cellW + cellW / 2, exit.y * cellW + cellH / 2, Math.max(3, cellW), 0, Math.PI * 2);
    ctx.fill();

    // Draw Shards if explored
    for (const sh of state.shards) {
      if (!sh.taken && explored[sh.y * cols + sh.x]) {
        ctx.fillStyle = PALETTE.ember;
        ctx.fillRect(sh.x * cellW, sh.y * cellH, Math.max(3, cellW), Math.max(3, cellH));
      }
    }

    // Draw Wardens if explored
    for (const w of state.wardens) {
      const wcol = Math.floor(w.x);
      const wrow = Math.floor(w.y);
      if (explored[wrow * cols + wcol]) {
        ctx.fillStyle = PALETTE.danger;
        ctx.beginPath();
        ctx.arc(w.x * cellW + cellW / 2, w.y * cellH + cellH / 2, Math.max(2, cellW * 0.7), 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Draw Player white dot with ring
    const px = (state.player.px !== undefined ? state.player.px : state.player.x);
    const py = (state.player.py !== undefined ? state.player.py : state.player.y);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(px * cellW + cellW / 2, py * cellH + cellH / 2, Math.max(3, cellW * 1.5), 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(px * cellW + cellW / 2, py * cellH + cellH / 2, Math.max(1.5, cellW * 0.8), 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawTitleOverlay(state) {
    ctx.save();
    ctx.fillStyle = 'rgba(11, 20, 16, 0.85)';
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);

    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 42px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('LANTERNWARD', VIEW_WIDTH / 2, 180);

    ctx.fillStyle = PALETTE.cream;
    ctx.font = '18px monospace';
    ctx.fillText('— The Sunken Hedge —', VIEW_WIDTH / 2, 225);

    ctx.fillStyle = PALETTE.parchment;
    ctx.font = '14px monospace';
    ctx.fillText('Find 3 ember shards to unseal the golden gate and escape.', VIEW_WIDTH / 2, 290);
    ctx.fillText('Beware the patrolling moth wardens in the dark.', VIEW_WIDTH / 2, 320);

    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 18px monospace';
    ctx.fillText('Press Enter or Click to Begin', VIEW_WIDTH / 2, 430);

    ctx.fillStyle = PALETTE.brass;
    ctx.font = '12px monospace';
    ctx.fillText('Controls: Arrow / WASD or Mouse Click to Walk', VIEW_WIDTH / 2, 520);
    ctx.fillText('P: Pause | R: Restart Level | M: Mute Audio', VIEW_WIDTH / 2, 550);

    ctx.restore();
  }

  function drawPausedOverlay(state) {
    ctx.save();
    ctx.fillStyle = 'rgba(11, 20, 16, 0.8)';
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);

    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 36px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('GAME PAUSED', VIEW_WIDTH / 2, VIEW_HEIGHT / 2 - 30);

    ctx.fillStyle = PALETTE.parchment;
    ctx.font = '16px monospace';
    ctx.fillText('Press P or Esc to Resume', VIEW_WIDTH / 2, VIEW_HEIGHT / 2 + 20);
    ctx.fillText('Press R to Restart Level', VIEW_WIDTH / 2, VIEW_HEIGHT / 2 + 55);
    ctx.restore();
  }

  function drawLevelCompleteOverlay(state) {
    ctx.save();
    ctx.fillStyle = 'rgba(11, 20, 16, 0.85)';
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);

    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 36px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`LEVEL ${state.level} COMPLETE!`, VIEW_WIDTH / 2, 220);

    ctx.fillStyle = PALETTE.parchment;
    ctx.font = '16px monospace';
    ctx.fillText(`Time: ${Math.floor((state.time || 0) / 60)}:${Math.floor((state.time || 0) % 60).toString().padStart(2, '0')}   Moves: ${state.moves}`, VIEW_WIDTH / 2, 280);

    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 20px monospace';
    ctx.fillText(`Score: ${state.score || 0}`, VIEW_WIDTH / 2, 330);

    ctx.font = 'bold 18px monospace';
    ctx.fillText('Press Enter or Click to Continue', VIEW_WIDTH / 2, 430);
    ctx.restore();
  }

  function drawWinOverlay(state) {
    ctx.save();
    ctx.fillStyle = 'rgba(11, 20, 16, 0.9)';
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);

    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 40px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('VICTORY!', VIEW_WIDTH / 2, 160);

    ctx.fillStyle = PALETTE.cream;
    ctx.font = '18px monospace';
    ctx.fillText('You escaped the sunken hedge maze.', VIEW_WIDTH / 2, 210);

    ctx.fillStyle = PALETTE.parchment;
    ctx.font = '16px monospace';
    ctx.fillText(`Total Time: ${Math.floor((state.totalTime || state.time || 0) / 60)}:${Math.floor((state.totalTime || state.time || 0) % 60).toString().padStart(2, '0')}`, VIEW_WIDTH / 2, 270);
    ctx.fillText(`Total Moves: ${state.totalMoves || state.moves || 0}`, VIEW_WIDTH / 2, 305);

    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 26px monospace';
    ctx.fillText(`FINAL SCORE: ${state.score || 0}`, VIEW_WIDTH / 2, 370);

    ctx.font = 'bold 18px monospace';
    ctx.fillText('Press Enter or Click to Play Again', VIEW_WIDTH / 2, 470);
    ctx.restore();
  }
}
