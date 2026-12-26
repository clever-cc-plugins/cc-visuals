"""Turns Markdown into the structure that every template relies on, together with settings and instructions.

The structure is described in document-format.md. Instructions become <x-doc> elements, which template.py resolves.
"""

import re
from dataclasses import dataclass, field
from html import unescape
from urllib.parse import unquote
from xml.etree.ElementTree import Element, SubElement, tostring

import yaml
from findings import block, warn
from markdown_it import MarkdownIt
from markdown_it.tree import SyntaxTreeNode
from mdit_py_plugins.footnote import footnote_plugin

OUTSIDE = ("title", "author", "date", "lang")  # Settings that other tools also write, so they count outside of `document`.
HARMLESS = re.compile(r"<(/?)(br|sub|sup|kbd)\s*/?>", re.IGNORECASE)
COMMENT = re.compile(r"<!--(.*?)-->", re.DOTALL)
INSTRUCTION = re.compile(r"\s*doc\s*:\s*(.*?)\s*", re.DOTALL | re.IGNORECASE)
VALUE = r"""([a-z][\w-]*)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"']+))"""
CALL = re.compile(rf"(/?[a-z][a-z0-9-]*)((?:\s+{VALUE})*)", re.DOTALL)
# A comment that was surely meant as an instruction, such as "doc skip" or "docs: contents". Ignoring it would print a passage that somebody wanted to leave out.
MISSPELLED = re.compile(rf"\s*docs?\b(?:\s*[:;].*|\s*-?\s*{CALL.pattern}\s*)", re.DOTALL | re.IGNORECASE)
FILE_IN_NOTE = re.compile(r"`([^`\n]+\.(?:svg|png|pdf))`", re.IGNORECASE)
NUMBER = re.compile(r"(\d{1,3}(?:\.\d{1,3})*)(\.?)\s+(?=\S)")


@dataclass
class Source:
    settings: dict = field(default_factory=dict)
    lines: dict = field(default_factory=dict)  # The line of each setting.
    title: Element | None = None
    lang: str | None = None
    author: str | None = None
    date: str | None = None
    body: Element = field(default_factory=lambda: Element("main"))
    texts: list = field(default_factory=list)  # Every visible text with its line.
    slugs: dict = field(default_factory=dict)  # The names of headings in links, with their targets.
    findings: list = field(default_factory=list)


def to_html(element):
    return tostring(element, encoding="unicode", method="html")


def append_text(parent, text):
    if not text:
        return
    if len(parent):
        parent[-1].tail = (parent[-1].tail or "") + text
    else:
        parent.text = (parent.text or "") + text


def move_content(origin, target):
    append_text(target, origin.text)
    for child in list(origin):
        target.append(child)


def text_of(element):
    """The text without its footnotes and their marks."""

    def parts(el):
        yield el.text or ""
        for child in el:
            yield " " if child.tag == "br" else ""
            if child.get("class") not in ("footnote", "footnote-again"):
                yield from parts(child)
            yield child.tail or ""

    return " ".join("".join(parts(element)).split())


# Settings


class SettingsError(Exception):
    def __init__(self, detail, mark=None):
        super().__init__(detail)
        self.line = mark.line + 2 if mark else 1


def yaml_value(node):
    """All scalars stay text: `no`, a date and 1.10 mean what they look like."""
    if isinstance(node, yaml.ScalarNode):
        return node.value.strip()
    if isinstance(node, yaml.SequenceNode):
        return [yaml_value(child) for child in node.value]
    return {key: value for key, (value, *_) in yaml_entries(node).items()}


def yaml_entries(node):
    """Value and line of each entry, and the lines of the entries below it."""
    entries = {}
    for key, value in node.value:
        if not isinstance(key, yaml.ScalarNode):
            raise SettingsError("The name of a setting must be a plain word.", key.start_mark)
        if key.value in entries:
            raise SettingsError(f'"{key.value}" stands here twice.', key.start_mark)
        below = {name: line for name, (_, line, _) in yaml_entries(value).items()} if isinstance(value, yaml.MappingNode) else {}
        entries[key.value] = (yaml_value(value), key.start_mark.line + 2, below)
    return entries


