"""
Conformer Space Embedding Visualization

Uses dimensionality reduction (t-SNE or UMAP) to project conformers into 2D/3D space
for visualization. Helps identify mode collapse, diversity, and clustering patterns.

Features:
- Interactive scatter plot with hover information
- Color coding: reference (blue) vs generated (orange)
- Size: energy (if available)
- Identifies clustering and coverage patterns

Usage:
    python conformer_embedding.py --ground-truth gt.pkl --predicted pred.pkl --smiles "CCO"
"""

import numpy as np
import pickle
import argparse
from pathlib import Path
from typing import Dict, List, Tuple, Optional
import json

try:
    from sklearn.manifold import TSNE
    from umap import UMAP
    SKLEARN_AVAILABLE = True
except ImportError:
    SKLEARN_AVAILABLE = False
    print("Warning: sklearn and/or umap not available. Install with:")
    print("  pip install scikit-learn umap-learn")

try:
    import plotly.graph_objects as go
    import plotly.express as px
    PLOTLY_AVAILABLE = True
except ImportError:
    PLOTLY_AVAILABLE = False
    print("Warning: plotly not available. Install with:")
    print("  pip install plotly")


class ConformerEmbedding:
    """Generate 2D/3D embeddings of conformer space."""

    def __init__(self, method='tsne', n_components=2, random_state=42):
        """
        Initialize embedding generator.

        Args:
            method: 'tsne' or 'umap'
            n_components: 2 or 3 for 2D/3D visualization
            random_state: Random seed for reproducibility
        """
        self.method = method
        self.n_components = n_components
        self.random_state = random_state
        self.embedder = None

    def prepare_features(self,
                        conformers_dict: Dict[str, List[np.ndarray]],
                        labels: List[str]) -> Tuple[np.ndarray, List[str]]:
        """
        Convert conformers to feature vectors.

        Args:
            conformers_dict: Dict of {label: [conformer_arrays]}
            labels: List of labels for each conformer set

        Returns:
            Feature matrix (n_conformers, n_features) and label list
        """
        features = []
        conformer_labels = []

        for label, conformer_list in zip(labels, conformers_dict.values()):
            for conf in conformer_list:
                # Flatten conformer to 1D feature vector
                features.append(conf.flatten())
                conformer_labels.append(label)

        return np.array(features), conformer_labels

    def fit_transform(self, features: np.ndarray) -> np.ndarray:
        """
        Fit embedding and transform features.

        Args:
            features: Feature matrix (n_samples, n_features)

        Returns:
            Embedded coordinates (n_samples, n_components)
        """
        if not SKLEARN_AVAILABLE:
            raise ImportError("sklearn and/or umap required for embedding")

        if self.method == 'tsne':
            self.embedder = TSNE(
                n_components=self.n_components,
                random_state=self.random_state,
                perplexity=min(30, len(features) - 1),
                n_iter=1000
            )
        elif self.method == 'umap':
            self.embedder = UMAP(
                n_components=self.n_components,
                random_state=self.random_state,
                n_neighbors=min(15, len(features) - 1),
                min_dist=0.1
            )
        else:
            raise ValueError(f"Unknown method: {self.method}")

        print(f"Computing {self.method.upper()} embedding...")
        embedding = self.embedder.fit_transform(features)
        print(f"Embedding complete: {embedding.shape}")

        return embedding

    def create_plotly_figure(self,
                           embedding: np.ndarray,
                           labels: List[str],
                           smiles: str,
                           hover_data: Optional[Dict] = None) -> go.Figure:
        """
        Create interactive Plotly figure.

        Args:
            embedding: Embedded coordinates (n_samples, 2 or 3)
            labels: Label for each point ('reference' or 'generated')
            smiles: SMILES string for title
            hover_data: Optional dict with additional hover information

        Returns:
            Plotly figure
        """
        if not PLOTLY_AVAILABLE:
            raise ImportError("plotly required for visualization")

        # Create color mapping
        color_map = {
            'reference': '#3498db',  # Blue
            'generated': '#e67e22'   # Orange
        }
        colors = [color_map.get(label, '#95a5a6') for label in labels]

        if self.n_components == 2:
            # 2D scatter plot
            fig = go.Figure()

            for label_type in ['reference', 'generated']:
                mask = np.array(labels) == label_type
                if not mask.any():
                    continue

                hover_text = [f"{label_type.capitalize()} {i}<br>SMILES: {smiles}"
                             for i in range(mask.sum())]

                fig.add_trace(go.Scatter(
                    x=embedding[mask, 0],
                    y=embedding[mask, 1],
                    mode='markers',
                    name=label_type.capitalize(),
                    marker=dict(
                        size=8,
                        color=color_map[label_type],
                        opacity=0.7,
                        line=dict(width=1, color='white')
                    ),
                    hovertext=hover_text,
                    hoverinfo='text'
                ))

            fig.update_layout(
                title=f'Conformer Space Embedding ({self.method.upper()})<br>SMILES: {smiles}',
                xaxis_title=f'{self.method.upper()} Dimension 1',
                yaxis_title=f'{self.method.upper()} Dimension 2',
                hovermode='closest',
                plot_bgcolor='#0a0a0a',
                paper_bgcolor='#0a0a0a',
                font=dict(color='white', family='Courier New'),
                legend=dict(
                    x=0.02,
                    y=0.98,
                    bgcolor='rgba(0,0,0,0.5)',
                    bordercolor='#00ff88',
                    borderwidth=1
                ),
                width=1200,
                height=800
            )

        else:  # 3D
            fig = go.Figure()

            for label_type in ['reference', 'generated']:
                mask = np.array(labels) == label_type
                if not mask.any():
                    continue

                hover_text = [f"{label_type.capitalize()} {i}<br>SMILES: {smiles}"
                             for i in range(mask.sum())]

                fig.add_trace(go.Scatter3d(
                    x=embedding[mask, 0],
                    y=embedding[mask, 1],
                    z=embedding[mask, 2],
                    mode='markers',
                    name=label_type.capitalize(),
                    marker=dict(
                        size=5,
                        color=color_map[label_type],
                        opacity=0.7,
                        line=dict(width=0.5, color='white')
                    ),
                    hovertext=hover_text,
                    hoverinfo='text'
                ))

            fig.update_layout(
                title=f'Conformer Space Embedding ({self.method.upper()})<br>SMILES: {smiles}',
                scene=dict(
                    xaxis_title=f'{self.method.upper()} Dim 1',
                    yaxis_title=f'{self.method.upper()} Dim 2',
                    zaxis_title=f'{self.method.upper()} Dim 3',
                    bgcolor='#0a0a0a'
                ),
                plot_bgcolor='#0a0a0a',
                paper_bgcolor='#0a0a0a',
                font=dict(color='white', family='Courier New'),
                legend=dict(
                    x=0.02,
                    y=0.98,
                    bgcolor='rgba(0,0,0,0.5)',
                    bordercolor='#00ff88',
                    borderwidth=1
                ),
                width=1200,
                height=800
            )

        return fig

    def export_to_json(self,
                      embedding: np.ndarray,
                      labels: List[str],
                      output_path: str) -> str:
        """
        Export embedding to JSON for web visualization.

        Args:
            embedding: Embedded coordinates
            labels: Labels for each point
            output_path: Path to save JSON

        Returns:
            Path to saved file
        """
        data = {
            'embedding': embedding.tolist(),
            'labels': labels,
            'method': self.method,
            'n_components': self.n_components
        }

        with open(output_path, 'w') as f:
            json.dump(data, f, indent=2)

        print(f"Exported embedding to {output_path}")
        return output_path


