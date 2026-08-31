# Access AI — Brand Assets

## The mark
Two converging strokes forming an open "A", bridged by a node at the peak — the strokes
read as "access" (a gateway/portal shape), the node reads as "AI" (the connection point
completing it). Blue gradient (`#2452E8` → `#5B7FE0`) matches the app's actual primary/
secondary tokens exactly, so nothing here is off-palette from the product itself.

Chosen deliberately over a generic icon (bolt, circuit-board, robot) — it's specific to
"access" + "AI" as concepts, not a stock symbol that could belong to any AI product.

## Files

| File | Use |
|---|---|
| `icon.svg` | Source vector — edit this if the mark ever needs to change, regenerate everything else from it |
| `favicon.ico` | Multi-resolution (16/32/48/64/128/256px) — drop in a site root or `app/favicon.ico` for Next.js App Router |
| `favicon-16x16.png`, `favicon-32x32.png` | Standard explicit-size favicon PNGs, referenced by most manifest/link-tag setups |
| `apple-touch-icon.png` (180×180) | iOS home-screen icon |
| `android-chrome-192x192.png`, `android-chrome-512x512.png` | Android/PWA manifest icons |
| `logo-full-light-bg.svg` / `.png` / `@2x.png` | Full horizontal lockup (mark + "Access AI" + "Gateway Platform" subtitle) for light backgrounds — headers, docs, decks |
| `logo-full-dark-bg.svg` / `.png` / `@2x.png` | Same lockup, white-on-translucent-tile version for dark or colored backgrounds |
| `logo-compact-light-bg.svg` / `.png` / `@2x.png` | Mark + "Access AI" only, no subtitle — for tight spaces (email signatures, narrow headers) |

## Already wired into the app
- `frontend/src/app/favicon.ico`, `icon.png`, `apple-icon.png` — Next.js App Router
  auto-detects these special filenames and serves them without any manual `<link>` tags.
- `frontend/src/components/common/Logo.tsx` — a `LogoMark`/`LogoTile` React component
  using the same SVG paths as `icon.svg`, rendered inline (no image request). Already
  swapped in for the generic `lucide-react` `Zap` icon that was previously placeholding
  the brand mark in `Sidebar.tsx`.
- `frontend/public/site.webmanifest` — linked from `layout.tsx`'s `<head>`, references
  the Android icons above.

## If you need a different size or format
Regenerate from `icon.svg` — don't scale the PNGs, they'll blur. Any SVG-to-PNG tool
works; if you have Python available:
```python
import cairosvg
cairosvg.svg2png(url='icon.svg', write_to='icon-1024.png', output_width=1024, output_height=1024)
```
