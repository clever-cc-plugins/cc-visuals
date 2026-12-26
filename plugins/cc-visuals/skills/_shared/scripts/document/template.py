"""Dresses the structure of a text with a template of the kit: opening, blocks, contents.

Which settings and blocks exist is up to the kit. Nothing here knows a kind of document.
"""

import copy
import re
from pathlib import Path
from xml.etree import ElementTree
from xml.etree.ElementTree import Element, SubElement

import assets
import tinyhtml5
from findings import block, warn
from source import NUMBER, append_text, inline_markdown, move_content, text_of, to_html

COMPANIONS = ("alt", "part", "marked")  # Written as picture-alt, picture-part, picture-marked.
RIGHT_TO_LEFT = {"ar", "arc", "ckb", "dv", "fa", "he", "ks", "ps", "sd", "syr", "ug", "ur", "yi"}
PART = re.compile(r"(?:left|center|right|top|bottom|\d{1,3}%)(?: (?:left|center|right|top|bottom|\d{1,3}%))?")
UNIT = re.compile(r"(?<=\d) (?=(?:%|‰|°C?|€|\$|£|[kcmµ]?m[²³]?|[kmµ]?g|t|[mc]?l|[kMGT]B|[kMG]?W|kWh|h|min|s)(?!\w))")
# References to numbered sources: [3], [1, 4], [2–5], [3, p. 12].
REFERENCE = re.compile(r"\[(\d{1,3}(?:\s*[,;–-]\s*\d{1,3})*)((?:[,:][^\[\]]*)?)\]")
# Rules every template needs. They come first, so that a template can overrule them.
BASE = """
html { hyphenate-character: "-"; hyphenate-limit-chars: 7 3 3; }
code, pre { font-family: inherit; hyphens: manual; overflow-wrap: break-word; }
img { max-width: 100%; }
/* The usual circle is missing in many fonts. :where keeps every rule of the kit stronger. */
:where(li) ul { list-style-type: "– "; }
li > dd { display: block; margin: 0; }
[data-align="right"] { text-align: right; }
[data-align="center"] { text-align: center; }
.picture-note { display: block; }
.footnote { float: footnote; }
.footnote-again { font-size: 0.75em; vertical-align: super; line-height: 0; }
[data-place="margin"] { float: inline-end; clear: inline-end; break-inside: avoid; }
[data-page-break] { break-after: page; }
"""

# What an entry of a list may hold beside its text without needing a body of its own.
IN_A_LINE = {"a", "b", "br", "code", "em", "i", "img", "kbd", "ol", "s", "span", "strong", "sub", "sup", "ul"}


class Stop(Exception):
    """A document that cannot be built. The findings say why."""