def split_settings(text):
    """The entries of the block at the top, and the text with that block emptied, so that line numbers stay right."""
    match = re.match(r"---[ \t]*\n(?=[ \t]*(?:#|[\"']?[\w-]+(?: [\w-]+){0,3}[\"']?[ \t]*:))(.*?\n)(?:---|\.\.\.)[ \t]*(?:\n|$)", text, re.DOTALL)
    if not match:
        return {}, text
    rest = "\n" * match.group(0).count("\n") + text[match.end() :]
    try:
        for event in yaml.parse(match.group(1), Loader=yaml.BaseLoader):
            if isinstance(event, yaml.AliasEvent):
                raise SettingsError("References with & and * are not supported.", event.start_mark)
        node = yaml.compose(match.group(1), Loader=yaml.BaseLoader)
        if node is None:
            return {}, rest
        if not isinstance(node, yaml.MappingNode):
            return {}, text
        return yaml_entries(node), rest
    except yaml.YAMLError as error:
        mark = getattr(error, "problem_mark", None)
        raise SettingsError(str(getattr(error, "problem", None) or error), mark) from None
    except RecursionError:
        raise SettingsError("The settings are nested too deeply.") from None


def read_settings(source, text):
    try:
        entries, rest = split_settings(text)
        document, line, below = entries.get("document", ({}, 1, {}))
        if document == "":
            document = {}
        if not isinstance(document, dict):
            raise SettingsError('"document" needs settings below it, for example "template: …".')
    except SettingsError as error:
        source.findings.append(block("settings-invalid", "", f"The settings at the top cannot be used. {error}", error.line))
        return re.sub(r"\A---.*?\n(?:---|\.\.\.)[ \t]*(?:\n|$)", lambda m: "\n" * m.group(0).count("\n"), text, count=1, flags=re.DOTALL)
    outside = {name: entries[name][0] for name in OUTSIDE if name in entries}
    source.lines = {**{name: entries[name][1] for name in outside}, **below}
    given = {name: value for name, value in {**outside, **document}.items() if value not in ("", [], {})}
    for name in OUTSIDE:
        value = given.pop(name, None)
        if isinstance(value, list) and name == "author":
            value = ", ".join(map(str, value))
        if value is not None and not isinstance(value, str):
            source.findings.append(block("settings-invalid", name, "This setting must be a text.", source.lines.get(name, line)))
        elif name == "title" and value:
            source.title = Element("span")
            source.title.text = value
        else:
            setattr(source, name, value)
    source.settings = given
    return rest


# Markdown


@dataclass
class Instruction:
    name: str
    values: dict
    line: int


def parser():
    markdown = MarkdownIt("commonmark", {"maxNesting": 200}).enable(["table", "strikethrough"]).use(footnote_plugin)
    markdown.validateLink = lambda url: True  # assets.py decides which addresses stay links.
    return markdown


