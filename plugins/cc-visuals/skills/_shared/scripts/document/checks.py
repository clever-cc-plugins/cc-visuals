"""Checks the finished pages. layout.py says where everything stands, the PDF how it looks."""

import ctypes
import re
from collections import Counter
from pathlib import Path
from statistics import median
from xml.etree import ElementTree

import assets
import pypdfium2
import pypdfium2.raw as raw
from findings import block, warn
from fontTools.ttLib import TTFont
from PIL import Image
from source import text_of

SVG = "{http://www.w3.org/2000/svg}"
SLACK = 1  # Rounding, and letters that lean out of their box a little.
CONTRAST, CONTRAST_LARGE = 4.5, 3
GROUND_SHARE = 0.05  # A color on less of the ground than this is an edge or a line, no ground.
LONG_LINE, LINES_OF_A_FULL_PAGE = 85, 10
NEARLY_EMPTY = 0.25
COARSE = 120  # Pixels per inch.
LARGE_FILE = 10_000_000
STYLES = re.compile(r"(?:thin|hairline|extra|ultra|light|normal|regular|book|medium|semi|demi|bold|black|heavy|italic|oblique|condensed|expanded|\d+)*")
IGNORABLE = re.compile(r"[\s\u00ad\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufe00-\ufe0f\ufeff]")
WITHOUT_SPACES = {"ja", "zh", "th", "lo", "km", "my"}


def check(pages, tree, pdf, source, kit, template, messages):
    """All findings of a finished document. `messages` is what WeasyPrint said while it worked."""
    documents = kit["documents"]
    with pypdfium2.PdfDocument(pdf) as document:
        found = [
            *engine(messages),
            *lost(pages, tree, source),
            *places(pages, documents["edge"]),
            *overlaps(pages),
            *faded(pages),
            *sizes(pages, documents["minType"]),
            *fonts(pages, document, kit),
            *contrast(pages, document),
            *pictures(pages, tree, kit, template),
            *rhythm(pages, tree, source.lang, template),
        ]
    if template["maxPages"] and len(pages) > template["maxPages"]:
        found.append(warn("too-many-pages", str(len(pages)), f"The template is meant for {template['maxPages']} pages at most."))
    return found + weight(pdf)


def weight(pdf):
    size = Path(pdf).stat().st_size
    return [warn("file-large", "", f"The PDF has {size / 1e6:.0f} MB. Smaller pictures help.")] if size > LARGE_FILE else []


def short(text, length=60):
    text = " ".join(text.split())
    return text if len(text) <= length else f"{text[:length]}…"


def once(findings):
    """The first finding of each code for a page and a text."""
    seen = {}
    for finding in findings:
        seen.setdefault((finding["code"], finding["page"], finding["text"]), finding)
    return list(seen.values())


def line_in_source(tree, element):
    return next((int(el.get("data-line")) for el in tree.around(element) if (el.get("data-line") or "").isdigit()), None)


# What WeasyPrint itself noticed


def engine(messages):
    for message in dict.fromkeys(messages):
        picture = re.match(r"Failed to load image at '([^']*)'", message)
        if picture:
            yield block("picture-broken", assets.name_of(picture.group(1)), "This file could not be read as a picture.")
        elif message.startswith(("Ignored", "Invalid", "Unknown", "Expected", "Unsupported", "Parse error")):
            yield warn("css-ignored", short(message, 120), "A stylesheet of the template has a rule that does nothing.")


# Text


def squeezed(text):
    """Only what has to survive line breaks, hyphenation and capitals from the stylesheet."""
    return re.sub(r"[\s\u00ad\u2010\u2060-]+", "", text).casefold()


def lost(pages, tree, source):
    shown = {}
    for page in pages:
        for text in page.texts:
            # A heading in the contents does not replace the heading itself.
            in_contents = any(el.get("data-part") == "contents" for el in tree.around(text.element))
            if text.container is not None and not text.generated and not in_contents:
                shown[text.container] = shown.get(text.container, "") + text.text
    # Each wanted text uses up its place, the longest first. Otherwise a short one, such as the cell of a hidden table, would be found inside another text.
    left = [squeezed(text) for text in shown.values()]
    whole = Counter(left)
    missing = set()
    for key in sorted(filter(None, (squeezed(text) for text, _ in source.texts)), key=len, reverse=True):
        if whole[key]:
            whole[key] -= 1
            left[left.index(key)] = ""
            continue
        i = next((i for i, text in enumerate(left) if key in text), None)
        if i is None:
            missing.add(key)
            continue
        whole[left[i]] -= 1
        left[i] = left[i].replace(key, "\n", 1)
        whole[left[i]] += 1
    for text, line in source.texts:
        if squeezed(text) in missing:
            missing.remove(squeezed(text))
            yield block("text-lost", short(text), "This text is in the source but not in the PDF. Either the template hides it, or it is a fault of the tool.", line)


