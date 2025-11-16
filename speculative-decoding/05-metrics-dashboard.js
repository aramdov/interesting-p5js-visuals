/**
 * SPECULATIVE DECODING - METRICS DASHBOARD
 *
 * Interactive dashboard showing all key metrics and trade-offs:
 * - Acceptance rate over time
 * - Tokens per second
 * - Speedup factor
 * - Memory usage comparison
 * - Latency vs throughput trade-offs
 *
 * CONTROLS:
 * - Adjust draft model quality (affects acceptance rate)
 * - Change speculation depth K
 * - Toggle different scenarios
 * - Real-time metric updates
 *
 * This helps understand when speculative decoding is beneficial!
 */

let draftQuality = 0.7; // 0-1, affects acceptance rate
let K = 4;
let autoregressive = true;

// Metrics tracking
let metrics = {
  acceptanceRate: [],
  tokensPerSecond: [],
  speedup: [],
  latency: [],
  throughput: [],
  memoryUsage: []
};

let time = 0;
let maxDataPoints = 100;

// UI controls
let qualitySlider, kSlider, scenarioSelect;

const COLORS = {
  bg: '#0a0e27',
  primary: '#6c5ce7',
  secondary: '#00b894',
  accent: '#fdcb6e',
  danger: '#d63031',
  text: '#dfe6e9',
  grid: '#2d3436',
  chart1: '#74b9ff',
  chart2: '#a29bfe',
  chart3: '#fd79a8',
  chart4: '#fdcb6e',
  chart5: '#55efc4'
};

// Scenarios
const SCENARIOS = {
  'optimal': { quality: 0.8, k: 4, desc: 'High-quality draft, optimal K' },
  'poor-draft': { quality: 0.3, k: 4, desc: 'Poor draft model, same K' },
  'aggressive': { quality: 0.7, k: 8, desc: 'Good draft, high K' },
  'conservative': { quality: 0.7, k: 2, desc: 'Good draft, low K' }
};

function setup() {
  createCanvas(1600, 1000);
  textFont('monospace');

  setupControls();
  initializeMetrics();
}

function setupControls() {
  let y = height - 140;

  // Draft quality slider
  createDiv('Draft Model Quality:').position(20, y).style('color', COLORS.text);
  qualitySlider = createSlider(0, 100, 70, 5);
  qualitySlider.position(180, y);
  qualitySlider.style('width', '200px');

  // K slider
  createDiv('K (Speculation Depth):').position(420, y).style('color', COLORS.text);
  kSlider = createSlider(1, 10, 4, 1);
  kSlider.position(620, y);
  kSlider.style('width', '200px');

  // Scenario selector
  y += 40;
  createDiv('Preset Scenarios:').position(20, y).style('color', COLORS.text);
  scenarioSelect = createSelect();
  scenarioSelect.position(160, y);
  scenarioSelect.option('Custom');
  for (let key in SCENARIOS) {
    scenarioSelect.option(key);
  }
  scenarioSelect.changed(loadScenario);
  scenarioSelect.style('background-color', COLORS.grid);
  scenarioSelect.style('color', COLORS.text);
  scenarioSelect.style('border', 'none');
  scenarioSelect.style('padding', '8px');
  scenarioSelect.style('border-radius', '5px');
  scenarioSelect.style('font-family', 'monospace');

  // Reset button
  let resetBtn = createButton('Reset Metrics');
  resetBtn.position(420, y);
  resetBtn.mousePressed(initializeMetrics);
  styleButton(resetBtn);
}

function styleButton(btn) {
  btn.style('background-color', COLORS.primary);
  btn.style('color', COLORS.text);
  btn.style('border', 'none');
  btn.style('padding', '10px 20px');
  btn.style('border-radius', '5px');
  btn.style('font-weight', 'bold');
  btn.style('cursor', 'pointer');
  btn.style('font-family', 'monospace');
}

function draw() {
  background(COLORS.bg);

  draftQuality = qualitySlider.value() / 100;
  K = kSlider.value();

  drawHeader();
  drawCurrentMetrics();
  drawCharts();
  drawTradeoffAnalysis();
  drawRecommendations();
  drawSliderValues();

  // Update metrics
  if (frameCount % 10 === 0) {
    updateMetrics();
  }
}

function drawHeader() {
  fill(COLORS.text);
  textSize(32);
  textAlign(CENTER, TOP);
  textStyle(BOLD);
  text('Speculative Decoding Metrics Dashboard', width / 2, 20);

  textSize(14);
  textStyle(NORMAL);
  fill(COLORS.text + 'BB');
  text('Real-time performance analysis and trade-off visualization', width / 2, 65);
}

