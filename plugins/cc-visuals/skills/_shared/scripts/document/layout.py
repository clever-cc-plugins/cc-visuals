"""The only module that reads WeasyPrint's layout tree, which is no public interface.

Lengths are CSS pixels from the top left corner of the paper.
"""

from dataclasses import dataclass, field
from pathlib import Path

import assets
from weasyprint.formatting_structure import boxes

# Elements that hold a text of their own. A footnote is one as well.
# Text that the stylesheet adds. A first letter or a first line is a part of the text itself.
GENERATED = ("::before", "::after", "::marker", "::footnote-call", "::footnote-marker")
CONTAINERS = {"p", "li", "h1", "h2", "h3", "h4", "h5", "h6", "td", "th", "figcaption", "pre", "blockquote"}


@dataclass
class Text:
    """A piece of a line in one look."""

    page: int
    text: str
    x: float
    top: float  # Of the letters, without the space the font keeps above and below them.
    right: float
    bottom: float
    base: float  # The line the letters stand on.
    size: float
    weight: int
    color: tuple  # Red, green, blue and alpha from 0 to 1.
    element: object  # Of the document, or None for what the margin of a page shows.
    container: object  # The element that holds the whole text.
    column: object  # The box whose width the line has to keep, as (left, right).
    line: int  # Pieces with the same number stand in one line.
    generated: bool  # Page numbers, list marks and footnote marks.
    faded: bool  # Whether opacity lies on it.
    clips: list = field(default_factory=list)  # Boxes that cut off what leaves them.
    limits: list = field(default_factory=list)  # Boxes of a fixed height, as (element, bottom).


@dataclass
class Picture:
    page: int
    file: Path | None
    element: object
    x: float
    top: float
    right: float
    bottom: float
    fit: str


@dataclass
class Page:
    width: float
    height: float
    top: float  # Of the area for the text.
    bottom: float
    texts: list = field(default_factory=list)
    pictures: list = field(default_factory=list)


class Tree:
    """The document behind the boxes, with the way from an element to those around it."""

    def __init__(self, root):
        self.root = root
        self.parents = {child: parent for parent in root.iter() for child in parent}

    def around(self, element):
        """The element itself and everything around it, from the inside to the outside."""
        while element is not None:
            yield element
            element = self.parents.get(element)

    def container(self, element):
        for el in self.around(element):
            if el.tag in CONTAINERS or el.get("class") == "footnote" or (el.tag == "div" and el.get("data-line")):
                return el
        return element


def moved(matrix, left, top, right, bottom):
    """The area after a CSS transform, as the smallest upright one around it."""
    if not matrix:
        return left, top, right, bottom
    xs, ys = zip(*(matrix.transform_point(x, y) for x in (left, right) for y in (top, bottom)), strict=True)
    return min(xs), min(ys), max(xs), max(ys)


