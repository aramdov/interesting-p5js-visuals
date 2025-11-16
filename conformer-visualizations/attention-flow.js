/**
 * Attention Flow Visualization for SMILES-to-Conformer Models
 *
 * Inspired by layered rendering techniques, this visualization shows how
 * the model attends to different tokens as it builds the 3D structure.
 *
 * Concept:
 * - Top: SMILES string with tokens highlighted
 * - Middle: Attention heatmap layers (one per decoding step)
 * - Bottom: 3D structure being built incrementally
 *
 * Interaction:
 * - Mouse X: Which token to focus on
 * - Mouse Y: Attention layer opacity
 * - Click: Freeze on specific token
 *
 * Data format expected:
 * {
 *   smiles: "CCO",
 *   tokens: ["C", "C", "O"],
 *   attention_weights: [[[...], [...]], ...],  // [decoding_step][from_token][to_token]
 *   atom_positions_per_step: [[[x,y,z], ...], ...]  // Incremental building
 * }
 */

let attentionData = null;
let currentToken = 0;
let frozenToken = null;
let layerAlpha = 150;

// Layout
const topMargin = 100;
const smilesY = 60;
const heatmapY = 200;
const heatmapHeight = 300;
const structure3DY = 600;

// Colors
const primaryColor = [0, 255, 136];  // Bright green
const secondaryColor = [52, 152, 219]; // Blue
const highlightColor = [255, 200, 0];  // Yellow

function setup() {
  createCanvas(1400, 900);

  // Load or generate example data
  generateExampleAttentionData();

  textAlign(CENTER, CENTER);
  noLoop();
}

function draw() {
  background(10);

  if (!attentionData) {
    drawPlaceholder();
    return;
  }

  // Update current token based on mouse X
  if (frozenToken === null && mouseX > 0 && mouseX < width) {
    currentToken = floor(map(mouseX, 0, width, 0, attentionData.tokens.length));
    currentToken = constrain(currentToken, 0, attentionData.tokens.length - 1);
  } else if (frozenToken !== null) {
    currentToken = frozenToken;
  }

  // Update layer alpha based on mouse Y
  layerAlpha = map(mouseY, 0, height, 50, 255);
  layerAlpha = constrain(layerAlpha, 50, 255);

  drawTitle();
  drawSMILESTokens();
  drawAttentionLayers();
  drawIncremental3DStructure();
  drawInstructions();
  drawTokenInfo();
}

function drawPlaceholder() {
  fill(200);
  textSize(24);
  text("Attention Flow Visualization", width/2, height/2 - 40);
  textSize(14);
  text("Requires attention weights from model inference", width/2, height/2);
  text("Export attention data using your LLM's attention hooks", width/2, height/2 + 30);
}

function drawTitle() {
  fill(primaryColor);
  textSize(28);
  textAlign(LEFT, TOP);
  text("Attention Flow: SMILES → 3D Conformer", 30, 20);

  textSize(14);
  fill(150);
  text(`SMILES: ${attentionData.smiles}`, 30, 55);
}

function drawSMILESTokens() {
  const tokenSpacing = (width - 200) / attentionData.tokens.length;
  const startX = 100;

  textSize(24);
  textAlign(CENTER, CENTER);

  attentionData.tokens.forEach((token, i) => {
    const x = startX + i * tokenSpacing;
    const y = smilesY;

    // Highlight current token
    if (i === currentToken) {
      fill(highlightColor[0], highlightColor[1], highlightColor[2], 200);
      noStroke();
      circle(x, y, 50);

      fill(10);
      text(token, x, y);
    } else {
      // Dim other tokens
      fill(100);
      text(token, x, y);
    }

    // Show token index
    fill(80);
    textSize(10);
    text(i, x, y + 30);
    textSize(24);
  });
}

