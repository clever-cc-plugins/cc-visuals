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

import assets
import pypdfium2
from source import read_source, text_of
from template import build_html
from weasyprint.urls import URLFetcher

DPI = 110  # Of the page images.
PICTURE_DPI = 200  # Pictures with more pixels are reduced to this.
VARIANT = "pdf/ua-1"


class Fetcher(URLFetcher):
    """Loads files of the project only. A text can come from anywhere, so nothing it names may lead further."""

    def __init__(self, root):
        super().__init__()
        self.root = Path(root).resolve()
        self.refused = []

    def fetch(self, url, headers=None):
        path = Path.from_uri(url).resolve() if url.startswith("file:") else None
        if not path or not path.is_relative_to(self.root):
            self.refused.append(url)
            raise ValueError(f"not allowed: {url}")
        return super().fetch(path.as_uri(), headers)


def build(document, kit, images):
    source = read_source(document["source"], lambda address: assets.description(address, document["dir"]))
    html, info = build_html(source, kit, document["dir"], document.get("template"), document.get("world"))
    info = {**info, "title": text_of(source.title) if source.title is not None else None, "lang": source.lang, "pageCount": 0}
    result = {"id": document["id"], "pdf": None, "pages": [], "findings": source.findings, "info": info}
    if html is None:
        return result
    fetcher = Fetcher(kit["root"])
    rendered = weasyprint.HTML(string=html, url_fetcher=fetcher).render(pdf_variant=VARIANT)
    folder = images / document["id"]
    folder.mkdir(parents=True, exist_ok=True)
    pdf = folder / "document.pdf"
    rendered.write_pdf(pdf, pdf_variant=VARIANT, dpi=PICTURE_DPI)
    info["pageCount"] = len(rendered.pages)
    return {**result, "pdf": str(pdf), "pages": draw(pdf, folder)}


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
    return {"documents": [build(document, job["kit"], Path(job["imagesDir"])) for document in job["documents"]]}


print(json.dumps(main()))
