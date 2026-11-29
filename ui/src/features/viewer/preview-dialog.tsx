// SPDX-License-Identifier: GPL-3.0-only
import { CalendarDays, CircleAlert, Clock, Crop, Download, Info, MapPin, Pipette, Printer, SlidersHorizontal, Star } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type MouseEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ClockMatchDialog } from '@/features/cameras/clock-match-dialog'
import { DatePlaceDialog } from '@/features/places/date-place-dialog'
import { CullControls } from '@/features/culling/cull-controls'
import { handleCullKey } from '@/features/culling/cull-keys'
import { CameraProfileEditor } from '@/features/frame/camera-profile-editor'
import { ResetButton } from '@/components/forms/danger-button'
import { ExportSection } from '@/features/export/export-section'
import { showExportDialog } from '@/features/export/use-export-dialog'
import type { ExportApi } from '@/features/export/use-export'
import { MOD } from '@/lib/platform'
import { SectionCard } from '@/components/layout/section-card'
import { PanelNote } from '@/components/layout/panel-note'
import { ErrorNotice, NoticeStack } from '@/components/layout/notice-stack'
import { MenuTarget } from '@/components/forms/row-menu'
import { PhotoMenu, type PhotoMenuTarget } from '@/features/library/photo-menu'
import { InspectorSection } from '@/components/layout/inspector-section'
import { KeyHints } from '@/components/layout/key-hints'
import { StageNav } from '@/components/layout/stage-nav'
import { StageSpinner } from '@/components/layout/stage-spinner'
import { sendTo } from './send-to'
import { useShownSrc } from './use-shown-src'
import { usePrefetch } from './use-prefetch'
import { PhotoFilmstrip } from './photo-filmstrip'
import { LookStrip } from '@/features/look/look-strip'
import { useLookPicker } from '@/features/look/use-looks'
import { PreviewToolbar } from './preview-toolbar'
import { setSettingsTarget } from '@/features/develop/settings-copy'
import { NavigatorCard } from './navigator-card'
import { HistoryCard } from './history-card'
import { PresetsCard } from '@/features/look/presets-card'
import { SideFoldedNote, SideHide } from './side-column'
import { useSideColumn } from './use-side-column'
import { HistogramCard } from './histogram-card'
import { CompareStage, type Compare, type CompareMode } from './compare-stage'
import { oneToOneScale } from './one-to-one'
import { useUiSettings } from '@/features/settings/use-ui-settings'
import { useGpuLook } from './use-gpu-look'
import { useHoldBefore } from './use-hold-before'
import { FrameSection } from '@/features/frame/frame-section'
import type { FontsApi } from '@/features/fonts/use-fonts'
import type { FrameConfigApi } from '@/features/frame/use-frame-config'
import { useIpcQuery, useLiveQuery } from '@/features/settings/use-ipc-query'
import {
  commands,
  type CullFilter,
  type PhotoId,
  type Queue,
  type PhotoSummary,
  type RenderSettings,
} from '@/ipc/bindings'
import { formatCaptureLong, formatNumber } from '@/lib/format'
import { previewUrl, sourceUrl } from '@/lib/photo-url'
import { CropEditor } from './crop-editor'
import { PhotoStampControls } from './photo-stamp-controls'
import { PhotoLookCards } from '@/features/look/photo-look-cards'
import { PhotoSummaryCard } from './photo-summary-card'
import { useCropDrag } from './use-crop-drag'
import { useSharpRegion } from './use-sharp-region'
import { useZoom } from './use-zoom'
import { ZoomControls } from './zoom-controls'
import { ownsArrowKeys } from '@/lib/keyboard'
import { reducedMotion } from '@/lib/motion'
import { cn } from '@/lib/utils'
import { ViewerFrame } from '@/components/layout/viewer-frame'
import { InspectorTabs } from '@/components/layout/inspector-tabs'
import { usePrintAdvice } from '@/features/print-advice/use-print-advice'
import { verdictOf } from '@/features/print-advice/verdict'
import { VerdictBadge } from '@/features/print-advice/verdict-badge'
import { PrintSizeCard } from '@/features/settings/print-size-card'
import { ValueRow } from '@/components/forms/field'
import { turnPrintSize } from '@/features/settings/turn-print-size'

