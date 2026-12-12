export function createInput(canvas) {
  const keys = {
    up: false,
    down: false,
    left: false,
    right: false,
    confirm: false,
    restart: false,
    pause: false,
    mute: false
  };

  const mouse = {
    x: 0,
    y: 0,
    logicalX: 0,
    logicalY: 0,
    down: false,
    clicked: false
  };

  const clickQueue = [];

  const actions = {
    confirm: false,
    restart: false,
    pause: false,
    mute: false
  };

  const prevActions = {
    confirm: false,
    restart: false,
    pause: false,
    mute: false
  };

  function handleKeyDown(e) {
    const code = e.code;
    if (code === 'ArrowUp' || code === 'KeyW') { keys.up = true; e.preventDefault(); }
    if (code === 'ArrowDown' || code === 'KeyS') { keys.down = true; e.preventDefault(); }
    if (code === 'ArrowLeft' || code === 'KeyA') { keys.left = true; e.preventDefault(); }
    if (code === 'ArrowRight' || code === 'KeyD') { keys.right = true; e.preventDefault(); }
    if (code === 'Enter') { keys.confirm = true; e.preventDefault(); }
    if (code === 'KeyR') { keys.restart = true; e.preventDefault(); }
    if (code === 'KeyP' || code === 'Escape') { keys.pause = true; e.preventDefault(); }
    if (code === 'KeyM') { keys.mute = true; e.preventDefault(); }
  }

  function handleKeyUp(e) {
    const code = e.code;
    if (code === 'ArrowUp' || code === 'KeyW') { keys.up = false; }
    if (code === 'ArrowDown' || code === 'KeyS') { keys.down = false; }
    if (code === 'ArrowLeft' || code === 'KeyA') { keys.left = false; }
    if (code === 'ArrowRight' || code === 'KeyD') { keys.right = false; }
    if (code === 'Enter') { keys.confirm = false; }
    if (code === 'KeyR') { keys.restart = false; }
    if (code === 'KeyP' || code === 'Escape') { keys.pause = false; }
    if (code === 'KeyM') { keys.mute = false; }
  }

  function updateMouseCoords(e) {
    const rect = canvas.getBoundingClientRect();
    const clientX = e.clientX - rect.left;
    const clientY = e.clientY - rect.top;
    
    mouse.x = clientX;
    mouse.y = clientY;

    const scaleX = 1280 / rect.width;
    const scaleY = 720 / rect.height;

    mouse.logicalX = Math.floor(clientX * scaleX);
    mouse.logicalY = Math.floor(clientY * scaleY);
  }

  function handleMouseMove(e) {
    updateMouseCoords(e);
  }

  function handleMouseDown(e) {
    updateMouseCoords(e);
    mouse.down = true;
  }

  function handleMouseUp(e) {
    updateMouseCoords(e);
    mouse.down = false;
    mouse.clicked = true;
    clickQueue.push({ x: mouse.logicalX, y: mouse.logicalY });
  }

  window.addEventListener('keydown', handleKeyDown);
  window.addEventListener('keyup', handleKeyUp);
  canvas.addEventListener('mousemove', handleMouseMove);
  canvas.addEventListener('mousedown', handleMouseDown);
  canvas.addEventListener('mouseup', handleMouseUp);

  function poll() {
    actions.confirm = keys.confirm && !prevActions.confirm;
    actions.restart = keys.restart && !prevActions.restart;
    actions.pause = keys.pause && !prevActions.pause;
    actions.mute = keys.mute && !prevActions.mute;

    prevActions.confirm = keys.confirm;
    prevActions.restart = keys.restart;
    prevActions.pause = keys.pause;
    prevActions.mute = keys.mute;

    mouse.clicked = false;
  }

  return {
    keys,
    mouse,
    clickQueue,
    actions,
    poll
  };
}
