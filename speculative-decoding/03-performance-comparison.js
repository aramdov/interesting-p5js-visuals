/**
 * SPECULATIVE DECODING - PERFORMANCE COMPARISON
 *
 * This visualization shows how acceptance rate affects speedup.
 * The KEY INSIGHT: Speculative decoding is only faster if the draft
 * model is good enough to get high acceptance rates!
 *
 * INTERACTIVE ELEMENTS:
 * - Adjust acceptance rate slider to see speedup changes
 * - Adjust K (speculation depth) to see optimal values
 * - Watch real-time token generation comparison
 * - See live performance metrics
 *
 * FORMULA:
 * Expected tokens per step = 1 + (K-1) * acceptance_rate
 * Speedup = expected_tokens / (draft_time + verify_time)
 */

let acceptanceRate = 0.7;
let K = 4;
let acceptSlider, kSlider;

// Animation state
let autoTokenCount = 0;
let specTokenCount = 0;
let autoTime = 0;
let specTime = 0;
let animating = true;

// Token visualization
let autoTokens = [];
let specTokens = [];

// Performance history
let speedupHistory = [];
let maxHistoryPoints = 100;

const COLORS = {
  bg: '#1e1e2e',
  auto: '#f38ba8',
  spec: '#a6e3a1',
  draft: '#89dceb',
  text: '#cdd6f4',
  grid: '#313244',
  accent: '#f9e2af',
  rejected: '#f38ba8'
};

const DRAFT_TIME = 5; // ms per token
const VERIFY_TIME = 100; // ms per batch

class TokenParticle {
  constructor(x, y, color, word) {
    this.x = x;
    this.y = y;
    this.targetX = x;
    this.targetY = y;
    this.color = color;
    this.word = word;
    this.alpha = 255;
    this.size = 20;
  }

  update() {
    this.x = lerp(this.x, this.targetX, 0.1);
    this.y = lerp(this.y, this.targetY, 0.1);
  }

  display() {
    push();
    fill(this.color + hex(int(this.alpha), 2));
    noStroke();
    circle(this.x, this.y, this.size);

    if (this.word) {
      fill(COLORS.bg);
      textAlign(CENTER, CENTER);
      textSize(10);
      textStyle(BOLD);
      text(this.word, this.x, this.y);
    }
    pop();
  }
}

function setup() {
  createCanvas(1400, 900);
  textFont('monospace');

  setupControls();
  resetSimulation();
}

function setupControls() {
  let controlY = height - 120;

  // Acceptance rate slider
  createDiv('Acceptance Rate: ').position(20, controlY).style('color', COLORS.text);
  acceptSlider = createSlider(0, 100, 70, 5);
  acceptSlider.position(160, controlY);
  acceptSlider.style('width', '250px');

  // K slider
  createDiv('K (Speculation Depth): ').position(450, controlY).style('color', COLORS.text);
  kSlider = createSlider(1, 10, 4, 1);
  kSlider.position(630, controlY);
  kSlider.style('width', '250px');

  // Reset button
  let resetBtn = createButton('Reset');
  resetBtn.position(920, controlY);
  resetBtn.mousePressed(resetSimulation);
  styleButton(resetBtn);
}

function styleButton(btn) {
  btn.style('background-color', COLORS.accent);
  btn.style('color', COLORS.bg);
  btn.style('border', 'none');
  btn.style('padding', '10px 20px');
  btn.style('border-radius', '5px');
  btn.style('font-weight', 'bold');
  btn.style('cursor', 'pointer');
}

function draw() {
  background(COLORS.bg);

  acceptanceRate = acceptSlider.value() / 100;
  K = kSlider.value();

  drawTitle();
  drawTokenGenerationRaces();
  drawSpeedupGraph();
  drawMetrics();
  drawFormulas();
  drawSliderValues();

  if (animating) {
    updateSimulation();
  }

  // Update particles
  for (let t of autoTokens) t.update();
  for (let t of specTokens) t.update();
}

function drawTitle() {
  fill(COLORS.text);
  textSize(32);
  textAlign(CENTER, TOP);
  textStyle(BOLD);
  text('Performance Comparison: Acceptance Rate Impact', width / 2, 20);

  textSize(14);
  textStyle(NORMAL);
  fill(COLORS.text + 'BB');
  text('How does acceptance rate affect speedup? Watch and find out!', width / 2, 65);
}

