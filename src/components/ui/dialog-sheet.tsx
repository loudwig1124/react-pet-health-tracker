/**
 * Responsive dialog surface (plan 13 P2): the committed centered
 * `DialogContent` from 768 px up, a full-width bottom sheet below.
 *
 * The desktop branch renders the exact same `DialogContent` element with the
 * exact same props and children as before, so the ≥768 px DOM is unchanged; the
 * sheet is additive and exists only while `useIsMobile()` is true. The sheet is
 * one scroll pane with a sticky footer, so a long form keeps its primary action
 * in reach, and the safe-area padding lives on the footer so a notched device
 * never clips the action. Every control in the sheet gets a 44 px minimum box
 * (plan 13 P3), scoped to the sheet only — desktop button/input sizes are
 * untouched.
 */
import type * as React from 'react'
import { cn } from 'cn'

import { DialogContent } from '@/components/ui/dialog'
import { SheetContent } from '@/components/ui/sheet'
import { useIsMobile } from '@/lib/hooks/useIsMobile'

type DialogSheetContentProps = React.ComponentProps<typeof DialogContent>

/**
 * Scoped to the sheet surface, never to a dialog: full width and bottom-anchored
 * (SheetContent's `side="bottom"`), one scroll pane (`overflow-y-auto`), the
 * footer pinned to the bottom of that pane, and 44 px controls.
 */
const SHEET_CLASSES = [
  'max-h-[calc(100svh-var(--safe-top)-8px)] gap-4 overflow-y-auto overscroll-contain rounded-t-2xl border-t p-4 pb-0',
  // The sheet's own close control is a touch target, not a 28 px icon.
  '[&>[data-slot=sheet-close]]:size-11',
  // The shared DialogFooter becomes the pinned action bar: full bleed, no
  // rounded bottom, safe-area padding inside the bar itself.
  '[&_[data-slot=dialog-footer]]:sticky [&_[data-slot=dialog-footer]]:bottom-0 [&_[data-slot=dialog-footer]]:z-10',
  '[&_[data-slot=dialog-footer]]:mx-[-1rem] [&_[data-slot=dialog-footer]]:mb-0 [&_[data-slot=dialog-footer]]:rounded-none',
  '[&_[data-slot=dialog-footer]]:bg-popover',
  '[&_[data-slot=dialog-footer]]:pb-[calc(0.75rem+var(--safe-bottom))]',
  // 44 px minimum for every control inside the sheet (plan 13 P2/P3).
  '[&_[data-slot=button]]:min-h-11',
  '[&_[data-slot=button][data-size^=icon]]:size-11',
  '[&_[data-slot=input]]:h-11',
  '[&_[data-slot=native-select]]:h-11',
  '[&_[data-slot=textarea]]:min-h-11',
].join(' ')

export function DialogSheetContent({ className, children, ...props }: DialogSheetContentProps) {
  const isMobile = useIsMobile()

  if (!isMobile) {
    return (
      <DialogContent className={className} {...props}>
        {children}
      </DialogContent>
    )
  }

  return (
    <SheetContent
      side="bottom"
      data-sheet="bottom"
      className={cn(SHEET_CLASSES, className)}
      {...props}
    >
      {children}
    </SheetContent>
  )
}
