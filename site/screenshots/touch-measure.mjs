// SPDX-License-Identifier: GPL-3.0-only
// The touch measure (UI-TOUCH-, docs/UI_TESTS.md): split out of shoot.mjs (red in CODE_HEALTH),
// which hands over its `open` and output folder.
import path from 'node:path'

/** An iPhone's browser context for `open()`, and its safe areas as CSS: a test browser reads
 * `env(safe-area-inset-*)` as 0, so `lib/device.ts`'s touch mark gets the phone's insets here. */
function phone(top, bottom) {
  return {
    context: { userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148', isMobile: true, hasTouch: true },
    style: `:root[data-device='touch']{--safe-top:${top}px;--safe-bottom:${bottom}px}`,
  }
}

/**
 * The touch measure (UI-TOUCH-, docs/UI_TESTS.md; MOBILE_STYLE_RULE in the iOS repo): a touch
 * screen at the phone widths, judged by the rule's numbers, so odd buttons and padding are
 * caught before anyone sees a build (D-034 there). Phones: [width, height, safe top, safe bottom].
 */
export const PHONES = [[320, 568, 20, 0], [375, 667, 20, 0], [402, 874, 62, 34], [440, 956, 62, 34]]
/** Judges what shows inside `roots` (selectors) by the rule's numbers; the problems found. */
function judge(page, roots, top, bottom) {
  return page.evaluate(({ roots, top, bottom }) => {
    const problems = []
    const W = innerWidth
    const H = innerHeight
    const boxes = roots.flatMap((r) => [...document.querySelectorAll(r)])
    const all = (q) => boxes.flatMap((b) => [...b.querySelectorAll(q)])
    const shown = (el) => { const b = el.getBoundingClientRect(); const s = getComputedStyle(el); return b.width > 0.5 && b.height > 0.5 && s.visibility !== 'hidden' && Number(s.opacity) > 0.01 }
    const name = (el) => (el.getAttribute('aria-label') || el.textContent || el.tagName).trim().slice(0, 30)
    // What shows of a box: cut by every scrolling or clipping parent (a list that scrolls
    // on a short phone hides its top rows, which are not judged where they cannot be seen).
    const seen = (el) => {
      const b = el.getBoundingClientRect()
      let [t, r, bt, l] = [b.top, b.right, b.bottom, b.left]
      for (let p = el.parentElement; p; p = p.parentElement) {
        const s = getComputedStyle(p)
        if (/(auto|scroll|hidden|clip)/.test(s.overflowY + s.overflowX)) {
          const c = p.getBoundingClientRect()
          t = Math.max(t, c.top); bt = Math.min(bt, c.bottom); l = Math.max(l, c.left); r = Math.min(r, c.right)
        }
      }
      return bt - t > 1 && r - l > 1 ? { top: t, bottom: bt, left: l, right: r } : null
    }
    const px = (v) => parseFloat(v) || 0
    const off4 = (v) => v > 0.5 && Math.abs(v / 4 - Math.round(v / 4)) * 4 > 0.5
    if (document.documentElement.dataset.device !== 'touch') problems.push('UI-TOUCH-000 the page is not marked as a touch device')
    const controls = all('button, [role="tab"], input, [role="combobox"]').filter(shown)
    // Not 44 by the rule itself: a switch and a checkbox (their hit box an outset) and a sheet's
    // grabber (36 × 5 in a 48 × 24 button, MOBILE_UI_PLAN §2.3).
    for (const el of controls.filter((c) => !c.matches('[role="switch"], [role="checkbox"], [data-grabber]'))) {
      const b = el.getBoundingClientRect()
      if (Math.abs(b.height - 44) > 0.5) problems.push(`UI-TOUCH-002 control ${Math.round(b.height * 10) / 10} px high, not 44: ${name(el)}`)
    }
    for (const el of [...boxes, ...all('*')].filter(shown)) {
      const s = getComputedStyle(el)
      for (const [k, v] of [['padding-left', s.paddingLeft], ['padding-right', s.paddingRight], ['padding-top', s.paddingTop], ['padding-bottom', s.paddingBottom], ['gap', s.rowGap], ['column-gap', s.columnGap]]) {
        const n = px(v)
        // The safe area's own padding plus a step; the dock's 6 px inset (6 + 44 + 6, D-029).
        const safe = k === 'padding-top' ? top : k === 'padding-bottom' ? bottom : 0
        if (safe && n >= safe && !off4(n - safe)) continue
        if (k.startsWith('padding') && el.matches('[data-dock]') && n === 6) continue
        if (off4(n)) problems.push(`UI-TOUCH-001 ${k} ${Math.round(n * 100) / 100} px is off the 4 px step: ${name(el)}`)
      }
    }
    const reads = all('h1, h2, h3, p, span, label, button, [role="tab"], li').filter(shown).filter((el) => el.textContent.trim())
    // What scrolls is judged at its scroll's end, which its padding keeps clear: only the gutter.
    const scrolls = (el) => { for (let p = el.parentElement; p; p = p.parentElement) if (/(auto|scroll)/.test(getComputedStyle(p).overflowY) && p.scrollHeight > p.clientHeight + 1) return true; return false }
    for (const el of [...controls, ...reads]) {
      const b = seen(el)
      if (!b) continue
      if (!scrolls(el) && (b.top < top + 8 - 0.5 || b.bottom > H - bottom - 8 + 0.5)) problems.push(`UI-TOUCH-003 within the safe area + 8 px (top ${Math.round(b.top)}, bottom ${Math.round(H - b.bottom)}): ${name(el)}`)
      if (b.left < 16 - 0.5 || b.right > W - 16 + 0.5) problems.push(`UI-TOUCH-004 inside the 16 px gutter (left ${Math.round(b.left)}, right ${Math.round(W - b.right)}): ${name(el)}`)
    }
    for (const el of reads) {
      const f = px(getComputedStyle(el).fontSize)
      if (f < 12 - 0.01) problems.push(`UI-TOUCH-005 text ${f} px, under 12: ${name(el)}`)
    }
    for (const el of all('input, textarea').filter(shown)) {
      if (px(getComputedStyle(el).fontSize) < 16 - 0.01) problems.push(`UI-TOUCH-005 an input under 16 px (WebKit zooms in): ${name(el)}`)
    }
    if (document.documentElement.scrollWidth > W + 0.5) problems.push(`UI-TOUCH-006 the page scrolls sideways (${document.documentElement.scrollWidth} > ${W})`)
    return [...new Set(problems)]
      }, { roots, top, bottom })
}

export async function touchMeasure({ open, outDir }) {
  const out = []
  for (const [width, height, top, bottom] of PHONES) {
    for (const [language, theme] of [['en', 'light'], ['vi', 'dark']]) {
      const at = `${width}×${height} ${language}-${theme}`
      const shot = async (page, name) => page.screenshot({ path: path.join(outDir, `touch-${name}-${width}-${language}-${theme}.png`) })
      // The welcome, the first screen of a first launch.
      let { context, page } = await open({ scenario: 'stamp', language, theme, width, height, scale: 3, ui: { welcomeSeen: false }, touch: phone(top, bottom), os: 'ios' })
      await page.waitForSelector('[role="dialog"]')
      await page.waitForTimeout(600)
      for (const p of await judge(page, ['[role="dialog"]'], top, bottom)) out.push(`welcome ${at}: ${p}`)
      await shot(page, 'welcome')
      await context.close()
      // The phone's grid (TouchApp): the header and dock 2, then dock 1 opened from the chip,
      // then Pro's Print sheet from its tool.
      ;({ context, page } = await open({ scenario: 'stamp', language, theme, width, height, scale: 3, touch: phone(top, bottom), os: 'ios' }))
      await page.waitForSelector('[data-dock]')
      await page.waitForTimeout(600)
      for (const p of await judge(page, ['header', '[data-dock]'], top, bottom)) out.push(`grid ${at}: ${p}`)
      await shot(page, 'grid')
      await page.locator('[data-dock] button[aria-expanded]').first().click()
      await page.waitForTimeout(400)
      for (const p of await judge(page, ['[data-dock]'], top, bottom)) out.push(`modes ${at}: ${p}`)
      await shot(page, 'modes')
      await page.keyboard.press('Escape')
      await page.locator('[data-dock] button[aria-expanded]').nth(2).click()
      await page.waitForSelector('[data-sheet]')
      await page.waitForTimeout(600)
      for (const p of await judge(page, ['[data-sheet]', '[data-dock]'], top, bottom)) out.push(`print ${at}: ${p}`)
      await shot(page, 'print')
      await context.close()
    }
  }
  if (out.length) {
    console.error(out.join('\n'))
    console.error(`\ntouch measure: ${out.length} problem(s)`)
    process.exitCode = 1
  } else console.log('touch measure: every touch view keeps MOBILE_STYLE_RULE\'s numbers')
}

