# PetLog brand assets

`petlog-mark-source.jpg` is the owner-supplied artwork (1024×1024): the deep-green
tile, two sage smiles, two pale ears and the pale two-lobe nose. It is the single
source of truth — no hand-drawn or hand-fitted vector geometry ships.

## Exports

| Output | Size | Purpose |
| --- | --- | --- |
| `public/favicon-32.png` | 32×32 | browser tab (`<link rel="icon">`) |
| `public/apple-touch-icon.png` | 180×180 | iOS home screen |
| `public/icon-192.png` | 192×192 | web manifest + the in-app `PetLogMark` |
| `public/icon-512.png` | 512×512 | web manifest / install |

Every export is produced from `petlog-mark-source.jpg` with the tile's rounded
corners masked to transparency (radius **293 / 1024** px, measured from the
bitmap) and resized with Lanczos filtering. `petlog-mark-source-transparent.png`
is the 1024×1024 transparent-corner master, kept for re-exporting.

`src/components/brand/PetLogMark.tsx` paints the 192 px export as a CSS
background (not an `<img>`), so the local-only/no-photo contract in
`e2e/no-network.spec.ts` stays intact; `import.meta.env.BASE_URL` keeps the path
correct under the GitHub Pages sub-path. The dark chrome uses the same artwork
unchanged.

`docs/build/shots/petlog-icon-sizes.png` is the legibility sheet (16/32/180 px on
light and dark chrome, plus greyscale).
