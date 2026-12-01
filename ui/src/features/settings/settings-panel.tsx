// SPDX-License-Identifier: GPL-3.0-only
import { useTranslation } from 'react-i18next'
import { ApplyLookCard } from '@/features/look/apply-look-card'
import { ColourPrintTabs } from '@/features/look/colour-print-tabs'
import { type ColourPrintTab, useColourPrintTab } from '@/features/look/use-colour-print-tab'
import { PanelFooter } from '@/features/about/panel-footer'
import { CameraClocksCard } from '@/features/cameras/camera-clocks-card'
import { PlacesCard } from '@/features/places/places-card'
import { SidePanel } from '@/components/layout/side-panel'
import { ExportSection } from '@/features/export/export-section'
import type { ExportApi } from '@/features/export/use-export'
import { FrameSection } from '@/features/frame/frame-section'
import type { FrameConfigApi } from '@/features/frame/use-frame-config'
import {
  commands,
  type CullFilter,
  type PhotoId,
  type PhotoSummary,
  type RenderSettings,
} from '@/ipc/bindings'
import type { FontsApi } from '@/features/fonts/use-fonts'
import { DateStampCard } from '@/features/stamp/date-stamp-card'
import { usePrintAdvice } from '@/features/print-advice/use-print-advice'
import { useIpcQuery } from './use-ipc-query'
import { PrintSizeCard } from './print-size-card'

type SettingsPanelProps = {
  settings: RenderSettings | null
  onChange: (change: (current: RenderSettings) => RenderSettings) => void
  frame: FrameConfigApi
  fonts: FontsApi
  exporter: ExportApi
  photoCount: number
  /** Source folders in the export (FR-056). */
  folderCount: number
  /** Photos with their own stamp from the preview (FR-044). */
  customStamps: number
  filter: CullFilter
  /** The photo selected in the grid, for the print-size advice (FR-026). */
  photo?: PhotoSummary
  /** Settings revision, so size notes follow every change. */
  revision: number
  /** Photos ticked in select mode, exported instead of the whole view (FR-050). */
  ticked?: readonly PhotoId[]
}



type ProCardsProps = Omit<SettingsPanelProps, 'exporter' | 'folderCount'> & {
  tab: ColourPrintTab
}

/**
 * Pro's cards for one tab: **Colour**, a look, LUT or preset given to many photos at once
 * (FR-114), or **Print**, the print size, stamp, frame, clocks and places. The desktop's side
 * panel and the phone's Print sheet hold the same cards (MOBILE_UI_PLAN §2.3).
 */
export function ProCards({ tab, settings, onChange, frame, fonts, photoCount, customStamps, filter, photo, revision, ticked }: ProCardsProps) {
  const printSizes = useIpcQuery(commands.listPrintSizes)
  const advice = usePrintAdvice(photo?.id, settings)
  if (tab === 'colour') {
    return <ApplyLookCard filter={filter} ticked={ticked ? [...ticked] : undefined} photoCount={photoCount} photo={photo} revision={revision} />
  }
  return (
    <>
      <PrintSizeCard settings={settings} onChange={onChange} printSizes={printSizes} photo={photo} advice={advice} revision={revision} orientationIds={ticked?.length ? ticked : photo ? [photo.id] : undefined} />
      <DateStampCard settings={settings} onChange={onChange} customStamps={customStamps} folders={filter.folders ?? []} />
      <FrameSection frame={frame} fonts={fonts} />
      <CameraClocksCard folders={filter.folders ?? []} />
      <PlacesCard folders={filter.folders ?? []} />
    </>
  )
}

/**
 * Pro mode's gallery panel in two tabs as the photo preview's inspector (owner, 2026-11-08):
 * the cards of `ProCards`, and the export under both.
 */
export function SettingsPanel(props: SettingsPanelProps) {
  const { settings, exporter, photoCount, folderCount, filter, revision, ticked } = props
  const { t } = useTranslation()
  const [tab, openTab] = useColourPrintTab('gallery')

  return (
    <SidePanel
      title={tab === 'colour' ? t('inspector.colour') : t('settings.title')}
      tabs={
        <ColourPrintTabs value={tab} onChange={openTab} />
      }
      footer={
        <>
          <ExportSection share={settings?.exportTarget?.kind === 'share'} exporter={exporter} photoCount={photoCount} folderCount={folderCount} filter={filter} revision={revision} ticked={ticked} />
          <PanelFooter />
        </>
      }
    >
      <ProCards tab={tab} {...props} />
    </SidePanel>
  )
}
