// SPDX-License-Identifier: GPL-3.0-only
import { useRef, useState, type PointerEvent, type ReactNode } from 'react'
import { Dialog as DialogPrimitive } from 'radix-ui'
import { useTranslation } from 'react-i18next'
import { PartBoundary } from './part-boundary'
import { ScrollArea } from '@/components/ui/scroll-area'
import { cn } from '@/lib/utils'

/** How far a drag down must go to close the sheet. */
const CLOSE_DRAG = 96

type SheetProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: ReactNode
  /** One control at the header's end (a tab switch, Done). */
  trailing?: ReactNode
  /** Medium: its top at half the screen, not modal, the dock floating over it. Full: a task
   * from the safe area down, which hides the dock and carries its own `footer`. */
  detent?: 'medium' | 'full'
  /** A full sheet's Cancel and primary action. */
  footer?: ReactNode
  /** The cards, scrolling. */
  children: ReactNode
}

/**
 * The phone's sheet (MOBILE_STYLE_RULE §9, D-031 in the iOS repo), on the Radix Dialog the
 * desktop already uses: a grabber (36 × 5 in a 48 × 24 button), a 52 px header, then the same
 * cards as a desktop panel. Dragging it down or tapping the grabber closes it.
 */
export function Sheet({ open, onOpenChange, title, trailing, detent = 'medium', footer, children }: SheetProps) {
  const { t } = useTranslation()
  const medium = detent === 'medium'
  const [drag, setDrag] = useState(0)
  const start = useRef<number | null>(null)
  const down = (e: PointerEvent) => {
    start.current = e.clientY
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  const move = (e: PointerEvent) => {
    if (start.current !== null) setDrag(Math.max(0, e.clientY - start.current))
  }
  const up = () => {
    if (start.current === null) return
    start.current = null
    if (drag > CLOSE_DRAG) onOpenChange(false)
    setDrag(0)
  }
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange} modal={!medium}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Content
          data-sheet={detent}
          aria-describedby={undefined}
          // A tap on the dock is its own: its tool closes the sheet itself (MOBILE_STYLE_RULE §6.1).
          onInteractOutside={(e) => {
            const target = e.detail.originalEvent.target
            if (target instanceof Element && target.closest('[data-dock]')) e.preventDefault()
          }}
          onOpenAutoFocus={(e) => e.preventDefault()}
          style={drag ? { transform: `translateY(${drag}px)` } : undefined}
          className={cn(
            'fixed inset-x-0 bottom-0 z-30 flex flex-col rounded-t-[1rem] border-t bg-popover text-popover-foreground lifted-strong outline-none data-open:animate-in data-open:motion-in-slow data-open:slide-in-from-bottom data-closed:animate-out data-closed:motion-out-slow data-closed:slide-out-to-bottom',
            medium ? 'top-[50dvh]' : 'top-[calc(var(--safe-top)+0.5rem)] z-50',
          )}
        >
          <div className="shrink-0 touch-none" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
            <button
              type="button"
              data-grabber
              aria-label={t('touch.close')}
              onClick={() => onOpenChange(false)}
              className="mx-auto flex h-6 w-12 items-center justify-center"
            >
              <span className="h-1.25 w-9 rounded-full bg-muted-foreground/40" />
            </button>
            <div className="flex h-card-head items-center gap-2 px-4">
              <DialogPrimitive.Title className="min-w-0 flex-1 truncate text-base font-semibold">{title}</DialogPrimitive.Title>
              {trailing}
            </div>
          </div>
          <ScrollArea className="min-h-0 flex-1 [&>[data-slot=scroll-area-viewport]>div]:block!">
            {/* A medium sheet's last card scrolls clear of the dock floating over it. */}
            <div className={cn('space-y-block px-4 pt-2', medium ? 'pb-[calc(var(--safe-bottom)+var(--spacing-bar)+1rem)]' : 'pb-4')}>
              <PartBoundary part="panel">{children}</PartBoundary>
            </div>
          </ScrollArea>
          {footer && (
            <div className="flex shrink-0 items-center justify-between gap-2 border-t px-4 pt-2 pb-[max(var(--safe-bottom),0.5rem)]">{footer}</div>
          )}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  )
}
