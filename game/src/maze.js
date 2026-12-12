export function cellIndex(cols, x, y) {
  return y * cols + x;
}

export function generateMaze(cols, rows, rng) {
  const grid = new Uint8Array(cols * rows);
  grid.fill(1);

  const visited = new Uint8Array(cols * rows);
  const stack = [];

  const startX = 1;
  const startY = 1;
  grid[cellIndex(cols, startX, startY)] = 0;
  visited[cellIndex(cols, startX, startY)] = 1;
  stack.push({ x: startX, y: startY });

  const dirs = [
    { dx: 0, dy: -2 },
    { dx: 2, dy: 0 },
    { dx: 0, dy: 2 },
    { dx: -2, dy: 0 }
  ];

  while (stack.length > 0) {
    const current = stack[stack.length - 1];
    const neighbors = [];

    for (let i = 0; i < dirs.length; i++) {
      const d = dirs[i];
      const nx = current.x + d.dx;
      const ny = current.y + d.dy;
      if (nx > 0 && nx < cols - 1 && ny > 0 && ny < rows - 1) {
        if (!visited[cellIndex(cols, nx, ny)]) {
          neighbors.push({ x: nx, y: ny, dx: d.dx / 2, dy: d.dy / 2 });
        }
      }
    }

    if (neighbors.length > 0) {
      const next = rng.pick(neighbors);
      const midX = current.x + next.dx;
      const midY = current.y + next.dy;
      grid[cellIndex(cols, midX, midY)] = 0;
      grid[cellIndex(cols, next.x, next.y)] = 0;
      visited[cellIndex(cols, next.x, next.y)] = 1;
      stack.push({ x: next.x, y: next.y });
    } else {
      stack.pop();
    }
  }

  const interiorWalls = [];
  for (let y = 1; y < rows - 1; y++) {
    for (let x = 1; x < cols - 1; x++) {
      if (grid[cellIndex(cols, x, y)] === 1) {
        let isInterior = false;
        if (x % 2 === 1 && y % 2 === 0) {
          const above = grid[cellIndex(cols, x, y - 1)] === 0;
          const below = grid[cellIndex(cols, x, y + 1)] === 0;
          if (above && below) isInterior = true;
        } else if (x % 2 === 0 && y % 2 === 1) {
          const left = grid[cellIndex(cols, x - 1, y)] === 0;
          const right = grid[cellIndex(cols, x + 1, y)] === 0;
          if (left && right) isInterior = true;
        }
        if (isInterior) {
          interiorWalls.push({ x, y });
        }
      }
    }
  }

  const knockCount = Math.floor(interiorWalls.length * 0.06);
  for (let i = 0; i < knockCount; i++) {
    if (interiorWalls.length === 0) break;
    const index = Math.floor(rng.next() * interiorWalls.length);
    const wall = interiorWalls.splice(index, 1)[0];
    grid[cellIndex(cols, wall.x, wall.y)] = 0;
  }

  return grid;
}

export function bfsDistances(grid, cols, rows, from) {
  const dist = new Int32Array(cols * rows);
  dist.fill(-1);

  const queue = [];
  const startIdx = cellIndex(cols, from.x, from.y);
  dist[startIdx] = 0;
  queue.push(from);

  const dirs = [
    { dx: 0, dy: -1 },
    { dx: 1, dy: 0 },
    { dx: 0, dy: 1 },
    { dx: -1, dy: 0 }
  ];

  let head = 0;
  while (head < queue.length) {
    const curr = queue[head++];
    const currDist = dist[cellIndex(cols, curr.x, curr.y)];

    for (let i = 0; i < dirs.length; i++) {
      const d = dirs[i];
      const nx = curr.x + d.dx;
      const ny = curr.y + d.dy;
      if (nx >= 0 && nx < cols && ny >= 0 && ny < rows) {
        const nIdx = cellIndex(cols, nx, ny);
        if (grid[nIdx] === 0 && dist[nIdx] === -1) {
          dist[nIdx] = currDist + 1;
          queue.push({ x: nx, y: ny });
        }
      }
    }
  }

  return dist;
}

export function bfsPath(grid, cols, rows, from, to) {
  if (from.x === to.x && from.y === to.y) return [];

  const parent = new Int32Array(cols * rows);
  parent.fill(-1);

  const queue = [];
  const startIdx = cellIndex(cols, from.x, from.y);
  queue.push(from);

  const visited = new Uint8Array(cols * rows);
  visited[startIdx] = 1;

  const dirs = [
    { dx: 0, dy: -1 },
    { dx: 1, dy: 0 },
    { dx: 0, dy: 1 },
    { dx: -1, dy: 0 }
  ];

  let found = false;
  let head = 0;
  while (head < queue.length) {
    const curr = queue[head++];
    if (curr.x === to.x && curr.y === to.y) {
      found = true;
      break;
    }

    for (let i = 0; i < dirs.length; i++) {
      const d = dirs[i];
      const nx = curr.x + d.dx;
      const ny = curr.y + d.dy;
      if (nx >= 0 && nx < cols && ny >= 0 && ny < rows) {
        const nIdx = cellIndex(cols, nx, ny);
        if (grid[nIdx] === 0 && visited[nIdx] === 0) {
          visited[nIdx] = 1;
          parent[nIdx] = cellIndex(cols, curr.x, curr.y);
          queue.push({ x: nx, y: ny });
        }
      }
    }
  }

  if (!found) return [];

  const path = [];
  let currIdx = cellIndex(cols, to.x, to.y);
  while (currIdx !== startIdx) {
    const x = currIdx % cols;
    const y = Math.floor(currIdx / cols);
    path.push({ x, y });
    currIdx = parent[currIdx];
  }
  path.reverse();
  return path;
}
