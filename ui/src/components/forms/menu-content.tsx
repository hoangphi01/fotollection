// SPDX-License-Identifier: GPL-3.0-only
import { ChevronRight } from 'lucide-react'
import { useRef, useState, type ComponentProps, type ReactNode } from 'react'
import { Kbd } from '@/components/ui/kbd'
import { Popover, PopoverAnchor, PopoverContent } from '@/components/ui/popover'
import { ListRow, ListRows } from './list-row'

/** A menu's box: as wide as its longest row, 192 to 320 px, never taller than the room the
 * window has (it scrolls in a window too low for it). */
const MENU_BOX = 'w-max max-w-80 min-w-48 p-1 max-h-(--radix-popover-content-available-height) overflow-y-auto'

/**
 * A menu (a ⋯, a right click, a toolbar's arrow; owner, 2026-11-08: "too long, too narrow, the
 * buttons too low"): as wide as its longest row, at least 192 px, at most 320; its rows are
 * `ListRow`s and a red `RemoveButton wide`, every one 32 px as every control (STYLE_RULE §4).
 * One block for every menu, so none is sized by hand.
 */
export function MenuContent({
  align = 'start',
  side,
  children,
}: {
  align?: ComponentProps<typeof PopoverContent>['align']
  /** `right` for a menu at a point: its top at the pointer, moved up as a whole when the window
   * has no room below, as a system's context menu (never flipped above, past the title bar). */
  side?: ComponentProps<typeof PopoverContent>['side']
  children: ReactNode
}) {
  return (
    <PopoverContent align={align} side={side} sideOffset={side === 'right' ? 2 : undefined} className={MENU_BOX}>
      <ListRows>{children}</ListRows>
    </PopoverContent>
  )
}

/** A hairline between a menu's groups of actions, as Lightroom's (FR-117). */
export function MenuSeparator() {
  return <div role="separator" className="my-1 h-px bg-border" />
}

/** A row's keys, dim at its end (owner, 2026-11-29: shown as Lightroom shows them), the same
 * keys as the menu bar and the manual's table. */
export function MenuKeys({ keys }: { keys: readonly string[] }) {
  return (
    <span className="ml-auto flex shrink-0 gap-0.5 pl-4">
      {keys.map((k) => (
        <Kbd key={k}>{k}</Kbd>
      ))}
    </span>
  )
}

/**
 * A row that opens a second menu beside it (FR-117: a submenu only where a choice has many
 * values, one level deep): on the pointer resting on it, a click, Enter or →; ← and Esc close
 * it. Its rows are `ListRow`s, as a menu's.
 */
export function MenuSub({ icon, label, children }: { icon: ReactNode; label: string; children: ReactNode }) {
  const [open, setOpen] = useState(false)
  const row = useRef<HTMLDivElement>(null)
  const byKey = useRef(false)
  const timer = useRef<number | undefined>(undefined)
  const hold = () => window.clearTimeout(timer.current)
  // The pointer may cross a gap on its way to the submenu: it closes only once it stays out.
  const leave = () => {
    hold()
    timer.current = window.setTimeout(() => setOpen(false), 200)
  }
  const show = (key: boolean) => {
    hold()
    byKey.current = key
    setOpen(true)
  }
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverAnchor asChild>
        <div
          ref={row}
          data-slot="menu-sub"
          onPointerEnter={() => show(false)}
          onPointerLeave={leave}
          onKeyDown={(e) => {
            if (e.key === 'ArrowRight') {
              e.preventDefault()
              show(true)
            }
          }}
        >
          <ListRow icon={icon} trailing={<ChevronRight className="ml-auto size-icon text-muted-foreground" />} onClick={() => show(true)}>
            {label}
          </ListRow>
        </div>
      </PopoverAnchor>
      <PopoverContent
        side="right"
        align="start"
        sideOffset={2}
        className={MENU_BOX}
        onPointerEnter={hold}
        onPointerLeave={leave}
        // A key moves into the submenu; the pointer leaves the focus where it was.
        onOpenAutoFocus={(e) => !byKey.current && e.preventDefault()}
        onCloseAutoFocus={(e) => {
          e.preventDefault()
          if (byKey.current) row.current?.querySelector('button')?.focus()
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft') {
            e.preventDefault()
            setOpen(false)
          }
        }}
      >
        <ListRows>{children}</ListRows>
      </PopoverContent>
    </Popover>
  )
}
