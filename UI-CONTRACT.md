# 動詞日和 · Paper

Load `ui-design-tokens.css?v=paper1` once in the head of each learning page. It has no script, fonts, network, storage, router or version migration. In `bunpo.html` the head is implicit: place the link before `<header>`. Other routes have a closing head. Keep media and data files independently versioned.

## Design

- One task, one prominent indigo action. Use cream as the page, paper as the study surface. Separate subsections with space and hairlines rather than a new card around each number, control or sentence. A terracotta label is an editorial cue, not an error. Feedback needs words and not just color.
- Use `var(--db-serif)` for a large Japanese headword, `var(--db-ja)` for readings and examples, and `var(--db-sans)` for controls. Mark Japanese text with `lang="ja"`. Preserve ruby, visible readings when needed and the teaching color system. Touch targets ≥44 CSS px. Text fields ≥16px on mobile. Don't disable zoom.
- On cream: ink 13.28:1, muted 5.66:1, indigo 8.48:1, terracotta 5.43:1, focus 7.09:1. White on indigo 9.08:1. Use `--db-stroke` (3.66:1) for a boundary that identifies a control; `--db-border` is only a decorative line.
- Use semantic tokens on the page's own selectors. Optional: `.db-title`, `.db-word`, `.db-caption`, `.db-stack`, `.db-actions`, `.db-action` with `data-tone="primary"` or `"quiet"`, and `.db-sr-only`. Disabled actions need native `disabled` or actual event guards. No generic rule should reveal a hidden answer, remove a focus indicator or reset a pressed/wrong state.
- Tokens are bright paper colors; they do not implicitly switch with the OS. If retaining a dark theme, pair a full foreground and background locally. Safari without cascade layers still gets all tokens, utilities and reduced-motion overrides. Layered defaults are additive. Explicit JS scroll animations must also respect `matchMedia('(prefers-reduced-motion: reduce)')`.

## Routes and state

| Destination | Relative URL | Notes |
|---|---|---|
| Home | `./` | Internal practice, verb library and mistakes are UI states, not hash routes. |
| N5 word cards | `n5.html` | Daily, group and spelling controls are distinct. |
| N4 word cards | `bunpo.html#four` | Leave `#word/b…` and `#four-study/b…[/spell]` to the N4 router. |
| Advanced words | `advanced.html?level=n3`, `?level=n2`, `?level=other` | Without a level the scope is all; a grammar hash does not select a word level. |
| N5 / N4 grammar | `bunpo.html#map` | Level choices filter the catalog. In-page `#studio/…` and `#learn/…` belong to the grammar router. |
| N3 / N2 grammar | `grammar-n32.html#n3`, `#n2`, `#mix` | A hash changes view. `#mix` starts a different activity. |
| Ten-point grammar | `grammar-group.html#n5` through `#n2` | No hash selects the remembered level, not a guaranteed unfinished session. |
| Tasks, mistakes, backup | `bunpo.html#today`, `#wrong`, `#plan` | Not a global count or complete backup of every independent word deck. |

A recent link is not proof of resumable work. Name it “上次打开” unless the corresponding session validates. Never derive an arbitrary navigation URL from saved string data. Do not bind another global click or keyboard handler to duplicate the owner page's handlers. A same-hash shortcut must validate origin, path **and** search before preventing a cross-page link. Native `pushState` and `replaceState` do not dispatch `hashchange`; let the existing N4 controller perform its own render.

Test first load, back, reload, IME Enter, a wrong answer and retry, and mobile dialog close. Test selections on both 390×844 and iPad-sized viewports. Entering practice must not reveal the answer through an image or caption. Preserve storage keys, course IDs, answer matching, safe-area padding and media version tags.
