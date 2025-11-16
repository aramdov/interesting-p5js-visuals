# Conformer Visualization Suite

A comprehensive set of interactive visualization tools for analyzing molecular conformer generation from SMILES strings using Large Language Models (LLMs).

## 🎯 Overview

This suite provides specialized visualizations to help you:
- **Understand** how your LLM generates 3D molecular structures
- **Debug** coordinate prediction failures and systematic errors
- **Validate** coverage, precision, and diversity metrics
- **Identify** mode collapse and clustering patterns
- **Analyze** attention mechanisms (if available from your model)

## 🚀 Quick Start

### 1. Install Dependencies

```bash
pip install numpy scikit-learn umap-learn plotly
```

### 2. Prepare Your Data

Your conformer data should be in pickle format with this structure:

```python
{
    "SMILES_string": [
        np.array([[x1, y1, z1], [x2, y2, z2], ...]),  # Conformer 1
        np.array([[x1, y1, z1], [x2, y2, z2], ...]),  # Conformer 2
        # ... more conformers
    ],
    "another_SMILES": [ ... ],
    # ... more molecules
}
```

Each conformer is an `(n_atoms, 3)` numpy array of 3D coordinates in Ångströms.

### 3. Load and Process Data

```python
from data_loader import ConformerDataLoader

loader = ConformerDataLoader()
loader.load_ground_truth('reference_conformers.pkl')
loader.load_predicted('generated_conformers.pkl')

# Export for visualization
smiles = "CCO"
loader.export_to_json(smiles, 'conformer_data.json')

# Compute metrics
rmsd_matrix = loader.compute_rmsd_matrix(smiles)
metrics = loader.get_coverage_metrics(rmsd_matrix)

print(f"Coverage: {metrics['coverage']:.2%}")
print(f"Precision: {metrics['precision']:.2%}")
```

### 4. Open the Dashboard

Simply open `dashboard.html` in your web browser to access all visualizations and documentation.

## 📊 Visualizations

### 1. RMSD Heatmap Explorer (`rmsd-heatmap.js`)

**Purpose**: Visualize RMSD matrices to identify coverage patterns and outliers.

**Features**:
- Interactive heatmap with hover tooltips
- Click to select and highlight specific comparisons
- Color-coded RMSD values (blue = low, red = high)
- Displays coverage and precision metrics

**Use Cases**:
- Identify which reference conformers are well-matched
- Spot systematic failures (high RMSD everywhere)
- Find clustering (multiple generated matching same reference)
- Validate your coverage/precision trade-offs

