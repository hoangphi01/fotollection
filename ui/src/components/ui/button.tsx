import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"
import { Slot } from "radix-ui"
import { fitChildren } from "@/components/forms/fit-children"

const buttonVariants = cva(
  "group/button inline-flex max-w-full shrink-0 items-center justify-center rounded-lg border border-transparent bg-clip-padding text-sm font-medium whitespace-nowrap motion-control outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 active:not-aria-[haspopup]:translate-y-px disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-icon",
  {
    variants: {
      variant: {
        // Raised (FR-099, STYLE_RULE §4 "Depth"): a lip in a shade of the button's own colour.
        // While held, every button but a red one or a link is the theme's colour pressed in, and
        // rises again on release, so a press is always seen (owner, 2026-11-08). The press keeps the
        // fast pace on `ease-enter` (most of the colour in the first 40 ms, so a quick click shows it;
        // a cut with no motion felt jerky) and the release `ease-move`, as every control. Marked important: in dark,
        // `dark:bg-secondary` and `dark:hover:bg-muted` weigh as much or more and come later. Ghost and link
        // stay flat at rest.
        default: "bg-primary text-primary-foreground [--face:var(--primary)] raised hover:bg-primary-deep active:bg-pressed! active:text-primary-foreground! active:pressed-in! active:ease-enter aria-pressed:bg-pressed aria-pressed:pressed-in",
        // RollSense's own button (FR-141, owner 2026-11-18): its colour, raised as every button;
        // pressed in the same way as every button, in its own colour, while its view is shown.
        // Its shade is its deep violet, so the lip and the pressed hollow never turn teal; pressed,
        // the face sinks to the lip's violet and the hollow takes a near-black violet, so it reads
        // as pushed in on its own dark colour (owner, 2026-11-18: "pressed must sink"). The pressed
        // face is also `--face`, so `pressed-in` shades from the colour shown: shaded from the
        // lighter resting violet, the hollow matched the face and the ring was lighter, so it read flat.
        sense:
          "bg-sense text-white [--face:var(--sense)] [--shade:var(--sense-lip)] raised hover:bg-[color-mix(in_oklch,var(--sense),var(--sense-lip)_35%)] active:[--face:color-mix(in_oklch,var(--sense),var(--sense-lip)_50%)]! active:bg-(--face)! active:[--shade:var(--sense-hollow)] active:pressed-in! active:ease-enter aria-pressed:[--face:color-mix(in_oklch,var(--sense),var(--sense-lip)_50%)] aria-pressed:bg-(--face) aria-pressed:[--shade:var(--sense-hollow)] aria-pressed:pressed-in",
        outline:
          "border-border bg-card [--face:var(--card)] raised hover:bg-muted hover:text-foreground active:bg-pressed! active:text-primary-foreground! active:pressed-in! active:ease-enter aria-expanded:bg-muted aria-expanded:text-foreground dark:border-input dark:bg-secondary dark:[--face:var(--secondary)] dark:hover:bg-muted",
        secondary:
          "bg-secondary text-secondary-foreground [--face:var(--secondary)] raised hover:bg-[color-mix(in_oklch,var(--secondary),var(--foreground)_5%)] active:bg-pressed! active:text-primary-foreground! active:pressed-in! active:ease-enter aria-expanded:bg-secondary aria-expanded:text-secondary-foreground",
        ghost:
          "hover:bg-muted hover:text-foreground active:bg-pressed! active:text-primary-foreground! active:pressed-in! active:ease-enter aria-expanded:bg-muted aria-expanded:text-foreground dark:hover:bg-muted/50",
        // Red for anything that deletes, clears, removes or stops (owner, 2026-11-06; STYLE_RULE
        // §4 "Red"): the red badges' deep red in both themes, white ink, their burgundy lip,
        // deeper under the pointer; icon-only ones too (a tab's ✕ is a round one).
        destructive:
          "bg-danger-solid text-white [--face:var(--danger-solid)] [--lip-color:var(--danger-lip)] raised-lip active:not-aria-[haspopup]:raised-lip-pressed hover:bg-[color-mix(in_oklch,var(--danger-solid),black_25%)] focus-visible:border-destructive/40 focus-visible:ring-destructive/30",
        // An action on a coloured surface (a green or red notice): the theme's accent in dark,
        // where the wood stands out on green; the card's cream in light, where the teal accent
        // would sink into the green (owner, 2026-11-06). Raised as every button.
        "on-colour":
          "bg-card text-foreground [--face:var(--card)] raised hover:bg-muted active:bg-pressed! active:text-primary-foreground! active:pressed-in! active:ease-enter dark:bg-primary dark:text-primary-foreground dark:[--face:var(--primary)] dark:hover:bg-primary/90",
        link: "text-primary underline-offset-4 hover:underline",
      },
      size: {
        default:
          "h-control gap-1.5 px-2.5 has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2 touch:gap-2 touch:px-4 touch:has-data-[icon=inline-end]:pr-3 touch:has-data-[icon=inline-start]:pl-3",
        xs: "h-6 gap-1 rounded-[min(var(--radius-md),10px)] px-2 text-xs in-data-[slot=button-group]:rounded-lg has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&_svg:not([class*='size-'])]:size-3",
        sm: "h-control gap-1 rounded-[min(var(--radius-md),12px)] px-2.5 touch:px-3 text-xs in-data-[slot=button-group]:rounded-lg has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 touch:has-data-[icon=inline-end]:pr-2 touch:has-data-[icon=inline-start]:pl-2 [&_svg:not([class*='size-'])]:size-4",
        lg: "h-control gap-1.5 px-2.5 has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2 touch:gap-2 touch:px-4 touch:has-data-[icon=inline-end]:pr-3 touch:has-data-[icon=inline-start]:pl-3",
        icon: "size-control",
        "icon-xs":
          "size-6 rounded-[min(var(--radius-md),10px)] in-data-[slot=button-group]:rounded-lg [&_svg:not([class*='size-'])]:size-3",
        "icon-sm":
          "size-control rounded-[min(var(--radius-md),12px)] in-data-[slot=button-group]:rounded-lg",
        "icon-lg": "size-control",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  children,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }) {
  const Comp = asChild ? Slot.Root : "button"

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    >
      {/* Words fit in three steps: whole, a step smaller, cut with a hint (FR-125); `max-w-full`
          keeps a button sized by its words inside its card, so they have a room to fit. */}
      {asChild ? children : fitChildren(children)}
    </Comp>
  )
}

export { Button, buttonVariants }
