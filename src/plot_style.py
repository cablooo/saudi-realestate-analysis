"""Shared chart styling: a quiet, consistent look for every figure in the notebook."""

from __future__ import annotations

from pathlib import Path

import matplotlib as mpl
import matplotlib.pyplot as plt

CHARTS_DIR = Path(__file__).resolve().parents[1] / "charts"

TEXT = "#191919"
TEXT_MUTED = "#666666"
GRID = "#e6e6e6"
OTHER = "#c4c4c4"  # de-emphasised series

# Categorical slots (validated colour-blind-safe order). Only the first three are used
# together in one chart; extra series fold into grey "other".
BLUE, ORANGE, AQUA = "#257de0", "#f47230", "#00b894"
HIGHLIGHT_CITIES = {"Riyadh": BLUE, "Jeddah": ORANGE, "Dammam": AQUA}

# Sequential single-hue ramp (light -> dark) for magnitude.
SEQUENTIAL = ["#cce3fd", "#9dc8f7", "#6aabf1", "#338ced", "#2370cd", "#1757ac", "#0e3d7e"]


def apply() -> None:
    """Apply the house style to matplotlib."""
    mpl.rcParams.update({
        "figure.dpi": 110,
        "savefig.dpi": 160,
        "savefig.bbox": "tight",
        "figure.facecolor": "white",
        "axes.facecolor": "white",
        "font.family": "sans-serif",
        "font.sans-serif": ["Segoe UI", "Helvetica Neue", "Arial", "DejaVu Sans"],
        "font.size": 10.5,
        "axes.titlesize": 13,
        "axes.titleweight": "semibold",
        "axes.titlelocation": "left",
        "axes.titlepad": 14,
        "axes.labelcolor": TEXT_MUTED,
        "axes.labelsize": 10,
        "axes.edgecolor": GRID,
        "axes.grid": True,
        "axes.axisbelow": True,
        "grid.color": GRID,
        "grid.linewidth": 0.8,
        "axes.spines.top": False,
        "axes.spines.right": False,
        "axes.spines.left": False,
        "xtick.color": TEXT_MUTED,
        "ytick.color": TEXT_MUTED,
        "xtick.major.size": 0,
        "ytick.major.size": 0,
        "text.color": TEXT,
        "legend.frameon": False,
        "lines.linewidth": 2,
    })


def titled(ax: plt.Axes, title: str, subtitle: str | None = None) -> None:
    """Left-aligned headline title with an optional muted explanatory line beneath it."""
    ax.set_title(title, pad=26 if subtitle else 14)
    if subtitle:
        ax.text(0, 1.018, subtitle, transform=ax.transAxes, fontsize=9.5, color=TEXT_MUTED, va="bottom")


def save(fig: plt.Figure, name: str) -> Path:
    CHARTS_DIR.mkdir(exist_ok=True)
    path = CHARTS_DIR / f"{name}.png"
    fig.savefig(path)
    return path


def sar(x: float, _pos: object = None) -> str:
    """Compact SAR tick labels: 1.2M, 850K, 4,500."""
    if abs(x) >= 1e6:
        return f"{x / 1e6:.1f}M"
    if abs(x) >= 1e4:
        return f"{x / 1e3:.0f}K"
    return f"{x:,.0f}"
