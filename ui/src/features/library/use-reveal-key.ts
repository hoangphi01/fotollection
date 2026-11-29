// SPDX-License-Identifier: GPL-3.0-only
import { useEffect, useRef } from 'react'
import { commands, events, type PhotoId } from '@/ipc/bindings'
import { errorText } from '@/lib/errors'
import { isTyping } from '@/lib/keyboard'

/**
 * *Show in Finder* / *Show in Explorer* on ⌘R or Ctrl+R (FR-148, as Lightroom's): the photo
 * shown, or the one selected in the gallery; ⌥⌘R or Ctrl+Alt+R the folder shown, as VS Code's. On macOS the menu's accelerator comes as a menu
 * action; on Windows the key is taken back from WebView2, which would reload the page.
 */
export function useRevealKey(photo: PhotoId | undefined, folder: number | undefined, onError: (message: string) => void) {
  const now = useRef({ photo, folder, onError })
  useEffect(() => {
    now.current = { photo, folder, onError }
  })
  useEffect(() => {
    const reveal = async () => {
      const { photo, onError } = now.current
      if (photo === undefined) return
      const r = await commands.revealPhoto(photo)
      if (r.status === 'error') onError(errorText(r.error))
    }
    const revealFolder = async () => {
      const { folder, onError } = now.current
      if (folder === undefined) return
      const r = await commands.revealFolder(folder)
      if (r.status === 'error') onError(errorText(r.error))
    }
    const onKey = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.shiftKey || e.code !== 'KeyR' || isTyping(e.target)) return
      e.preventDefault()
      e.stopPropagation()
      void (e.altKey ? revealFolder() : reveal())
    }
    const unlisten = events.menuAction.listen(({ payload }) => {
      if (payload.action === 'showInFinder') void reveal()
    })
    window.addEventListener('keydown', onKey, true)
    return () => {
      window.removeEventListener('keydown', onKey, true)
      void unlisten.then((fn) => fn())
    }
  }, [])
}
