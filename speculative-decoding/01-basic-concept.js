/**
 * SPECULATIVE DECODING - BASIC CONCEPT VISUALIZATION
 *
 * This visualization teaches the core idea of speculative decoding:
 * - A small "draft" model generates K tokens quickly
 * - A larger "target" model verifies all K tokens in parallel
 * - Accepted tokens are kept, rejected ones trigger new generation
 *
 * INTERACTION:
 * - Click to generate new sequence
 * - Adjust speculation depth with slider
 * - Watch the acceptance/rejection process in real-time
 */

let draftModel, targetModel;
let tokens = [];
let currentStep = 0;
let animationProgress = 0;
let speculationDepth = 4;
let depthSlider;
let acceptedCount = 0;
let totalSpeculated = 0;
let isAnimating = false;

const COLORS = {
  draft: '#4ECDC4',
  target: '#FF6B6B',
  accepted: '#95E1D3',
  rejected: '#F38181',
  bg: '#1A1A2E',
  text: '#EAEAEA',
  grid: '#16213E'
};

const VOCAB = ['the', 'cat', 'sat', 'on', 'mat', 'dog', 'ran', 'fast', 'bird', 'flew',
               'high', 'fish', 'swam', 'deep', 'tree', 'grew', 'tall'];

class Token {
  constructor(word, x, y, source, accepted = null) {
    this.word = word;
    this.x = x;
    this.y = y;
    this.targetX = x;
    this.targetY = y;
    this.source = source; // 'draft' or 'target'
    this.accepted = accepted; // null, true, or false
    this.alpha = 0;
    this.scale = 0;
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

    // Glow effect
    if (this.accepted === true) {
      drawingContext.shadowBlur = 20;
      drawingContext.shadowColor = COLORS.accepted;
    } else if (this.accepted === false) {
      drawingContext.shadowBlur = 20;
      drawingContext.shadowColor = COLORS.rejected;
    }

    // Token box
    let boxColor = this.source === 'draft' ? COLORS.draft : COLORS.target;
    if (this.accepted === true) boxColor = COLORS.accepted;
    if (this.accepted === false) boxColor = COLORS.rejected;

    fill(boxColor + hex(int(this.alpha)));
    noStroke();
    rect(-40, -20, 80, 40, 8);

    // Text
    fill(COLORS.bg);
    textAlign(CENTER, CENTER);
    textSize(14);
    textStyle(BOLD);
    text(this.word, 0, 0);

    // Source label
    textSize(10);
    textStyle(NORMAL);
    fill(COLORS.text + '80');
    text(this.source, 0, 30);

    drawingContext.shadowBlur = 0;
    pop();
  }
}

function setup() {
  createCanvas(1200, 800);

  // UI Controls
  let controlY = height - 100;

  createDiv('Speculation Depth: ').position(20, controlY).style('color', COLORS.text);
  depthSlider = createSlider(1, 8, 4, 1);
  depthSlider.position(150, controlY);
  depthSlider.style('width', '200px');

  let btn = createButton('Generate New Sequence');
  btn.position(400, controlY);
  btn.mousePressed(startNewGeneration);
  btn.style('background-color', COLORS.draft);
  btn.style('color', COLORS.bg);
  btn.style('border', 'none');
  btn.style('padding', '10px 20px');
  btn.style('border-radius', '5px');
  btn.style('font-weight', 'bold');
  btn.style('cursor', 'pointer');

  textFont('monospace');
  startNewGeneration();
}

function draw() {
  background(COLORS.bg);
  speculationDepth = depthSlider.value();

  // Title and info
  drawUI();

  // Draw models
  drawModelBoxes();

  // Update and draw tokens
  for (let token of tokens) {
    token.update();
    token.display();
  }

  // Animate the process
  if (isAnimating) {
    animateSpeculativeDecoding();
  }

  // Draw connection lines
  drawConnections();
}

function drawUI() {
  // Title
  fill(COLORS.text);
  textSize(32);
  textAlign(LEFT, TOP);
  textStyle(BOLD);
  text('Speculative Decoding', 20, 20);

  // Description
  textSize(14);
  textStyle(NORMAL);
  fill(COLORS.text + 'CC');
  text('Draft model generates ' + speculationDepth + ' tokens quickly → Target model verifies in parallel', 20, 60);

  // Stats
  textAlign(RIGHT, TOP);
  textSize(16);
  fill(COLORS.accepted);
  let acceptRate = totalSpeculated > 0 ? (acceptedCount / totalSpeculated * 100).toFixed(1) : 0;
  text(`Acceptance Rate: ${acceptRate}%`, width - 20, 20);
  text(`Accepted: ${acceptedCount} / ${totalSpeculated}`, width - 20, 45);

  // Speculation depth indicator
  fill(COLORS.text);
  textAlign(LEFT, TOP);
  text(`K = ${speculationDepth}`, 370, height - 95);
}