def analyze_clustering(embedding: np.ndarray,
                      labels: List[str]) -> Dict:
    """
    Analyze clustering patterns in the embedding.

    Args:
        embedding: Embedded coordinates
        labels: Labels for each point

    Returns:
        Dictionary with clustering metrics
    """
    ref_mask = np.array(labels) == 'reference'
    gen_mask = np.array(labels) == 'generated'

    ref_embedding = embedding[ref_mask]
    gen_embedding = embedding[gen_mask]

    # Calculate centroid distances
    if len(ref_embedding) > 0 and len(gen_embedding) > 0:
        ref_centroid = ref_embedding.mean(axis=0)
        gen_centroid = gen_embedding.mean(axis=0)
        centroid_distance = np.linalg.norm(ref_centroid - gen_centroid)

        # Calculate spread (average distance from centroid)
        ref_spread = np.mean([np.linalg.norm(p - ref_centroid) for p in ref_embedding])
        gen_spread = np.mean([np.linalg.norm(p - gen_centroid) for p in gen_embedding])

        return {
            'n_reference': len(ref_embedding),
            'n_generated': len(gen_embedding),
            'centroid_distance': float(centroid_distance),
            'reference_spread': float(ref_spread),
            'generated_spread': float(gen_spread),
            'spread_ratio': float(gen_spread / ref_spread) if ref_spread > 0 else None
        }

    return {}