class Builder:
    def __init__(self, source, describe):
        self.source = source
        self.describe = describe
        self.footnotes = {}
        self.numbers = {}
        self.slugs = source.slugs
        self.level = 1

    def report(self, *arguments, **options):
        self.source.findings.append(block(*arguments, **options))

    # Instructions and HTML

    def instruction(self, comment, line):
        """The instruction in a comment, or None for an ordinary comment."""
        match = INSTRUCTION.fullmatch(comment)
        if not match:
            if MISSPELLED.fullmatch(comment):
                self.report("instruction-unknown", " ".join(comment.split())[:80], "This looks like an instruction, but it does not begin with “doc:”. Correct it, or begin an ordinary comment with another word.", line=line)
            return None
        call = CALL.fullmatch(match.group(1))
        values = {}
        for name, *forms in re.findall(VALUE, call.group(2)) if call else []:
            if name in values:
                call = None
                break
            values[name] = " ".join(unescape("".join(forms)).split())
        if call:
            return Instruction(call.group(1), values, line)
        self.report("instruction-unknown", match.group(1), 'This instruction cannot be read. The form is: <!-- doc: name setting="value" -->.', line=line)
        return None

    def items(self, nodes):
        """Nodes and instructions in their order, without the passages between skip and /skip."""
        found = []
        for node in nodes:
            if node.type != "html_block":
                found.append(node)
                continue
            line, end = node.map[0] + 1, 0
            for match in COMMENT.finditer(node.content):
                self.refuse_html(node.content[end : match.start()], line + node.content.count("\n", 0, end))
                end = match.end()
                instruction = self.instruction(match.group(1), line + node.content.count("\n", 0, match.start()))
                if instruction:
                    found.append(instruction)
            self.refuse_html(node.content[end:], line + node.content.count("\n", 0, end))
        kept, start = [], None
        for item in found:
            name = item.name if isinstance(item, Instruction) else None
            if name == "skip" and not start:
                start = item
            elif name == "/skip" and start:
                start = None
            elif name in ("skip", "/skip"):
                self.report("skip-open", name, "skip and /skip come in pairs, and one pair cannot stand inside another.", line=item.line)
            elif not start:
                kept.append(item)
        if start:
            self.report("skip-open", "skip", "Nothing after this place would be in the PDF. End the passage with <!-- doc: /skip --> on the same level, for example not inside a list.", line=start.line)
        return kept

    def refuse_html(self, html, line):
        rest = html.strip()
        if rest and not re.fullmatch(r"(?:<br\s*/?>\s*)+", rest, re.IGNORECASE):
            line += len(html[: len(html) - len(html.lstrip())].split("\n")) - 1
            self.report("html-refused", rest.split("\n")[0][:80], "HTML in the text would bypass structure and checks. Write it as Markdown, use a block of the template, or leave it out with skip. Allowed inside a line are br, sub, sup and kbd without attributes.", line=line)

    # Inside a line

    def inline(self, parent, nodes, line):
        """Fills `parent` and returns the line it ends on."""
        stack = [parent]
        for node in nodes:
            here, kind = stack[-1], node.type
            if kind == "text":
                append_text(here, node.content)
            elif kind == "softbreak":
                append_text(here, "\n")
                line += 1
            elif kind == "hardbreak":
                SubElement(here, "br")
                line += 1
            elif kind in ("em", "strong", "s"):
                line = self.inline(SubElement(here, kind), node.children, line)
            elif kind == "link":
                line = self.inline(SubElement(here, "a", {"href": str(node.attrs["href"]), "data-line": str(line)}), node.children, line)
            elif kind == "code_inline":
                SubElement(here, "code").text = node.content
            elif kind == "image":
                alt = Element("span")
                self.plain(alt, node.children)
                SubElement(here, "img", {"src": str(node.attrs["src"]), "alt": text_of(alt), "data-line": str(line)})
            elif kind == "footnote_ref":
                self.footnote(here, node.meta["id"], line)
            elif kind == "html_inline":
                self.html_inline(stack, node.content, line)
                line += node.content.count("\n")
        if len(stack) > 1:
            self.report("html-refused", f"<{stack[-1].tag}>", "This element is never closed.", line=line)
        return line

    def plain(self, parent, nodes):
        for node in nodes:
            append_text(parent, node.content if not node.children else "")
            self.plain(parent, node.children)

    def html_inline(self, stack, html, line):
        comment = COMMENT.fullmatch(html)
        if comment:
            instruction = self.instruction(comment.group(1), line)
            if instruction:
                self.report("instruction-misplaced", instruction.name, "An instruction stands on a line of its own.", line=line)
            return
        tag = HARMLESS.fullmatch(html)
        name = tag and tag.group(2).lower()
        if name == "br":
            SubElement(stack[-1], "br")
        elif tag and not tag.group(1):
            stack.append(SubElement(stack[-1], name))
        elif tag and len(stack) > 1 and stack[-1].tag == name:
            stack.pop()
        else:
            self.refuse_html(html, line)

    def footnote(self, parent, identifier, line):
        if identifier in self.numbers:
            SubElement(parent, "sup", {"class": "footnote-again", "data-of": str(identifier)}).text = str(self.numbers[identifier])
            return
        if identifier not in self.footnotes:
            self.report("footnote-refused", "", "A setting holds no footnote. Put it into the text.", line=line)
            return
        self.numbers[identifier] = len(self.numbers) + 1
        note = SubElement(parent, "span", {"class": "footnote", "data-of": str(identifier)})
        for i, child in enumerate(c for c in self.footnotes[identifier].children if c.type != "footnote_anchor"):
            if child.type != "paragraph":
                self.report("footnote-refused", "", "A footnote holds text only, no lists, tables or quotations.", line=line)
                continue
            if i:
                SubElement(note, "br")
            self.inline(note, child.children[0].children, child.map[0] + 1 if child.map else line)
        self.source.texts.append((text_of(note), line))

    def words(self, target, nodes, line):
        """Fills an element with the content of a line of text and remembers what readers have to find in the PDF."""
        holder = Element("span")
        self.inline(holder, nodes, line)
        if text_of(holder):
            self.source.texts.append((text_of(holder), line))
        move_content(holder, target)
        return target

    # Blocks

    def blocks(self, parent, nodes, in_item=False):
        self.flow(parent, self.items(nodes), in_item)

    def flow(self, parent, items, in_item=False):
        i = 0
        while i < len(items):
            item = items[i]
            following = items[i + 1] if i + 1 < len(items) else None
            if isinstance(item, Instruction):
                parent.append(as_element(item))
            elif item.type == "paragraph":
                i += self.paragraph(parent, item, following, in_item and i == 0, in_item)
            else:
                self.block(parent, item)
            i += 1

    def block(self, parent, node):
        kind = node.type
        line = {"data-line": str(node.map[0] + 1)} if node.map else {}
        if kind == "heading":  # Only headings inside a list or a quotation arrive here. They open no section.
            self.words(SubElement(parent, f"h{min(self.level + 1, 6)}", line), node.children[0].children, node.map[0] + 1)
        elif kind == "blockquote":
            if not self.note(parent, node):
                self.blocks(SubElement(parent, "blockquote", line), node.children)
        elif kind in ("bullet_list", "ordered_list"):
            self.list(parent, node)
        elif kind == "table":
            self.table(parent, node, line)
        elif kind in ("fence", "code_block"):
            code = SubElement(SubElement(parent, "pre", line), "code")
            code.text = node.content
            for i, text in enumerate(node.content.split("\n")):
                if text.strip():
                    self.source.texts.append((" ".join(text.split()), node.map[0] + 1 + i + (kind == "fence")))
        elif kind == "hr":
            SubElement(parent, "hr")
        elif kind != "footnote_block":
            raise ValueError(f"unknown node {kind}")

    def paragraph(self, parent, node, following, bare, in_item):
        """Adds a paragraph or a figure. Returns how many of the following items it used up."""
        children, line = node.children[0].children, node.map[0] + 1
        images, rest = split_images(children)
        if images:
            figure = SubElement(parent, "figure", {"data-line": str(line)})
            self.inline(figure, [n for n in images if n.type != "softbreak"], line)
            caption, used = None, 0
            if rest:
                caption, start = rest, line + sum(n.type == "softbreak" for n in images)
            elif isinstance(following, SyntaxTreeNode) and following.type == "paragraph" and is_caption(following.children[0].children):
                caption, start, used = following.children[0].children, following.map[0] + 1, 1
            if caption:
                caption = trimmed(caption)
                content = caption[0].children if caption[0].type == "em" else caption
                self.words(SubElement(figure, "figcaption"), content, start)
            return used
        if bare:  # PDF/UA allows no paragraph directly inside a list item.
            self.words(parent, children, line)
        else:
            self.words(SubElement(parent, "div" if in_item else "p", {"data-line": str(line)}), children, line)
        return 0

    def list(self, parent, node):
        attributes = {"data-line": str(node.map[0] + 1)}
        if any(child.type == "paragraph" and not child.hidden for item in node.children for child in item.children):
            attributes["data-loose"] = ""
        if node.attrs.get("start"):
            attributes = {"start": str(node.attrs["start"]), **attributes}
        element = SubElement(parent, "ul" if node.type == "bullet_list" else "ol", attributes)
        for item in node.children:
            self.blocks(SubElement(element, "li"), item.children, in_item=True)

    def table(self, parent, node, line):
        table = SubElement(parent, "table", {"data-columns": str(len(node.children[0].children[0].children)), **line})
        for part in node.children:
            section = SubElement(table, part.type)
            for row in part.children:
                tr = SubElement(section, "tr")
                for cell in row.children:
                    align = re.search(r"text-align:(center|right)", str(cell.attrs.get("style", "")))
                    self.words(SubElement(tr, cell.type, {"data-align": align.group(1)} if align else {}), cell.children[0].children, row.map[0] + 1)

    def note(self, parent, node):
        """A note for the person who builds the page. Here that is this tool, so the graphic itself takes its place."""
        first = node.children[0] if node.children else None
        if not first or first.type != "paragraph":
            return False
        lines = [[]]
        for child in first.children[0].children:
            lines.append([]) if child.type == "softbreak" else lines[-1].append(child)
        file = FILE_IN_NOTE.search(first.children[0].content.split("\n")[0])
        if not file or trimmed(lines[0])[0].type != "strong":
            return False
        line = node.map[0] + 1
        values = [trimmed(part)[1:] for part in lines]  # Without the label in bold.
        address, wanted = file.group(1), self.describe(file.group(1))
        texts = [text_of(self.scratch(value)).lstrip(" :") for value in values]
        place = next((i for i, text in enumerate(texts) if wanted and text == " ".join(wanted.split())), None)
        if place is None:
            self.report("note-unclear", address, "The note does not hold the alternative text that the graphic itself has, so its lines cannot be told apart. Put the graphic in with ![alternative text](file) and its caption in italics below.", line=line)
            return True
        if len(node.children) > 1:
            self.report("note-unclear", address, "Only the first paragraph of a note belongs to the graphic, and what follows would vanish. Take it out of the quotation.", line=line)
            return True
        figure = SubElement(parent, "figure", {"data-line": str(line)})
        SubElement(figure, "img", {"src": address, "alt": texts[place], "data-line": str(line)})
        if place + 1 < len(values) and texts[place + 1]:
            caption = self.words(SubElement(figure, "figcaption"), values[place + 1], line + place + 1)
            caption.text = (caption.text or "").lstrip(" :")
        return True

    def scratch(self, nodes):
        element = Element("span")
        self.plain(element, nodes)
        return element

    # The whole text

    def document(self, root):
        for node in root.children:
            if node.type == "footnote_block":
                self.footnotes = {child.meta["id"]: child for child in node.children}
        items = self.take_title(self.items(root.children))
        shift = 1 if any(is_heading(item, 1) for item in items) else 0
        stack = [(1, 1, self.source.body)]  # Level as it looks, level in the PDF, element.
        waiting = []
        flat = []

        def flush():
            self.level = stack[-1][1]
            self.flow(stack[-1][2], flat)
            flat.clear()

        for item in items:
            if not is_heading(item):
                flat.append(item)
                continue
            # Instructions right before a heading belong to it, so they stand beside its section.
            while flat and isinstance(flat[-1], Instruction):
                waiting.insert(0, flat.pop())
            flush()
            looks = min(int(item.tag[1]) + shift, 6)
            while stack[-1][0] >= looks:
                stack.pop()
            level = min(stack[-1][1] + 1, 6)
            for instruction in waiting:
                stack[-1][2].append(as_element(instruction))
            waiting.clear()
            section = SubElement(stack[-1][2], "section", {"data-level": str(looks)})
            self.heading(section, item, looks, level)
            stack.append((looks, level, section))
        flush()
        self.number_headings(self.source.body)
        if self.source.title is not None:
            self.slugs.setdefault(slug(text_of(self.source.title)), "title")
            self.resolve_links(self.source.title)
        self.resolve_links(self.source.body)

    def take_title(self, items):
        """The first heading of level 1 is the title, unless the settings name another one."""
        index = next((i for i, item in enumerate(items) if is_heading(item, 1)), None)
        if index is None:
            self.title_words()
            return items
        line, content = items[index].map[0] + 1, items[index].children[0].children
        if self.source.title is None:
            self.source.title = self.words(Element("span"), content, line)
        else:
            self.title_words()
            if text_of(self.scratch(content)) != text_of(self.source.title):
                return items
        self.slugs.setdefault(slug(text_of(self.source.title)), "title")
        return items[:index] + items[index + 1 :]

    def title_words(self):
        if self.source.title is not None:
            self.source.texts.append((text_of(self.source.title), 1))

    def heading(self, section, node, looks, level):
        line = node.map[0] + 1
        attributes = {"id": f"s{len(self.slugs) + 1}", "data-line": str(line)}
        if looks != level:
            attributes["data-level"] = str(looks)
        element = self.words(SubElement(section, f"h{level}", attributes), node.children[0].children, line)
        text = text_of(element)
        if looks != level:
            self.source.findings.append(warn("heading-skipped", text, f"This heading skips a level. It looks as written, and the PDF calls it level {level}.", line))
        name = free = slug(text)
        count = 0
        while free in self.slugs:
            count += 1
            free = f"{name}-{count}"
        self.slugs[free] = attributes["id"]

    def number_headings(self, parent, prefix=None):
        """Marks headings such as "2.1 Paint". A number counts when it continues the one above it, or a sequence."""
        sections = [child for child in parent if child.tag == "section"]
        found = [NUMBER.match(section[0].text or "") for section in sections]
        parts = [match.group(1).split(".") if match else None for match in found]
        for i, match in enumerate(found):
            number = None
            if match:
                path = parts[i]
                neighbours = [parts[k] for k in (i - 1, i + 1) if 0 <= k < len(parts) and parts[k]]
                in_sequence = any(other[:-1] == path[:-1] and abs(int(other[-1]) - int(path[-1])) == 1 for other in neighbours)
                starts = len(path) > 1 or match.group(2) or (parts[0] and parts[0] == ["1"])
                if (prefix and path[:-1] == prefix.split(".")) or (in_sequence and starts):
                    number = match.group(1)
                    sections[i][0].set("data-number", number)
                    sections[i][0].set("data-cut", str(match.end()))
            self.number_headings(sections[i], number)

    def resolve_links(self, root):
        for parent in list(root.iter()):
            for link in [child for child in parent if child.tag == "a" and child.get("href", "").startswith("#")]:
                target = self.slugs.get(unquote(link.get("href")[1:]).lower())
                if target:
                    link.set("href", f"#{target}")
                    continue
                self.source.findings.append(warn("link-unknown", link.get("href"), "No heading has this name, so it became plain text.", int(link.get("data-line"))))
                link.tag = "span"
                link.attrib.clear()


