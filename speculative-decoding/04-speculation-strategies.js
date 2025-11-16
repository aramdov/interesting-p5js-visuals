/**
 * SPECULATIVE DECODING - DIFFERENT STRATEGIES
 *
 * This visualization compares different methods for generating
 * candidate tokens in speculative decoding:
 *
 * 1. GREEDY: Draft model always picks highest probability token
 *    - Fast, deterministic
 *    - Lower acceptance rate (less diverse)
 *
 * 2. SAMPLING: Draft model samples from probability distribution
 *    - More diverse candidates
 *    - Better matches target model's distribution
 *
 * 3. BEAM SEARCH: Multiple candidate sequences
 *    - Explores multiple paths simultaneously
 *    - Higher chance of acceptance
 *
 * 4. NUCLEUS SAMPLING (Top-p): Sample from top p% of probability mass
 *    - Balanced diversity and quality
 *    - Configurable creativity
 *
 * INTERACTION:
 * - Click strategy buttons to switch methods
 * - Watch acceptance rates change
 * - See probability distributions
 */

let currentStrategy = 'greedy';
let tokens = [];
let animProgress = 0;
let isAnimating = false;
let stats = {
  greedy: { accepted: 0, total: 0 },
  sampling: { accepted: 0, total: 0 },
  beam: { accepted: 0, total: 0 },
  nucleus: { accepted: 0, total: 0 }
};

const COLORS = {
  bg: '#0d1117',
  greedy: '#58a6ff',
  sampling: '#f778ba',
  beam: '#ffa657',
  nucleus: '#7ee787',
  text: '#c9d1d9',
  grid: '#21262d',
  accept: '#2ea043',
  reject: '#da3633',
  prob: '#8b949e'
};

const VOCAB = ['the', 'quick', 'brown', 'fox', 'jumps', 'over', 'lazy', 'dog', 'cat', 'runs'];

class TokenCandidate {
  constructor(word, prob, x, y, isAccepted) {
    this.word = word;
    this.prob = prob;
    this.x = x;
    this.y = y;
    this.targetX = x;
    this.targetY = y;
    this.isAccepted = isAccepted;
    this.alpha = 0;
    this.scale = 0.5;
  }

  update() {
    this.x = lerp(this.x, this.targetX, 0.15);
    this.y = lerp(this.y, this.targetY, 0.15);
    this.alpha = lerp(this.alpha, 255, 0.1);
    this.scale = lerp(this.scale, 1, 0.15);
  }

  display() {
    push();
    translate(this.x, this.y);
    scale(this.scale);

    // Glow
    if (this.isAccepted !== null) {
      drawingContext.shadowBlur = 20;
      drawingContext.shadowColor = this.isAccepted ? COLORS.accept : COLORS.reject;
    }

    // Box
    let color = this.isAccepted === true ? COLORS.accept :
                this.isAccepted === false ? COLORS.reject :
                COLORS[currentStrategy];
    fill(color + hex(int(this.alpha)));
    noStroke();
    rect(-45, -25, 90, 50, 8);

    // Word
    fill(COLORS.bg);
    textAlign(CENTER, CENTER);
    textSize(14);
    textStyle(BOLD);
    text(this.word, 0, -5);

    // Probability
    textSize(10);
    textStyle(NORMAL);
    fill(COLORS.bg + 'CC');
    text(`${(this.prob * 100).toFixed(1)}%`, 0, 12);

    drawingContext.shadowBlur = 0;
    pop();
  }
}

function setup() {
  createCanvas(1400, 900);
  textFont('monospace');

  setupUI();
  startAnimation();
}

function setupUI() {
  let y = height - 100;

  // Strategy buttons
  let strategies = [
    { name: 'greedy', label: 'Greedy', color: COLORS.greedy },
    { name: 'sampling', label: 'Sampling', color: COLORS.sampling },
    { name: 'beam', label: 'Beam Search', color: COLORS.beam },
    { name: 'nucleus', label: 'Nucleus (Top-p)', color: COLORS.nucleus }
  ];

  for (let i = 0; i < strategies.length; i++) {
    let btn = createButton(strategies[i].label);
    btn.position(20 + i * 180, y);
    btn.mousePressed(() => {
      currentStrategy = strategies[i].name;
      startAnimation();
    });
    styleButton(btn, strategies[i].color);
  }

  // Reset button
  let resetBtn = createButton('Reset Stats');
  resetBtn.position(20 + strategies.length * 180, y);
  resetBtn.mousePressed(resetStats);
  styleButton(resetBtn, COLORS.text);
}

function styleButton(btn, color) {
  btn.style('background-color', color);
  btn.style('color', COLORS.bg);
  btn.style('border', 'none');
  btn.style('padding', '10px 15px');
  btn.style('border-radius', '5px');
  btn.style('font-weight', 'bold');
  btn.style('cursor', 'pointer');
  btn.style('font-family', 'monospace');
}