def main():
    """Command-line interface."""
    parser = argparse.ArgumentParser(description='Generate conformer space embeddings')
    parser.add_argument('--ground-truth', type=str, required=True,
                       help='Path to ground truth pickle file')
    parser.add_argument('--predicted', type=str, required=True,
                       help='Path to predicted conformers pickle file')
    parser.add_argument('--smiles', type=str, required=True,
                       help='SMILES string to visualize')
    parser.add_argument('--method', type=str, default='tsne',
                       choices=['tsne', 'umap'],
                       help='Embedding method')
    parser.add_argument('--dimensions', type=int, default=2,
                       choices=[2, 3],
                       help='Number of dimensions')
    parser.add_argument('--output', type=str, default='conformer_embedding.html',
                       help='Output HTML file path')
    parser.add_argument('--max-conformers', type=int, default=500,
                       help='Maximum conformers to include per type')

    args = parser.parse_args()

    # Load data
    print(f"Loading data...")
    with open(args.ground_truth, 'rb') as f:
        ground_truth = pickle.load(f)

    with open(args.predicted, 'rb') as f:
        predicted = pickle.load(f)

    if args.smiles not in ground_truth or args.smiles not in predicted:
        print(f"Error: SMILES '{args.smiles}' not found in both datasets")
        return

    # Prepare data
    ref_conformers = ground_truth[args.smiles][:args.max_conformers]
    gen_conformers = predicted[args.smiles][:args.max_conformers]

    print(f"Reference conformers: {len(ref_conformers)}")
    print(f"Generated conformers: {len(gen_conformers)}")

    # Create embedding
    embedder = ConformerEmbedding(
        method=args.method,
        n_components=args.dimensions
    )

    # Prepare features
    all_conformers = ref_conformers + gen_conformers
    labels = ['reference'] * len(ref_conformers) + ['generated'] * len(gen_conformers)

    features = np.array([conf.flatten() for conf in all_conformers])

    # Compute embedding
    embedding = embedder.fit_transform(features)

    # Analyze clustering
    clustering_metrics = analyze_clustering(embedding, labels)
    print("\nClustering Analysis:")
    for key, value in clustering_metrics.items():
        print(f"  {key}: {value}")

    # Create visualization
    fig = embedder.create_plotly_figure(embedding, labels, args.smiles)

    # Save
    fig.write_html(args.output)
    print(f"\nVisualization saved to {args.output}")

    # Also export to JSON
    json_output = args.output.replace('.html', '.json')
    embedder.export_to_json(embedding, labels, json_output)


if __name__ == '__main__':
    if not SKLEARN_AVAILABLE or not PLOTLY_AVAILABLE:
        print("\nRequired packages not installed. Install with:")
        print("  pip install scikit-learn umap-learn plotly")
    else:
        main()