**Usage**:
1. Export data: `loader.export_to_json(smiles, 'data.json')`
2. Copy `rmsd-heatmap.js` code to [p5.js editor](https://editor.p5js.org/)
3. Load your JSON data (modify `loadJSON` call in code)

---

### 2. 3D Conformer Viewer (`conformer-viewer-3d.html`)

**Purpose**: Interactive 3D visualization of molecular structures.

**Features**:
- Full 3D rendering with Three.js
- CPK atom coloring (C=gray, O=red, N=blue, etc.)
- Bond visualization
- Superposition mode (compare reference vs generated)
- Mouse controls: drag to rotate, scroll to zoom
- Switch between reference, generated, or superimposed views

**Use Cases**:
- Visual inspection of molecular geometries
- Compare reference vs. generated structures
- Identify geometric distortions
- Validate bond angles and lengths

**Usage**:
1. Open `conformer-viewer-3d.html` in a web browser
2. Modify the `loadExampleData()` function to load your JSON data
3. Use UI controls to navigate conformers

---

### 3. Conformer Space Embedding (`conformer_embedding.py`)

**Purpose**: Project conformers into 2D/3D space to visualize diversity and clustering.

**Features**:
- t-SNE or UMAP dimensionality reduction
- Interactive Plotly visualization
- Color-coded: reference (blue) vs generated (orange)
- Hover for detailed information
- Automatic clustering analysis

**Use Cases**:
- Detect mode collapse in generated conformers
- Compare diversity of different model checkpoints
- Identify if model explores full conformer space
- Visual validation of coverage metrics

**Usage**:

```bash
python conformer_embedding.py \
  --ground-truth reference.pkl \
  --predicted generated.pkl \
  --smiles "CCO" \
  --method umap \
  --dimensions 2 \
  --output embedding.html
```

**Arguments**:
- `--ground-truth`: Path to reference conformers pickle file
- `--predicted`: Path to generated conformers pickle file
- `--smiles`: SMILES string to analyze
- `--method`: `tsne` or `umap` (default: `tsne`)
- `--dimensions`: `2` or `3` (default: `2`)
- `--output`: Output HTML file path
- `--max-conformers`: Max conformers per type (default: 500)

---

### 4. Attention Flow Analyzer (`attention-flow.js`) [BETA]

**Purpose**: Visualize how your LLM attends to SMILES tokens during coordinate generation.

**Features**:
- Layered attention heatmaps (one per decoding step)
- Interactive token selection
- Shows incremental 3D structure building
- Additive blending for attention pattern visualization
- Mouse controls: horizontal = select token, vertical = layer opacity

**Use Cases**:
- Understand which tokens the model focuses on
- Debug coordinate prediction failures
- Validate if model learns chemical structure
- Identify attention patterns for specific atom types

**Data Requirements**:
```javascript
{
  smiles: "CCO",
  tokens: ["C", "C", "O"],
  attention_weights: [/* [step][from_token][to_token] */],
  atom_positions_per_step: [/* incremental 3D coords */]
}
```

**Note**: Requires extracting attention weights from your LLM during inference. See your model's documentation for attention hooks.

**Usage**:
1. Extract attention weights from your model
2. Format as JSON (see data format above)
3. Copy `attention-flow.js` to [p5.js editor](https://editor.p5js.org/)
4. Load your attention data via `loadAttentionData()`

---

## 🔬 Recommended Analysis Workflow

### Step 1: High-Level Overview
Start with **RMSD Heatmap** to get a birds-eye view:
- Coverage: Are all reference conformers matched?
- Precision: Do generated conformers match something?
- Outliers: Any high RMSD everywhere?

### Step 2: Diversity Check
Use **Conformer Space Embedding** to check for mode collapse:
- Do generated conformers spread throughout reference space?
- Are there tight clusters indicating mode collapse?
- How does diversity compare to reference set?

### Step 3: Structural Validation
Use **3D Conformer Viewer** for detailed inspection:
- Superpose reference and generated conformers
- Check bond lengths, angles, and geometries
- Identify specific distortions

### Step 4: Model Interpretation (Advanced)
If you have attention weights, use **Attention Flow**:
- See which tokens influence each prediction
- Validate chemical knowledge (does it attend to bonded atoms?)
- Debug specific failure cases

---

## 📈 Interpreting Results

### Good Model Performance

| Visualization | Good Indicators |
|--------------|-----------------|
| **RMSD Heatmap** | Diagonal/near-diagonal pattern (each reference matched) |
| **Embedding** | Generated conformers spread throughout reference space |
| **3D Viewer** | Structures align well with minor deviations |
| **Attention** | Attends to chemically relevant tokens (bonded atoms) |

### Common Issues

#### Mode Collapse
- **Embedding**: Tight clustering of generated conformers
- **Heatmap**: Vertical bands (many gen → one ref)
- **Fix**: Increase sampling diversity, adjust temperature

#### Low Coverage
- **Heatmap**: Some reference conformers have high RMSD everywhere
- **Embedding**: Parts of reference space with no generated points
- **Fix**: Generate more conformers, check if certain geometries are missing from training

#### Low Precision
- **Heatmap**: Horizontal bands (many gen don't match any ref)
- **Embedding**: Generated points outside reference space
- **Fix**: Improve model training, add constraints

#### Geometric Errors
- **3D Viewer**: Distorted bond angles, unrealistic geometries
- **Fix**: Add geometric constraints, improve training data quality

---

## 🛠 File Descriptions

### Python Tools
- **`data_loader.py`**: Core utilities for loading pickle files, computing RMSD matrices, and exporting to JSON
- **`conformer_embedding.py`**: t-SNE/UMAP embedding generation with Plotly visualization

### JavaScript Visualizations
- **`rmsd-heatmap.js`**: p5.js RMSD matrix heatmap (paste into p5.js editor)
- **`attention-flow.js`**: p5.js attention visualization (paste into p5.js editor)

### HTML Applications
- **`conformer-viewer-3d.html`**: Standalone Three.js 3D viewer
- **`dashboard.html`**: Unified dashboard with documentation and navigation

---

## 💡 Tips and Best Practices

### Data Preparation
1. **Align molecules**: Ensure all conformers for a molecule have atoms in the same order
2. **Units**: Use Ångströms for coordinates
3. **Centering**: Not required (tools handle alignment)
4. **File size**: For large datasets, export subsets for visualization

### RMSD Computation
- Default threshold: 1.25 Å (typical for conformer matching)
- Kabsch algorithm ensures optimal alignment
- Computation is O(n_gen × n_ref × n_atoms)

### Embedding
- **t-SNE**: Better for local structure, longer computation
- **UMAP**: Faster, preserves global structure better
- **Perplexity/neighbors**: Auto-adjusted for small datasets
- **Max conformers**: 500 recommended (balance between detail and speed)

### 3D Visualization
- **Bond detection**: Currently simplified (connects sequential atoms)
- **For real molecules**: Consider adding bond information from SMILES parsing
- **Performance**: Keep conformers < 100 atoms for smooth interaction

---

## 🧪 Example: Complete Analysis

```python
# 1. Setup
from data_loader import ConformerDataLoader

loader = ConformerDataLoader()
loader.load_ground_truth('data/reference.pkl')
loader.load_predicted('data/generated.pkl')

# 2. Get summary statistics
stats = loader.get_summary_statistics()
print(stats)

# 3. Analyze each molecule
for smiles in loader.get_all_smiles()[:10]:  # First 10 molecules
    print(f"\nAnalyzing {smiles}")

    # Compute RMSD matrix
    rmsd_matrix = loader.compute_rmsd_matrix(smiles, max_generated=2000)

    # Get metrics
    metrics = loader.get_coverage_metrics(rmsd_matrix, threshold=1.25)
    print(f"  Coverage: {metrics['coverage']:.2%}")
    print(f"  Precision: {metrics['precision']:.2%}")
    print(f"  Avg min RMSD (ref): {metrics['avg_min_rmsd_reference']:.3f} Å")

    # Export for visualization
    loader.export_to_json(smiles, f'viz_data/{smiles}.json', max_conformers=50)

# 4. Generate embeddings for molecules of interest
import subprocess

for smiles in ["CCO", "c1ccccc1"]:  # Example molecules
    subprocess.run([
        'python', 'conformer_embedding.py',
        '--ground-truth', 'data/reference.pkl',
        '--predicted', 'data/generated.pkl',
        '--smiles', smiles,
        '--method', 'umap',
        '--output', f'embeddings/{smiles}_umap.html'
    ])
```

---

## 🎨 Customization

### Colors
All visualizations use a consistent color scheme:
- **Primary (Reference)**: Blue (#3498db)
- **Secondary (Generated)**: Orange (#e67e22)
- **Highlight**: Green (#00ff88)
- **Background**: Dark (#0a0a0a)

To customize, search for color definitions in each file.

### RMSD Threshold
Default: 1.25 Å

Change in `data_loader.py`:
```python
metrics = loader.get_coverage_metrics(rmsd_matrix, threshold=2.0)  # More permissive
```

### Embedding Parameters

```python
embedder = ConformerEmbedding(
    method='umap',  # or 'tsne'
    n_components=2,  # or 3
    random_state=42
)
```

---

## 🐛 Troubleshooting

### "Module not found" errors
```bash
pip install numpy scikit-learn umap-learn plotly
```

### RMSD computation is slow
- Reduce `max_generated` parameter
- Use fewer conformers for initial exploration
- Consider parallelization for large-scale analysis

### p5.js visualizations don't load data
- Check JSON file path in code
- Use browser console to debug
- Ensure data format matches expected structure

### 3D viewer shows distorted structures
- Verify coordinate units (should be Ångströms)
- Check if atoms are in consistent order across conformers
- Try centering molecules manually

---

## 📚 References

This visualization suite is inspired by:
- **RMSD calculation**: Kabsch algorithm for optimal alignment
- **Embedding**: van der Maaten & Hinton (t-SNE), McInnes et al. (UMAP)
- **Attention visualization**: Layered rendering techniques from neuroscience
- **Molecular graphics**: CPK coloring scheme, ball-and-stick models

---

## 🤝 Contributing

Contributions are welcome! Areas for improvement:
- [ ] Better bond detection from SMILES
- [ ] Energy-based coloring for conformers
- [ ] Batch processing tools for multiple molecules
- [ ] Integration with RDKit for more chemical features
- [ ] Real-time attention extraction during model inference

---

## 📄 License

This visualization suite is provided as-is for research purposes.

---

## 🙏 Acknowledgments

Developed for researchers working on:
- SMILES-to-3D conformer generation
- De novo molecule generation
- LLM-based molecular modeling
- Conformer space exploration

---

**Happy Visualizing! 🧬✨**

For questions or issues, please refer to the main repository or contact the development team.
