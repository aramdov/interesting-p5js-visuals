/**
 * SPECULATIVE DECODING - PARALLEL VERIFICATION
 *
 * This visualization shows the KEY ADVANTAGE of speculative decoding:
 * Instead of processing tokens one-by-one, the target model verifies
 * ALL K speculated tokens in a SINGLE forward pass!
 *
 * VISUALIZATION:
 * - Left: Sequential autoregressive decoding (one token at a time)
 * - Right: Parallel speculative verification (all tokens at once)
 * - Watch the timing comparison
 *
 * INTERACTION:
 * - Adjust K (speculation depth) with slider
 * - Click to restart animation
 */

let K = 4;
let kSlider;
let animTime = 0;
let phase = 0;

// Autoregressive state
let autoTokens = [];
let autoCurrentIndex = 0;
let autoProcessing = false;

// Speculative state
let specTokens = [];
let specDraftComplete = false;
let specVerifying = false;
let specComplete = false;

const COLORS = {
  bg: '#0F0E17',
  draft: '#00D9FF',
  target: '#FF006E',
  processing: '#FFBE0B',
  accepted: '#3A86FF',
  text: '#FFFFFE',
  grid: '#2E2F3E'
};

const SAMPLE_TOKENS = ['Neural', 'networks', 'learn', 'patterns', 'from', 'data', 'using', 'weights'];

function setup() {
  createCanvas(1400, 800);

  // Controls
  let controlY = height - 80;
  createDiv('Speculation Depth (K): ').position(20, controlY).style('color', COLORS.text);

  kSlider = createSlider(1, 8, 4, 1);
  kSlider.position(200, controlY);
  kSlider.style('width', '300px');

  let resetBtn = createButton('Restart Animation');
  resetBtn.position(550, controlY);
  resetBtn.mousePressed(resetAnimation);
  resetBtn.style('background-color', COLORS.draft);
  resetBtn.style('color', COLORS.bg);
  resetBtn.style('border', 'none');
  resetBtn.style('padding', '10px 20px');
  resetBtn.style('border-radius', '5px');
  resetBtn.style('font-weight', 'bold');
  resetBtn.style('cursor', 'pointer');

  textFont('monospace');
  resetAnimation();
}

function draw() {
  background(COLORS.bg);
  K = kSlider.value();

  drawTitle();
  drawDivider();
  drawAutoregressive();
  drawSpeculative();
  drawTimingComparison();

  animTime += deltaTime / 1000;
  updateAnimation();
}

function drawTitle() {
  fill(COLORS.text);
  textSize(28);
  textAlign(CENTER, TOP);
  textStyle(BOLD);
  text('Parallel Verification: The Speed Advantage', width / 2, 20);

  textSize(14);
  textStyle(NORMAL);
  fill(COLORS.text + 'AA');
  text('Sequential Autoregressive vs. Parallel Speculative Decoding', width / 2, 60);
}

function drawDivider() {
  stroke(COLORS.grid);
  strokeWeight(2);
  line(width / 2, 100, width / 2, height - 120);
}

function drawAutoregressive() {
  let leftX = width / 4;
  let startY = 150;

  // Section title
  fill(COLORS.text);
  textSize(22);
  textAlign(CENTER, TOP);
  textStyle(BOLD);
  text('Traditional Autoregressive', leftX, startY);

  textSize(14);
  textStyle(NORMAL);
  fill(COLORS.text + '99');
  text('One token per forward pass', leftX, startY + 35);

  // Model box
  let modelY = startY + 100;
  drawModelBox(leftX, modelY, 'Target Model\n(Large)', COLORS.target);

  // Tokens
  let tokenY = modelY + 150;
  for (let i = 0; i < K; i++) {
    let x = leftX - (K - 1) * 40 + i * 80;
    let isProcessed = i < autoCurrentIndex;
    let isProcessing = i === autoCurrentIndex && autoProcessing;

    drawToken(x, tokenY, SAMPLE_TOKENS[i], isProcessed, isProcessing);

    // Arrow from model to token
    if (isProcessing) {
      drawProcessingArrow(leftX, modelY + 70, x, tokenY - 30);
    }
  }

  // Time indicator
  fill(COLORS.text);
  textSize(16);
  textAlign(CENTER, TOP);
  let autoTime = autoCurrentIndex * 100;
  text(`Time: ${autoTime}ms`, leftX, tokenY + 80);
  textSize(12);
  fill(COLORS.text + '99');
  text(`(${K} forward passes × 100ms each)`, leftX, tokenY + 105);

  // Progress bar
  drawProgressBar(leftX - 150, tokenY + 150, 300, autoCurrentIndex, K, COLORS.target);
}