function drawAttentionLayers() {
  const nSteps = attentionData.attention_weights.length;
  const nTokens = attentionData.tokens.length;

  push();
  translate(100, heatmapY);

  // Draw background
  fill(20);
  noStroke();
  rect(0, 0, width - 200, heatmapHeight);

  // Draw attention heatmaps for each decoding step
  const cellWidth = (width - 200) / nTokens;
  const cellHeight = heatmapHeight / nSteps;

  // Use additive blending for layered effect
  blendMode(ADD);

  for (let step = 0; step < nSteps; step++) {
    const attentionWeights = attentionData.attention_weights[step];

    // Only draw if this step is relevant to current token
    const relevance = attentionWeights[currentToken] || new Array(nTokens).fill(0);

    for (let fromToken = 0; fromToken < nTokens; fromToken++) {
      for (let toToken = 0; toToken < nTokens; toToken++) {
        const attention = attentionWeights[fromToken][toToken];

        // Highlight connections involving current token
        const isRelevant = (fromToken === currentToken || toToken === currentToken);
        const alpha = isRelevant ? layerAlpha * attention : layerAlpha * attention * 0.2;

        if (alpha > 10) {
          const x = toToken * cellWidth;
          const y = step * cellHeight;

          // Color based on attention strength
          const c = getAttentionColor(attention, isRelevant);
          fill(c[0], c[1], c[2], alpha);
          noStroke();
          rect(x, y, cellWidth, cellHeight);
        }
      }
    }
  }

  blendMode(BLEND);

  // Draw grid
  stroke(40);
  strokeWeight(1);
  for (let i = 0; i <= nTokens; i++) {
    line(i * cellWidth, 0, i * cellWidth, heatmapHeight);
  }
  for (let i = 0; i <= nSteps; i++) {
    line(0, i * cellHeight, width - 200, i * cellHeight);
  }

  // Labels
  fill(150);
  noStroke();
  textSize(12);
  textAlign(RIGHT, CENTER);
  text("Decoding Steps →", -10, heatmapHeight / 2);

  pop();

  // Draw step labels
  fill(150);
  textSize(10);
  textAlign(LEFT, CENTER);
  for (let step = 0; step < min(nSteps, 10); step += 2) {
    const y = heatmapY + step * cellHeight;
    text(`Step ${step}`, 30, y);
  }
}

function getAttentionColor(attention, isRelevant) {
  if (isRelevant) {
    // Highlighted: Yellow to Orange
    const t = constrain(attention, 0, 1);
    return [
      255,
      200 - t * 100,
      0
    ];
  } else {
    // Background: Blue to Cyan
    const t = constrain(attention, 0, 1);
    return [
      0,
      100 + t * 155,
      255
    ];
  }
}

function drawIncremental3DStructure() {
  // Show how the 3D structure is built up to current token
  if (!attentionData.atom_positions_per_step) return;

  push();
  translate(width / 2, structure3DY);

  // Title
  fill(200);
  textSize(16);
  textAlign(CENTER, TOP);
  text("3D Structure (Built Incrementally)", 0, -50);

  // Draw atoms up to current token
  const positions = attentionData.atom_positions_per_step[currentToken];
  if (!positions) {
    pop();
    return;
  }

  const scale = 40;

  // Draw bonds first
  stroke(100);
  strokeWeight(2);
  for (let i = 0; i < positions.length - 1; i++) {
    const p1 = positions[i];
    const p2 = positions[i + 1];
    line(p1[0] * scale, p1[1] * scale, p2[0] * scale, p2[1] * scale);
  }

  // Draw atoms
  noStroke();
  positions.forEach((pos, i) => {
    const alpha = i === currentToken ? 255 : 150;

    if (i === currentToken) {
      // Highlight current atom being placed
      fill(highlightColor[0], highlightColor[1], highlightColor[2], alpha);
      circle(pos[0] * scale, pos[1] * scale, 25);
    } else if (i < currentToken) {
      // Already placed atoms
      fill(primaryColor[0], primaryColor[1], primaryColor[2], alpha);
      circle(pos[0] * scale, pos[1] * scale, 20);
    } else {
      // Future atoms (faded)
      fill(100, 50);
      circle(pos[0] * scale, pos[1] * scale, 15);
    }

    // Atom label
    fill(255);
    textSize(12);
    textAlign(CENTER, CENTER);
    if (i <= currentToken) {
      text(attentionData.tokens[i], pos[0] * scale, pos[1] * scale);
    }
  });

  pop();
}

