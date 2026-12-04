// Keyboard and mouse state for every mode: thrust keys, scanner hold, map
// dragging and wheel zoom, all normalized for the simulation.

export class InputState {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.mouseX = 0; this.mouseY = 0;
    this.mouseDown = false;
    this.dragging = false;
    this.dragDX = 0; this.dragDY = 0;
    this.wheelDelta = 0;
    this.clicked = null;
    this.pressed = new Set();
    this.onFirstGesture = null;
    this.bind();
  }

  bind() {
    const gesture = () => { if (this.onFirstGesture) this.onFirstGesture(); };
    window.addEventListener("keydown", (e) => {
      gesture();
      const k = e.key.toLowerCase();
      if (!this.keys.has(k)) this.pressed.add(k);
      this.keys.add(k);
      if (["arrowup", "arrowdown", "arrowleft", "arrowright", " ", "tab"].includes(k)) e.preventDefault();
    });
    window.addEventListener("keyup", (e) => this.keys.delete(e.key.toLowerCase()));
    this.canvas.addEventListener("pointerdown", (e) => {
      gesture();
      this.mouseDown = true; this.dragging = true;
      this.updateMouse(e);
      this.clicked = { x: this.mouseX, y: this.mouseY };
    });
    window.addEventListener("pointerup", () => { this.mouseDown = false; this.dragging = false; });
    this.canvas.addEventListener("pointermove", (e) => {
      const px = this.mouseX, py = this.mouseY;
      this.updateMouse(e);
      if (this.dragging) { this.dragDX += this.mouseX - px; this.dragDY += this.mouseY - py; }
    });
    this.canvas.addEventListener("wheel", (e) => {
      e.preventDefault();
      this.wheelDelta += Math.sign(e.deltaY);
    }, { passive: false });
  }

  updateMouse(e) {
    const rect = this.canvas.getBoundingClientRect();
    this.mouseX = (e.clientX - rect.left) * (this.canvas.width / rect.width);
    this.mouseY = (e.clientY - rect.top) * (this.canvas.height / rect.height);
  }

  down(...names) { return names.some((n) => this.keys.has(n)); }
  wasPressed(...names) { return names.some((n) => this.pressed.has(n)); }
  scanHeld() { return this.mouseDown || this.down(" ", "f"); }
  interactHeld() { return this.down("e"); }

  thrustVector() {
    let x = 0, y = 0;
    if (this.down("a", "arrowleft")) x -= 1;
    if (this.down("d", "arrowright")) x += 1;
    if (this.down("w", "arrowup")) y -= 1;
    if (this.down("s", "arrowdown")) y += 1;
    const m = Math.hypot(x, y);
    return m > 0 ? { x: x / m, y: y / m } : { x: 0, y: 0 };
  }

  endFrame() {
    this.pressed.clear();
    this.clicked = null;
    this.dragDX = 0; this.dragDY = 0;
    this.wheelDelta = 0;
  }
}
