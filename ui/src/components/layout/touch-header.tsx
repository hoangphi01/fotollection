// SPDX-License-Identifier: GPL-3.0-only
import type { ComponentProps, ReactNode } from 'react'
import { Button } from '@/components/ui/button'

/**
 * The phone's header (MOBILE_UI_PLAN §2.2): 56 px, 4 px under the safe area (its controls
 * 10 px from it, as the dock's are 8 over the home indicator), 16 px gutters, the
 * project's name over its count, then flat buttons. Nothing is raised at the top, so raised
 * means "act here" at the bottom, in the dock (D-030 in the iOS repo).
 */
export function TouchHeader({ title, detail, children }: { title: ReactNode; detail: ReactNode; children?: ReactNode }) {
  return (
    <header className="box-content flex h-14 shrink-0 items-center gap-2 px-4 pt-[calc(var(--safe-top)+0.25rem)]">
      <div className="min-w-0 flex-1">
        <div className="truncate text-base font-semibold">{title}</div>
        <div className="text-xs text-muted-foreground tabular-nums">{detail}</div>
      </div>
      {children}
    </header>
  )
}

/** A flat button of the phone's header: Select, ⋯ (and ‹ Home with Home, slice 2). */
export function HeaderButton(props: ComponentProps<typeof Button>) {
  return <Button variant="ghost" {...props} />
}
