/**
 * RMSD Heatmap Visualization
 *
 * Interactive heatmap showing RMSD values between generated and reference conformers.
 * Click on cells to highlight specific comparisons, hover for RMSD values.
 *
 * This visualization helps identify:
 * - Clustering of generated conformers around specific references
 * - Outliers with high RMSD everywhere
 * - Coverage patterns (which reference conformers are well-matched)
 *
 * Data format expected:
 * {
 *   smiles: "CCO",
 *   rmsd_matrix: [[...], [...], ...],  // [n_generated, n_reference]
 *   metrics: { coverage: 0.85, precision: 0.92, ... }
 * }
 */

let rmsdData = null;
let rmsdMatrix = [];
let selectedCell = null;
let hoveredCell = null;
let cellWidth, cellHeight;
let marginLeft = 80;
let marginTop = 100;
let marginRight = 200;
let marginBottom = 50;

// Color scale for RMSD values
const maxRMSD = 5.0; // Cap for color scale
const minRMSD = 0.0;

function preload() {
  // Load conformer data exported from Python
  // In real use: loadJSON('conformer_data.json', dataLoaded);
}

function setup() {
  createCanvas(1200, 800);

  // Example data structure - replace with actual loaded data
  generateExampleData();

  if (rmsdData && rmsdData.rmsd_matrix) {
    rmsdMatrix = rmsdData.rmsd_matrix;
    calculateCellDimensions();
  }

  textAlign(CENTER, CENTER);
  noLoop(); // Static visualization, will redraw on interaction
}

function draw() {
  background(20);

  if (rmsdMatrix.length === 0) {
    drawPlaceholder();
    return;
  }

  drawTitle();
  drawHeatmap();
  drawAxes();
  drawColorScale();
  drawMetrics();
  drawInstructions();

  if (hoveredCell) {
    drawTooltip(hoveredCell);
  }
}

function drawPlaceholder() {
  fill(200);
  textSize(24);
  textAlign(CENTER, CENTER);
  text("Load conformer data to visualize RMSD matrix", width/2, height/2);
  textSize(14);
  text("Use data_loader.py to export JSON data", width/2, height/2 + 40);
}

function drawTitle() {
  fill(255);
  textSize(24);
  textAlign(LEFT, TOP);
  text("RMSD Heatmap: Generated vs Reference Conformers", 20, 20);

  if (rmsdData && rmsdData.smiles) {
    textSize(16);
    fill(150, 200, 255);
    text(`SMILES: ${rmsdData.smiles}`, 20, 50);
  }
}

function drawHeatmap() {
  const nGenerated = rmsdMatrix.length;
  const nReference = rmsdMatrix[0].length;

  for (let i = 0; i < nGenerated; i++) {
    for (let j = 0; j < nReference; j++) {
      const rmsd = rmsdMatrix[i][j];
      const x = marginLeft + j * cellWidth;
      const y = marginTop + i * cellHeight;

      // Color based on RMSD value
      const c = getRMSDColor(rmsd);

      // Highlight selected or hovered cell
      if (selectedCell && selectedCell.i === i && selectedCell.j === j) {
        stroke(255, 255, 0);
        strokeWeight(3);
      } else if (hoveredCell && hoveredCell.i === i && hoveredCell.j === j) {
        stroke(255);
        strokeWeight(2);
      } else {
        stroke(30);
        strokeWeight(1);
      }

      fill(c);
      rect(x, y, cellWidth, cellHeight);
    }
  }

  // Draw row/column highlights for selected cell
  if (selectedCell) {
    drawSelectionHighlights();
  }
}

function drawSelectionHighlights() {
  const i = selectedCell.i;
  const j = selectedCell.j;

  noFill();
  stroke(255, 255, 0, 100);
  strokeWeight(2);

  // Highlight entire row
  const rowY = marginTop + i * cellHeight;
  rect(marginLeft, rowY, cellWidth * rmsdMatrix[0].length, cellHeight);

  // Highlight entire column
  const colX = marginLeft + j * cellWidth;
  rect(colX, marginTop, cellWidth, cellHeight * rmsdMatrix.length);
}

