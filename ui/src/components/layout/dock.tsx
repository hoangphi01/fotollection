// SPDX-License-Identifier: GPL-3.0-only
import type { ComponentProps, ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

/**
 * The phone's floating dock (MOBILE_STYLE_RULE §6.1, D-029 in the iOS repo): one raised card
 * that hugs its buttons and is centred above the home indicator, `bar` tall (6 + 44 + 6) with a
 * 16 px radius, the buttons' 10 plus the inset. Only the bar is raised; its tools are flat.
 */
export function Dock({ label, children, className, ...props }: ComponentProps<'div'> & { label: string }) {
  return (
    <div
      role="toolbar"
      aria-label={label}
      data-dock
      className={cn(
        'fixed inset-x-0 bottom-[max(calc(var(--safe-bottom)+2px),8px)] z-40 mx-auto flex h-bar w-fit max-w-[calc(100%-1rem)] items-center gap-2 rounded-[1rem] border bg-card px-1.5 lifted',
        className,
      )}
      {...props}
    >
      {children}
    </div>
  )
}

/** A hairline between the dock's groups; below 330 px only the 8 px gap stays. */
export function DockDivider() {
  return <span aria-hidden className="h-6 w-px shrink-0 bg-border max-[330px]:hidden" />
}

type DockButtonProps = Omit<ComponentProps<typeof Button>, 'children'> & {
  /** The tool's name: its accessible label, never shown on the phone's dock (D-018). */
  label: string
  icon: ReactNode
  /** A toggle that is on. */
  pressed?: boolean
  /** The tool's sheet is open. */
  open?: boolean
  /** Wide (60), for the chip and Export; else a square control. */
  wide?: boolean
  children?: ReactNode
}

/**
 * A tool of the dock: flat, icon only (22 px, the `icon` size), the desktop's 10 px corners;
 * open or on, a muted face pressed in with its icon in the accent (D-030). The 48 px hit box
 * reaches past its 44 px face, still inside the dock.
 */
export function DockButton({ label, icon, pressed, open, wide, variant = 'ghost', className, children, ...props }: DockButtonProps) {
  const on = pressed === true || open === true
  return (
    <Button
      variant={variant}
      aria-label={label}
      aria-pressed={pressed}
      aria-expanded={open}
      className={cn(
        "relative h-control rounded-lg after:absolute after:-inset-0.5 after:content-['']",
        wide ? 'w-15 gap-0.5' : 'w-control',
        on && variant === 'ghost' && 'bg-muted! [--face:var(--muted)] pressed-in [&_svg]:text-primary',
        className,
      )}
      {...props}
    >
      {icon}
      {children}
    </Button>
  )
}
