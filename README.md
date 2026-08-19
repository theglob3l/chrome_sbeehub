# Spelling Bee Buddy — Chrome extension (Manifest V3)

Companion for the [NYT Spelling Bee](https://www.nytimes.com/puzzles/spelling-bee). Sidebar hints, two-letter lists, definition-style clues, and progress — data from **[Spelling Bee Hub](https://sbeehub.com/)**.

Not affiliated with the New York Times.

## Install

- **Chrome Web Store:** [Spelling Bee Buddy](https://chromewebstore.google.com/detail/mgjnofcbfmommbpglfapdbgdffgkofnk)
- **Product page:** [https://sbeehub.com/spelling-bee-buddy/](https://sbeehub.com/spelling-bee-buddy/)

Pin the extension, then open the official NYT hive. The helper only injects on that puzzle URL.

## Spelling Bee Hub

Use the website when you want the full board, not only the sidebar:

| Tool | URL |
| --- | --- |
| Spelling Bee Hub | [https://sbeehub.com/](https://sbeehub.com/) |
| Today’s answers | [https://sbeehub.com/spelling-bee-answers/](https://sbeehub.com/spelling-bee-answers/) |
| Hints (spoiler-light) | [https://sbeehub.com/spelling-bee-hints/](https://sbeehub.com/spelling-bee-hints/) |
| Extension landing | [https://sbeehub.com/spelling-bee-buddy/](https://sbeehub.com/spelling-bee-buddy/) |
| Privacy | [https://sbeehub.com/privacy/](https://sbeehub.com/privacy/) |
| NYT hints guide | [https://sbeehub.com/blog/spelling-bee-nyt-hints-and-free-help/](https://sbeehub.com/blog/spelling-bee-nyt-hints-and-free-help/) |

**[sbeehub.com](https://sbeehub.com/)** is unofficial fan help: live tools that follow today’s letters.

## Manifest V3

Service worker background, `chrome.action` icons, content script at `document_idle`. Host access is limited to `https://sbeehub.com/*` for puzzle JSON.

## Permissions

| Permission | Why |
| --- | --- |
| `storage` | Remember helper UI state |
| Host `https://sbeehub.com/*` | Fetch today’s hint payload (`/data/today.json`) |

The content script matches `*://www.nytimes.com/puzzles/spelling-bee*` only.

## Load unpacked

1. Clone this repository
2. `chrome://extensions` → Developer mode → **Load unpacked**

## Privacy

Hint data is requested from [https://sbeehub.com](https://sbeehub.com/). Policy: [https://sbeehub.com/privacy/](https://sbeehub.com/privacy/).

## License

Source for personal use. Puzzle content belongs to its owners.
