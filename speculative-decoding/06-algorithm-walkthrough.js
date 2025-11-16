/**
 * SPECULATIVE DECODING - ALGORITHM WALKTHROUGH
 *
 * Step-by-step visualization of the speculative decoding algorithm
 * with pseudocode and detailed explanations.
 *
 * STEPS:
 * 1. Initialize with prompt
 * 2. Draft model generates K tokens
 * 3. Target model verifies in parallel
 * 4. Accept tokens until first rejection
 * 5. Continue from accepted prefix
 *
 * INTERACTION:
 * - Click "Next Step" to advance
 * - Click "Auto Play" for continuous animation
 * - Reset to start over
 */

let currentStep = 0;
let autoPlay = false;
let lastStepTime = 0;
let stepDelay = 2000; // ms

// Algorithm state
let prompt = ['The', 'quick'];
let generated = [];
let draftCandidates = [];
let verificationResults = [];
let acceptedPrefix = [];

const COLORS = {
  bg: '#1a1a2e',
  prompt: '#4ecca3',
  draft: '#ffd369',
  target: '#ff6b6b',
  accepted: '#4ecca3',
  rejected: '#ff6b6b',
  code: '#2d4059',
  text: '#eeeeee',
  highlight: '#ffd369',
  comment: '#95a5a6'
};

const VOCAB = ['brown', 'fox', 'jumps', 'over', 'the', 'lazy', 'dog', 'cat'];

const STEPS = [
  {
    title: 'Step 1: Initialize',
    description: 'Start with the prompt tokens',
    code: `// Initialize
tokens = prompt  // ["The", "quick"]
K = 4  // speculation depth`,
    action: function() {
      generated = [...prompt];
      draftCandidates = [];
      verificationResults = [];
      acceptedPrefix = [];
    }
  },
  {
    title: 'Step 2: Draft Generation',
    description: 'Small draft model generates K candidate tokens sequentially',
    code: `// Draft model generates K tokens
candidates = []
for i in range(K):
    next_token = draft_model.generate(tokens)
    candidates.append(next_token)
    tokens.append(next_token)`,
    action: function() {
      draftCandidates = [];
      for (let i = 0; i < 4; i++) {
        draftCandidates.push({
          word: VOCAB[i % VOCAB.length],
          prob: random(0.3, 0.8)
        });
      }
    }
  },
  {
    title: 'Step 3: Parallel Verification',
    description: 'Target model verifies ALL K tokens in a single forward pass',
    code: `// Target model verifies in parallel
input = tokens + candidates  // Single batch!
logits = target_model(input)

// Get probabilities for each position
probs = softmax(logits)`,
    action: function() {
      verificationResults = draftCandidates.map((token, i) => ({
        ...token,
        targetProb: random(0.2, 0.9),
        accepted: null
      }));
    }
  },
  {
    title: 'Step 4: Accept/Reject Decision',
    description: 'Compare draft and target distributions, accept until first rejection',
    code: `// Accept tokens until first rejection
accepted = []
for i in range(K):
    if should_accept(draft_probs[i], target_probs[i]):
        accepted.append(candidates[i])
    else:
        break  // Stop at first rejection

// Add 1 bonus token from target
bonus = target_model.sample(logits[len(accepted)])
accepted.append(bonus)`,
    action: function() {
      acceptedPrefix = [];
      for (let i = 0; i < verificationResults.length; i++) {
        let accept = random() < 0.7; // 70% acceptance
        if (i === 0) accept = true; // Always accept first

        verificationResults[i].accepted = accept;

        if (accept) {
          acceptedPrefix.push(verificationResults[i].word);
        } else {
          break; // Stop at first rejection
        }
      }
      // Bonus token
      acceptedPrefix.push(random(VOCAB));
    }
  },
  {
    title: 'Step 5: Update State',
    description: 'Add accepted tokens to output and repeat',
    code: `// Update the generated sequence
tokens.extend(accepted)

// Continue until desired length
if len(tokens) < max_length:
    goto Step 2  // Repeat the process`,
    action: function() {
      generated = [...prompt, ...acceptedPrefix];
    }
  },
  {
    title: 'Complete!',
    description: 'Speculative decoding generates tokens faster than autoregressive',
    code: `// Key benefits:
// 1. Multiple tokens per iteration (when accepted)
// 2. Parallel verification (single forward pass)
// 3. Same output distribution as target model
// 4. Speedup = f(acceptance_rate, K, draft_speed)`,
    action: function() {
      // Final state
    }
  }
];

function setup() {
  createCanvas(1400, 900);
  textFont('monospace');

  setupControls();
  STEPS[0].action();
}