def places(pages, edge):
    found = []
    for number, page in enumerate(pages, start=1):
        for text in page.texts:
            x, top, right, bottom = text.x, text.top, text.right, text.bottom
            distance = min(x, top, page.width - right, page.height - bottom)
            if distance < -SLACK:
                found.append(block("text-outside", short(text.text), "This text leaves the page.", page=number))
            elif distance < edge - SLACK:
                found.append(block("near-edge", short(text.text), f"Only {distance / 96 * 25.4:.1f} mm to the edge of the paper, {edge / 96 * 25.4:.1f} mm are needed.", page=number))
            for left, upper, end, lower in text.clips:
                if x < left - SLACK or right > end + SLACK or top < upper - SLACK or bottom > lower + SLACK:
                    found.append(block("text-clipped", short(text.text), "A box cuts this text off.", page=number))
                    break
            else:
                for element, limit in text.limits:
                    if bottom > limit + SLACK:
                        name = element.get("data-slot") or element.get("data-block") or element.get("class") or element.tag
                        found.append(block("slot-overflow", name, f"“{short(text.text, 40)}” stands below the end of its place. Shorten the text, or give it more room in the template.", page=number))
                        break
        for line in lines_of(page):
            column = line[0].column
            width = max(t.right for t in line) - min(t.x for t in line)
            if column and width > column[1] - column[0] + 2 * SLACK:
                widest = max(line, key=lambda t: t.right - t.x)
                found.append(block("word-too-wide", short(widest.text), f"This line is {width - column[1] + column[0]:.0f} px wider than its column.", page=number))
    clipped = {(f["page"], f["text"]) for f in found if f["code"] == "text-clipped"}
    return once(f for f in found if f["code"] == "text-clipped" or (f["page"], f["text"]) not in clipped)


def lines_of(page):
    lines = {}
    for text in page.texts:
        lines.setdefault(text.line, []).append(text)
    return list(lines.values())


def overlaps(pages):
    for number, page in enumerate(pages, start=1):
        areas = []
        for line in lines_of(page):
            areas.append((min(t.x for t in line), min(t.top for t in line if t.size >= max(s.size for s in line) * 0.9), max(t.right for t in line), max(t.bottom for t in line), line))
        areas.sort(key=lambda a: a[1])
        for i, (x, top, right, bottom, line) in enumerate(areas):
            for other in areas[i + 1 :]:
                if other[1] >= bottom - 2 * SLACK:
                    break
                text, over = line[0], other[4][0]
                if over.container is text.container:
                    hit = any(collide(one, two) for one in line for two in other[4])
                else:
                    hit = other[0] < right - 2 * SLACK and x < other[2] - 2 * SLACK
                if hit:
                    yield block("text-overlap", short(over.text), f"This text stands on “{short(text.text, 40)}”.", page=number)


def collide(one, two):
    """Lines of one text may stand close, as in a large title. They collide when small letters reach the line above."""
    return one.x < two.right - 2 * SLACK and two.x < one.right - 2 * SLACK and abs(one.base - two.base) < 0.7 * min(one.size, two.size)


def faded(pages):
    return once(block("text-faded", short(text.text), "Opacity takes this text away from screen readers, and the contrast cannot be checked. Mix the color in the tokens instead.", page=number) for number, page in enumerate(pages, start=1) for text in page.texts if text.faded)


def is_mark(text):
    """Raised and lowered signs are small by nature."""
    return text.generated and text.element is not None or (text.element is not None and text.element.tag in ("sup", "sub"))


def sizes(pages, least):
    found = []
    for number, page in enumerate(pages, start=1):
        for text in page.texts:
            if text.size < least - 0.05 and not is_mark(text):
                found.append(block("type-too-small", short(text.text), f"{text.size * 0.75:.1f} pt, at least {least * 0.75:.1f} pt are needed.", page=number))
    return once(found)


# Fonts


def plain_name(name):
    return re.sub(r"[^a-z0-9]", "", name.lower())


def is_from_kit(font, families):
    name = plain_name(font.partition("+")[2] or font)
    return any(name.startswith(family) and STYLES.fullmatch(name[len(family) :]) for family in families)