function getRMSDColor(rmsd) {
  // Color scale: Blue (low RMSD) -> Red (high RMSD)
  const normalizedRMSD = constrain(rmsd, minRMSD, maxRMSD);
  const t = normalizedRMSD / maxRMSD;

  if (t < 0.25) {
    // Blue to Cyan
    const s = t / 0.25;
    return color(0, 100 * s, 255);
  } else if (t < 0.5) {
    // Cyan to Green
    const s = (t - 0.25) / 0.25;
    return color(0, 100 + 155 * s, 255 - 155 * s);
  } else if (t < 0.75) {
    // Green to Yellow
    const s = (t - 0.5) / 0.25;
    return color(255 * s, 255, 100 - 100 * s);
  } else {
    // Yellow to Red
    const s = (t - 0.75) / 0.25;
    return color(255, 255 - 155 * s, 0);
  }
}

function drawAxes() {
  fill(200);
  textSize(12);
  textAlign(CENTER, CENTER);

  // X-axis label
  push();
  translate(marginLeft + (cellWidth * rmsdMatrix[0].length) / 2,
            marginTop - 30);
  text("Reference Conformers", 0, 0);
  pop();

  // Y-axis label
  push();
  translate(30, marginTop + (cellHeight * rmsdMatrix.length) / 2);
  rotate(-PI / 2);
  text("Generated Conformers", 0, 0);
  pop();

  // Axis numbers
  textSize(10);
  const nReference = rmsdMatrix[0].length;
  const nGenerated = rmsdMatrix.length;

  // X-axis numbers (every 5th or 10th)
  const xStep = nReference > 50 ? 10 : 5;
  for (let j = 0; j < nReference; j += xStep) {
    const x = marginLeft + j * cellWidth + cellWidth / 2;
    fill(150);
    text(j, x, marginTop - 10);
  }

  // Y-axis numbers (every 50th or 100th for large matrices)
  const yStep = nGenerated > 500 ? 100 : 50;
  for (let i = 0; i < nGenerated; i += yStep) {
    const y = marginTop + i * cellHeight + cellHeight / 2;
    fill(150);
    textAlign(RIGHT, CENTER);
    text(i, marginLeft - 10, y);
    textAlign(CENTER, CENTER);
  }
}

function drawColorScale() {
  const scaleX = width - marginRight + 20;
  const scaleY = marginTop;
  const scaleWidth = 30;
  const scaleHeight = 300;

  // Draw gradient
  for (let i = 0; i < scaleHeight; i++) {
    const rmsd = map(i, 0, scaleHeight, minRMSD, maxRMSD);
    const c = getRMSDColor(rmsd);
    stroke(c);
    line(scaleX, scaleY + i, scaleX + scaleWidth, scaleY + i);
  }

  // Border
  noFill();
  stroke(150);
  strokeWeight(1);
  rect(scaleX, scaleY, scaleWidth, scaleHeight);

  // Labels
  fill(200);
  textSize(12);
  textAlign(LEFT, CENTER);
  text(`${maxRMSD.toFixed(1)} Å`, scaleX + scaleWidth + 5, scaleY);
  text(`${minRMSD.toFixed(1)} Å`, scaleX + scaleWidth + 5, scaleY + scaleHeight);
  text("RMSD", scaleX, scaleY - 20);
}

function drawMetrics() {
  if (!rmsdData || !rmsdData.metrics) return;

  const metrics = rmsdData.metrics;
  const metricsX = width - marginRight + 20;
  const metricsY = marginTop + 350;

  fill(255);
  textSize(14);
  textAlign(LEFT, TOP);
  text("Metrics:", metricsX, metricsY);

  textSize(12);
  fill(150, 255, 150);
  const lineHeight = 20;
  let y = metricsY + 25;

  text(`Coverage: ${(metrics.coverage * 100).toFixed(1)}%`, metricsX, y);
  y += lineHeight;
  text(`Precision: ${(metrics.precision * 100).toFixed(1)}%`, metricsX, y);
  y += lineHeight;
  text(`Avg RMSD (ref): ${metrics.avg_min_rmsd_reference.toFixed(2)} Å`, metricsX, y);
  y += lineHeight;
  text(`Avg RMSD (gen): ${metrics.avg_min_rmsd_generated.toFixed(2)} Å`, metricsX, y);
  y += lineHeight;
  fill(200);
  text(`Threshold: ${metrics.threshold.toFixed(2)} Å`, metricsX, y);
}