function draw() {
  background(COLORS.bg);

  drawTitle();
  drawStrategyInfo();
  drawProbabilityDistribution();
  drawTokenGeneration();
  drawStats();

  // Update tokens
  for (let t of tokens) {
    t.update();
    t.display();
  }

  // Animation
  if (isAnimating) {
    animProgress += 0.005;
    updateAnimation();
  }
}

function drawTitle() {
  fill(COLORS.text);
  textSize(28);
  textAlign(CENTER, TOP);
  textStyle(BOLD);
  text('Speculation Strategies Comparison', width / 2, 20);

  textSize(14);
  textStyle(NORMAL);
  fill(COLORS.text + 'BB');
  text('How different candidate generation methods affect acceptance rates', width / 2, 60);

  // Current strategy highlight
  fill(COLORS[currentStrategy]);
  textSize(18);
  textStyle(BOLD);
  text(`Current: ${currentStrategy.toUpperCase()}`, width / 2, 90);
}

function drawStrategyInfo() {
  let x = 50;
  let y = 140;
  let w = 450;
  let h = 200;

  // Box
  fill(COLORS.grid);
  noStroke();
  rect(x, y, w, h, 10);

  // Title
  fill(COLORS[currentStrategy]);
  textAlign(LEFT, TOP);
  textSize(20);
  textStyle(BOLD);
  text(currentStrategy.toUpperCase(), x + 20, y + 20);

  // Description
  fill(COLORS.text);
  textSize(13);
  textStyle(NORMAL);
  let desc = getStrategyDescription();
  text(desc, x + 20, y + 55, w - 40);
}

function getStrategyDescription() {
  const descriptions = {
    greedy: 'Always selects the token with highest\nprobability. Fast and deterministic,\nbut less diverse. May not match\ntarget model\'s sampling behavior.',
    sampling: 'Samples tokens from the full probability\ndistribution. More diverse candidates\nthat better match target model\'s\nsampling distribution.',
    beam: 'Maintains multiple candidate sequences.\nExplores different paths simultaneously.\nHigher computational cost but better\nacceptance rates.',
    nucleus: 'Samples from top-p probability mass\n(e.g., top 90%). Balances diversity\nand quality by excluding low-probability\ntokens.'
  };
  return descriptions[currentStrategy];
}

function drawProbabilityDistribution() {
  let x = 550;
  let y = 140;
  let w = 800;
  let h = 200;

  // Box
  fill(COLORS.grid);
  noStroke();
  rect(x, y, w, h, 10);

  // Title
  fill(COLORS.text);
  textAlign(LEFT, TOP);
  textSize(16);
  textStyle(BOLD);
  text('Probability Distribution', x + 20, y + 15);

  // Generate mock probability distribution
  let probs = generateProbabilities();

  // Draw bars
  let barW = (w - 60) / probs.length;
  let maxH = h - 80;

  for (let i = 0; i < probs.length; i++) {
    let barH = probs[i].prob * maxH;
    let barX = x + 30 + i * barW;
    let barY = y + h - 30 - barH;

    // Highlight based on strategy
    let highlighted = isTokenHighlighted(i, probs);

    fill(highlighted ? COLORS[currentStrategy] : COLORS.prob + '60');
    noStroke();
    rect(barX, barY, barW - 4, barH, 3);

    // Label
    fill(COLORS.text);
    textAlign(CENTER, TOP);
    textSize(10);
    text(probs[i].word, barX + barW / 2 - 2, y + h - 25);

    // Probability value
    textSize(9);
    fill(COLORS.text + 'AA');
    text(`${(probs[i].prob * 100).toFixed(0)}%`, barX + barW / 2 - 2, barY - 15);
  }

  // Strategy-specific indicators
  drawStrategyIndicators(x, y, w, h, probs);
}

function generateProbabilities() {
  let probs = [];
  let total = 0;

  for (let i = 0; i < 8; i++) {
    let p = Math.pow(0.7, i) + random(0.05);
    probs.push({ word: VOCAB[i], prob: p });
    total += p;
  }

  // Normalize
  for (let p of probs) {
    p.prob /= total;
  }

  return probs.sort((a, b) => b.prob - a.prob);
}

function isTokenHighlighted(index, probs) {
  switch (currentStrategy) {
    case 'greedy':
      return index === 0; // Only highest probability
    case 'sampling':
      return true; // All tokens can be sampled
    case 'beam':
      return index < 3; // Top 3 for beam search
    case 'nucleus':
      // Top-p sampling (cumulative 0.9)
      let cumulative = 0;
      for (let i = 0; i <= index; i++) {
        cumulative += probs[i].prob;
      }
      return cumulative <= 0.95;
    default:
      return false;
  }
}

