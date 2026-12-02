import { cn } from '@/lib/utils'

/**
 * The PetLog mark — the owner's supplied artwork, shipped as an asset.
 *
 * The source is `docs/brand/petlog-mark-source.jpg` (1024×1024). Its tile
 * corners are masked to transparency and the result is exported at 32, 180,
 * 192 and 512 px (`public/favicon-32.png`, `apple-touch-icon.png`,
 * `icon-192.png`, `icon-512.png`) — the component below simply paints the
 * 192 px export, so there is no hand-fitted geometry to drift from the artwork.
 * The same-origin PNG is a CSS background (not an `<img>`), which keeps the
 * local-only/no-photo contract (`e2e/no-network.spec.ts`) intact.
 *
 * The mark is decorative beside the wordmark, so it is `aria-hidden` — the
 * brand link carries "PetLog — Home".
 */
export interface PetLogMarkProps {
  /** Rendered pixel size of the square mark. */
  size?: number
  className?: string
}

/** BASE_URL keeps the asset correct under the GitHub Pages sub-path. */
const MARK_URL = `${import.meta.env.BASE_URL}icon-192.png`

export function PetLogMark({ size = 32, className }: PetLogMarkProps) {
  return (
    <span
      data-testid="petlog-mark"
      aria-hidden="true"
      style={{
        width: size,
        height: size,
        backgroundImage: `url("${MARK_URL}")`,
      }}
      className={cn('inline-block shrink-0 bg-contain bg-center bg-no-repeat', className)}
    />
  )
}