function drawTokenInfo() {
  // Show detailed info about current token
  const infoX = width - 250;
  const infoY = 150;

  push();
  translate(infoX, infoY);

  // Background panel
  fill(20, 200);
  stroke(primaryColor);
  strokeWeight(2);
  rect(0, 0, 230, 200, 5);

  // Title
  fill(primaryColor);
  noStroke();
  textSize(16);
  textAlign(LEFT, TOP);
  text("Current Token", 10, 10);

  // Info
  fill(200);
  textSize(14);
  let y = 40;
  const lineHeight = 25;

  text(`Token: ${attentionData.tokens[currentToken]}`, 10, y);
  y += lineHeight;
  text(`Index: ${currentToken}`, 10, y);
  y += lineHeight;
  text(`Position: ${currentToken + 1}/${attentionData.tokens.length}`, 10, y);
  y += lineHeight;

  // Top attention targets
  const attentions = attentionData.attention_weights[currentToken];
  if (attentions && attentions[currentToken]) {
    text("Top Attention:", 10, y);
    y += lineHeight;

    // Find top 3 attended tokens
    const attnScores = attentions[currentToken].map((score, idx) => ({idx, score}));
    attnScores.sort((a, b) => b.score - a.score);

    textSize(12);
    for (let i = 0; i < min(3, attnScores.length); i++) {
      const target = attnScores[i];
      text(`  ${attentionData.tokens[target.idx]}: ${target.score.toFixed(3)}`, 10, y);
      y += lineHeight - 5;
    }
  }

  pop();
}

function drawInstructions() {
  fill(150);
  textSize(12);
  textAlign(LEFT, BOTTOM);
  text("Move mouse horizontally: Select token | Vertically: Adjust layer opacity | Click: Freeze",
       30, height - 20);
}

function mouseMoved() {
  if (attentionData && frozenToken === null) {
    redraw();
  }
}

function mouseClicked() {
  if (frozenToken === null) {
    frozenToken = currentToken;
    console.log(`Frozen on token ${currentToken}: ${attentionData.tokens[currentToken]}`);
  } else {
    frozenToken = null;
    console.log("Unfrozen");
  }
  redraw();
}

function generateExampleAttentionData() {
  // Generate synthetic attention data for demonstration
  const tokens = ["C", "C", "O"];
  const nSteps = 5;

  // Generate random attention weights
  const attentionWeights = [];
  for (let step = 0; step < nSteps; step++) {
    const stepAttention = [];
    for (let from = 0; from < tokens.length; from++) {
      const toAttention = [];
      for (let to = 0; to < tokens.length; to++) {
        // Simulate attention pattern: higher for nearby tokens
        const distance = abs(from - to);
        const baseAttn = 1.0 / (1.0 + distance);
        const noise = random(0.5, 1.5);
        toAttention.push(baseAttn * noise);
      }
      // Normalize
      const sum = toAttention.reduce((a, b) => a + b, 0);
      stepAttention.push(toAttention.map(x => x / sum));
    }
    attentionWeights.push(stepAttention);
  }

  // Generate incremental 3D positions
  const atomPositions = [
    [[0, 0, 0]],
    [[0, 0, 0], [1.5, 0, 0]],
    [[0, 0, 0], [1.5, 0, 0], [2.3, 1.2, 0]]
  ];

  attentionData = {
    smiles: "CCO",
    tokens: tokens,
    attention_weights: attentionWeights,
    atom_positions_per_step: atomPositions
  };
}

// Export data loading function
function loadAttentionData(data) {
  attentionData = data;
  currentToken = 0;
  frozenToken = null;
  redraw();
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { setup, draw, loadAttentionData };
}