class Dresser:
    def __init__(self, source, kit, folder, template=None, world=None):
        self.source, self.kit, self.folder = source, kit, Path(folder)
        self.documents = kit["documents"]
        self.given = dict(source.settings)
        for name in ("template", "world"):
            if name in self.given and not isinstance(self.given[name], str):
                self.report("setting-invalid", name, "This setting takes one name.", line=source.lines.get(name))
                raise Stop
        self.template_name = self.choose(self.given.pop("template", None) if not template else template)
        self.template = self.documents["templates"][self.template_name]
        self.given.pop("template", None)
        self.world = world or self.given.pop("world", None) or self.template["world"] or kit["defaultWorld"]
        self.given.pop("world", None)
        self.lang, self.words = self.language()
        if self.world not in kit["worlds"]:
            self.report("world-missing", self.world, f"The kit has no such world. It has: {', '.join(kit['worlds'])}.", line=source.lines.get("world"))
            raise Stop
        self.taken = set()  # Elements a block already works on.
        self.passing = set()  # Elements that stand between an instruction and what it takes.
        self.sources = set()  # The numbers in the list of sources.

    def report(self, *arguments, **options):
        self.source.findings.append(block(*arguments, **options))

    def warn(self, *arguments, **options):
        self.source.findings.append(warn(*arguments, **options))

    def choose(self, name):
        templates = self.documents["templates"]
        if name in templates:
            return name
        known = "; ".join(f"{key}: {template['use']}" for key, template in templates.items())
        self.report("template-missing", name or "", f"{'The kit has no such template.' if name else 'The text names no template.'} Write one under document, template. The kit has: {known}.", line=self.source.lines.get("template"))
        raise Stop

    def language(self):
        languages, lang = self.documents["language"], self.source.lang
        code = next((c for c in (lang, (lang or "").split("-")[0]) if c in languages), None)
        if code:
            return lang, languages[code]
        needed = ["contents", *([f"labels.{self.template_name}"] if any("{label}" in (s["default"] or "") for s in self.template["settings"].values()) else [])]
        words = sorted({word for entry in languages.values() for word in entry["words"]})
        detail = f"The text does not name its language. Write it at the top, for example lang: {next(iter(languages))}." if not lang else f"The kit has no words in this language. documents.language.{lang} needs: {', '.join([*needed, *(f'words.{word}' for word in words)])}."
        self.report("language-missing", lang or "", detail, line=self.source.lines.get("lang"))
        raise Stop

    # Settings

    def read_values(self, defined, given, line, groups=()):
        """Checks the given settings and fills in defaults. The answer maps names to what a slot shows."""
        values = {}
        companions = [f"{name}-{companion}" for name, setting in defined.items() if setting["kind"] in ("icon", "picture") for companion in COMPANIONS if setting["kind"] == "picture" or companion == "alt"]
        for name in given:
            if name not in defined and name not in companions:
                self.report("setting-unknown", name, f"Known here: {', '.join(defined) or 'no settings'}.", line=self.source.lines.get(name, line))
        for name in [name for name in companions if name in given and not isinstance(given[name], str)]:
            self.report("setting-invalid", name, "This setting takes one text.", line=self.source.lines.get(name, line))
            given = {key: value for key, value in given.items() if key != name}
        chosen = {}
        for group in groups:
            present = [name for name in group if name in given]
            if len(present) > 1 or (not present and not any(defined[name]["default"] for name in group)):
                self.report("setting-choice", ", ".join(group), f"Exactly one of these settings is needed, {len(present) or 'none'} of them {'are' if present else 'is'} there.", line=line)
            for name in group:
                chosen[name] = not present or name in present
        for name, setting in defined.items():
            value = given.get(name)
            if value is None and chosen.get(name, True):
                value = self.default(setting, defined, given) or None
            if value is None:
                if setting["required"]:
                    value = self.missing(name, setting, line)
                if value is None:
                    for companion in [c for c in companions if c in given and c.rpartition("-")[0] == name]:
                        self.report("setting-invalid", companion, f"This belongs to {name}, which is not set.", line=self.source.lines.get(companion, line))
                    continue
            shown = self.value(name, setting, value, given, self.source.lines.get(name, line))
            if shown is not None:
                values[name] = shown
        return values

    def default(self, setting, defined, given):
        """Fills {title}, {date} and others. Where one is empty, the text between it and the one before goes as well."""
        if not setting["default"]:
            return None
        source = self.source
        known = {"title": text_of(source.title), "author": source.author, "date": source.date, "label": self.words["labels"].get(self.template_name)}
        result, between = "", ""
        for i, part in enumerate(re.split(r"\{([^{}]*)\}", setting["default"])):
            if i % 2 == 0:
                between = part if i == 0 or result else ""
                if i == 0:
                    result, between = part, ""
                continue
            value = known.get(part)
            if part in defined:
                value = given.get(part) or self.default(defined[part], defined, given)
                value = value if isinstance(value, str) else None  # Anything else is refused where it stands.
                value = self.words["words"].get(value, value) if defined[part]["kind"] == "choice" else value
            if value:
                result += between + str(value)
            between = ""
        return (result + between).strip()

    def missing(self, name, setting, line):
        fallback = self.documents["pictures"]["fallback"]
        if setting["kind"] == "picture" and fallback:
            self.warn("picture-fallback", name, "No picture was chosen for this place, so it shows the neutral one of the kit.", line=line)
            return fallback
        self.report("setting-missing", name, "The template requires this setting.", line=line)
        return None

    def value(self, name, setting, value, given, line):
        kind = setting["kind"]
        invalid = lambda detail: self.report("setting-invalid", f"{name}: {value}", detail, line=line)
        if kind == "list":
            entries = value if isinstance(value, list) else [value]
            if not all(isinstance(entry, str) for entry in entries):
                return invalid("Every entry of this list is one text.")
            return [inline_markdown(self.source, entry, line) for entry in entries]
        if not isinstance(value, str) and value is not self.documents["pictures"]["fallback"]:
            return invalid("This setting takes one text.")
        if kind == "text":
            return inline_markdown(self.source, value, line)
        if kind in ("date", "choice"):
            if kind == "choice" and value not in setting["options"]:
                return invalid(f"Possible are: {', '.join(setting['options'])}.")
            element = Element("span", {"data-value": value})
            element.text = self.words["words"].get(value, value) if kind == "choice" else value
            return element
        if kind == "logo":
            return self.logo(value) if value in self.kit["logos"] else invalid(f"The kit has: {', '.join(self.kit['logos'])}.")
        alt = given.get(f"{name}-alt") or setting["alt"]
        if kind == "icon":
            return self.icon(value, alt, line)
        return self.picture(name, value, alt, given, line)

    def alt(self, name, alt, line):
        if not alt:
            self.report("alt-missing", name, f"An alternative text is needed. Write it as {name}-alt.", line=line)
        return alt or ""

    def icon(self, name, alt, line):
        folder = self.kit["iconsDir"]
        file = Path(folder) / f"{name}.svg" if folder and re.fullmatch(r"[\w-]+", name) else None
        if not file or not file.is_file() or not file.resolve().is_relative_to(Path(self.kit["root"]).resolve()):
            self.report("icon-missing", name, "The kit has no such icon. The command icons finds one by a word.", line=line)
            return None
        svg = without_namespaces(ElementTree.parse(file).getroot())
        for attribute in ("class", "style", "id"):
            svg.attrib.pop(attribute, None)
        for title in svg.findall("title"):
            svg.remove(title)
        title = Element("title")
        title.text = self.alt("icon", alt, line)
        svg.insert(0, title)
        return svg

    def logo(self, name):
        name = self.kit["worldLogos"][self.world].get(name, name)
        logo = self.kit["logos"][name]
        return Element("img", {"src": Path(logo["file"]).as_uri(), "alt": logo["alt"], "data-logo": name})

    def picture(self, name, value, alt, given, line):
        if isinstance(value, dict):  # The fallback of the kit.
            return Element("img", {"src": Path(value["file"]).as_uri(), "alt": value["alt"]})
        file = self.file(value, line)
        if not file:
            return None
        image = Element("img", {"src": file.as_uri(), "alt": self.alt(name, alt, line)})
        if self.marked(name, value, given.get(f"{name}-marked"), line):
            image.set("data-marked", "")
        part = given.get(f"{name}-part")
        if part and PART.fullmatch(part):
            image.set("style", f"object-position: {part}")
        elif part:
            self.report("setting-invalid", f"{name}-part: {part}", 'Name the part to show with one or two of left, center, right, top, bottom or a share, for example "50% 20%".', line=line)
        return image

    # Pictures and links

    def file(self, address, line):
        file, code = assets.resolve(address, self.folder, self.kit["root"], self.template["figures"])
        if code == "file-refused":
            self.report(code, address, "This file does not exist, or it lies outside the project.", line=line)
        elif code:
            self.report(code, address, "The labels of this graphic can only be shown as a picture. Export it with --png, then build the document again.", line=line)
        return file

    def marked(self, name, address, said, line):
        """Whether a picture carries the note of the kit, for example that it was made with AI."""
        rule = self.documents["pictures"]["marked"]
        if said not in (None, "yes", "no"):
            self.report("setting-invalid", f"{name}-marked: {said}", "Possible are yes and no.", line=line)
        if not rule or said:
            return said == "yes"
        if rule["nameContains"].lower() in address.lower():
            return True
        if rule["required"]:
            self.warn("picture-origin", name, f"Nobody said where this picture comes from, so it got the note. Write {name}-marked: yes or no.", line=line)
        return rule["required"]

    def images(self, body):
        """The images of the running text. Their file name alone decides about the note."""
        parents = {child: parent for parent in body.iter() for child in parent}
        rule = self.documents["pictures"]["marked"]
        for image in list(body.iter("img")):
            address, line = image.attrib.pop("src"), line_of(image)
            if not image.get("alt"):
                self.report("alt-missing", address, "An image needs an alternative text: ![what it shows](file).", line=line)
            file = self.file(address, line)
            if file:
                image.set("src", file.as_uri())
            if rule and rule["nameContains"].lower() in address.lower():
                note = Element("span", {"class": "picture-note"})
                note.text = self.words["words"][rule["word"]]
                note.tail, image.tail = image.tail, None
                parent = parents[image]
                parent.insert(list(parent).index(image) + 1, note)

    def links(self, page):
        for link in list(page.iter("a")):
            address = link.get("href", "")
            if assets.SHAREABLE.match(address):
                continue
            self.warn("link-local", address, "This link leads to a place on this computer, so it became plain text.", line=int(link.get("data-line", 0)) or None)
            link.tag = "span"
            link.attrib.clear()

    def list_sources(self, following, line):
        """Names the entries of the next numbered list, so that references can lead there."""
        entries = next(following.iter("ol"), None) if following is not None else None
        if entries is None:
            self.report("instruction-empty", "sources", "A numbered list has to follow.", line=line)
            return
        numbered = dict(enumerate(entries, int(entries.get("start", 1))))
        if self.sources & numbered.keys():
            self.report("instruction-misplaced", "sources", "Another list of sources has the same numbers, so nobody could tell where a reference leads.", line=line)
        self.sources |= numbered.keys()
        for number, entry in numbered.items():
            entry.set("id", f"source-{number}")

    def references(self, element, line=None):
        """Turns the numbers of references into links."""
        if element.tag in ("a", "code", "pre", "svg", "nav"):
            return
        line = line_of(element) or line
        pieces = [(None, element.text), *((child, child.tail) for child in element)]
        element.text = None
        for child in list(element):
            element.remove(child)
        for child, text in pieces:
            if child is not None:
                child.tail = None
                self.references(child, line)
                element.append(child)
            end = 0
            for match in REFERENCE.finditer(text or ""):
                numbers, rest = match.groups()
                if not {int(number) for number in re.findall(r"\d+", numbers)} <= self.sources:
                    self.warn("reference-unknown", match.group(0), "The list of sources has no such number, so this stayed plain text.", line=line)
                    continue
                append_text(element, text[end : match.start()])
                end = match.end()
                alone = numbers.isdecimal() and not rest  # Then the brackets belong to the link and make it easier to hit.
                append_text(element, "" if alone else "[")
                for part in re.split(r"(\d+)", numbers):
                    if part.isdecimal():
                        SubElement(element, "a", {"class": "reference", "href": f"#source-{int(part)}"}).text = match.group(0) if alone else part
                    else:
                        append_text(element, part)
                append_text(element, "" if alone else f"{rest}]")
            append_text(element, (text or "")[end:])

    def number_footnotes(self, page):
        """Numbers follow the order on the page, and instructions may have moved a part of the text."""
        numbers = {}
        for note in page.iter("span"):
            if note.get("class") == "footnote":
                numbers.setdefault(note.attrib.pop("data-of"), str(len(numbers) + 1))
        for mark in page.iter("sup"):
            if mark.get("class") == "footnote-again":
                mark.text = numbers[mark.attrib.pop("data-of")]

    def list_entries(self, page):
        """An entry with blocks in it needs one element around its content. WeasyPrint makes only <dd> the body of an
        entry; without it the blocks would stand beside the body, which PDF/UA forbids."""
        for entry in page.iter("li"):
            if all(child.tag in IN_A_LINE for child in entry):
                continue
            inner = Element("dd")
            inner.text, entry.text = entry.text, None
            inner.extend(list(entry))
            for child in list(entry):
                entry.remove(child)
            entry.append(inner)

    # HTML parts of the kit

    def part(self, part, defined, values, extra=None):
        """An HTML part with filled slots. Slots without content disappear, together with what depends on them."""
        tree = tinyhtml5.parse(part["html"], namespace_html_elements=False).find("body")
        source = self.source
        given = {"title": source.title, "author": source.author, "date": source.date}
        shown = {name: plain(value) if isinstance(value, str) else value for name, value in given.items() if value is not None}
        shown = {**shown, **values, **(extra or {})}
        for parent in list(tree.iter()):
            for element in list(parent):
                needs = [element.get(f"data-{key}") for key in ("slot", "has") if element.get(f"data-{key}")]
                note = element.get("data-note")
                if any(name not in shown for name in needs) or (note and not self.is_marked(shown.get(note))):
                    remove(parent, element)
        for element in list(tree.iter()):
            if element.get("data-word"):
                element.text = self.words["words"][element.get("data-word")]
            if element.get("data-note"):
                element.text = self.words["words"][self.documents["pictures"]["marked"]["word"]]
            if element.get("data-logo"):
                element.attrib.update(self.logo(element.get("data-logo")).attrib)
            elif element.get("src"):
                element.set("src", (Path(part["file"]).parent / element.get("src")).resolve().as_uri())
            name = element.get("data-slot")
            if name and name not in ("content", "number", "wording"):
                self.fill(element, shown[name])
        return tree

    def fill(self, element, value):
        if isinstance(value, list):
            for item in value:
                self.source.texts.append((text_of(item), None))
                move_content(item, SubElement(element, "li"))
        elif value.tag == "img":
            element.attrib.update(value.attrib)
        elif value.tag == "svg":
            color = self.kit["worlds"][self.world][element.get("data-color")]
            icon = copy.deepcopy(value)
            for node in icon.iter():
                if element.get("data-stroke") and node.get("stroke-width"):
                    node.set("stroke-width", element.get("data-stroke"))
                for key, attribute in node.attrib.items():
                    node.set(key, attribute.replace("currentColor", color))
            element.append(icon)
        else:
            move_content(copy.deepcopy(value), element)
            if not element.get("data-slot") == "title":
                self.source.texts.append((text_of(value), None))

    def is_marked(self, image):
        return image is not None and image.get("data-marked") is not None

    def shown_as_attributes(self, element, values):
        for name, value in values.items():
            if isinstance(value, Element) and value.tag == "span":
                element.set(f"data-set-{name}", value.get("data-value") or text_of(value))

    def block(self, name, given, line, extra=None):
        definition = self.template["blocks"][name]
        values = self.read_values(definition["settings"], given, line)
        tree = self.part(definition, definition["settings"], values, extra)
        root = tree[0] if len(tree) == 1 else tree
        root.tag = "div" if root.tag == "body" else root.tag
        root.set("data-block", name)
        if definition["place"] == "margin":
            root.set("data-place", "margin")
        self.shown_as_attributes(root, values)
        root.tail = None
        return root

    # Instructions

    def apply(self, name, given, line, parent, target):
        """Puts a block around `target`, or in its place."""
        takes = self.template["blocks"][name]["takes"]
        if takes == "element":
            self.taken.add(target)
            root = self.block(name, given, line, {"content": target})
            replace(parent, target, root)
            content(root).append(target)
            return
        heading = target[0]
        self.taken.add(heading)
        number, cut = heading.get("data-number"), int(heading.get("data-cut", 0))
        extra = {"content": heading, "wording": heading, **({"number": number} if number else {})}
        root = self.block(name, given, line, extra)
        slot = content(root)
        if takes == "section":
            move_content(target, slot)
            for child in list(target):
                target.remove(child)
            target.text = None
            target.append(root)
            return
        slot.tag = heading.tag
        slot.attrib.update(heading.attrib)
        wording = next((el for el in slot.iter() if el.get("data-slot") == "wording"), None)
        for element in slot.iter():
            if element.get("data-slot") == "number":
                element.text = number
                whole = text_of(heading)
                heading.text = heading.text[cut:]
                # The template decides about the dot behind the number, so number and wording are looked for on their own.
                texts = self.source.texts
                i = next((i for i, (text, _) in enumerate(texts) if text == whole), None)
                if i is not None:
                    texts[i : i + 1] = [(number, texts[i][1]), (text_of(heading), texts[i][1])]
        move_content(heading, slot if wording is None else wording)
        replace(target, heading, root)

    def resolve(self, parent):
        """Resolves the instructions below an element, from the last to the first, so that each finds finished ones."""
        for element in list(parent):
            if element.tag != "x-doc":
                self.resolve(element)
        for element in reversed([child for child in parent if child.tag == "x-doc"]):
            name, line = element.get("name"), int(element.get("line"))
            given = {key[4:]: value for key, value in element.attrib.items() if key.startswith("set-")}
            index = list(parent).index(element)
            following = next((child for child in list(parent)[index + 1 :] if child not in self.passing), None)
            blocks = self.template["blocks"]
            if name in blocks:
                takes = blocks[name]["takes"]
                if takes == "nothing":
                    root = self.block(name, given, line)
                    self.passing.add(root)
                    replace(parent, element, root)
                    continue
                parent.remove(element)
                if following is None or (following.tag == "section") != (takes in ("section", "heading")):
                    self.report("instruction-empty", name, f"This block takes the next {takes}, but {'nothing' if following is None else 'a heading' if following.tag == 'section' else 'no heading'} follows.", line=line)
                else:
                    self.apply(name, given, line, parent, following)
                continue
            if name not in ("contents", "opening", "page-break", "sources"):
                self.report("instruction-unknown", name, f"Known are skip, contents, opening, page-break, sources{''.join(f', {known}' for known in blocks)}.", line=line)
            elif given:
                self.report("setting-unknown", ", ".join(given), "This instruction has no settings.", line=line)
            if name == "page-break":
                mark = Element("div", {"data-page-break": ""})
                self.passing.add(mark)
                replace(parent, element, mark)
                continue
            if name == "contents":
                contents = copy.deepcopy(self.toc)
                if contents is None:
                    self.report("instruction-empty", name, "The text has no headings for the contents.", line=line)
                else:
                    self.passing.add(contents)
                    replace(parent, element, contents)
                    continue
            parent.remove(element)
            if name == "sources":
                self.list_sources(following, line)
            if name == "opening":
                if 'data-slot="content"' not in self.template["opening"]["html"]:
                    self.report("instruction-empty", name, "The opening of this template has no place for a part of the text.", line=line)
                elif following is None or following.tag not in ("p", "ul", "ol", "blockquote", "div"):
                    self.report("instruction-empty", name, "A paragraph, list or quotation has to follow.", line=line)
                else:
                    parent.remove(following)
                    self.moved.insert(0, following)

    def automatic(self, body):
        places = self.template["automatic"]
        parents = {child: parent for parent in body.iter() for child in parent}
        for quotation in [el for el in body.iter("blockquote") if "quotation" in places and el not in self.taken]:
            self.apply(places["quotation"], {}, line_of(quotation), parents[quotation], quotation)
        for section in list(body.iter("section")):
            heading = next((el for el in section if re.fullmatch(r"h\d", el.tag)), None)
            if heading is None or heading in self.taken:
                continue
            level = section.get("data-level")
            name = (heading.get("data-number") and places.get(f"numbered-heading-{level}")) or places.get(f"heading-{level}")
            if name:
                self.apply(name, {}, line_of(heading), None, section)

    def contents(self):
        """The contents with links. The page numbers come from the stylesheet."""
        deepest = 1 + self.template["contentsDepth"]
        nav = Element("nav", {"data-part": "contents"})
        SubElement(nav, "h2").text = self.words["contents"]

        def add(parent, target):
            entries = [s for s in parent if s.tag == "section" and int(s.get("data-level")) <= deepest]
            if not entries:
                return
            items = SubElement(target, "ol")
            for section in entries:
                heading = section[0]
                item = SubElement(items, "li", {"data-level": section.get("data-level")})
                text = copy.deepcopy(heading)
                for holder in list(text.iter()):
                    for child in list(holder):
                        if child.get("class") in ("footnote", "footnote-again") or child.tag == "img":
                            remove(holder, child)
                link, wording = SubElement(item, "a", {"href": f"#{heading.get('id')}"}), text_of(text)
                if heading.get("data-number"):  # A stylesheet can give it a column of its own.
                    number = NUMBER.match(wording)
                    shown = SubElement(link, "span", {"class": "number"})
                    shown.text, shown.tail = number.group(1) + number.group(2), " "
                    SubElement(link, "span", {"class": "wording"}).text = wording[number.end() :]
                else:
                    link.text = wording
                add(section, item)

        add(self.source.body, nav)
        return nav if len(nav) > 1 else None

    # The document

    def html(self):
        source, template, body = self.source, self.template, self.source.body
        if source.title is None:
            self.report("setting-missing", "title", "The text has no title. Begin it with a heading of level 1, or write title at the top.")
            raise Stop
        self.moved = []
        self.images(body)
        self.toc = self.contents()  # Before blocks move the headings.
        self.resolve(body)
        self.automatic(body)

        values = self.read_values(template["settings"], self.given, source.lines.get("template", 1), template["oneOf"])
        tree = self.part(template["opening"], template["settings"], values, {"content": None} if self.moved else {})
        opening = Element("div", {"data-part": "opening", "id": "title"})
        move_content(tree, opening)
        self.shown_as_attributes(opening, values)
        if self.moved:
            content(opening).extend(self.moved)

        logo = next((value.get("data-logo") for name, value in values.items() if template["settings"][name]["kind"] == "logo"), None)
        root = Element("html", {"lang": self.lang, "dir": "rtl" if self.lang.split("-")[0] in RIGHT_TO_LEFT else "ltr", "data-template": self.template_name, "data-world": self.world, **({"data-logo": logo} if logo else {})})
        head, page = SubElement(root, "head"), SubElement(root, "body")
        SubElement(head, "title").text = text_of(source.title)
        for name, value in (("generator", "cc-visuals"), ("author", source.author), ("dcterms.created", source.date if re.fullmatch(r"\d{4}-\d\d-\d\d", source.date or "") else None)):
            if value:
                SubElement(head, "meta", {"name": name, "content": value})
        SubElement(head, "style").text = "\n".join([self.kit["css"]["base"], self.kit["css"]["worlds"][self.world], BASE])
        for file in template["css"]:
            SubElement(head, "link", {"rel": "stylesheet", "href": Path(file).as_uri()})

        page.append(opening)
        if template["contents"] == "after-opening" and self.toc is not None and not any(el.get("data-part") == "contents" for el in body.iter()):
            page.append(self.toc)
        for place in ("start", "end"):
            if place == "end":
                page.append(body)
            name = template["automatic"].get(place)
            if name and not any(el.get("data-block") == name for el in body.iter()):  # The text may have set it itself.
                page.append(self.block(name, {}, None))
        if self.sources:
            self.references(page)
        self.links(page)
        self.number_footnotes(page)
        self.keep_together(page)
        self.list_entries(page)
        return f"<!doctype html>{to_html(root)}"

    def keep_together(self, element):
        """No line break between a number and its unit, and inside the word groups of the language."""
        if element.tag in ("pre", "code"):
            return

        def bind(text):
            for group in self.words["keepTogether"]:
                text = text.replace(group, group.replace(" ", "\u00a0"))
            return UNIT.sub("\u00a0", text)

        element.text = element.text and bind(element.text)
        for child in element:
            self.keep_together(child)
            child.tail = child.tail and bind(child.tail)


