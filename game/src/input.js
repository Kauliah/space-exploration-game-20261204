// Starward Survey — keyboard and mouse.
// One file, one job: turn raw browser events into one plain control
// object the ship and the game loop can read every frame.

export function makeInput(canvas) {
  const input = {
    up: false,
    down: false,
    left: false,
    right: false,
    brake: false,
    // Mouse position in canvas pixels, and the latest click (consumed
    // by the game loop once it has been read).
    mouseX: 0,
    mouseY: 0,
    click: null,
    // Edge-triggered keys: true for exactly one frame after the press.
    pressed: {},
  };

  const KEYMAP = {
    KeyW: 'up', ArrowUp: 'up',
    KeyS: 'down', ArrowDown: 'down',
    KeyA: 'left', ArrowLeft: 'left',
    KeyD: 'right', ArrowRight: 'right',
    Space: 'brake',
  };

  window.addEventListener('keydown', (e) => {
    const name = KEYMAP[e.code];
    if (name) {
      input[name] = true;
      e.preventDefault();
    }
    if (!e.repeat) input.pressed[e.code] = true;
  });
  window.addEventListener('keyup', (e) => {
    const name = KEYMAP[e.code];
    if (name) input[name] = false;
  });
  // Let go of every key when the window loses focus, so the ship never
  // keeps burning because a key-up was missed.
  window.addEventListener('blur', () => {
    input.up = input.down = input.left = input.right = input.brake = false;
  });

  canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = (e.clientX - rect.left) * (canvas.width / rect.width);
    input.mouseY = (e.clientY - rect.top) * (canvas.height / rect.height);
  });
  canvas.addEventListener('mousedown', (e) => {
    const rect = canvas.getBoundingClientRect();
    input.click = {
      x: (e.clientX - rect.left) * (canvas.width / rect.width),
      y: (e.clientY - rect.top) * (canvas.height / rect.height),
      button: e.button,
    };
  });

  return input;
}

// Read and clear one frame's edge-triggered presses.
export function takePresses(input) {
  const pressed = input.pressed;
  input.pressed = {};
  return pressed;
}

// Read and clear the latest click, if any.
export function takeClick(input) {
  const click = input.click;
  input.click = null;
  return click;
}