function drawTokenGenerationRaces() {
  let startY = 120;
  let leftX = 200;
  let rightX = width - 200;
  let raceWidth = 400;

  // Autoregressive lane
  drawRaceLane(leftX, startY, raceWidth, 'Autoregressive', COLORS.auto, autoTokens, autoTokenCount, autoTime);

  // Speculative lane
  drawRaceLane(rightX, startY, raceWidth, 'Speculative', COLORS.spec, specTokens, specTokenCount, specTime);

  // Draw tokens
  for (let t of autoTokens) t.display();
  for (let t of specTokens) t.display();
}

function drawRaceLane(x, y, w, label, color, tokens, count, time) {
  push();
  translate(x - w / 2, y);

  // Lane background
  fill(COLORS.grid);
  noStroke();
  rect(0, 0, w, 120, 10);

  // Label
  fill(color);
  textAlign(LEFT, TOP);
  textSize(18);
  textStyle(BOLD);
  text(label, 10, 10);

  // Stats
  textSize(14);
  textStyle(NORMAL);
  fill(COLORS.text);
  text(`Tokens: ${count}`, 10, 40);
  text(`Time: ${time.toFixed(0)}ms`, 10, 60);

  // Tokens per second
  let tps = time > 0 ? (count / time * 1000).toFixed(1) : 0;
  fill(COLORS.accent);
  textSize(16);
  textStyle(BOLD);
  text(`${tps} tok/s`, 10, 85);

  pop();
}

function drawSpeedupGraph() {
  let graphX = 100;
  let graphY = 300;
  let graphW = width - 200;
  let graphH = 200;

  // Background
  fill(COLORS.grid + '40');
  noStroke();
  rect(graphX, graphY, graphW, graphH, 10);

  // Title
  fill(COLORS.text);
  textSize(18);
  textAlign(LEFT, TOP);
  textStyle(BOLD);
  text('Speedup Over Time', graphX + 10, graphY + 10);

  // Axis labels
  textSize(12);
  textStyle(NORMAL);
  fill(COLORS.text + 'AA');
  text('Time (ms)', graphX + graphW - 80, graphY + graphH + 20);
  push();
  translate(graphX - 40, graphY + graphH / 2);
  rotate(-PI / 2);
  text('Speedup Factor', 0, 0);
  pop();

  // Grid lines
  stroke(COLORS.grid);
  strokeWeight(1);
  for (let i = 0; i <= 4; i++) {
    let y = graphY + graphH - (i * graphH / 4);
    line(graphX, y, graphX + graphW, y);

    fill(COLORS.text + '80');
    noStroke();
    textAlign(RIGHT, CENTER);
    text(`${i}x`, graphX - 10, y);
  }

  // Plot speedup history
  noFill();
  stroke(COLORS.accent);
  strokeWeight(3);
  beginShape();
  for (let i = 0; i < speedupHistory.length; i++) {
    let x = map(i, 0, maxHistoryPoints, graphX, graphX + graphW);
    let y = map(speedupHistory[i], 0, 4, graphY + graphH, graphY);
    vertex(x, y);
  }
  endShape();

  // Current speedup marker
  if (speedupHistory.length > 0) {
    let currentSpeedup = speedupHistory[speedupHistory.length - 1];
    let x = map(speedupHistory.length - 1, 0, maxHistoryPoints, graphX, graphX + graphW);
    let y = map(currentSpeedup, 0, 4, graphY + graphH, graphY);

    fill(COLORS.accent);
    noStroke();
    circle(x, y, 12);

    fill(COLORS.text);
    textAlign(LEFT, CENTER);
    textSize(16);
    textStyle(BOLD);
    text(`${currentSpeedup.toFixed(2)}×`, x + 15, y);
  }

  // Reference line at 1x (no speedup)
  stroke(COLORS.rejected + '80');
  strokeWeight(2);
  drawingContext.setLineDash([5, 5]);
  let y1x = map(1, 0, 4, graphY + graphH, graphY);
  line(graphX, y1x, graphX + graphW, y1x);
  drawingContext.setLineDash([]);
}

function drawMetrics() {
  let y = 530;
  let centerX = width / 2;

  // Expected tokens per iteration
  let expectedTokens = 1 + (K - 1) * acceptanceRate;

  fill(COLORS.text);
  textSize(16);
  textAlign(CENTER, TOP);
  textStyle(BOLD);
  text('Performance Metrics', centerX, y);

  textSize(14);
  textStyle(NORMAL);
  y += 35;

  // Metrics grid
  let metrics = [
    { label: 'Acceptance Rate', value: `${(acceptanceRate * 100).toFixed(0)}%`, color: COLORS.accent },
    { label: 'Expected Tokens/Step', value: expectedTokens.toFixed(2), color: COLORS.spec },
    { label: 'Draft Time', value: `${K * DRAFT_TIME}ms`, color: COLORS.draft },
    { label: 'Verify Time', value: `${VERIFY_TIME}ms`, color: COLORS.auto }
  ];

  let metricW = 280;
  let metricH = 60;
  let spacing = 20;
  let startX = centerX - (metrics.length * metricW + (metrics.length - 1) * spacing) / 2;

  for (let i = 0; i < metrics.length; i++) {
    let x = startX + i * (metricW + spacing);
    drawMetricBox(x, y, metricW, metricH, metrics[i]);
  }
}