function setupControls() {
  let y = height - 80;

  // Next button
  let nextBtn = createButton('Next Step →');
  nextBtn.position(20, y);
  nextBtn.mousePressed(nextStep);
  styleButton(nextBtn, COLORS.highlight);

  // Auto play button
  let autoBtn = createButton('Auto Play');
  autoBtn.position(150, y);
  autoBtn.mousePressed(() => {
    autoPlay = !autoPlay;
    autoBtn.html(autoPlay ? 'Pause' : 'Auto Play');
  });
  styleButton(autoBtn, COLORS.draft);

  // Reset button
  let resetBtn = createButton('Reset');
  resetBtn.position(280, y);
  resetBtn.mousePressed(reset);
  styleButton(resetBtn, COLORS.target);

  // Speed slider
  createDiv('Speed:').position(420, y).style('color', COLORS.text);
  let speedSlider = createSlider(500, 5000, 2000, 100);
  speedSlider.position(500, y);
  speedSlider.style('width', '200px');
  speedSlider.input(() => {
    stepDelay = speedSlider.value();
  });
}

function styleButton(btn, color) {
  btn.style('background-color', color);
  btn.style('color', COLORS.bg);
  btn.style('border', 'none');
  btn.style('padding', '10px 20px');
  btn.style('border-radius', '5px');
  btn.style('font-weight', 'bold');
  btn.style('cursor', 'pointer');
  btn.style('font-family', 'monospace');
}

function draw() {
  background(COLORS.bg);

  drawHeader();
  drawProgress();
  drawCurrentStep();
  drawVisualization();
  drawCode();
  drawLegend();

  // Auto play
  if (autoPlay && millis() - lastStepTime > stepDelay) {
    nextStep();
    lastStepTime = millis();
  }
}

function drawHeader() {
  fill(COLORS.text);
  textSize(32);
  textAlign(CENTER, TOP);
  textStyle(BOLD);
  text('Speculative Decoding Algorithm Walkthrough', width / 2, 20);

  textSize(14);
  textStyle(NORMAL);
  fill(COLORS.text + 'BB');
  text('Step-by-step visualization with pseudocode', width / 2, 65);
}

function drawProgress() {
  let y = 100;
  let w = width - 100;
  let x = 50;

  // Progress bar background
  fill(COLORS.code);
  noStroke();
  rect(x, y, w, 30, 15);

  // Progress fill
  let progress = currentStep / (STEPS.length - 1);
  fill(COLORS.highlight);
  rect(x, y, w * progress, 30, 15);

  // Step indicators
  for (let i = 0; i < STEPS.length; i++) {
    let cx = x + (w * i / (STEPS.length - 1));
    let cy = y + 15;

    fill(i <= currentStep ? COLORS.highlight : COLORS.code);
    stroke(COLORS.text);
    strokeWeight(2);
    circle(cx, cy, 24);

    fill(COLORS.bg);
    noStroke();
    textAlign(CENTER, CENTER);
    textSize(12);
    textStyle(BOLD);
    text(i + 1, cx, cy);

    // Step label
    if (i === currentStep) {
      fill(COLORS.highlight);
      textSize(11);
      textAlign(CENTER, TOP);
      text(STEPS[i].title, cx, y + 35);
    }
  }
}

function drawCurrentStep() {
  let y = 180;
  let x = 50;
  let w = width - 100;

  // Step box
  fill(COLORS.code + 'CC');
  noStroke();
  rect(x, y, w, 80, 10);

  // Title
  fill(COLORS.highlight);
  textAlign(LEFT, TOP);
  textSize(24);
  textStyle(BOLD);
  text(STEPS[currentStep].title, x + 20, y + 15);

  // Description
  fill(COLORS.text);
  textSize(16);
  textStyle(NORMAL);
  text(STEPS[currentStep].description, x + 20, y + 50);
}

function drawVisualization() {
  let y = 290;
  let centerX = width / 2;

  fill(COLORS.text);
  textSize(18);
  textAlign(CENTER, TOP);
  textStyle(BOLD);
  text('Visual State', centerX, y);

  y += 40;

  // Draw tokens based on current step
  drawTokenSequence(y);

  if (currentStep >= 1) {
    drawDraftCandidates(y + 80);
  }

  if (currentStep >= 2) {
    drawVerification(y + 160);
  }

  if (currentStep >= 3) {
    drawAcceptReject(y + 240);
  }
}

function drawTokenSequence(y) {
  let x = width / 2 - generated.length * 40;

  fill(COLORS.text);
  textAlign(LEFT, TOP);
  textSize(14);
  textStyle(NORMAL);
  text('Generated Sequence:', 50, y - 25);

  for (let i = 0; i < generated.length; i++) {
    drawToken(x + i * 80, y, generated[i], COLORS.accepted, i < prompt.length ? 'prompt' : 'generated');
  }
}