function drawStrategyIndicators(x, y, w, h, probs) {
  textSize(11);
  textAlign(LEFT, TOP);
  fill(COLORS[currentStrategy]);
  textStyle(ITALIC);

  switch (currentStrategy) {
    case 'greedy':
      text('→ Selects highest only', x + 30, y + 45);
      break;
    case 'sampling':
      text('→ Samples from all', x + 30, y + 45);
      break;
    case 'beam':
      text('→ Maintains top 3 beams', x + 30, y + 45);
      break;
    case 'nucleus':
      text('→ Samples from top 95% probability mass', x + 30, y + 45);
      break;
  }
}

function drawTokenGeneration() {
  let y = 380;

  fill(COLORS.text);
  textAlign(CENTER, TOP);
  textSize(18);
  textStyle(BOLD);
  text('Token Generation & Verification', width / 2, y);

  // Draw generated tokens in animation
  textSize(12);
  textStyle(NORMAL);
  fill(COLORS.text + 'AA');
  text('Draft generates → Target verifies → Accept/Reject', width / 2, y + 30);
}

function drawStats() {
  let y = 650;
  let centerX = width / 2;

  fill(COLORS.text);
  textSize(20);
  textAlign(CENTER, TOP);
  textStyle(BOLD);
  text('Acceptance Rate Comparison', centerX, y);

  // Stats for all strategies
  let strategies = ['greedy', 'sampling', 'beam', 'nucleus'];
  let boxW = 280;
  let boxH = 100;
  let spacing = 20;
  let startX = centerX - (strategies.length * boxW + (strategies.length - 1) * spacing) / 2;

  y += 45;

  for (let i = 0; i < strategies.length; i++) {
    let x = startX + i * (boxW + spacing);
    let stat = stats[strategies[i]];
    let rate = stat.total > 0 ? (stat.accepted / stat.total * 100).toFixed(1) : 0;

    // Box
    let isActive = strategies[i] === currentStrategy;
    fill(isActive ? COLORS[strategies[i]] + '30' : COLORS.grid);
    stroke(COLORS[strategies[i]]);
    strokeWeight(isActive ? 3 : 1);
    rect(x, y, boxW, boxH, 8);

    // Label
    fill(COLORS[strategies[i]]);
    noStroke();
    textAlign(CENTER, CENTER);
    textSize(14);
    textStyle(BOLD);
    text(strategies[i].toUpperCase(), x + boxW / 2, y + 20);

    // Rate
    textSize(28);
    text(`${rate}%`, x + boxW / 2, y + 50);

    // Count
    textSize(11);
    textStyle(NORMAL);
    fill(COLORS.text + '99');
    text(`${stat.accepted} / ${stat.total}`, x + boxW / 2, y + 80);
  }
}

function updateAnimation() {
  // Generate tokens periodically
  if (animProgress > 1) {
    animProgress = 0;
    generateTokenBatch();
  }
}

function generateTokenBatch() {
  tokens = [];

  let K = currentStrategy === 'beam' ? 3 : 4;
  let baseY = 480;
  let baseX = width / 2 - (K - 1) * 60;

  // Generate candidates based on strategy
  for (let i = 0; i < K; i++) {
    let word, prob, accepted;

    switch (currentStrategy) {
      case 'greedy':
        // High prob for first, low for rest
        prob = i === 0 ? 0.8 : 0.05;
        accepted = i === 0 ? true : (random() < 0.3);
        break;
      case 'sampling':
        // Varied probabilities
        prob = random(0.1, 0.4);
        accepted = random() < 0.65;
        break;
      case 'beam':
        // Multiple high-prob paths
        prob = 0.3 + random(0.2);
        accepted = random() < 0.75;
        break;
      case 'nucleus':
        // Top-p sampling
        prob = i < 3 ? random(0.2, 0.5) : random(0.05, 0.15);
        accepted = random() < 0.7;
        break;
    }

    word = random(VOCAB);
    let x = baseX + i * 120;

    // First token always accepted
    if (i === 0) accepted = true;

    // Stop at first rejection (greedy rejection)
    if (i > 0 && !accepted) {
      for (let j = i + 1; j < K; j++) {
        // Don't generate more
      }
    }

    tokens.push(new TokenCandidate(word, prob, x, baseY, null));

    // Delayed acceptance decision
    setTimeout(() => {
      tokens[i].isAccepted = accepted;
      stats[currentStrategy].total++;
      if (accepted) {
        stats[currentStrategy].accepted++;
      }
    }, 1000 + i * 200);

    if (!accepted) break;
  }
}

function startAnimation() {
  animProgress = 0;
  tokens = [];
  isAnimating = true;
  generateTokenBatch();
}

function resetStats() {
  for (let key in stats) {
    stats[key] = { accepted: 0, total: 0 };
  }
}

function mousePressed() {
  if (mouseX > 0 && mouseX < width && mouseY > 100 && mouseY < 600) {
    generateTokenBatch();
  }
}