function drawCurrentMetrics() {
  let y = 110;
  let metrics_display = [
    {
      label: 'Acceptance Rate',
      value: (calculateAcceptanceRate() * 100).toFixed(1) + '%',
      color: COLORS.chart1,
      icon: '✓'
    },
    {
      label: 'Speedup',
      value: calculateSpeedup().toFixed(2) + 'x',
      color: COLORS.chart2,
      icon: '⚡'
    },
    {
      label: 'Tokens/Second',
      value: calculateTokensPerSecond().toFixed(1),
      color: COLORS.chart3,
      icon: '→'
    },
    {
      label: 'Latency',
      value: calculateLatency().toFixed(0) + 'ms',
      color: COLORS.chart4,
      icon: '⏱'
    },
    {
      label: 'Efficiency',
      value: calculateEfficiency().toFixed(1) + '%',
      color: COLORS.chart5,
      icon: '⚙'
    }
  ];

  let boxW = 280;
  let boxH = 100;
  let spacing = 20;
  let totalWidth = metrics_display.length * boxW + (metrics_display.length - 1) * spacing;
  let startX = (width - totalWidth) / 2;

  for (let i = 0; i < metrics_display.length; i++) {
    let x = startX + i * (boxW + spacing);
    drawMetricBox(x, y, boxW, boxH, metrics_display[i]);
  }
}

function drawMetricBox(x, y, w, h, metric) {
  // Box
  fill(COLORS.grid);
  stroke(metric.color);
  strokeWeight(2);
  rect(x, y, w, h, 10);

  // Icon
  fill(metric.color);
  noStroke();
  textAlign(LEFT, TOP);
  textSize(32);
  text(metric.icon, x + 15, y + 15);

  // Label
  textSize(13);
  textStyle(NORMAL);
  fill(COLORS.text + 'CC');
  text(metric.label, x + 60, y + 20);

  // Value
  textSize(32);
  textStyle(BOLD);
  fill(metric.color);
  text(metric.value, x + 60, y + 45);
}

function drawCharts() {
  let chartY = 240;
  let chartH = 180;

  // Acceptance rate over time
  drawChart(50, chartY, 480, chartH, 'Acceptance Rate Over Time',
            metrics.acceptanceRate, COLORS.chart1, 0, 1, '%');

  // Speedup over time
  drawChart(570, chartY, 480, chartH, 'Speedup Factor',
            metrics.speedup, COLORS.chart2, 0, 3, 'x');

  // Tokens per second
  drawChart(1090, chartY, 480, chartH, 'Tokens/Second',
            metrics.tokensPerSecond, COLORS.chart3, 0, 50, '');

  chartY += chartH + 40;

  // Latency
  drawChart(50, chartY, 480, chartH, 'Average Latency',
            metrics.latency, COLORS.chart4, 0, 200, 'ms');

  // Memory usage comparison
  drawMemoryChart(570, chartY, 480, chartH);

  // Throughput vs Latency scatter
  drawScatterPlot(1090, chartY, 480, chartH);
}

function drawChart(x, y, w, h, title, data, color, minY, maxY, suffix) {
  // Background
  fill(COLORS.grid + '80');
  noStroke();
  rect(x, y, w, h, 8);

  // Title
  fill(COLORS.text);
  textAlign(LEFT, TOP);
  textSize(14);
  textStyle(BOLD);
  text(title, x + 15, y + 12);

  // Grid
  stroke(COLORS.bg);
  strokeWeight(1);
  for (let i = 0; i <= 4; i++) {
    let gy = y + 50 + (h - 70) * i / 4;
    line(x + 40, gy, x + w - 20, gy);
  }

  // Y-axis labels
  fill(COLORS.text + 'AA');
  textAlign(RIGHT, CENTER);
  textSize(11);
  noStroke();
  for (let i = 0; i <= 4; i++) {
    let gy = y + 50 + (h - 70) * (4 - i) / 4;
    let val = minY + (maxY - minY) * i / 4;
    text(val.toFixed(1) + suffix, x + 35, gy);
  }

  // Line chart
  if (data.length > 1) {
    noFill();
    stroke(color);
    strokeWeight(2);
    beginShape();
    for (let i = 0; i < data.length; i++) {
      let px = map(i, 0, maxDataPoints, x + 45, x + w - 20);
      let py = map(data[i], minY, maxY, y + h - 20, y + 50);
      vertex(px, py);
    }
    endShape();

    // Current value marker
    let lastIdx = data.length - 1;
    let px = map(lastIdx, 0, maxDataPoints, x + 45, x + w - 20);
    let py = map(data[lastIdx], minY, maxY, y + h - 20, y + 50);
    fill(color);
    noStroke();
    circle(px, py, 8);
  }
}