function drawDraftCandidates(y) {
  if (draftCandidates.length === 0) return;

  let x = width / 2 - draftCandidates.length * 40;

  fill(COLORS.text);
  textAlign(LEFT, TOP);
  textSize(14);
  text('Draft Candidates:', 50, y - 25);

  for (let i = 0; i < draftCandidates.length; i++) {
    drawToken(x + i * 80, y, draftCandidates[i].word, COLORS.draft, 'draft');

    // Probability
    fill(COLORS.text + 'AA');
    textAlign(CENTER, TOP);
    textSize(11);
    text(`p=${draftCandidates[i].prob.toFixed(2)}`, x + i * 80, y + 55);
  }
}

function drawVerification(y) {
  if (verificationResults.length === 0) return;

  let x = width / 2 - verificationResults.length * 40;

  fill(COLORS.text);
  textAlign(LEFT, TOP);
  textSize(14);
  text('Target Verification:', 50, y - 25);

  for (let i = 0; i < verificationResults.length; i++) {
    let token = verificationResults[i];
    drawToken(x + i * 80, y, token.word, COLORS.target, 'verify');

    // Target probability
    fill(COLORS.text + 'AA');
    textAlign(CENTER, TOP);
    textSize(11);
    text(`p=${token.targetProb.toFixed(2)}`, x + i * 80, y + 55);
  }
}

function drawAcceptReject(y) {
  if (verificationResults.length === 0) return;

  let x = width / 2 - verificationResults.length * 40;

  fill(COLORS.text);
  textAlign(LEFT, TOP);
  textSize(14);
  text('Accept/Reject:', 50, y - 25);

  for (let i = 0; i < verificationResults.length; i++) {
    let token = verificationResults[i];
    if (token.accepted === null) continue;

    let color = token.accepted ? COLORS.accepted : COLORS.rejected;
    drawToken(x + i * 80, y, token.word, color, token.accepted ? '✓' : '✗');

    // Draw arrow from verification
    stroke(color + '80');
    strokeWeight(2);
    drawingContext.setLineDash([5, 5]);
    line(x + i * 80, y - 80, x + i * 80, y - 10);
    drawingContext.setLineDash([]);
  }
}

function drawToken(x, y, word, color, label) {
  push();
  translate(x, y);

  // Glow
  drawingContext.shadowBlur = 15;
  drawingContext.shadowColor = color;

  // Box
  fill(color);
  noStroke();
  rect(-35, -20, 70, 40, 8);

  drawingContext.shadowBlur = 0;

  // Word
  fill(COLORS.bg);
  textAlign(CENTER, CENTER);
  textSize(14);
  textStyle(BOLD);
  text(word, 0, 0);

  // Label
  fill(COLORS.text + 'AA');
  textSize(9);
  textStyle(NORMAL);
  text(label, 0, 30);

  pop();
}

function drawCode() {
  let y = 650;
  let x = 50;
  let w = width - 100;
  let h = 150;

  // Code box
  fill(COLORS.code);
  noStroke();
  rect(x, y, w, h, 10);

  // Title
  fill(COLORS.highlight);
  textAlign(LEFT, TOP);
  textSize(16);
  textStyle(BOLD);
  text('Pseudocode:', x + 15, y + 10);

  // Code
  fill(COLORS.text);
  textSize(13);
  textStyle(NORMAL);
  let lines = STEPS[currentStep].code.split('\n');
  for (let i = 0; i < lines.length; i++) {
    let line = lines[i];

    // Syntax highlighting
    if (line.includes('//')) {
      let parts = line.split('//');
      fill(COLORS.text);
      text(parts[0], x + 15, y + 40 + i * 20);
      fill(COLORS.comment);
      text('//' + parts[1], x + 15 + textWidth(parts[0]), y + 40 + i * 20);
    } else {
      fill(COLORS.text);
      text(line, x + 15, y + 40 + i * 20);
    }
  }
}

function drawLegend() {
  let y = height - 140;
  let x = width - 300;

  fill(COLORS.text + 'CC');
  textAlign(LEFT, TOP);
  textSize(12);
  textStyle(BOLD);
  text('Legend:', x, y);

  let items = [
    { color: COLORS.prompt, label: 'Prompt' },
    { color: COLORS.draft, label: 'Draft Model' },
    { color: COLORS.target, label: 'Target Model' },
    { color: COLORS.accepted, label: 'Accepted' },
    { color: COLORS.rejected, label: 'Rejected' }
  ];

  for (let i = 0; i < items.length; i++) {
    let iy = y + 25 + i * 20;

    fill(items[i].color);
    noStroke();
    rect(x, iy, 15, 15, 3);

    fill(COLORS.text);
    textStyle(NORMAL);
    text(items[i].label, x + 25, iy);
  }
}

function nextStep() {
  currentStep = (currentStep + 1) % STEPS.length;
  STEPS[currentStep].action();
  lastStepTime = millis();
}

function reset() {
  currentStep = 0;
  autoPlay = false;
  STEPS[0].action();
  lastStepTime = millis();
}

function mousePressed() {
  if (mouseY < height - 100) {
    nextStep();
  }
}
