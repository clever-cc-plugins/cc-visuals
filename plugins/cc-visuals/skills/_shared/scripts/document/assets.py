"""Finds the files a document shows, and decides which addresses may stay links."""

import json
import re
import unicodedata
from pathlib import Path
from urllib.parse import unquote
from xml.etree import ElementTree

SVG = "{http://www.w3.org/2000/svg}"


# Addresses that mean the same on every computer. Any other would name a file or a program of this one.
SHAREABLE = re.compile(r"(?:https?|mailto|tel):|#", re.IGNORECASE)


def locate(address, folder, root):
    """The file behind a relative address, if it exists inside the project."""
    if re.match(r"[a-z][a-z0-9+.-]*:|//", address, re.IGNORECASE):
        return None
    path = (Path(folder) / unquote(address)).resolve()
    return path if path.is_file() and path.is_relative_to(Path(root).resolve()) else None


def graphic_of(address, folder):
    """The SVG that an exported picture was made from, or the SVG itself. None for everything else."""
    path = folder / unquote(address)
    if path.suffix.lower() == ".svg":
        return path if path.is_file() else None
    source = path.parent.parent / f"{path.stem}.svg"
    try:
        records = json.loads((source.parent / "manifest.json").read_text("utf-8"))["graphics"]
        exports = records[path.stem]["exports"]
    except (OSError, ValueError, KeyError, TypeError):
        return None
    return source if f"{path.parent.name}/{path.name}" in exports and source.is_file() else None


def description(address, folder):
    """The alternative text that a graphic of the project carries itself, or None."""
    source = graphic_of(address, Path(folder))
    try:
        element = ElementTree.parse(source).find(f"{SVG}desc") if source else None
    except (OSError, ElementTree.ParseError):
        return None
    return "".join(element.itertext()).strip() or None if element is not None else None


def needs_picture(file):
    """WeasyPrint draws the text of an SVG letter by letter. Scripts whose letters join or carry marks fall apart."""
    try:
        text = "".join("".join(element.itertext()) for element in ElementTree.parse(file).iter(f"{SVG}text"))
    except ElementTree.ParseError:
        return False
    return any(unicodedata.bidirectional(c) in ("R", "AL") or unicodedata.category(c).startswith("M") for c in text)


def resolve(address, folder, root):
    """The file to show for an address in the text, and the code of what is wrong with it.

    A graphic of the project is shown as the SVG it was drawn as, also when the text names its exported picture.
    """
    file = locate(address, folder, root)
    if not file:
        return None, "file-refused"
    source = graphic_of(address, Path(folder))
    if not source:
        return file, None
    if not needs_picture(source):
        return source.resolve(), None
    if file.suffix.lower() != ".svg":
        return file, None
    picture = file.parent / "export" / f"{file.stem}.png"
    return (picture, None) if picture.is_file() and graphic_of(f"export/{picture.name}", file.parent) else (None, "graphic-needs-picture")