function drawMemoryChart(x, y, w, h) {
  // Background
  fill(COLORS.grid + '80');
  noStroke();
  rect(x, y, w, h, 8);

  // Title
  fill(COLORS.text);
  textAlign(LEFT, TOP);
  textSize(14);
  textStyle(BOLD);
  text('Memory Usage Comparison', x + 15, y + 12);

  // Bars
  let barY = y + 60;
  let barH = 50;
  let autoMem = 100; // MB baseline
  let specMem = 100 + K * 5; // Additional memory for K tokens

  // Autoregressive bar
  let maxMem = 200;
  fill(COLORS.danger + '80');
  noStroke();
  rect(x + 50, barY, map(autoMem, 0, maxMem, 0, w - 100), barH, 5);
  fill(COLORS.text);
  textAlign(LEFT, CENTER);
  textSize(12);
  text(`Autoregressive: ${autoMem}MB`, x + 60, barY + barH / 2);

  // Speculative bar
  barY += 70;
  fill(COLORS.secondary + '80');
  rect(x + 50, barY, map(specMem, 0, maxMem, 0, w - 100), barH, 5);
  fill(COLORS.text);
  text(`Speculative (K=${K}): ${specMem}MB`, x + 60, barY + barH / 2);

  // Overhead indicator
  let overhead = ((specMem - autoMem) / autoMem * 100).toFixed(1);
  fill(COLORS.accent);
  textSize(16);
  textStyle(BOLD);
  textAlign(CENTER, CENTER);
  text(`+${overhead}% overhead`, x + w / 2, y + h - 25);
}

function drawScatterPlot(x, y, w, h) {
  // Background
  fill(COLORS.grid + '80');
  noStroke();
  rect(x, y, w, h, 8);

  // Title
  fill(COLORS.text);
  textAlign(LEFT, TOP);
  textSize(14);
  textStyle(BOLD);
  text('Throughput vs Latency Trade-off', x + 15, y + 12);

  // Axes
  stroke(COLORS.text + '80');
  strokeWeight(2);
  line(x + 40, y + h - 30, x + w - 20, y + h - 30); // X-axis
  line(x + 40, y + 40, x + 40, y + h - 30); // Y-axis

  // Labels
  fill(COLORS.text);
  textAlign(CENTER, TOP);
  textSize(11);
  noStroke();
  text('Latency (ms)', x + w / 2, y + h - 20);
  push();
  translate(x + 20, y + h / 2);
  rotate(-PI / 2);
  text('Throughput (tok/s)', 0, 0);
  pop();

  // Plot points
  let points = [
    { lat: 100, thr: 10, label: 'Auto' },
    { lat: calculateLatency(), thr: calculateTokensPerSecond(), label: 'Spec' }
  ];

  for (let i = 0; i < points.length; i++) {
    let px = map(points[i].lat, 0, 200, x + 40, x + w - 20);
    let py = map(points[i].thr, 0, 50, y + h - 30, y + 40);

    fill(i === 0 ? COLORS.danger : COLORS.secondary);
    noStroke();
    circle(px, py, 15);

    fill(COLORS.text);
    textAlign(CENTER, TOP);
    textSize(10);
    text(points[i].label, px, py + 12);
  }

  // Ideal region (low latency, high throughput)
  fill(COLORS.secondary + '20');
  noStroke();
  beginShape();
  vertex(x + 40, y + 40);
  vertex(map(100, 0, 200, x + 40, x + w - 20), y + 40);
  vertex(map(100, 0, 200, x + 40, x + w - 20), map(30, 0, 50, y + h - 30, y + 40));
  vertex(x + 40, map(30, 0, 50, y + h - 30, y + 40));
  endShape(CLOSE);

  fill(COLORS.secondary);
  textAlign(LEFT, TOP);
  textSize(10);
  textStyle(ITALIC);
  text('Ideal region', x + 50, y + 50);
}

function drawTradeoffAnalysis() {
  let y = 740;
  let x = 50;

  fill(COLORS.text);
  textAlign(LEFT, TOP);
  textSize(18);
  textStyle(BOLD);
  text('Trade-off Analysis', x, y);

  y += 35;
  textSize(13);
  textStyle(NORMAL);

  let analysis = analyzeTradeoffs();
  for (let line of analysis) {
    fill(line.color);
    text('• ' + line.text, x, y);
    y += 25;
  }
}

