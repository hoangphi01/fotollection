// SPDX-License-Identifier: GPL-3.0-only
import { ArrowRight, Images } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { LanguageBackdrop, LanguagePage } from './language-page'

/** The pages a phone or tablet shows: the language, then where the photos come from. */
const TOUCH_PAGES = ['language', 'phone'] as const

/**
 * The welcome on a phone or tablet (FR-109; owner, 2026-12-01: "learn from Techcombank's
 * layout"): the chosen language's photo behind the whole screen, *Skip* at the top left, the
 * page's content in the middle, its title and words centred under it, dots for the pages and
 * *Next* at the bottom right, inside the safe areas. The desktop keeps the Settings frame.
 */
export function TouchWelcome({
  open,
  page,
  onPage,
  onClose,
}: {
  open: boolean
  page: number
  onPage: (page: number) => void
  onClose: () => void
}) {
  const { t } = useTranslation()
  const key = TOUCH_PAGES[page] ?? TOUCH_PAGES[0]
  const last = page === TOUCH_PAGES.length - 1

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent
        showCloseButton={false}
        className="inset-0 flex h-dvh w-full max-w-none translate-x-0 translate-y-0 flex-col gap-0 overflow-hidden rounded-none border-0 bg-stage p-0 ring-0 compact:overflow-hidden compact:p-0"
      >
        <LanguageBackdrop className="scale-110 blur-md brightness-50" />
        <div className="relative flex px-[16px] pt-[calc(var(--safe-top)+8px)]">
          <Button variant="outline" onClick={onClose}>
            {t('welcome.skip')}
          </Button>
        </div>
        <div className="relative flex min-h-0 flex-1 flex-col items-center justify-center gap-2 overflow-y-auto p-[16px]">
          {key === 'language' ? (
            <LanguagePage bare />
          ) : (
            <div className="grid aspect-square w-full max-w-60 place-items-center rounded-3xl border bg-background/40 backdrop-blur-lg backdrop-saturate-150 lifted">
              <Images aria-hidden className="size-24 text-stage-ink" strokeWidth={1.25} />
            </div>
          )}
        </div>
        {/* MOBILE_STYLE_RULE's numbers, not desktop units (the touch density scales those):
            a 16 px gutter, the safe area + 8, 8 between controls, body text 16, 8 px dots. */}
        <div className="relative flex flex-col items-center gap-2 px-[16px] pb-[calc(var(--safe-bottom)+8px)] text-center">
          <div className="flex flex-col items-center gap-1.5">
            <DialogTitle className="text-2xl font-semibold text-balance text-stage-ink">
              {t(`welcome.${key}.title`)}
            </DialogTitle>
            <DialogDescription className="max-w-sm text-sm leading-relaxed text-stage-ink-muted">
              {t(`welcome.${key}.text`)}
            </DialogDescription>
          </div>
          <div className="flex gap-1.5 py-[8px]" aria-hidden>
            {TOUCH_PAGES.map((p, i) => (
              <span key={p} className={i === page ? 'h-1.5 w-4.5 rounded-full bg-primary' : 'size-1.5 rounded-full bg-stage-ink-muted'} />
            ))}
          </div>
          <div className="flex w-full items-center">
            {page > 0 && (
              <Button variant="outline" onClick={() => onPage(page - 1)}>
                {t('welcome.back')}
              </Button>
            )}
            {last ? (
              <Button className="ml-auto" onClick={onClose}>
                {t('welcome.start')}
              </Button>
            ) : (
              <Button className="ml-auto" onClick={() => onPage(page + 1)}>
                {t('welcome.next')} <ArrowRight data-icon="inline-end" />
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
