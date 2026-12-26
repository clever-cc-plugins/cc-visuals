"""Finds the files a document shows: pictures, graphics of the project, icons."""

import json
from pathlib import Path
from urllib.parse import unquote
from xml.etree import ElementTree

SVG = "{http://www.w3.org/2000/svg}"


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