def fonts(pages, document, kit):
    """Characters no font of the kit has, and fonts in the PDF that are not in the kit."""
    families = {plain_name(font["family"]) for font in kit["fonts"]}
    known = None
    if not any(font.get("installed") for font in kit["fonts"]):
        known = set().union(*(TTFont(font["file"], lazy=True).getBestCmap() for font in kit["fonts"]))
    found, reported = [], set()
    if known is not None:
        for number, page in enumerate(pages, start=1):
            missing = sorted({c for text in page.texts for c in text.text if ord(c) not in known and not IGNORABLE.match(c)} - reported)
            if missing:
                reported.update(missing)
                found.append(block("font-missing", "".join(missing)[:40], "No font of the kit has these characters, so they would look different on every computer. Replace them, or add a fallback font to the kit.", page=number))
    for number, page in enumerate(document, start=1):
        foreign = [p for p in pages[number - 1].pictures if p.file and p.file.suffix.lower() == ".svg" and not is_own(p.file)]
        for (font, from_elsewhere), characters in used_fonts(page, pages[number - 1], foreign, families).items():
            characters -= reported
            if characters and font not in reported:
                reported.add(font)
                make = warn if from_elsewhere else block
                found.append(make("font-missing", font, f"This font is not in the kit. It shows: {''.join(sorted(characters))[:40]}", page=number))
    return found


def used_fonts(page, layout, foreign, families):
    """The characters in each font that is not in the kit, and whether they stand in a graphic from elsewhere."""
    used, names = {}, {}
    text = page.get_textpage()
    flags = ctypes.c_int()
    factor = 96 / 72
    for i in range(text.count_chars()):
        length = raw.FPDFText_GetFontInfo(text, i, None, 0, flags)
        if not length:
            continue
        buffer = ctypes.create_string_buffer(length)
        raw.FPDFText_GetFontInfo(text, i, buffer, length, flags)
        font = names.setdefault(buffer.raw, buffer.value.decode("utf-8", "replace"))
        character = chr(raw.FPDFText_GetUnicode(text, i))
        if not font or IGNORABLE.match(character) or is_from_kit(font, families):
            continue
        left, bottom, right, top = text.get_charbox(i)
        x, y = (left + right) / 2 * factor, layout.height - (top + bottom) / 2 * factor
        elsewhere = any(p.x <= x <= p.right and p.top <= y <= p.bottom for p in foreign)
        used.setdefault((font.partition("+")[2] or font, elsewhere), set()).add(character)
    return used


# Contrast


def luminance(color):
    channels = [c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in color]
    return sum(share * channel for share, channel in zip((0.2126, 0.7152, 0.0722), channels, strict=True))


def ratio(one, other):
    light, dark = sorted((luminance(one), luminance(other)), reverse=True)
    return (light + 0.05) / (dark + 0.05)


def contrast(pages, document):
    """Compares each text with the least favourable color it stands on. For that, the page is drawn without its text."""
    found = []
    for number, page in enumerate(document, start=1):
        for item in page.get_objects(filter=[raw.FPDF_PAGEOBJ_TEXT], max_depth=8):
            raw.FPDFTextObj_SetTextRenderMode(item, raw.FPDF_TEXTRENDERMODE_INVISIBLE)
        ground = page.render(scale=96 / 72).to_pil().convert("RGB")
        for text in pages[number - 1].texts:
            # Down to the base line only. Below it an underline may stand, and that is no ground.
            area = (max(0, int(text.x)), max(0, int(text.top)), min(ground.width, int(text.right) + 1), min(ground.height, int(text.base)))
            if area[0] >= area[2] or area[1] >= area[3]:
                continue
            crop = ground.crop(area)
            *color, alpha = text.color
            worst = None
            on = lambda back: ratio([alpha * c + (1 - alpha) * b for c, b in zip(color, back, strict=True)], back)
            for count, pixel in crop.getcolors(crop.width * crop.height):
                if count < crop.width * crop.height * GROUND_SHARE:
                    continue
                worst = min(worst or 99, on([c / 255 for c in pixel]))
            if worst is None:  # A picture with so many colors that none has a share of its own.
                worst = on([c / 255 for c in crop.resize((1, 1)).getpixel((0, 0))])
            large = text.size >= 24 or (text.size >= 18.66 and text.weight >= 700)
            needed = CONTRAST_LARGE if large else CONTRAST
            if worst < needed - 0.05:
                found.append(block("contrast-low", short(text.text), f"The contrast is {worst:.1f}:1, at least {needed}:1 is needed.", page=number))
    return once(found)


# Pictures


def is_own(file):
    """Whether a graphic was drawn in this project with the tool."""
    return assets.record_of(file) is not None


def smallest_label(file):
    """The smallest type of an SVG and its width, both in units of the drawing."""
    try:
        svg = ElementTree.parse(file).getroot()
    except ElementTree.ParseError:
        return None, None
    view = [float(n) for n in re.findall(r"-?[\d.]+", svg.get("viewBox", ""))]
    width = view[2] if len(view) == 4 else float((re.match(r"[\d.]+", svg.get("width", "")) or ["0"])[0])
    found = []

    def visit(element, size):
        own = element.get("font-size") or (re.search(r"font-size\s*:\s*([^;]+)", element.get("style", "")) or [None, ""])[1]
        number = re.fullmatch(r"\s*([\d.]+)(?:px)?\s*", own or "")
        size = float(number[1]) if number else size
        if element.tag in (f"{SVG}text", f"{SVG}tspan") and (element.text or "").strip():
            found.append(size)
        for child in element:
            visit(child, size)

    visit(svg, 16)
    return min(found, default=None), width