function drawSpeculative() {
  let rightX = width * 3 / 4;
  let startY = 150;

  // Section title
  fill(COLORS.text);
  textSize(22);
  textAlign(CENTER, TOP);
  textStyle(BOLD);
  text('Speculative Decoding', rightX, startY);

  textSize(14);
  textStyle(NORMAL);
  fill(COLORS.text + '99');
  text('All tokens in one forward pass', rightX, startY + 35);

  // Draft model
  let draftY = startY + 80;
  drawModelBox(rightX - 120, draftY, 'Draft\n(Small)', COLORS.draft, 0.7);

  // Target model
  let targetY = startY + 80;
  drawModelBox(rightX + 120, targetY, 'Target\n(Large)', COLORS.target);

  // Tokens
  let tokenY = targetY + 150;
  for (let i = 0; i < K; i++) {
    let x = rightX - (K - 1) * 40 + i * 80;
    let isProcessed = specComplete;
    let isProcessing = specVerifying;

    drawToken(x, tokenY, SAMPLE_TOKENS[i], isProcessed, isProcessing);

    // Arrows
    if (specDraftComplete && !specComplete) {
      // Arrow from draft to token (show speculation)
      stroke(COLORS.draft + '60');
      strokeWeight(1);
      drawingContext.setLineDash([5, 5]);
      line(rightX - 120, draftY + 70, x, tokenY - 30);
      drawingContext.setLineDash([]);
    }

    if (specVerifying) {
      // Parallel arrows from target model to all tokens
      drawProcessingArrow(rightX + 120, targetY + 70, x, tokenY - 30);
    }
  }

  // Time indicator
  fill(COLORS.text);
  textSize(16);
  textAlign(CENTER, TOP);
  let specTime = (specDraftComplete ? K * 10 : 0) + (specComplete ? 100 : 0);
  text(`Time: ${specTime}ms`, rightX, tokenY + 80);
  textSize(12);
  fill(COLORS.text + '99');
  text(`(K × 10ms draft + 1 × 100ms verify)`, rightX, tokenY + 105);

  // Progress phases
  drawPhaseIndicator(rightX - 150, tokenY + 150, 300);
}

function drawModelBox(x, y, label, color, scale = 1) {
  push();
  translate(x, y);
  scale(scale);

  fill(color + '20');
  stroke(color);
  strokeWeight(2);
  rect(-60, -40, 120, 80, 10);

  fill(color);
  noStroke();
  textAlign(CENTER, CENTER);
  textSize(14);
  textStyle(BOLD);
  text(label, 0, 0);

  pop();
}

function drawToken(x, y, word, isProcessed, isProcessing) {
  push();
  translate(x, y);

  // Glow if processing
  if (isProcessing) {
    drawingContext.shadowBlur = 25;
    drawingContext.shadowColor = COLORS.processing;
  }

  // Token box
  let boxColor = isProcessed ? COLORS.accepted : (isProcessing ? COLORS.processing : COLORS.grid);
  fill(boxColor);
  noStroke();
  rect(-35, -25, 70, 50, 8);

  // Text
  fill(isProcessed || isProcessing ? COLORS.bg : COLORS.text);
  textAlign(CENTER, CENTER);
  textSize(12);
  textStyle(BOLD);
  text(word, 0, 0);

  drawingContext.shadowBlur = 0;
  pop();
}

