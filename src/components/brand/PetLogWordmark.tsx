import { cn } from '@/lib/utils'

/**
 * The wordmark: "Pet" in the light weight and ink colour, "Log" in the bold
 * weight and the second (accent) colour. This is real text in the app font —
 * two spans sharing one line box, no scale/skew — so it stays crisp at the
 * 16–20 px nav size and still reads when the colours collapse to greyscale
 * because the weight contrast carries the split.
 *
 * The parent link/heading supplies the accessible name and the target.
 */
export function PetLogWordmark({ className }: { className?: string }) {
  return (
    <span
      data-testid="petlog-wordmark"
      // A logo rendered as text: one accessible name, never "Pet" + "Log".
      role="img"
      aria-label="PetLog"
      className={cn('inline-flex items-baseline leading-none tracking-[-0.01em]', className)}
    >
      <span data-testid="wordmark-pet" className="text-wordmark-pet font-normal">
        Pet
      </span>
      <span data-testid="wordmark-log" className="text-wordmark-log font-bold">
        Log
      </span>
    </span>
  )
}
