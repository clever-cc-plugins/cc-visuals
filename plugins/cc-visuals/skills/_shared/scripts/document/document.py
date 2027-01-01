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
With `--web-font <file>` it turns a font into woff2 instead.

The Node part starts it and decides which files are kept. Exit code 3: something is missing on this system.
"""

import json
import logging
import sys
import traceback


def stop(missing, detail):
    print(json.dumps({"missing": missing, "detail": str(detail)}))
    sys.exit(3)


def web_font(file):
    import base64
    import io

    from fontTools.ttLib import TTFont

    try:
        font = TTFont(file, recalcTimestamp=False)  # With a new date, every run would give another file.
        font.flavor = "woff2"
        data = io.BytesIO()
        font.save(data)
    except Exception as error:  # A damaged font can fail anywhere.
        return {"damaged": f"{type(error).__name__}: {error}"}
    return {"woff2": base64.b64encode(data.getvalue()).decode()}


if "--web-font" in sys.argv:  # Before WeasyPrint is loaded, because this works without Pango.
    print(json.dumps(web_font(sys.argv[-1])))
    sys.exit()


try:
    import weasyprint
except OSError as error:  # WeasyPrint loads Pango at once and names the library it could not find.
    stop("pango", error)

from pathlib import Path

import assets
import pypdfium2
import pypdfium2.raw as raw
from checks import check
from findings import block
from layout import Tree, read_pages, summary
from source import read_source, text_of
from template import build_html
from weasyprint.urls import URLFetcher

DPI = 110  # Of the page images.
LONGEST_SIDE = 6000  # Of a page image in pixels. A huge page would need more memory than there is.
MOST_PAGES = 500  # Of an existing PDF that is shown. More would take minutes.
PICTURE_DPI = 200  # Pictures with more pixels are reduced to this.
VARIANT = "pdf/ua-1"

messages = []  # What WeasyPrint says about the document it works on.


class Listener(logging.Handler):
    def emit(self, record):
        messages.append(record.getMessage())


logging.getLogger("weasyprint").handlers = [Listener(logging.WARNING)]


class Fetcher(URLFetcher):
    """Loads files of the project only. A text can come from anywhere, so nothing it names may lead further."""

    def __init__(self, root):
        super().__init__()
        self.root = Path(root).resolve()
        self.refused = []

    def fetch(self, url, headers=None):
        file = assets.file_of(url)
        path = file.resolve() if file else None
        if not path or not path.is_relative_to(self.root):
            self.refused.append(url)
            raise ValueError(f"not allowed: {url}")
        return super().fetch(path.as_uri(), headers)


def join_links(page):
    """WeasyPrint makes a link of every element inside a link too, such as a bold word. PDF/UA forbids links below other
    tags, so the link around them takes over their area."""
    links = []
    for kind, target, area, box in page.links:
        if links and (box.element_tag or "").partition("::")[0] != "a":
            *link, around, outer = links[-1]
            left, top, right, bottom = zip(around, area)
            links[-1] = (*link, (min(left), min(top), max(right), max(bottom)), outer)
        else:
            links.append((kind, target, area, box))
    page.links[:] = links


def build(document, kit, images):
    source = read_source(document["source"], lambda address: assets.description(address, document["dir"], kit["root"]))
    html, info = build_html(source, kit, document["dir"], document.get("template"), document.get("world"))
    info = {**info, "title": text_of(source.title) if source.title is not None else None, "lang": source.lang, "pageCount": 0}
    result = {"id": document["id"], "pdf": None, "pages": [], "findings": source.findings, "info": info}
    if html is None:
        return result
    fetcher = Fetcher(kit["root"])
    messages.clear()
    page = weasyprint.HTML(string=html, url_fetcher=fetcher)
    rendered = page.render(pdf_variant=VARIANT, dpi=PICTURE_DPI)
    for sheet in rendered.pages:
        join_links(sheet)
    folder = images / document["id"]
    folder.mkdir(parents=True, exist_ok=True)
    pdf = folder / "document.pdf"
    rendered.write_pdf(pdf, pdf_variant=VARIANT)
    info["pageCount"] = len(rendered.pages)
    tree = Tree(page.etree_element)
    pages = read_pages(rendered, tree)
    source.findings += check(pages, tree, pdf, source, kit, kit["documents"]["templates"][info["template"]], messages)
    source.findings += [block("file-refused", url, "This address lies outside the project, so nothing was loaded.") for url in dict.fromkeys(fetcher.refused)]
    return {**result, "pdf": str(pdf), "pages": draw(pdf, folder), **(summary(pages, tree) if document.get("measure") else {})}


def build_or_explain(document, kit, images):
    """A fault of the tool in one document must not take the others with it."""
    try:
        return build(document, kit, images)
    except Exception as error:
        place = traceback.extract_tb(error.__traceback__)[-1]
        detail = f"This is a fault of the tool, not of the text. {type(error).__name__}: {error} ({Path(place.filename).name}, line {place.lineno})"
        info = {"template": None, "world": None, "title": None, "lang": None, "pageCount": 0}
        return {"id": document["id"], "pdf": None, "pages": [], "findings": [block("build-failed", "", detail)], "info": info}


def draw_page(page, folder, number):
    file = folder / f"page-{number:02}.png"
    bitmap = page.render(scale=min(DPI / 72, LONGEST_SIDE / max(page.get_size())))
    bitmap.to_pil().save(file)
    bitmap.close()
    return str(file)


def draw(pdf, folder):
    with pypdfium2.PdfDocument(pdf) as document:
        return [draw_page(page, folder, number) for number, page in enumerate(document, start=1)]


def page_text(page):
    """PDFium joins two lines at a hyphen and puts U+0002 there."""
    return page.get_textpage().get_text_bounded().replace("\r\n", "\n").replace("\x02", "-\n").strip()


def show(job):
    """The picture and the text of each page, or None for what cannot be read."""
    try:
        document = pypdfium2.PdfDocument(job["show"])
    except pypdfium2.PdfiumError as error:
        is_locked = error.err_code == raw.FPDF_ERR_PASSWORD
        return {"problem": "it is protected with a password. Save a copy without one" if is_locked else str(error)}
    pages, texts = [], []
    with document:
        if len(document) > MOST_PAGES:
            return {"problem": f"it has {len(document)} pages, and at most {MOST_PAGES} are read at once. Split it into several files"}
        for index in range(len(document)):
            picture = text = None
            try:
                page = document[index]
                picture = draw_page(page, Path(job["imagesDir"]), index + 1)
                text = page_text(page) if job.get("text") else None
                page.close()
            except pypdfium2.PdfiumError:
                pass  # A page whose text fails keeps its picture.
            pages.append(picture)
            texts.append(text)
    return {"pages": pages, **({"texts": texts} if job.get("text") else {})}


def inspect(file):
    """Whether this tool made a PDF, and how many comments readers have left in it."""
    try:
        with pypdfium2.PdfDocument(file) as document:
            ours = document.get_metadata_value("Creator").startswith("cc-visuals")
            return {"ours": ours, "comments": sum(comments(page) for page in document)}
    except pypdfium2.PdfiumError:  # Damaged, locked or no PDF at all.
        return {"ours": False, "comments": 0}


def comments(page):
    count = 0
    for i in range(raw.FPDFPage_GetAnnotCount(page)):
        annotation = raw.FPDFPage_GetAnnot(page, i)
        count += raw.FPDFAnnot_GetSubtype(annotation) not in (raw.FPDF_ANNOT_LINK, raw.FPDF_ANNOT_WIDGET, raw.FPDF_ANNOT_POPUP)
        raw.FPDFPage_CloseAnnot(annotation)
    return count


def main():
    if "--check" in sys.argv:
        return {"weasyprint": weasyprint.__version__}
    job = json.load(sys.stdin)
    if "show" in job:
        return show(job)
    return {
        "weasyprint": weasyprint.__version__,
        "documents": [build_or_explain(document, job["kit"], Path(job["imagesDir"])) for document in job["documents"]],
        "existing": {file: inspect(file) for file in job.get("existing", [])},
    }


print(json.dumps(main()))