function drawInstructions() {
  fill(150);
  textSize(11);
  textAlign(LEFT, BOTTOM);
  text("Click: Select cell | Hover: Show RMSD | Mouse wheel: Zoom (future)",
       20, height - 10);
}

function drawTooltip(cell) {
  const rmsd = rmsdMatrix[cell.i][cell.j];
  const tooltipText = `Gen ${cell.i}, Ref ${cell.j}: ${rmsd.toFixed(3)} Å`;

  // Position near cursor
  const tooltipX = mouseX + 15;
  const tooltipY = mouseY - 10;

  // Background
  fill(30, 30, 30, 230);
  stroke(255);
  strokeWeight(1);
  const padding = 8;
  textSize(13);
  const txtWidth = textWidth(tooltipText);
  rect(tooltipX, tooltipY - 20, txtWidth + padding * 2, 24, 4);

  // Text
  fill(255);
  noStroke();
  textAlign(LEFT, CENTER);
  text(tooltipText, tooltipX + padding, tooltipY - 8);
}

function calculateCellDimensions() {
  const availableWidth = width - marginLeft - marginRight;
  const availableHeight = height - marginTop - marginBottom;

  const nReference = rmsdMatrix[0].length;
  const nGenerated = rmsdMatrix.length;

  cellWidth = availableWidth / nReference;
  cellHeight = availableHeight / nGenerated;

  // Ensure minimum cell size
  cellWidth = max(cellWidth, 2);
  cellHeight = max(cellHeight, 0.5);
}

function mouseMoved() {
  if (rmsdMatrix.length === 0) return;

  const i = floor((mouseY - marginTop) / cellHeight);
  const j = floor((mouseX - marginLeft) / cellWidth);

  if (i >= 0 && i < rmsdMatrix.length &&
      j >= 0 && j < rmsdMatrix[0].length) {
    hoveredCell = { i, j };
    redraw();
  } else if (hoveredCell !== null) {
    hoveredCell = null;
    redraw();
  }
}

function mouseClicked() {
  if (rmsdMatrix.length === 0) return;

  const i = floor((mouseY - marginTop) / cellHeight);
  const j = floor((mouseX - marginLeft) / cellWidth);

  if (i >= 0 && i < rmsdMatrix.length &&
      j >= 0 && j < rmsdMatrix[0].length) {
    selectedCell = { i, j };
    console.log(`Selected: Generated ${i}, Reference ${j}, RMSD: ${rmsdMatrix[i][j].toFixed(3)} Å`);
    redraw();
  }
}

function generateExampleData() {
  // Generate example RMSD matrix for demonstration
  const nGenerated = 100;
  const nReference = 10;

  rmsdMatrix = [];
  for (let i = 0; i < nGenerated; i++) {
    const row = [];
    for (let j = 0; j < nReference; j++) {
      // Simulate some structure in the data
      const baseRMSD = Math.random() * 3.0;
      const cluster = Math.floor(i / (nGenerated / nReference));
      const bonus = (cluster === j) ? -1.0 : 0;
      row.push(Math.max(0.1, baseRMSD + bonus));
    }
    rmsdMatrix.push(row);
  }

  rmsdData = {
    smiles: "CCO (example)",
    rmsd_matrix: rmsdMatrix,
    metrics: {
      coverage: 0.85,
      precision: 0.92,
      avg_min_rmsd_reference: 0.95,
      avg_min_rmsd_generated: 1.12,
      threshold: 1.25
    }
  };
}

function dataLoaded(data) {
  rmsdData = data;
  if (data && data.rmsd_matrix) {
    rmsdMatrix = data.rmsd_matrix;
    calculateCellDimensions();
    redraw();
  }
}

// Export for use in dashboard
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { setup, draw, dataLoaded };
}
