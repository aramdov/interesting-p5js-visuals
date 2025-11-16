"""
Data Loader for Molecular Conformer Visualization

This module handles loading and processing conformer data from pickle files
for visualization purposes. It supports both ground truth and predicted conformers.

Usage:
    loader = ConformerDataLoader()
    data = loader.load_pickle_file('conformers.pkl')
    json_data = loader.export_to_json(data, 'output.json')
"""

import pickle
import json
import numpy as np
from typing import Dict, List, Tuple, Optional
from pathlib import Path


class ConformerDataLoader:
    """Loads and processes conformer data for visualization."""

    def __init__(self):
        self.ground_truth_data = None
        self.predicted_data = None

    def load_pickle_file(self, filepath: str) -> Dict[str, List[np.ndarray]]:
        """
        Load conformer data from pickle file.

        Args:
            filepath: Path to pickle file containing {smiles: [conformers]} dict

        Returns:
            Dictionary mapping SMILES strings to lists of conformer arrays
        """
        with open(filepath, 'rb') as f:
            data = pickle.load(f)

        print(f"Loaded {len(data)} molecules from {filepath}")
        return data

    def load_ground_truth(self, filepath: str):
        """Load ground truth conformers."""
        self.ground_truth_data = self.load_pickle_file(filepath)
        return self

    def load_predicted(self, filepath: str):
        """Load predicted conformers."""
        self.predicted_data = self.load_pickle_file(filepath)
        return self

    def compute_rmsd(self, conf1: np.ndarray, conf2: np.ndarray) -> float:
        """
        Compute RMSD between two conformers after optimal alignment.

        Args:
            conf1: First conformer (n_atoms, 3)
            conf2: Second conformer (n_atoms, 3)

        Returns:
            RMSD value
        """
        # Center both conformers
        conf1_centered = conf1 - conf1.mean(axis=0)
        conf2_centered = conf2 - conf2.mean(axis=0)

        # Compute optimal rotation using Kabsch algorithm
        H = conf1_centered.T @ conf2_centered
        U, S, Vt = np.linalg.svd(H)
        R = Vt.T @ U.T

        # Ensure right-handed coordinate system
        if np.linalg.det(R) < 0:
            Vt[-1, :] *= -1
            R = Vt.T @ U.T

        # Apply rotation and compute RMSD
        conf2_aligned = conf2_centered @ R
        rmsd = np.sqrt(np.mean(np.sum((conf1_centered - conf2_aligned) ** 2, axis=1)))

        return rmsd

    def compute_rmsd_matrix(self,
                           smiles: str,
                           max_generated: int = 2000) -> Optional[np.ndarray]:
        """
        Compute RMSD matrix between generated and reference conformers.

        Args:
            smiles: SMILES string of molecule
            max_generated: Maximum number of generated conformers to include

        Returns:
            RMSD matrix of shape (n_generated, n_reference) or None if data missing
        """
        if self.predicted_data is None or self.ground_truth_data is None:
            print("Error: Both ground truth and predicted data must be loaded")
            return None

        if smiles not in self.predicted_data or smiles not in self.ground_truth_data:
            print(f"SMILES '{smiles}' not found in both datasets")
            return None

        gen_confs = self.predicted_data[smiles][:max_generated]
        ref_confs = self.ground_truth_data[smiles]

        rmsd_matrix = np.zeros((len(gen_confs), len(ref_confs)))

        for i, gen_conf in enumerate(gen_confs):
            for j, ref_conf in enumerate(ref_confs):
                rmsd_matrix[i, j] = self.compute_rmsd(gen_conf, ref_conf)

        return rmsd_matrix

    def get_coverage_metrics(self, rmsd_matrix: np.ndarray, threshold: float = 1.25) -> Dict:
        """
        Compute coverage and precision metrics.

        Args:
            rmsd_matrix: RMSD matrix (n_generated, n_reference)
            threshold: RMSD threshold for considering a match

        Returns:
            Dictionary with coverage, precision, and other metrics
        """
        # Coverage: fraction of reference conformers matched
        min_rmsd_per_ref = rmsd_matrix.min(axis=0)
        coverage = (min_rmsd_per_ref < threshold).mean()

        # Precision: fraction of generated conformers that match something
        min_rmsd_per_gen = rmsd_matrix.min(axis=1)
        precision = (min_rmsd_per_gen < threshold).mean()

        # Average minimum RMSD
        avg_min_rmsd_ref = min_rmsd_per_ref.mean()
        avg_min_rmsd_gen = min_rmsd_per_gen.mean()

        return {
            'coverage': float(coverage),
            'precision': float(precision),
            'avg_min_rmsd_reference': float(avg_min_rmsd_ref),
            'avg_min_rmsd_generated': float(avg_min_rmsd_gen),
            'threshold': threshold
        }

    def export_to_json(self,
                       smiles: str,
                       output_path: str,
                       max_conformers: int = 50) -> str:
        """
        Export conformer data to JSON for web visualization.

        Args:
            smiles: SMILES string of molecule
            output_path: Path to save JSON file
            max_conformers: Maximum conformers to export per type

        Returns:
            Path to exported JSON file
        """
        data = {
            'smiles': smiles,
            'ground_truth': [],
            'predicted': [],
            'rmsd_matrix': None,
            'metrics': None
        }

        # Export ground truth conformers
        if self.ground_truth_data and smiles in self.ground_truth_data:
            confs = self.ground_truth_data[smiles][:max_conformers]
            data['ground_truth'] = [conf.tolist() for conf in confs]

        # Export predicted conformers
        if self.predicted_data and smiles in self.predicted_data:
            confs = self.predicted_data[smiles][:max_conformers]
            data['predicted'] = [conf.tolist() for conf in confs]

        # Compute and export RMSD matrix
        if self.predicted_data and self.ground_truth_data:
            rmsd_matrix = self.compute_rmsd_matrix(smiles, max_generated=max_conformers)
            if rmsd_matrix is not None:
                data['rmsd_matrix'] = rmsd_matrix.tolist()
                data['metrics'] = self.get_coverage_metrics(rmsd_matrix)

        # Save to JSON
        with open(output_path, 'w') as f:
            json.dump(data, f, indent=2)

        print(f"Exported data for {smiles} to {output_path}")
        return output_path

    def get_all_smiles(self) -> List[str]:
        """Get list of all SMILES strings in loaded data."""
        smiles_set = set()
        if self.ground_truth_data:
            smiles_set.update(self.ground_truth_data.keys())
        if self.predicted_data:
            smiles_set.update(self.predicted_data.keys())
        return sorted(list(smiles_set))

    def get_summary_statistics(self) -> Dict:
        """Get summary statistics of loaded data."""
        stats = {}

        if self.ground_truth_data:
            stats['ground_truth'] = {
                'n_molecules': len(self.ground_truth_data),
                'avg_conformers_per_mol': np.mean([len(confs) for confs in self.ground_truth_data.values()]),
                'total_conformers': sum(len(confs) for confs in self.ground_truth_data.values())
            }

        if self.predicted_data:
            stats['predicted'] = {
                'n_molecules': len(self.predicted_data),
                'avg_conformers_per_mol': np.mean([len(confs) for confs in self.predicted_data.values()]),
                'total_conformers': sum(len(confs) for confs in self.predicted_data.values())
            }

        return stats


def main():
    """Example usage of ConformerDataLoader."""
    loader = ConformerDataLoader()

    # Example: Load data and export to JSON
    # loader.load_ground_truth('ground_truth.pkl')
    # loader.load_predicted('predicted.pkl')
    #
    # smiles_list = loader.get_all_smiles()
    # print(f"Found {len(smiles_list)} molecules")
    #
    # # Export first molecule
    # if smiles_list:
    #     loader.export_to_json(smiles_list[0], 'conformer_data.json')

    print("ConformerDataLoader ready. See docstring for usage examples.")


if __name__ == '__main__':
    main()