function drawModelBoxes() {
  // Draft Model
  fill(COLORS.draft + '30');
  stroke(COLORS.draft);
  strokeWeight(2);
  rect(100, 200, 200, 150, 10);
  fill(COLORS.draft);
  noStroke();
  textAlign(CENTER, CENTER);
  textSize(18);
  textStyle(BOLD);
  text('Draft Model', 200, 220);
  textSize(12);
  textStyle(NORMAL);
  fill(COLORS.text + 'AA');
  text('(Small & Fast)', 200, 245);
  text('Generates K tokens', 200, 265);
  text('sequentially', 200, 280);

  // Target Model
  fill(COLORS.target + '30');
  stroke(COLORS.target);
  strokeWeight(2);
  rect(100, 450, 200, 150, 10);
  fill(COLORS.target);
  noStroke();
  textSize(18);
  textStyle(BOLD);
  text('Target Model', 200, 470);
  textSize(12);
  textStyle(NORMAL);
  fill(COLORS.text + 'AA');
  text('(Large & Accurate)', 200, 495);
  text('Verifies K tokens', 200, 515);
  text('in parallel', 200, 530);
}

function drawConnections() {
  stroke(COLORS.grid + '80');
  strokeWeight(2);
  noFill();

  for (let i = 0; i < tokens.length; i++) {
    let token = tokens[i];
    if (token.accepted !== null && i > 0) {
      let prev = tokens[i - 1];
      if (prev.accepted === true) {
        stroke(token.accepted ? COLORS.accepted + '60' : COLORS.rejected + '60');
        line(prev.x + 40, prev.y, token.x - 40, token.y);
      }
    }
  }
}

function startNewGeneration() {
  tokens = [];
  currentStep = 0;
  animationProgress = 0;
  isAnimating = true;
  speculationDepth = depthSlider.value();
}

function animateSpeculativeDecoding() {
  animationProgress += 0.01;

  // Step 1: Draft model generates K tokens (0-0.3)
  if (animationProgress < 0.3) {
    let step = floor(map(animationProgress, 0, 0.3, 0, speculationDepth));
    if (tokens.length < step + 1) {
      let word = random(VOCAB);
      let x = 400 + tokens.length * 100;
      let y = 275;
      tokens.push(new Token(word, 200, 275, 'draft'));
      tokens[tokens.length - 1].targetX = x;
    }
  }

  // Step 2: Target model receives all tokens (0.3-0.5)
  else if (animationProgress < 0.5) {
    for (let i = 0; i < tokens.length; i++) {
      tokens[i].targetY = 525;
      tokens[i].source = 'target';
    }
  }

  // Step 3: Parallel verification (0.5-0.7)
  else if (animationProgress < 0.7) {
    if (tokens.length > 0 && tokens[0].accepted === null) {
      for (let i = 0; i < tokens.length; i++) {
        // Randomly accept/reject with ~70% acceptance rate
        let accepted = random() < 0.7 || i === 0;
        tokens[i].accepted = accepted;

        if (accepted) {
          acceptedCount++;
        } else {
          // Stop accepting after first rejection
          for (let j = i + 1; j < tokens.length; j++) {
            tokens[j].accepted = false;
          }
          break;
        }
      }
      totalSpeculated += tokens.length;
    }
  }

  // Step 4: Move accepted tokens to output (0.7-1.0)
  else if (animationProgress < 1.0) {
    let outputY = 650;
    let acceptedIndex = 0;
    for (let i = 0; i < tokens.length; i++) {
      if (tokens[i].accepted) {
        tokens[i].targetY = outputY;
        tokens[i].targetX = 200 + acceptedIndex * 100;
        acceptedIndex++;
      } else {
        tokens[i].alpha = lerp(tokens[i].alpha, 0, 0.05);
        tokens[i].scale = lerp(tokens[i].scale, 0, 0.05);
      }
    }
  }

  // Reset for next iteration
  else {
    // Remove rejected tokens
    tokens = tokens.filter(t => t.accepted === true);

    // Continue if we have room
    if (tokens.length < 8) {
      currentStep++;
      animationProgress = 0;

      // Reset accepted tokens for next round
      for (let token of tokens) {
        token.accepted = null;
        token.source = 'draft';
        token.targetY = 275;
      }
    } else {
      isAnimating = false;
    }
  }
}

function mousePressed() {
  if (mouseX > 0 && mouseX < width && mouseY > 0 && mouseY < height - 120) {
    startNewGeneration();
  }
}
