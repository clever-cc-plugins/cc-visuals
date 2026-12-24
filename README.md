<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/clever-cc-plugins/.github/main/assets/logo-dark.svg" />
    <img src="https://raw.githubusercontent.com/clever-cc-plugins/.github/main/assets/logo.svg" width="220" alt="clever [cc] plugins" />
  </picture>
</p>

# <img src="assets/icon.svg" width="40" height="40" align="top" alt="" />&nbsp;cc-visuals

A [Claude Code](https://claude.ai/code) plugin that turns an idea or a text into finished visuals in your own design. You bring the message, and the plugin works out what to draw.

> [!NOTE]
> **In development.** The plugin has no skills yet and isn't in the marketplace, so there's nothing to install. Research comes first (see [Status](#status)).

---

## At a Glance

`cc-visuals` will be for people who publish regularly and don't want to prompt for every single image. You give it a topic, an idea, or a finished text. It decides what the image should say and which form suits that, draws it, checks the result, and saves files you can use as they are. Publishing stays with you.

The look comes from your project. A small design kit in your repo holds the colors, fonts, logo, and fixed frames. The frame stays the same from post to post, while the graphic inside it is designed anew for each message.

| Planned output           | What it is for                                                                                     |
| ------------------------ | -------------------------------------------------------------------------------------------------- |
| Self-contained posts     | A single image or a multi-page document that carries the message, created together with the text   |
| Decorative and og images | Images that attract attention: a central motif, often with a headline, for posts and link previews |
| Graphics for long texts  | Illustrations for articles and white papers, placed where they make a passage clearer              |
| Short videos             | Animated explainers from the same design kit                                                       |
| Documents and slides     | Designed PDFs and presentations                                                                    |

---

## Status

| Step                                                                                  | State   |
| ------------------------------------------------------------------------------------- | ------- |
| Idea and decisions so far ([docs/skill-ideas.md](docs/skill-ideas.md))                | ✓       |
| Research on best practices ([docs/research-prompts](docs/research-prompts/README.md)) | ongoing |
| Plugin design                                                                         | ─       |
| First version: design kit and self-contained posts                                    | ─       |

---

## Installation

Once the first version is out, the plugin will be installed through the family's marketplace:

```
/plugin marketplace add clever-cc-plugins/marketplace
/plugin install cc-visuals@clever-cc-plugins
```

---

## Contributing

Issues are welcome, and so are ideas at this early stage. Please open an issue before you send a pull request so we can agree on the approach.

---

## License

[MIT](LICENSE), Copyright (c) 2026 Michael van Laar

---

<p align="center">
  Part of the <a href="https://github.com/clever-cc-plugins">clever-cc-plugins</a> family · <a href="https://github.com/clever-cc-plugins/marketplace">marketplace</a> · <a href="https://github.com/clever-cc-plugins/cc-config">cc-config</a> · <a href="https://github.com/clever-cc-plugins/cc-concept">cc-concept</a> · <a href="https://github.com/clever-cc-plugins/cc-content">cc-content</a> · <a href="https://github.com/clever-cc-plugins/cc-career">cc-career</a> · <a href="https://github.com/clever-cc-plugins/cc-coach">cc-coach</a> · <a href="https://github.com/clever-cc-plugins/cc-handoff">cc-handoff</a> · <a href="https://github.com/clever-cc-plugins/cc-chime">cc-chime</a> · <a href="https://github.com/clever-cc-plugins/cc-chef">cc-chef</a>
</p>