def without_namespaces(svg):
    """HTML knows SVG by its plain names."""
    for element in svg.iter():
        element.tag = element.tag.rpartition("}")[2]
        for name in [name for name in element.attrib if name.startswith("{")]:
            element.set(name.rpartition("}")[2], element.attrib.pop(name))
    return svg


def plain(text):
    element = Element("span")
    element.text = text
    return element


def content(root):
    return next(el for el in root.iter() if el.get("data-slot") == "content")


def line_of(element):
    return int(element.get("data-line", 0)) or None


def replace(parent, old, new):
    index = list(parent).index(old)
    new.tail, old.tail = old.tail, None
    parent.remove(old)
    parent.insert(index, new)


def remove(parent, element):
    index = list(parent).index(element)
    tail = element.tail
    parent.remove(element)
    if tail and index:
        parent[index - 1].tail = (parent[index - 1].tail or "") + tail
    elif tail:
        parent.text = (parent.text or "") + tail


def build_html(source, kit, folder, template=None, world=None):
    """The complete HTML of a document, or None when it cannot be built. Answers the names of template and world too."""
    info = {"template": None, "world": None}
    try:
        dresser = Dresser(source, kit, folder, template, world)
        info = {"template": dresser.template_name, "world": dresser.world}
        return dresser.html(), info
    except Stop:
        return None, info