def is_heading(item, level=None):
    return isinstance(item, SyntaxTreeNode) and item.type == "heading" and (level is None or item.tag == f"h{level}")


def as_element(instruction):
    values = {f"set-{name}": value for name, value in instruction.values.items()}
    return Element("x-doc", {"name": instruction.name, "line": str(instruction.line), **values})


def slug(text):
    """The name of a heading in links, as GitHub and most editors build it."""
    return re.sub(r"\s", "-", re.sub(r"[^\w\s-]", "", text.lower()).strip())


def trimmed(nodes):
    """Without empty text at both ends."""
    nodes = list(nodes)
    while nodes and nodes[0].type == "text" and not nodes[0].content.strip():
        nodes.pop(0)
    while nodes and nodes[-1].type == "text" and not nodes[-1].content.strip():
        nodes.pop()
    return nodes


def split_images(nodes):
    """The images a paragraph consists of, and the caption that stands on the line below them."""
    end = 0
    for i, node in enumerate(nodes):
        if node.type == "image" or (node.type == "link" and node.children and all(child.type == "image" for child in node.children)):
            end = i + 1
        elif node.type != "softbreak" and (node.type != "text" or node.content.strip()):
            break
    if not end:
        return [], []
    rest = trimmed(nodes[end:])
    if not rest:
        return nodes[:end], []
    if rest[0].type == "softbreak" and is_caption(rest[1:]):
        return nodes[: end + 1], rest[1:]
    return [], []