def read_pages(document, tree):
    pages = []
    lines = 0

    def visit(box, page, state):
        nonlocal lines
        box = getattr(box, "_box", box)  # Positioned boxes are wrapped.
        element = getattr(box, "element", None)
        if isinstance(box, boxes.PageBox):
            element = None
        if getattr(box, "transformation_matrix", None):
            own, outer = box.transformation_matrix, state["matrix"]
            # The width of a column and the end of a place mean nothing for text that was turned.
            state = {**state, "matrix": own @ outer if outer else own, "column": None, "limits": []}
        matrix = state["matrix"]
        if box.style["opacity"] < 1:
            state = {**state, "faded": True}
        if isinstance(box, boxes.TextBox):
            if box.style["visibility"] == "visible" and box.text.strip():
                size = box.style["font_size"]
                base = box.position_y + box.baseline
                color = box.style["color"].to("srgb")
                left, end = box.position_x, box.position_x + box.width
                x, top, right, bottom = moved(matrix, left, base - 0.72 * size, end, base + 0.21 * size)
                page.texts.append(
                    Text(
                        page=len(pages),
                        text=box.text,
                        x=x,
                        top=top,
                        right=right,
                        bottom=bottom,
                        base=moved(matrix, left, base - 0.72 * size, end, base)[3],
                        size=size * abs(matrix.determinant) ** 0.5 if matrix else size,
                        weight=box.style["font_weight"],
                        color=(*color.coordinates, color.alpha),
                        element=element if state["part"] == "page" else None,
                        container=tree.container(element) if state["part"] == "page" else None,
                        column=state["column"],
                        line=state["line"],
                        generated=state["part"] == "margin" or (box.element_tag or "").endswith(GENERATED) or (element is not None and element.get("class") == "footnote-again"),
                        faded=state["faded"],
                        clips=state["clips"],
                        limits=state["limits"],
                    )
                )
            return
        if isinstance(box, boxes.ReplacedBox):
            if element is not None and element.tag == "img" and element.get("src"):
                left, top = box.content_box_x(), box.content_box_y()
                page.pictures.append(Picture(len(pages), assets.file_of(element.get("src")), element, *moved(matrix, left, top, left + box.width, top + box.height), box.style["object_fit"]))
            return
        if isinstance(box, boxes.MarginBox):
            state = {**state, "part": "margin", "clips": [], "limits": []}
        if isinstance(box, boxes.LineBox):
            lines += 1
            state = {**state, "line": lines}
        elif isinstance(box, (boxes.BlockContainerBox, boxes.TableCellBox)) and not isinstance(box, boxes.PageBox):
            left, top = box.content_box_x(), box.content_box_y()
            state = {**state, "column": None if matrix else (left, left + box.width)}
            clips = box.style["overflow"] != "visible"
            if clips:
                state["clips"] = [*state["clips"], moved(matrix, box.padding_box_x(), box.padding_box_y(), box.padding_box_x() + box.padding_width(), box.padding_box_y() + box.padding_height())]
            if not clips and not matrix and box.style["height"] != "auto" and element is not None and "::" not in (box.element_tag or ""):
                state["limits"] = [*state["limits"], (element, top + box.height)]
        for child in getattr(box, "children", []):
            visit(child, page, state)

    for number, rendered in enumerate(document.pages, start=1):
        box = rendered._page_box
        page = Page(box.margin_width(), box.margin_height(), box.content_box_y(), box.content_box_y() + box.height)
        pages.append(page)
        for child in box.children:
            visit(child, page, {"part": "page", "column": None, "line": 0, "clips": [], "limits": [], "faded": False, "matrix": None})
    return pages


def summary(pages, tree):
    """Place and size of every text block and picture, to compare one build with another, and the widths of the figures."""
    entries, widths, names = [], [], {}

    def add(name, text, x, top, right, bottom):
        names[name] = names.get(name, 0) + 1
        key = f"{name}[{names[name]}] {' '.join(text.split())[:30]}".strip()
        entries.append({"key": key, "x": round(x, 1), "y": round(top, 1), "width": round(right - x, 1), "height": round(bottom - top, 1)})

    for number, page in enumerate(pages, start=1):
        blocks = {}
        for text in page.texts:
            blocks.setdefault(text.container if text.container is not None else text.text, []).append(text)
        for container, texts in blocks.items():
            name = "margin" if isinstance(container, str) else container.tag
            add(f"page {number}/{name}", " ".join(t.text for t in texts), min(t.x for t in texts), min(t.top for t in texts), max(t.right for t in texts), max(t.bottom for t in texts))
        for picture in page.pictures:
            add(f"page {number}/picture", picture.file.name if picture.file else "", picture.x, picture.top, picture.right, picture.bottom)
            if any(el.tag == "figure" for el in tree.around(picture.element)):
                widths.append(round(picture.right - picture.x, 1))
    return {"layout": entries, "figureWidths": widths}
