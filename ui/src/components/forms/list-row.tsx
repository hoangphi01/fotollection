// SPDX-License-Identifier: GPL-3.0-only
import { CheckIcon } from 'lucide-react'
import type { MouseEventHandler, ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { RemoveButton } from './danger-button'
import { FitText } from './fit-text'

/**
 * The look of a chosen row in any list, menu or dropdown (owner, 2026-11-06: one chosen style
 * everywhere): the accent wash, an accent outline inside and a deep lip (`row-chosen`). Rows
 * that are not a `ListRow` (the folder list's own buttons) take it from here, never by hand.
 */
export const CHOSEN_ROW = 'bg-accent font-medium text-accent-foreground row-chosen'

/**
 * One measure for every row of a list (owner, 2026-11-07: "the room between icon and words
 * is not the same"): 32 px, 8 px in from the side, the icon 16 px and 8 px before the words
 * in `text-sm`; the icon muted, in the accent on the chosen row. `ListRow` and the folder
 * list's own rows both take it from here.
 */
// Only the row's own icon (a direct child): never a checkbox's tick or a button inside it.
export const ROW_LAYOUT = 'gap-2 px-2 text-sm [&>svg]:size-icon! [&>svg]:shrink-0'
export const ROW_ICON = (chosen: boolean) => (chosen ? '[&>svg]:text-primary' : '[&>svg]:text-muted-foreground')
/** The row under the pointer: the ghost button's wash, so every list reacts the same. */
export const ROW_HOVER = 'motion-control hover:bg-muted dark:hover:bg-muted/50'

type ListRowProps = {
  /** A Lucide icon before the words; rows without one keep its room, so words line up. */
  icon?: ReactNode
  children: ReactNode
  /** What follows the words: keys (`Kbd`), a count. */
  trailing?: ReactNode
  chosen?: boolean
  /** How `aria-current` names the chosen row: a page (a section), a step, or true. */
  current?: 'page' | 'step' | 'true'
  muted?: boolean
  onClick: MouseEventHandler<HTMLButtonElement>
}

/**
 * One row of a list, a menu or a section list: 32 px as every control, an icon, the words,
 * what follows them, the chosen one marked the same way everywhere (Settings' sections, the
 * export presets, the compare views, History).
 */
export function ListRow({ icon, children, trailing, chosen = false, current = 'true', muted = false, onClick }: ListRowProps) {
  return (
    <Button
      variant="ghost"
      size="sm"
      aria-current={chosen ? current : undefined}
      className={cn(
        'w-full justify-start font-normal',
        ROW_LAYOUT,
        ROW_ICON(chosen),
        muted && 'text-muted-foreground',
        chosen && CHOSEN_ROW,
      )}
      onClick={onClick}
    >
      {icon ?? <span className="size-icon shrink-0" aria-hidden />}
      {/* Words fit as a button's do (FR-125); other content keeps the row's own cut. */}
      {typeof children === 'string' ? (
        <span className="flex min-w-0 flex-1 text-left">
          <FitText>{children}</FitText>
        </span>
      ) : (
        <span className="min-w-0 flex-1 truncate text-left">{children}</span>
      )}
      {trailing}
    </Button>
  )
}

/**
 * A `ListRow` with a red ✕ beside it that forgets the row (FR-077, FR-133: a saved or recent
 * address): the words on one line, the whole of them in the hint; one block, so every list of
 * things one may forget looks and spaces the same.
 */
export function RemovableRow({
  icon,
  children,
  hint,
  chosen = false,
  onClick,
  removeLabel,
  onRemove,
}: {
  icon: ReactNode
  children: ReactNode
  hint: string
  chosen?: boolean
  onClick: () => void
  removeLabel: string
  onRemove: () => void
}) {
  return (
    <div className="flex items-center gap-2">
      <div className="min-w-0 flex-1" data-hint={hint}>
        <ListRow icon={icon} chosen={chosen} onClick={onClick}>
          {children}
        </ListRow>
      </div>
      <RemoveButton iconOnly label={removeLabel} onClick={onRemove} />
    </div>
  )
}

/**
 * A row of a list that is ticked, many at once (RollSense's groups, FR-141; owner, 2026-11-18):
 * a `ListRow`'s measure with its checkbox where the icon goes, as the folder list's rows in
 * select mode, and what follows the words (a count).
 */
export function CheckRow({ checked, trailing, onToggle, children }: { checked: boolean; trailing?: ReactNode; onToggle: () => void; children: ReactNode }) {
  return (
    <Button
      variant="ghost"
      size="sm"
      role="checkbox"
      aria-checked={checked}
      className={cn('w-full justify-start font-normal', ROW_LAYOUT, ROW_HOVER)}
      onClick={onToggle}
    >
      {/* The checkbox's look only: a control inside the row's button would nest two (axe). */}
      <span
        aria-hidden
        className={cn(
          'flex size-4 shrink-0 items-center justify-center rounded-[4px] border sunken motion-control [&>svg]:size-3.5',
          checked ? 'border-primary bg-primary text-primary-foreground' : 'border-input dark:bg-input/30',
        )}
      >
        {checked && <CheckIcon />}
      </span>
      <span className="min-w-0 flex-1 truncate text-left">{children}</span>
      {trailing}
    </Button>
  )
}

/**
 * The rows of one list or menu, 4 px apart (STYLE_RULE §4, one spacing for every list: the
 * folder list, Settings' sections, the export presets, History, the compare menu).
 */
export function ListRows({ children, as: Tag = 'div' }: { children: ReactNode; as?: 'div' | 'ul' | 'nav' }) {
  return <Tag className="flex flex-col gap-1">{children}</Tag>
}