def is_caption(nodes):
    """In italics as a whole, or with a numbered label in bold. graphics-in-text.md defines both forms."""
    nodes = trimmed(nodes)
    if not nodes:
        return False
    if nodes[0].type == "em":
        return len(nodes) == 1
    label = nodes[0].type == "strong" and "".join(child.content for child in nodes[0].children if not child.children)
    return bool(label and re.search(r"\d", label))


def inline_markdown(source, text, line):
    """The value of a setting, which may be formatted like a line of text."""
    element = Element("span")
    builder = Builder(source, None)
    builder.inline(element, SyntaxTreeNode(parser().parseInline(text)).children[0].children, line)
    builder.resolve_links(element)
    for parent in list(element.iter()):
        for image in [child for child in parent if child.tag == "img"]:
            builder.report("setting-invalid", image.get("src"), "The text of a setting holds no picture.", line=line)
            image.tag = "span"
            image.attrib.clear()
    return element


def read_source(text, describe=lambda address: None):
    """`describe` gives the alternative text that a graphic of the project carries itself."""
    source = Source()
    text = text.removeprefix("\ufeff").replace("\r\n", "\n").replace("\r", "\n")
    rest = read_settings(source, text)
    environment = {}
    tokens = parser().parse(rest, environment)
    for name, number in environment.get("footnotes", {}).get("refs", {}).items():
        if number == -1:
            source.findings.append(block("footnote-unused", f"[^{name[1:]}]", "This footnote is never mentioned in the text, so it would be missing in the PDF."))
    Builder(source, describe).document(SyntaxTreeNode(tokens))
    source.findings.sort(key=lambda f: f.get("line", 0))
    return source