type PreviewDialogProps = {
  photos: PhotoSummary[]
  index: number | null
  revision: number
  settings: RenderSettings | null
  onSettingsChange: (change: (current: RenderSettings) => RenderSettings) => void
  /** The shared settings changed in Rust ("Apply to all"); fetch them again. */
  onSettingsReload: () => void
  frame: FrameConfigApi
  fonts: FontsApi
  /** The same export job and destination as the settings panel (FR-055). */
  exporter: ExportApi
  filter: CullFilter
  onIndexChange: (index: number) => void
  onClose: () => void
  /** For the filmstrip's thumbnails (FR-090), as the gallery has them. */
  thumbVersions: { [id: number]: number }
  generation: number
  /** Whether ⌘Z and ⇧⌘Z can act, for the toolbar's buttons (FR-095). */
  canUndo: boolean
  canRedo: boolean
  /** Photos ticked in the gallery, for *Paste settings* (FR-097). */
  ticked: readonly PhotoId[]
}


/** The inspector's tabs (FR-095); Heal and Mask join beside Crop once built (FR-101, FR-102). */
type PanelTab = 'edit' | 'print' | 'info'
type InspectorTabValue = PanelTab | 'crop'

/** The stage's padding on both sides, in px (`p-8`, `viewer-frame.tsx`). */
const STAGE_PADDING = 64

const loadDetails = async (subject: string) => {
  const result = await commands.photoDetails(Number(subject))
  return result.status === 'ok' ? result.data : null
}

const loadGeometry = async (subject: string) => {
  const result = await commands.getCropGeometry(Number(subject), null)
  return result.status === 'ok' ? result.data : null
}

/**
 * Print preview in a dialog (FR-007): the Rust-rendered image on the left (exact crop and
 * stamp of the export) and an inspector on the right with capture details, print quality
 * (FR-026) and quick print settings.
 */