def pictures(pages, tree, kit, template):
    main = tree.root.find(".//main")
    placement = kit["placements"].get(template["figures"] or "")
    for number, page in enumerate(pages, start=1):
        for picture in page.pictures:
            if not picture.file or not picture.file.is_file():
                continue
            wide, high = picture.right - picture.x, picture.bottom - picture.top
            name = picture.file.name
            line = line_in_source(tree, picture.element)
            in_flow = picture.top >= page.top - SLACK and any(el is main for el in tree.around(picture.element))
            if in_flow and high > page.bottom - page.top + SLACK:
                yield block("picture-too-high", name, "The picture is higher than a page and gets cut off. Crop it, or show it smaller in the template.", line, number)
            if picture.file.suffix.lower() == ".svg":
                size, width = smallest_label(picture.file)
                least = placement["minType"] if placement else kit["documents"]["minType"]
                if size and width and size * wide / width < least - 0.05:
                    make = block if is_own(picture.file) else warn
                    yield make("graphic-too-small", name, f"The smallest label is shown at {size * wide / width * 0.75:.1f} pt, at least {least * 0.75:.1f} pt are needed. Arrange the graphic for this place in a file of its own, named <graphic>-<placement>.svg.", line, number)
                continue
            try:
                with Image.open(picture.file) as image:
                    factors = wide / image.width, high / image.height
            except OSError:
                continue  # WeasyPrint has already said that it cannot read this file.
            scale = min(factors) if picture.fit in ("contain", "scale-down") else max(factors)
            if scale and 96 / scale < COARSE:
                yield warn("picture-coarse", name, f"The picture has {96 / scale:.0f} pixels per inch at this size, {COARSE} are needed to look sharp.", line, number)


# Rhythm


def rhythm(pages, tree, lang, template):
    main = tree.root.find(".//main")
    around = {name for place, name in template["automatic"].items() if place in ("start", "end")}
    in_main = [[t for t in page.texts if t.element is not None and any(el is main for el in tree.around(t.element)) and not any(el.get("class") == "footnote" for el in tree.around(t.element))] for page in pages]
    last = max((i for i, texts in enumerate(in_main) if texts), default=0)
    for i, page in enumerate(pages):
        texts = in_main[i]
        if not texts or i > last:
            continue
        special = any(el.get("data-part") in ("opening", "contents") or el.get("data-block") in around for t in page.texts for el in tree.around(t.element))
        lowest = max([t.bottom for t in texts] + [p.bottom for p in page.pictures])
        if i < last and not special and lowest - page.top < NEARLY_EMPTY * (page.bottom - page.top):
            yield warn("page-nearly-empty", "", "Less than a quarter of this page is used.", page=i + 1)

        flow = [t for t in texts if not any(el.get("data-place") == "margin" for el in tree.around(t.element))]
        if (lang or "").split("-")[0] not in WITHOUT_SPACES:
            lines = {}
            for text in flow:
                if text.container is not None and text.container.tag in ("p", "li", "div"):
                    lines.setdefault(text.container, {}).setdefault(text.line, []).append(text.text)
            full = [len("".join(parts)) for block_lines in lines.values() for parts in list(block_lines.values())[:-1]]
            if len(full) >= LINES_OF_A_FULL_PAGE and median(full) > LONG_LINE:
                yield warn("line-too-long", "", f"The lines have about {median(full):.0f} characters. More than {LONG_LINE} are tiring to read.", page=i + 1)

        if not flow:
            continue
        foot, top = max(flow, key=lambda t: t.bottom), min(flow, key=lambda t: t.top)
        below = [p for p in page.pictures if p.bottom > foot.bottom]
        if i < last and not below and foot.container is not None:
            if re.fullmatch(r"h\d", foot.container.tag):
                yield warn("heading-alone", short(foot.text), "This heading stands at the foot of the page, and its text begins on the next one.", line_in_source(tree, foot.element), i + 1)
            elif text_of(foot.container).endswith((":", "：")):
                yield warn("heading-alone", short(foot.text), "This sentence introduces something that begins on the next page.", line_in_source(tree, foot.element), i + 1)
        hint = next((el for el in tree.around(top.element) if template["blocks"].get(el.get("data-block"), {}).get("takes") == "element"), None)
        before = [t for earlier in in_main[:i] for t in earlier]
        if hint is not None and before and not any(el is hint for t in before for el in tree.around(t.element)):
            yield warn("heading-alone", short(top.text), "This block stands at the head of the page, away from the text it belongs to.", line_in_source(tree, top.element), i + 1)