function drawProcessingArrow(x1, y1, x2, y2) {
  stroke(COLORS.processing);
  strokeWeight(2);
  fill(COLORS.processing);

  // Animated dashed line
  let dashOffset = (millis() / 10) % 20;
  drawingContext.setLineDash([10, 10]);
  drawingContext.lineDashOffset = -dashOffset;
  line(x1, y1, x2, y2);
  drawingContext.setLineDash([]);

  // Arrow head
  let angle = atan2(y2 - y1, x2 - x1);
  push();
  translate(x2, y2);
  rotate(angle);
  triangle(0, 0, -10, -5, -10, 5);
  pop();
}

function drawProgressBar(x, y, w, current, total, color) {
  // Background
  fill(COLORS.grid);
  noStroke();
  rect(x, y, w, 20, 10);

  // Progress
  let progress = current / total;
  fill(color);
  rect(x, y, w * progress, 20, 10);

  // Text
  fill(COLORS.text);
  textAlign(CENTER, CENTER);
  textSize(12);
  text(`${current} / ${total}`, x + w / 2, y + 10);
}

function drawPhaseIndicator(x, y, w) {
  let phases = [
    { label: 'Draft', active: !specDraftComplete, color: COLORS.draft },
    { label: 'Verify', active: specDraftComplete && !specComplete, color: COLORS.target },
    { label: 'Done', active: specComplete, color: COLORS.accepted }
  ];

  let phaseW = w / phases.length;
  for (let i = 0; i < phases.length; i++) {
    let px = x + i * phaseW;
    let p = phases[i];

    fill(p.active ? p.color : COLORS.grid);
    noStroke();
    rect(px, y, phaseW - 10, 20, 5);

    fill(p.active ? COLORS.bg : COLORS.text + '80');
    textAlign(CENTER, CENTER);
    textSize(11);
    textStyle(BOLD);
    text(p.label, px + phaseW / 2 - 5, y + 10);
  }
}

function drawTimingComparison() {
  let y = height - 200;
  let centerX = width / 2;

  fill(COLORS.text);
  textSize(18);
  textAlign(CENTER, TOP);
  textStyle(BOLD);
  text('Speedup Analysis', centerX, y);

  textSize(14);
  textStyle(NORMAL);
  fill(COLORS.text + 'CC');

  let autoTime = K * 100;
  let specTime = K * 10 + 100;
  let speedup = (autoTime / specTime).toFixed(2);

  text(`Autoregressive: ${autoTime}ms`, centerX - 200, y + 35);
  text(`Speculative: ${specTime}ms`, centerX + 200, y + 35);

  fill(COLORS.accepted);
  textSize(20);
  textStyle(BOLD);
  text(`${speedup}× faster!`, centerX, y + 60);

  textSize(12);
  textStyle(NORMAL);
  fill(COLORS.text + '99');
  text('(assuming 100% acceptance rate)', centerX, y + 90);
}

function updateAnimation() {
  // Autoregressive: process one token every 0.6 seconds
  if (autoCurrentIndex < K && animTime > autoCurrentIndex * 0.6) {
    autoProcessing = true;
    if (animTime > autoCurrentIndex * 0.6 + 0.3) {
      autoCurrentIndex++;
      autoProcessing = false;
    }
  }

  // Speculative: draft phase
  if (!specDraftComplete && animTime > 0.2) {
    specDraftComplete = true;
  }

  // Speculative: verify phase
  if (specDraftComplete && !specVerifying && animTime > 0.5) {
    specVerifying = true;
  }

  if (specVerifying && !specComplete && animTime > 1.0) {
    specComplete = true;
    specVerifying = false;
  }

  // Reset when both complete
  if (autoCurrentIndex >= K && specComplete && animTime > 4.0) {
    resetAnimation();
  }
}

function resetAnimation() {
  animTime = 0;
  autoCurrentIndex = 0;
  autoProcessing = false;
  specDraftComplete = false;
  specVerifying = false;
  specComplete = false;
}

function mousePressed() {
  if (mouseX > 0 && mouseX < width && mouseY > 0 && mouseY < height - 120) {
    resetAnimation();
  }
}
