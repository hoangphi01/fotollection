// SPDX-License-Identifier: GPL-3.0-only
import { CalendarX2, Info, MapPinCheck, MapPinOff } from 'lucide-react'
import { memo, useState, type MouseEvent } from 'react'
import { useTranslation } from 'react-i18next'
import type { PhotoSummary } from '@/ipc/bindings'
import { CullBadges } from '@/features/culling/cull-badges'
import { formatCapture } from '@/lib/format'
import { thumbUrl } from '@/lib/photo-url'
import { cn } from '@/lib/utils'
import { BasketBadge } from './basket-badge'
import { RawBadge } from './raw-badge'
import { TickCircle } from './tick-circle'

type ThumbTileProps = {
  photo: PhotoSummary
  version: number
  /** Bumps when another project replaces the library (photo ids are reused). */
  generation: number
  size: number
  selected: boolean
  /** Select mode (FR-050): a tick circle on every photo; `checked` when ticked. */
  selectMode?: boolean
  checked?: boolean
  /** Its right-click menu is open (FR-148): framed as the selected one, so the target shows. */
  menuOpen?: boolean
  onSelect: (event: MouseEvent) => void
  onOpen: () => void
  /** The pointer is over this photo (for Quick-preview, FR-059). */
  onHover?: (over: boolean) => void
}

/** One grid cell: skeleton + spinner until the thumbnail arrives, then a fade-in. */
export const ThumbTile = memo(function ThumbTile({
  photo,
  version,
  generation,
  size,
  selected,
  selectMode = false,
  checked = false,
  menuOpen = false,
  onSelect,
  onOpen,
  onHover,
}: ThumbTileProps) {
  const { t } = useTranslation()
  // Stays true across T0 → T1 upgrades, so the sharper image swaps in without flashing.
  const [loaded, setLoaded] = useState(false)

  return (
    <button
      type="button"
      data-photo={photo.id}
      data-hint={`${photo.fileName} · ${formatCapture(photo.capture)}`}
      onClick={onSelect}
      onDoubleClick={selectMode ? undefined : onOpen}
      onMouseEnter={() => onHover?.(true)}
      onMouseLeave={() => onHover?.(false)}
      aria-pressed={selectMode ? checked : undefined}
      className={cn(
        'group relative shrink-0 overflow-hidden rounded-md bg-muted outline-none',
        // The selected photo is framed in the theme colour (teal in light, wood in dark);
        // in select mode, the ticked ones are.
        ((selectMode ? checked : selected) || menuOpen) && 'ring-[3px] ring-primary ring-offset-2 ring-offset-background',
      )}
      style={{ width: size, height: size }}
    >
      {!loaded && (
        // A skeleton only, the shape of what comes (FR-100): a spinner on it said the same twice.
        <div className="absolute inset-0 animate-pulse bg-muted" />
      )}
      <img
        src={thumbUrl(photo.id, version, generation, photo.look)}
        alt=""
        loading="lazy"
        decoding="async"
        draggable={false}
        onLoad={() => setLoaded(true)}
        style={photo.rotation ? { transform: `rotate(${photo.rotation * 90}deg)` } : undefined}
        className={cn(
          'size-full object-cover motion-fade duration-(--motion-slow)',
          !loaded ? 'opacity-0' : photo.flag === 'reject' ? 'opacity-35' : 'opacity-100',
        )}
      />
      <CullBadges rating={photo.rating} flag={photo.flag} className="absolute top-1 left-1" />
      <div className="absolute inset-x-0 bottom-0 flex items-center gap-1 bg-gradient-to-t from-stage-chip to-transparent px-1.5 pt-4 pb-1 text-2xs text-stage-ink opacity-0 motion-fade group-hover:opacity-100 touch:opacity-100">
        <span className="truncate">{formatCapture(photo.capture)}</span>
      </div>
      {selectMode && (
        <TickCircle checked={checked} className="absolute right-1.5 bottom-1.5" />
      )}
      <div className="absolute top-1 right-1 flex gap-0.5">
        {photo.queue === 'print' && <BasketBadge />}
        {photo.raw && <RawBadge />}
        {photo.unusual && (
          <span
            className="rounded bg-stage-chip p-0.5 text-stage-ink"
            aria-label={t('library.unusual')}
            data-hint={t('library.unusual')}
          >
            <Info className="size-3" />
          </span>
        )}
        {photo.dateFromFile && (
          <span className="rounded bg-stage-chip p-0.5 text-stage-warn" role="img" aria-label={t('library.noCaptureDate')} data-hint={t('library.noCaptureDate')}>
            <CalendarX2 className="size-3" />
          </span>
        )}
        {photo.placeSource === 'borrowed' ? (
          <span className="rounded bg-stage-chip p-0.5 text-stage-ink" role="img" aria-label={t('library.placeBorrowed')} data-hint={t('library.placeBorrowed')}>
            <MapPinCheck className="size-3" />
          </span>
        ) : (
          photo.placeSource === null && (
            <span className="rounded bg-stage-chip p-0.5 text-stage-ink" role="img" aria-label={t('library.noLocation')} data-hint={t('library.noLocation')}>
              <MapPinOff className="size-3" />
            </span>
          )
        )}
      </div>
    </button>
  )
})
