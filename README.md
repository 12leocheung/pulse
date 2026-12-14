# Pulse

The Pulse book and a small Pulse IDE that runs in the browser.

**Site:** https://12leocheung.github.io/pulse/

## What is here

| File | What it is |
|---|---|
| `index.html` | The Pulse Book: 80 chapters, from the first line to memory addresses. |
| `ide.html` | A browser editor for Pulse. Run examples without installing anything. |
| `pulse.js` | A small Pulse interpreter for the browser, used by the IDE. |
| `ml.pulse.js` | The `ml` library for the preview. Copied from `lib/ml.pulse`. |
| `PULSE_BOOK.md` | The book as Markdown text. |
| `test/pulse.test.js` | Tests for `pulse.js`. Run with `node --test test/pulse.test.js`. |

Every example in the book was built and run with the real Pulse compiler before
it was published. Each code box in the site has a **Try this example in the
IDE** link.

## The preview is not the compiler

`pulse.js` runs most of the language that the book teaches, in your browser. It
is a preview, so it can show a result immediately. It is **not** the Pulse
compiler.

The real compiler turns `.pulse` files into C11 and then into a fast native
executable. It is part of the Pulse Starter Kit, together with
`LANGUAGE_REFERENCE.md`.

The preview does not support:

- `match` patterns
- generators (`yield`)
- modules (`use`), except `ml`
- pointers, `memory.*`, `stack` and `heap`
- `file`, `directory` and `net` tools
- operator overloading
- integers larger than 2<sup>53</sup>

## Machine learning in the preview

The IDE can run `use ml -> nn` with small models. The page loads
`ml.pulse.js`, which holds the text of `lib/ml.pulse`, so the IDE needs no
server. Large models are slow here: the real compiler is much faster.

After you change `lib/ml.pulse`, copy it again:

```
python tools/sync_site_library.py
```

## Run the site on your computer

Open `index.html` in a browser. No server and no build step are needed. The
pages work offline.

## Licence

Educational use. The language and the book are part of the Pulse Starter Kit.
