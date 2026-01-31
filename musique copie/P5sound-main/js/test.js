// ================= CONFIG =================
const SOUND_FILE = "sound/GREEN.mp3";

// 2 états visuels uniquement
let modeBWRed = false;

// Audio
let snd, amp, fft;

// Grille
let cell = 20;
let margin = 50;
let perlinZoom = 0.009;
let t = 0;

// Caméra
let zoomCam = 0;
let zoomSensitivity = 2;

// UI (HTML overlay)
let hud;

// ================= PRELOAD =================
function preload() {
  snd = loadSound(SOUND_FILE);
}

// ================= SETUP =================
function setup() {
  createCanvas(windowWidth, windowHeight, WEBGL);
  colorMode(HSL, 360, 100, 100, 100);
  angleMode(DEGREES);
  rectMode(CENTER);
  frameRate(30);

  amp = new p5.Amplitude();
  fft = new p5.FFT();

  // ---- TEXTE 100% FIABLE : HTML AU-DESSUS DU CANVAS ----
  hud = createDiv("Appuyer sur ESPACE");
  hud.style("position", "fixed");
  hud.style("top", "16px");
  hud.style("left", "16px");
  hud.style("color", "white");
  hud.style("font-family", "Arial, sans-serif");
  hud.style("font-size", "18px");
  hud.style("letter-spacing", "0.3px");
  hud.style("z-index", "9999");
  hud.style("pointer-events", "none"); // ne bloque pas la souris

  tryAutoPlay();
}

// ================= AUDIO =================
async function tryAutoPlay() {
  try {
    await userStartAudio();
    if (!snd.isPlaying()) snd.loop();
  } catch (e) {
    // Autoplay peut être bloqué → un clic déclenche (mousePressed)
  }
}

// ================= DRAW =================
function draw() {
  fft.analyze();
  const level = amp.getLevel();
  const bass = fft.getEnergy("bass");

  if (modeBWRed) background(0, 0, 100);
  else background(270, 50, 5);

  // -------- SCÈNE 3D --------
  push();
  translate(0, 0, -500 + zoomCam);
  rotateX(map(mouseY, 0, height, 20, 70));
  rotateZ(map(mouseX, 0, width, -20, 20));

  t += level * 0.25;

  drawVoxelField(level, bass);

  if (modeBWRed && level > 0.03) {
    drawVerticalRedLines(level);
  }
  pop();
}

// ================= VISUELS =================
function drawVoxelField(level, bass) {
  const startX = -width / 2 + margin;
  const endX   =  width / 2 - margin;
  const startY = -height / 2 + margin;
  const endY   =  height / 2 - margin;

  const pulse = map(level, 0, 0.2, 0.8, 2.0);
  const vibForce = map(bass, 0, 255, 0.0, 1.0);

  for (let x = startX; x < endX; x += cell) {
    for (let y = startY; y < endY; y += cell) {
      const n = noise(x * perlinZoom, y * perlinZoom, t);
      const a = n * 360;

      push();
      translate(x, y, map(n, 0, 1, -100, 100));
      rotateX(a);
      rotateY(a);
      rotateZ(vibForce * 180);
      scale(pulse);

      if (modeBWRed) {
        fill(0, 0, 100);
        stroke(0, 0, 0);
        strokeWeight(2);
      } else {
        fill(a % 360, 80, map(bass, 0, 255, 20, 80), 80);
        noStroke();
      }

      box(cell - 2);
      pop();
    }
  }
}

function drawVerticalRedLines(level) {
  push();
  stroke(0, 100, 50);
  strokeWeight(2);
  noFill();

  translate(-width / 2, -height / 2, 200);

  const spacing = cell * 4;
  for (let x = 0; x < width; x += spacing) {
    beginShape();
    for (let y = 0; y < height; y += 20) {
      const jitter = noise(x * perlinZoom, y * perlinZoom, t) * 200 * level;
      vertex(x + jitter, y);
    }
    endShape();
  }
  pop();
}

// ================= INPUT =================
function keyPressed() {
  if (key === " ") {
    modeBWRed = !modeBWRed;
  }
}

function mousePressed() {
  if (getAudioContext().state !== "running") getAudioContext().resume();
  if (!snd.isPlaying()) snd.loop();
}

function mouseWheel(e) {
  zoomCam -= e.delta * zoomSensitivity;
  zoomCam = constrain(zoomCam, -2000, 1500);
  return false;
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);

  // Le HUD est en fixed → il reste top-left tout seul
}
