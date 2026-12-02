"""
Render the executed notebook to HTML for the report site (site/public/notebook.html).

Chart alt text comes from each chart cell's `alt` metadata; a small bar at the top links
back to the interactive report.

Usage:
    python src/render_notebook.py
"""

from __future__ import annotations

import nbformat
from nbconvert import HTMLExporter

from cleaning import ROOT

NOTEBOOK = ROOT / "notebooks" / "analysis.ipynb"
OUT = ROOT / "site" / "public" / "notebook.html"

BANNER = """
<div style="position:sticky;top:0;z-index:10;display:flex;gap:12px;align-items:center;padding:10px 20px;
  background:#191919;color:#efefef;font:500 14px/1.4 'IBM Plex Sans',system-ui,sans-serif">
  <a href="./" style="color:#efefef;text-decoration:none">&larr; Back to the interactive report</a>
  <span style="margin-left:auto;color:#9c9c9c">Murabba &middot; analysis notebook (synthetic data)</span>
</div>
"""


def render(notebook=NOTEBOOK, out=OUT) -> str:
    nb = nbformat.read(notebook, as_version=4)
    html, _ = HTMLExporter(template_name="lab").from_notebook_node(nb, resources={"metadata": {"name": "Saudi property prices: analysis notebook"}})
    html = html.replace("</head>", '<link rel="icon" type="image/svg+xml" href="./favicon.svg">\n</head>', 1)
    head, sep, rest = html.partition("<body")
    tag_end = rest.index(">") + 1
    html = head + sep + rest[:tag_end] + BANNER + rest[tag_end:]
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(html, encoding="utf-8", newline="\n")
    return html


if __name__ == "__main__":
    render()
    print(f"Wrote {OUT.relative_to(ROOT)}")