function analyzeTradeoffs() {
  let analysis = [];
  let acceptRate = calculateAcceptanceRate();
  let speedup = calculateSpeedup();

  if (speedup > 1.5) {
    analysis.push({
      text: `Excellent speedup (${speedup.toFixed(2)}x)! Draft model is well-matched.`,
      color: COLORS.secondary
    });
  } else if (speedup > 1.0) {
    analysis.push({
      text: `Moderate speedup (${speedup.toFixed(2)}x). Consider improving draft model.`,
      color: COLORS.accent
    });
  } else {
    analysis.push({
      text: `No speedup achieved. Draft model quality too low.`,
      color: COLORS.danger
    });
  }

  if (acceptRate < 0.5) {
    analysis.push({
      text: `Low acceptance rate (${(acceptRate * 100).toFixed(0)}%). Consider reducing K or improving draft.`,
      color: COLORS.danger
    });
  } else if (acceptRate > 0.7) {
    analysis.push({
      text: `High acceptance rate (${(acceptRate * 100).toFixed(0)}%). Consider increasing K.`,
      color: COLORS.secondary
    });
  }

  let memOverhead = K * 5;
  if (memOverhead > 30) {
    analysis.push({
      text: `High memory overhead (+${memOverhead}MB). Large K value.`,
      color: COLORS.accent
    });
  }

  return analysis;
}

function drawRecommendations() {
  let y = 740;
  let x = width / 2 + 50;

  fill(COLORS.text);
  textAlign(LEFT, TOP);
  textSize(18);
  textStyle(BOLD);
  text('Recommendations', x, y);

  y += 35;
  textSize(13);
  textStyle(NORMAL);

  let recs = generateRecommendations();
  for (let rec of recs) {
    fill(rec.color);
    text('→ ' + rec.text, x, y);
    y += 25;
  }
}

function generateRecommendations() {
  let recs = [];
  let acceptRate = calculateAcceptanceRate();

  if (acceptRate < 0.4) {
    recs.push({
      text: 'Use a larger or better-trained draft model',
      color: COLORS.chart1
    });
    recs.push({
      text: 'Reduce K to 2-3 to minimize wasted computation',
      color: COLORS.chart2
    });
  } else if (acceptRate > 0.8 && K < 6) {
    recs.push({
      text: 'Increase K to take advantage of high acceptance',
      color: COLORS.chart1
    });
  }

  if (K > 6) {
    recs.push({
      text: 'Monitor memory usage with high K values',
      color: COLORS.chart4
    });
  }

  recs.push({
    text: 'Optimal K typically in range 3-5 for most cases',
    color: COLORS.chart3
  });

  return recs;
}

function drawSliderValues() {
  fill(COLORS.text);
  textSize(14);
  textAlign(LEFT, TOP);

  text(`${(draftQuality * 100).toFixed(0)}%`, 390, height - 135);
  text(`${K}`, 830, height - 135);
}

function updateMetrics() {
  time++;

  metrics.acceptanceRate.push(calculateAcceptanceRate());
  metrics.speedup.push(calculateSpeedup());
  metrics.tokensPerSecond.push(calculateTokensPerSecond());
  metrics.latency.push(calculateLatency());

  // Trim to max length
  for (let key in metrics) {
    if (metrics[key].length > maxDataPoints) {
      metrics[key].shift();
    }
  }
}

function calculateAcceptanceRate() {
  // Acceptance rate depends on draft quality
  // Add some noise for realism
  return constrain(draftQuality + random(-0.1, 0.1), 0, 1);
}

function calculateSpeedup() {
  let acceptRate = calculateAcceptanceRate();
  let expectedTokens = 1 + (K - 1) * acceptRate;
  let draftTime = K * 5; // 5ms per token
  let verifyTime = 100; // 100ms per batch
  let specTime = (draftTime + verifyTime) / expectedTokens;
  let autoTime = 100; // 100ms per token
  return autoTime / specTime;
}

function calculateTokensPerSecond() {
  let acceptRate = calculateAcceptanceRate();
  let expectedTokens = 1 + (K - 1) * acceptRate;
  let timePerBatch = K * 5 + 100;
  return (expectedTokens / timePerBatch) * 1000;
}

function calculateLatency() {
  return K * 5 + 100; // Draft time + verify time
}

function calculateEfficiency() {
  let acceptRate = calculateAcceptanceRate();
  let wastedTokens = K * (1 - acceptRate);
  return (1 - wastedTokens / K) * 100;
}

function initializeMetrics() {
  for (let key in metrics) {
    metrics[key] = [];
  }
  time = 0;
}

function loadScenario() {
  let selected = scenarioSelect.value();
  if (selected !== 'Custom' && SCENARIOS[selected]) {
    let scenario = SCENARIOS[selected];
    qualitySlider.value(scenario.quality * 100);
    kSlider.value(scenario.k);
    initializeMetrics();
  }
}