export function PreviewDialog({
  photos,
  index,
  revision,
  settings,
  onSettingsChange,
  onSettingsReload,
  frame,
  fonts,
  exporter,
  filter,
  onIndexChange,
  onClose,
  thumbVersions,
  generation,
  canUndo,
  canRedo,
  ticked,
}: PreviewDialogProps) {
  const { t } = useTranslation()
  // The filmstrip under the photo (FR-090), shown unless the user hid it.
  const { ui, update: updateUi } = useUiSettings()
  const photo = index === null ? undefined : photos[index]
  // The looks as a strip over the filmstrip, folding (FR-079, owner 2026-11-07); the card keeps
  // the amount and *Save as look*.
  const looks = useLookPicker(photo?.id, revision, undefined, true)
  // The photo copy, paste and reset act on (FR-097), while the develop view is open.
  const shownId = photo?.id
  useEffect(() => {
    if (shownId === undefined) return
    const target = { photo: shownId, collage: false }
    setSettingsTarget(target)
    return () => setSettingsTarget(null, target)
  }, [shownId])
  // The last photo's facts hold their place while the next one's load, so ← → never make
  // the inspector jump (STYLE_RULE §4); actions use the photo itself.
  const details = useLiveQuery(photo ? String(photo.id) : null, revision, loadDetails).data
  const [clockMatch, setClockMatch] = useState(false)
  const [datePlace, setDatePlace] = useState(false)
  const printSizes = useIpcQuery(commands.listPrintSizes)
  // The same sharp / acceptable / pixelated advice as the settings panel (FR-026).
  const advice = usePrintAdvice(photo?.id, settings)
  // The photo without its colour look (FR-079, FR-096): the button or the \ key turn it on and
  // off, as in Lightroom; another photo starts with its look.
  const [beforeOf, setBeforeOf] = useState<number | null>(null)
  const before = photo !== undefined && beforeOf === photo.id
  const toggleBefore = () => {
    setCompare('off')
    setBeforeOf(before || !photo ? null : photo.id)
  }
  // Lightroom's before / after views (FR-096), kept from photo to photo; the same key again
  // goes back to the photo alone.
  const [compare, setCompare] = useState<Compare>('off')
  const toggleCompare = (mode: CompareMode) => {
    setBeforeOf(null)
    setCompare((c) => (c === mode ? 'off' : mode))
  }
  // J: the photo's clipped pixels marked, blown red and blocked blue (FR-098), from Rust.
  const [clipping, setClipping] = useState(false)
  // W: the white-balance picker armed; the next click on the photo sets warmth and tint.
  const [picking, setPicking] = useState(false)
  const pickAt = (event: MouseEvent<HTMLImageElement>) => {
    const box = event.currentTarget.getBoundingClientRect()
    if (!photo || box.width === 0 || box.height === 0) return
    const fx = (event.clientX - box.left) / box.width
    const fy = (event.clientY - box.top) / box.height
    setPicking(false)
    void commands.pickWhiteBalance(photo.id, fx, fy)
  }
  // The crop editor has the photo: no hold, no drag (declared here, before both).
  const [cropping, setCropping] = useState(false)
  // Press and hold the photo: the original while held (owner, 2026-11-08, as the iPhone's
  // editor). Its preview starts loading at the press, kept here so it is not collected.
  const warmed = useRef<HTMLImageElement | null>(null)
  const hold = useHoldBefore(!!photo && !picking && !cropping && compare === 'off', () => {
    if (!photo) return
    const img = new Image()
    img.src = `${previewUrl(photo.id, revision)}&plain=1`
    warmed.current = img
  })
  const plain = before || hold.held
  const src = photo ? `${previewUrl(photo.id, revision)}${plain ? '&plain=1' : clipping ? '&clip=1' : ''}` : ''
  const { src: shownSrc, error: shownError } = useShownSrc(photo?.id, src)
  // The next photos load while this one is looked at (FR-091).
  usePrefetch(photos, index, !!photo && shownSrc === src)
  // While a colour slider is dragged, the look is drawn on the GPU (ADR-0039).
  // With the clipping marked, every step is Rust's own render, so the marks follow a slider.
  const { attach: attachGpu, active: onGpu } = useGpuLook(clipping ? undefined : photo?.id, revision, shownSrc === src)
  // The crop editor and the drag need this photo's geometry; the crop row only shows it.
  const geometryQuery = useLiveQuery(photo ? String(photo.id) : null, revision, loadGeometry)
  const geometry = geometryQuery.current
  const shownGeometry = geometryQuery.data
  // The stage mounts only when the preview opens, so it is kept in state, not a ref.
  const [stage, setStage] = useState<HTMLDivElement | null>(null)
  // Zoomed past the preview's pixels, the visible part comes again at full resolution.
  const [previewImg, setPreviewImg] = useState<HTMLImageElement | null>(null)
  // Percentages of the photo's own pixels, 100 % being 1:1 (FR-095).
  const zoom = useZoom(stage, `${photo?.id}:${cropping}`, oneToOneScale(geometry, previewImg))
  const sharp = useSharpRegion(previewImg, stage, zoom.view, photo?.id, revision, shownSrc === src && !plain ? shownSrc : null)
  // Without zoom, dragging the photo moves the crop (Crop to fill, or no frame).
  const cropDrag = useCropDrag(photo?.id, geometry, !picking && !cropping && compare === 'off' && !zoom.zoomed && !!geometry && !geometry.cropDisabled)
  // The hint and the cursor read the last answer, so the next photo never drops the *Drag to
  // frame* hint for a moment and the footer's lines never jump (owner, 2026-11-08); the drag
  // itself waits for this photo's geometry.
  const canDrag = compare === 'off' && !zoom.zoomed && !!shownGeometry && !shownGeometry.cropDisabled
  const startCrop = () => {
    setCompare('off')
    setCropping(true)
  }
  // The inspector's tab (FR-095): Crop is the crop editor itself, so it follows `cropping`.
  const [panelTab, setPanelTab] = useState<PanelTab>('edit')
  const inspectorTab: InspectorTabValue = cropping ? 'crop' : panelTab
  const openTab = (next: InspectorTabValue) => {
    if (next === 'crop') {
      if (geometry && !geometry.cropDisabled) startCrop()
      return
    }
    setCropping(false)
    setPanelTab(next)
  }

  const go = (delta: number) => {
    setCropping(false)
    if (index === null) return
    onIndexChange(Math.min(photos.length - 1, Math.max(0, index + delta)))
  }
  // A filmstrip click goes the way ← → go.
  const pick = (next: number) => {
    setCropping(false)
    onIndexChange(next)
  }
  // Leaving the crop editor hands the keyboard back, so ← → move between photos again.
  const contentRef = useRef<HTMLDivElement>(null)
  const exportRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!cropping) contentRef.current?.focus()
  }, [cropping])
  const canCrop = !!geometry && !geometry.cropDisabled
  // The develop view's layouts (FR-095): F fills the app window or goes back to the dialog,
  // and is kept; Tab hides the side columns for now, as in Lightroom.
  const windowed = ui.previewLayout === 'window'
  const toggleLayout = () => void updateUi({ previewLayout: windowed ? 'dialog' : 'window' })
  const [panels, setPanels] = useState(true)
  // Under 1400 px of window, three columns leave the photo too small: the left column hides,
  // and Tab or the toolbar brings it back beside the stage, the photo fitting between (FR-095).
  const { show: showSide, narrow, setOpen: setSideOpen, folded } = useSideColumn(windowed, panels)
  // Export as the card's button does (FR-093): the dialog, or at once after *Don't ask again*.
  // The progress shows in the Print tab's card, so it opens and comes into view.
  const toExport = () => {
    openTab('print')
    requestAnimationFrame(() => exportRef.current?.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'end' }))
    if (!photo) return
    if (ui.exportAsk || !ui.exportDestination)
      showExportDialog({ filter, count: 1, only: photo.id, ticked: [], collage: false, folderCount: 1 })
    else void exporter.exportPhotos(filter, 1, photo.id, false, false, [])
  }
  const onKeyDown = (event: KeyboardEvent) => {
    // A focused slider or field keeps its own arrow keys (the logo size, the caption…).
    if (cropping || ownsArrowKeys(event.target)) return
    const mod = event.metaKey || event.ctrlKey
    const key = event.key.toLowerCase()
    // Lightroom's ⌘[ ⌘] rotate and ⇧⌘E export (FR-095).
    if (mod && (event.key === '[' || event.key === ']')) {
      event.preventDefault()
      if (photo) void commands.rotatePhotos([photo.id], event.key === ']')
      return
    }
    if (mod && event.shiftKey && key === 'e') {
      event.preventDefault()
      toExport()
      return
    }
    // Tab only from the photo itself, so it still moves between the inspector's controls.
    if (event.key === 'Tab' && !mod && event.target === contentRef.current) {
      event.preventDefault()
      if (narrow) setSideOpen((o) => !o)
      else setPanels((p) => !p)
      return
    }
    // Lightroom's E for the edit panel; I for the photo's facts.
    if ((key === 'e' || key === 'i') && !mod && !event.altKey && !event.shiftKey) {
      event.preventDefault()
      openTab(key === 'e' ? 'edit' : 'info')
      return
    }
    if (key === 'f' && !mod && !event.altKey) {
      event.preventDefault()
      toggleLayout()
      return
    }
    if (zoom.onKey(event)) return
    // Delete marks to delete and goes on, as ↑ and ↓ do (FR-141).
    if ((event.key === 'Delete' || event.key === 'Backspace') && !mod && !event.altKey) {
      event.preventDefault()
      send('delete')
      return
    }
    if (handleCullKey(event, photo?.id)) event.preventDefault()
    else if (event.key === 'ArrowRight') go(1)
    else if (event.key === 'ArrowLeft') go(-1)
    else if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      event.preventDefault()
      send(event.key === 'ArrowUp' ? 'print' : 'aside')
    } else if (event.key === '\\' && !mod) toggleBefore()
    else if ((key === 'r' || key === 'c') && !mod && !event.altKey && canCrop) startCrop()
    // O lays the print size the other way (FR-120), where it can turn.
    else if (key === 'o' && !mod && !event.altKey && photo) {
      event.preventDefault()
      void turnPrintSize(photo.id)
    }
    // Y side by side, ⇧Y split, ⌥Y one above the other; by the key's place, as ⌥Y types a
    // letter of its own on a Mac.
    else if (event.code === 'KeyJ' && !mod && !event.altKey) {
      event.preventDefault()
      setClipping((on) => !on)
    } else if (event.code === 'KeyW' && !mod && !event.altKey) {
      event.preventDefault()
      setPicking((on) => !on)
    } else if (event.code === 'KeyY' && !mod) {
      event.preventDefault()
      toggleCompare(event.altKey ? 'topBottom' : event.shiftKey ? 'split' : 'sideBySide')
    }
  }

  const view = filter.queue ?? 'gallery'
  // A photo's right-click menu (FR-148), on the stage or a filmstrip tile, and what it failed.
  const [menuAt, setMenuAt] = useState<PhotoMenuTarget | null>(null)
  const [menuError, setMenuError] = useState<string | null>(null)
  const tickedSet = useMemo(() => new Set(ticked), [ticked])
  const send = (queue: Queue | null) => {
    if (photo) sendTo(photo.id, queue, view, () => go(1))
  }

  return (
    <ViewerFrame
      open={photo !== undefined}
      onClose={onClose}
      contentRef={contentRef}
      onKeyDown={onKeyDown}
      onEscapeKeyDown={(e) => {
        // Esc leaves the picker, crop mode or a compare view first, then closes the dialog.
        if (picking) {
          e.preventDefault()
          setPicking(false)
        } else if (cropping) {
          e.preventDefault()
          setCropping(false)
        } else if (compare !== 'off') {
          e.preventDefault()
          setCompare('off')
        }
      }}
      stageRef={setStage}
      // Clicking the photo hands the keyboard back to browsing, away from a focused control.
      onStagePointerDown={(e) => {
        if (!cropping && ownsArrowKeys(document.activeElement)) contentRef.current?.focus()
        cropDrag.onPointerDown(e)
        hold.onPointerDown(e)
      }}
      onStagePointerMove={(e) => {
        cropDrag.onPointerMove(e)
        hold.onPointerMove(e)
      }}
      onStagePointerUp={cropDrag.onPointerUp}
      below={
        cropping ? undefined : (
          <>
          <NoticeStack>{menuError && <ErrorNotice key="menu" message={menuError} onDismiss={() => setMenuError(null)} />}</NoticeStack>
          {photo && <LookStrip photoId={photo.id} picker={looks} numbered={false} folding />}
          <PhotoFilmstrip
            photos={photos}
            index={index}
            thumbVersions={thumbVersions}
            generation={generation}
            onPick={pick}
            collapsed={!ui.filmstrip}
            onMenu={(p, at) => setMenuAt({ photo: p, at })}
          />
          <PhotoMenu
            target={menuAt}
            onClose={() => setMenuAt(null)}
            ticked={tickedSet}
            photos={photos}
            view={view}
            filter={filter}
            collage={false}
            onError={setMenuError}
          />
          </>
        )
      }
      toolbar={
        <PreviewToolbar
          photo={photo}
          compare={compare}
          onCompare={toggleCompare}
          before={before}
          onBefore={toggleBefore}
          canUndo={canUndo}
          canRedo={canRedo}
          ticked={ticked}
          onExport={toExport}
          zoom={
            <ZoomControls
              inline
              onToggle={zoom.toggleCloseUp}
              percent={zoom.percent}
              zoomed={zoom.zoomed}
              canZoomIn={zoom.canZoomIn && !cropping}
              loading={sharp.loading}
              mod={MOD}
              onZoomIn={zoom.zoomIn}
              onZoomOut={zoom.zoomOut}
              onFit={zoom.reset}
            />
          }
          filmstrip={ui.filmstrip}
          onFilmstrip={() => void updateUi({ filmstrip: !ui.filmstrip })}
          windowed={windowed}
          // Folded in a narrow window, the left column's button waits at the start of the row;
          // opened, it moves to the column's own head (owner, 2026-11-07).
          onShowSide={folded ? () => setSideOpen(true) : undefined}
          onLayout={toggleLayout}
        />
      }
      tabs={
        <InspectorTabs<InspectorTabValue>
          ariaLabel={t('inspector.tabs')}
          value={inspectorTab}
          onChange={openTab}
          groups={[
            [
              { value: 'edit', icon: <SlidersHorizontal aria-hidden />, label: t('inspector.edit') },
              { value: 'crop', icon: <Crop aria-hidden />, label: t('inspector.crop') },
            ],
            [
              { value: 'print', icon: <Printer aria-hidden />, label: t('inspector.print') },
              { value: 'info', icon: <Info aria-hidden />, label: t('inspector.info') },
            ],
          ]}
        />
      }
      layout={windowed ? 'window' : 'dialog'}
      panels={panels}
      // Opened in a narrow window, the left column takes its room and the photo fits between
      // the two columns, never under one (owner, 2026-11-07).
      sideOver={false}
      sideTitle={t('viewer.sideTitle')}
      sideAction={narrow ? <SideHide onHide={() => setSideOpen(false)} /> : undefined}
      // The histogram lives in the window layout's left column, above the Navigator, also when
      // a narrow window keeps that column folded (Tab opens it; owner, 2026-11-07); only the
      // dialog layout, which has no left column, puts it at the head of the inspector (FR-098).
      inspectorTop={
        photo ? (
          !windowed ? (
            // W armed shows its words inside the card, which keeps its place (nothing jumps).
            <HistogramCard photoId={photo.id} revision={revision} clipping={clipping} onClipping={setClipping} picking={picking} onPicking={setPicking} />
          ) : picking && !showSide ? (
            // W armed while the left column, and its histogram, are folded away (FR-098).
            <PanelNote icon={<Pipette />}>{t('viewer.pickWhite')}</PanelNote>
          ) : !showSide && panels ? (
            // A narrow window shows one side column (owner, 2026-11-07): say where the other is.
            <SideFoldedNote text={t('viewer.sideFolded')} onOpen={() => setSideOpen(true)} />
          ) : undefined
        ) : undefined
      }
      side={
        showSide && photo ? (
          <>
            {/* The histogram above the Navigator, as Lightroom's (FR-098, owner, 2026-11-06). */}
            <HistogramCard photoId={photo.id} revision={revision} clipping={clipping} onClipping={setClipping} picking={picking} onPicking={setPicking} />
            <NavigatorCard
              src={shownSrc}
              view={zoom.view}
              fit={previewImg ? { w: previewImg.offsetWidth, h: previewImg.offsetHeight } : null}
              stage={stage ? { w: stage.clientWidth - STAGE_PADDING, h: stage.clientHeight - STAGE_PADDING } : null}
              oneToOne={oneToOneScale(geometry, previewImg)}
              onZoomTo={zoom.zoomTo}
              onPanTo={zoom.panTo}
            />
            {/* Presets as Lightroom's, between the Navigator and History (owner, 2026-11-07). */}
            <PresetsCard photoId={photo.id} revision={revision} />
            <HistoryCard photoId={photo.id} revision={revision} />
          </>
        ) : undefined
      }
      title={photo?.fileName}
      description={details?.folderPath ?? photo?.folderName}
      descriptionHint={details?.folderPath}
      footer={
        <KeyHints
          hints={
            cropping
              ? [
                  { keys: ['←', '→'], label: t('viewer.level') },
                  { keys: ['Esc'], label: t('viewer.leaveCrop') },
                ]
              : [
                  { keys: ['←', '→'], label: t('viewer.browse') },
                  { keys: ['Z'], label: t('viewer.oneToOne') },
                  { keys: ['\\'], label: t('viewer.beforeKey') },
                  ...(canDrag ? [{ label: t('viewer.dragToFrame') }] : []),
                  { keys: ['Esc'], label: t('viewer.close') },
                  { keys: ['ⓘ'], label: t('viewer.everyKey') },
                ]
          }
        />
      }
      stage={
        <>
          {cropping && geometry && photo ? (
            <CropEditor
              key={photo.id}
              geometry={geometry}
              sourceSrc={sourceUrl(photo.id, revision)}
              onCancel={() => setCropping(false)}
              onCommit={(crop, straighten) => {
                setCropping(false)
                void commands.setPhotoCrop(photo.id, crop, straighten, false)
              }}
            />
          ) : (
            <MenuTarget onMenu={(at) => photo && setMenuAt({ photo, at })}>
              {compare !== 'off' && photo && shownSrc ? (
                <CompareStage
                  mode={compare}
                  photoId={photo.id}
                  revision={revision}
                  after={src}
                  before={`${previewUrl(photo.id, revision)}&plain=1`}
                  view={zoom.view}
                  transform={zoom.transform}
                  pointer={zoom.pointer}
                  onAfterImage={setPreviewImg}
                />
              ) : (
              <>
              {photo && shownSrc && (
                <img
                  ref={setPreviewImg}
                  src={shownSrc}
                  alt={photo.fileName}
                  draggable={false}
                  onPointerDown={picking ? undefined : zoom.pointer.onPointerDown}
                  onPointerMove={picking ? undefined : zoom.pointer.onPointerMove}
                  onPointerUp={picking ? undefined : zoom.pointer.onPointerUp}
                  onClick={picking ? pickAt : (e) => !hold.swallowClick() && zoom.pointer.onClick(e)}
                  style={{ transform: zoom.transform }}
                  className={cn(
                    'max-h-full max-w-full animate-in object-contain stage-photo fade-in-0 motion-in',
                    picking
                      ? 'cursor-crosshair'
                      : zoom.zoomed || canDrag
                        ? 'cursor-grab active:cursor-grabbing'
                        : 'cursor-zoom-in',
                    onGpu && 'hidden',
                  )}
                />
              )}
              {/* The same place and size as the image: it stands in for it while drawing. */}
              <canvas
                ref={attachGpu}
                aria-hidden
                style={{ transform: zoom.transform }}
                className={cn('max-h-full max-w-full stage-photo', !onGpu && 'hidden')}
              />
              {sharp.layer && !onGpu && (
                <img
                  src={sharp.layer.src}
                  alt=""
                  aria-hidden
                  draggable={false}
                  style={sharp.layer.style}
                  className="pointer-events-none absolute top-1/2 left-1/2 max-w-none"
                />
              )}
              </>
              )}
              {!shownSrc && <StageSpinner error={shownError} />}
              {/* Browse buttons for the mouse; they show while the pointer is over the stage. */}
              <StageNav to="previous" label={t('viewer.previous')} disabled={index === 0} onClick={() => go(-1)} />
              <StageNav to="next" label={t('viewer.next')} disabled={index === null || index >= photos.length - 1} onClick={() => go(1)} />
            </MenuTarget>
          )}
        </>
      }
    >
            {/* The inspector in tabs (FR-095), as Lightroom's tool strip and Capture One's tool
                tabs: Edit (what the photo is, its colour), Crop, Print (print size, date stamp,
                info frame, export, in the settings panel's order, STYLE_RULE §4), Info (its facts). */}
            {inspectorTab === 'edit' && (
              <>
            {photo && <PhotoSummaryCard photo={photo} details={details} />}
            {/* Develop first, as Lightroom's right panel (FR-095): RAW, Basic, Tools. */}
            {photo && (
              <PhotoLookCards photoId={photo.id} pro revision={revision} onAppliedToAll={onSettingsReload} />
            )}
              </>
            )}
            {(inspectorTab === 'print' || inspectorTab === 'crop') && (
              <>
            {/* A card of controls, spaced as in the settings panel; InspectorSection's tighter
                rows are for the photo's facts below (STYLE_RULE §4). */}
            <PrintSizeCard
              settings={settings}
              onChange={onSettingsChange}
              printSizes={printSizes}
              photo={photo}
              advice={advice}
              revision={revision}
              orientationIds={photo ? [photo.id] : undefined}
            >
              {settings?.exportTarget?.kind !== 'share' && details && (
                <ValueRow label={t('viewer.resolution')}>
                  {details.printDpi} DPI
                  <VerdictBadge verdict={verdictOf(details.printQuality)} dpi={details.printDpi} />
                </ValueRow>
              )}
              <ValueRow icon={<Crop />} label={t('viewer.crop')}>
                {shownGeometry?.crop
                  ? t('viewer.cropCustom', { zoom: formatNumber(shownGeometry.crop.zoom ?? 1, 1, 1) })
                  : t('viewer.cropCentred')}
                {shownGeometry?.crop && photo && (
                  <ResetButton small label={t('common.reset')} onClick={() => void commands.setPhotoCrop(photo.id, null, 0, false)} />
                )}
                {!shownGeometry?.crop && (
                  <Button variant="outline" size="xs" disabled={!shownGeometry || shownGeometry.cropDisabled} onClick={startCrop}>
                    {t('viewer.adjust')}
                  </Button>
                )}
              </ValueRow>
            </PrintSizeCard>
              </>
            )}
            {inspectorTab === 'print' && (
              <>

            {photo && (
              <PhotoStampControls photoId={photo.id} revision={revision} onAppliedToAll={onSettingsReload} />
            )}

            {/* Same card as the print settings panel, plus this camera's profile (FR-040). */}
            <FrameSection frame={frame} fonts={fonts} compact>
              <CameraProfileEditor frame={frame} details={details} />
            </FrameSection>

            {/* Like it? Export just this one, with the same controls as the panel (FR-055). */}
            {photo && (
              <div ref={exportRef}>
              <SectionCard icon={<Download />} title={t('export.title')}>
                <ExportSection
                  share={settings?.exportTarget?.kind === 'share'}
                  exporter={exporter}
                  photoCount={1}
                  filter={filter}
                  only={photo.id}
                  revision={revision}
                />
              </SectionCard>
              </div>
            )}
              </>
            )}
            {inspectorTab === 'info' && (
              <>

            {photo && (
              <InspectorSection icon={<Star className="size-4" />} title={t('viewer.ratingFlag')}>
                <CullControls photo={photo} />
              </InspectorSection>
            )}

            <InspectorSection icon={<CalendarDays className="size-4" />} title={t('viewer.captured')}>
              <p>{photo ? formatCaptureLong(photo.capture) : '—'}</p>
              {photo?.timeShifted && details && (
                <p className="text-xs text-muted-foreground">
                  {t('viewer.cameraTime', { time: formatCaptureLong(details.cameraTime) })}
                </p>
              )}
              {details?.dateManual ? (
                <Badge variant="outline">{t('viewer.dateManual')}</Badge>
              ) : photo?.dateFromFile ? (
                <Badge variant="warning">
                  <CircleAlert aria-hidden />
                  {t('viewer.noExifDate')}
                </Badge>
              ) : photo?.timeShifted ? (
                <Badge variant="outline">{t('viewer.clockShifted')}</Badge>
              ) : (
                <Badge variant="outline">{t('viewer.fromExif')}</Badge>
              )}
              {photo && details && (
                <div className="flex flex-wrap gap-2 pt-1">
                  <Button size="sm" variant="outline" onClick={() => setDatePlace(true)}>
                    <CalendarDays data-icon="inline-start" /> {t('places.setDate')}
                  </Button>
                  {!photo.dateFromFile && !details.dateManual && details.clockId != null && (
                    <Button size="sm" variant="outline" onClick={() => setClockMatch(true)}>
                      <Clock data-icon="inline-start" /> {t('viewer.syncClock')}
                    </Button>
                  )}
                </div>
              )}
              {photo && details?.clockId != null && clockMatch && (
                <ClockMatchDialog photoId={photo.id} clockId={details.clockId} open onClose={() => setClockMatch(false)} />
              )}
            </InspectorSection>

            <InspectorSection icon={<MapPin className="size-4" />} title={t('viewer.location')}>
              <p>{details?.place?.label ?? t('places.none')}</p>
              {details?.place && <Badge variant="outline">{t(`places.${details.place.source}`)}</Badge>}
              {details?.gps && details.gps.lat !== null && details.gps.lon !== null ? (
                <p className="text-xs text-muted-foreground tabular-nums">
                  {formatNumber(details.gps.lat, 5, 5)} · {formatNumber(details.gps.lon, 5, 5)}
                </p>
              ) : (
                <p className="text-xs text-muted-foreground">{t('viewer.noGps')}</p>
              )}
              {photo && details && (
                <div className="flex flex-wrap gap-2 pt-1">
                  <Button size="sm" variant="outline" onClick={() => setDatePlace(true)}>
                    <MapPin data-icon="inline-start" /> {t('places.setPlace')}
                  </Button>
                </div>
              )}
              {datePlace && photo && details && (
                <DatePlaceDialog
                  ids={[photo.id]}
                  current={{ capture: photo.capture, dateManual: details.dateManual, place: details.place }}
                  onClose={() => setDatePlace(false)}
                />
              )}
            </InspectorSection>
              </>
            )}
    </ViewerFrame>
  )
}