function drawMetricBox(x, y, w, h, metric) {
  fill(metric.color + '20');
  stroke(metric.color);
  strokeWeight(2);
  rect(x, y, w, h, 8);

  fill(COLORS.text);
  noStroke();
  textAlign(CENTER, CENTER);
  textSize(11);
  textStyle(NORMAL);
  text(metric.label, x + w / 2, y + 15);

  fill(metric.color);
  textSize(20);
  textStyle(BOLD);
  text(metric.value, x + w / 2, y + 40);
}

function drawFormulas() {
  let y = 650;
  fill(COLORS.text + 'CC');
  textSize(13);
  textAlign(CENTER, TOP);
  textStyle(NORMAL);

  text('Formula: Speedup = (Expected Tokens per Step) / (Draft Time + Verify Time) × Autoregressive Time', width / 2, y);
  text(`Speedup = ${(1 + (K - 1) * acceptanceRate).toFixed(2)} / (${K * DRAFT_TIME} + ${VERIFY_TIME}) × 100 = ${calculateTheoreticalSpeedup().toFixed(2)}×`, width / 2, y + 25);
}

function drawSliderValues() {
  fill(COLORS.text);
  textSize(14);
  textAlign(LEFT, TOP);

  text(`${(acceptanceRate * 100).toFixed(0)}%`, 420, height - 115);
  text(`${K}`, 890, height - 115);
}

function updateSimulation() {
  let deltaT = deltaTime;

  // Autoregressive: one token per VERIFY_TIME
  autoTime += deltaT;
  if (autoTime >= (autoTokenCount + 1) * VERIFY_TIME) {
    autoTokenCount++;
    addAutoToken();
  }

  // Speculative: K tokens every (K*DRAFT_TIME + VERIFY_TIME)
  specTime += deltaT;
  let specCycleTime = K * DRAFT_TIME + VERIFY_TIME;
  if (specTime >= (specTokens.length / K + 1) * specCycleTime) {
    // Accept tokens based on acceptance rate
    let accepted = 1; // Always accept first token
    for (let i = 1; i < K; i++) {
      if (random() < acceptanceRate) {
        accepted++;
      } else {
        break; // Stop at first rejection
      }
    }
    specTokenCount += accepted;
    addSpecTokens(accepted);
  }

  // Update speedup history
  if (autoTime > 0) {
    let speedup = (specTokenCount / specTime) / (autoTokenCount / autoTime);
    speedupHistory.push(speedup);
    if (speedupHistory.length > maxHistoryPoints) {
      speedupHistory.shift();
    }
  }

  // Reset if we've generated enough tokens
  if (autoTokenCount >= 50 || specTokenCount >= 50) {
    resetSimulation();
  }
}

function addAutoToken() {
  let x = 200 - 200 + (autoTokens.length % 20) * 20;
  let y = 120 + 60 + floor(autoTokens.length / 20) * 20;
  autoTokens.push(new TokenParticle(x, y, COLORS.auto));
}

function addSpecTokens(count) {
  for (let i = 0; i < count; i++) {
    let x = width - 200 - 200 + (specTokens.length % 20) * 20;
    let y = 120 + 60 + floor(specTokens.length / 20) * 20;
    specTokens.push(new TokenParticle(x, y, COLORS.spec));
  }
}

function calculateTheoreticalSpeedup() {
  let expectedTokens = 1 + (K - 1) * acceptanceRate;
  let specTimePerToken = (K * DRAFT_TIME + VERIFY_TIME) / expectedTokens;
  return VERIFY_TIME / specTimePerToken;
}

function resetSimulation() {
  autoTokenCount = 0;
  specTokenCount = 0;
  autoTime = 0;
  specTime = 0;
  autoTokens = [];
  specTokens = [];
  speedupHistory = [];
}

function mousePressed() {
  if (mouseX > 0 && mouseX < width && mouseY > 0 && mouseY < height - 150) {
    resetSimulation();
  }
}
