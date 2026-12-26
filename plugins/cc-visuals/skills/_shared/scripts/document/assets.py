"""Finds the files a document shows, and decides which addresses may stay links."""

import json
import re
import unicodedata
from pathlib import Path
from urllib.parse import quote, unquote, urlparse
from urllib.request import url2pathname
from xml.etree import ElementTree

SVG = "{http://www.w3.org/2000/svg}"

# Addresses that mean the same on every computer. Any other would name a file or a program of this one.
SHAREABLE = re.compile(r"(?:https?|mailto|tel):|#", re.IGNORECASE)


def locate(address, folder, root):
    """The file behind a relative address, if it exists inside the project."""
    address = unquote(address)
    # Backslashes and drives are plain names here, but on Windows they can lead to another computer.
    if re.match(r"[a-z][a-z0-9+.-]*:|/", address, re.IGNORECASE) or "\\" in address:
        return None
    try:
        path = (Path(folder) / address).resolve()
        return path if path.is_file() and path.is_relative_to(Path(root).resolve()) else None
    except (OSError, ValueError, RuntimeError):  # No system could open this name, or links that lead in a circle.
        return None


def file_of(url):
    """The file behind a file address. None for all others, and for files on another computer."""
    parts = urlparse(url)
    path = unquote(parts.path)
    if parts.scheme != "file" or parts.netloc or path.startswith("//") or "\\" in path:
        return None
    return Path(url2pathname(parts.path))


def name_of(url):
    return unquote(url).rpartition("/")[2]


def record_of(svg):
    """What the tool noted about a graphic it has drawn, or None."""
    try:
        return json.loads((svg.parent / "manifest.json").read_text("utf-8"))["graphics"].get(svg.stem)
    except (OSError, ValueError, KeyError, TypeError, AttributeError):
        return None


def graphic_of(file, root):
    """The SVG that an exported picture was made from, or the SVG itself. None for everything else."""
    if file.suffix.lower() == ".svg":
        return file
    source = locate(f"../{quote(file.stem)}.svg", file.parent, root)
    exports = (record_of(source) or {}).get("exports", []) if source else []
    return source if f"{file.parent.name}/{file.name}" in exports else None


def description(address, folder, root):
    """The alternative text that a graphic of the project carries itself, or None."""
    file = locate(address, folder, root)
    source = graphic_of(file, root) if file else None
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


def version_for(source, placement, root):
    """The version of a graphic that was drawn for this placement: its own file, named <graphic>-<placement>.svg."""
    placements = lambda svg: (record_of(svg) or {}).get("placements", [])
    if not placement or placement in placements(source):
        return source
    version = locate(quote(f"{source.stem}-{placement}.svg"), source.parent, root)
    return version if version and placement in placements(version) else source


def resolve(address, folder, root, placement=None):
    """The file to show for an address in the text, and the code of what is wrong with it.

    A graphic of the project is shown as the SVG it was drawn as, also when the text names its exported picture,
    and in the version drawn for the placement if there is one. So one text serves a website and a document.
    """
    file = locate(address, folder, root)
    if not file:
        return None, "file-refused"
    source = graphic_of(file, root)
    if not source:
        return file, None
    version = version_for(source, placement, root)
    if version != source:
        file = source = version
    if not needs_picture(source):
        return source, None
    if file.suffix.lower() != ".svg":
        return file, None
    picture = locate(f"export/{quote(file.stem)}.png", file.parent, root)
    return (picture, None) if picture and graphic_of(picture, root) else (None, "graphic-needs-picture")
