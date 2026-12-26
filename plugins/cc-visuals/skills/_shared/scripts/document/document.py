# /// script
# requires-python = ">=3.11"
# dependencies = [
#   "weasyprint==70.0",
#   "markdown-it-py==4.0.0",
#   "mdit-py-plugins==0.5.0",
#   "pypdfium2==5.16.0",
#   "PyYAML==6.0.3",
# ]
# ///
"""Turns Markdown into designed PDFs. Reads a job as JSON from stdin and writes the result as JSON to stdout.

The Node part starts it and decides which files are kept. Exit code 3: something is missing on this system.
"""

import json
import sys


def stop(missing, detail):
    print(json.dumps({"missing": missing, "detail": str(detail)}))
    sys.exit(3)


try:
    import weasyprint
except OSError as error:  # WeasyPrint loads Pango at once and names the library it could not find.
    stop("pango", error)

from pathlib import Path

import pypdfium2
from markdown_it import MarkdownIt
from weasyprint.urls import URLFetcher

DPI = 110


class Fetcher(URLFetcher):
    """Loads nothing. A text can come from anywhere and must not reach files or the network."""

    def fetch(self, url, headers=None):
        raise ValueError(f"not allowed: {url}")


def build(document, images):
    from html import escape

    markdown = MarkdownIt("commonmark", {"html": False})
    tokens = markdown.parse(document["source"])
    title = next((tokens[i + 1].content for i, t in enumerate(tokens) if t.type == "heading_open"), "")
    html = f'<html lang="en"><title>{escape(title)}</title><meta name="generator" content="cc-visuals"><style>@page {{ size: A4 }}</style>{markdown.render(document["source"])}</html>'
    rendered = weasyprint.HTML(string=html, url_fetcher=Fetcher()).render(pdf_variant="pdf/ua-1")
    folder = images / document["id"]
    folder.mkdir(parents=True, exist_ok=True)
    pdf = folder / "document.pdf"
    rendered.write_pdf(pdf, pdf_variant="pdf/ua-1")
    return {"id": document["id"], "pdf": str(pdf), "pages": draw(pdf, folder), "findings": [], "info": {"pageCount": len(rendered.pages), "title": title}}


def draw(pdf, folder):
    files = []
    with pypdfium2.PdfDocument(pdf) as document:
        for number, page in enumerate(document, start=1):
            file = folder / f"page-{number:02}.png"
            page.render(scale=DPI / 72).to_pil().save(file)
            files.append(str(file))
    return files


def main():
    if "--check" in sys.argv:
        return {"weasyprint": weasyprint.__version__}
    job = json.load(sys.stdin)
    return {"documents": [build(document, Path(job["imagesDir"])) for document in job["documents"]]}


print(json.dumps(main()))
