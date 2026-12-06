// SPDX-License-Identifier: GPL-3.0-only
// The website's layout check on a phone (owner, 2026-12-06, LESSONS: a long badge cut inside the camera
// table's scroll box, which the page's scrollWidth never shows). For every published language, the
// home page and every Resources page, at 320 and 390 px, in Chromium and WebKit when installed, it fails
// when a badge (its box or its words) passes the room inside its cell, summary, heading, card or
// clipping box, when a table's scroll box is wider inside than out, when a heading's badge on a phone is
// not under the title and flush with it, or when a badge is kept on one line. Each page is measured
// twice: as built, then with every state badge holding the language's longest state (the stress view:
// a state the data never reaches is never measured otherwise, LESSONS). Called by
// scripts/check-site-i18n.mjs --build on its build; returns the problems found.
import { readFile } from 'node:fs/promises'
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'

const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.json': 'application/json' }
const WIDTHS = [320, 390]

// Runs in the page: returns one line per fault.
function measure(width) {
  const out = []
  const inner = (el) => {
    const r = el.getBoundingClientRect(), s = getComputedStyle(el)
    return { left: r.left + parseFloat(s.borderLeftWidth) + parseFloat(s.paddingLeft), right: r.right - parseFloat(s.borderRightWidth) - parseFloat(s.paddingRight) }
  }
  const name = (b) => b.textContent.trim().slice(0, 40)
  for (const b of document.querySelectorAll('.badge')) {
    const r = b.getBoundingClientRect()
    if (!r.width) continue
    if (getComputedStyle(b).whiteSpace === 'nowrap') out.push(`"${name(b)}" is kept on one line (white-space: nowrap)`)
    const range = document.createRange(); range.selectNodeContents(b)
    const words = range.getBoundingClientRect()
    const boxes = [b.parentElement.closest('td, th, summary, h1, h2, h3, .card, p, li')]
    for (let a = b.parentElement; a && a !== document.body; a = a.parentElement) {
      if (getComputedStyle(a).overflowX !== 'visible') { boxes.push(a); break }
    }
    for (const box of boxes.filter(Boolean)) {
      const room = inner(box)
      const right = Math.max(r.right, words.right), left = Math.min(r.left, words.left)
      if (right > room.right + 0.5 || left < room.left - 0.5) out.push(`"${name(b)}" passes its ${box.tagName.toLowerCase()}${box.className ? '.' + String(box.className).split(' ')[0] : ''} by ${Math.round(Math.max(right - room.right, room.left - left))} px`)
    }
  }
  for (const t of document.querySelectorAll('.table-scroll')) {
    if (t.scrollWidth > t.clientWidth + 1) out.push(`a table's scroll box is ${t.scrollWidth - t.clientWidth} px wider inside than out`)
  }
  if (width < 600) {
    for (const h of document.querySelectorAll('h1, h2, h3')) {
      const b = h.querySelector(':scope > .badge')
      if (!b || !b.getBoundingClientRect().width) continue
      const title = document.createRange(); title.setStart(h, 0); title.setEndBefore(b)
      const t = title.getBoundingClientRect(), r = b.getBoundingClientRect(), room = inner(h)
      if (Math.abs(r.left - room.left) > 1) out.push(`"${name(b)}" in a ${h.tagName.toLowerCase()} is not flush with its title (${Math.round(r.left - room.left)} px)`)
      if (r.top < t.bottom - 1) out.push(`"${name(b)}" in a ${h.tagName.toLowerCase()} sits beside its title, not under it`)
    }
  }
  return out
}

// Every state badge given the longest state words of the page's language.
function stress(longest) {
  for (const b of document.querySelectorAll('.badge.warning, .badge.danger')) {
    const text = [...b.childNodes].filter((n) => n.nodeType === 3 && n.textContent.trim()).pop()
    if (text) text.textContent = longest
  }
}

export async function checkLayout(out, langs, pages, root) {
  let pw
  try { pw = await import('playwright') } catch { return { problems: [], notes: ['site layout: Playwright is not installed, skipped'] } }
  const problems = [], notes = []
  const ids = (l) => l.pages.filter((id) => id === 'home' || id.startsWith('resources'))
  const longestOf = (code) => {
    const f = path.join(root, 'site/_data/i18n', `${code}.yml`)
    const words = existsSync(f) ? [...readFileSync(f, 'utf8').matchAll(/^rsc_status_[a-z]+:\s*"([^"]+)"/gm)].map((m) => m[1]) : []
    return words.sort((a, b) => b.length - a.length)[0]
  }
  for (const [label, engine] of [['chromium', pw.chromium], ['webkit', pw.webkit]]) {
    let browser
    try { browser = await engine.launch(label === 'chromium' ? { ignoreDefaultArgs: ['--hide-scrollbars'] } : {}) } catch { notes.push(`site layout: ${label} is not installed (npx playwright install ${label}), skipped`); continue }
    try {
      for (const width of WIDTHS) {
        const page = await browser.newPage({ viewport: { width, height: 900 }, colorScheme: 'dark' })
        await page.route('**/*', async (route) => {
          const url = new URL(route.request().url())
          if (url.host !== 'site.localhost') return route.abort()
          let file = path.join(out, decodeURIComponent(url.pathname))
          if (file.endsWith('/')) file = path.join(file, 'index.html')
          if (!file.startsWith(out) || !existsSync(file)) return route.fulfill({ status: 404 })
          return route.fulfill({ body: await readFile(file), contentType: TYPES[path.extname(file)] ?? 'application/octet-stream' })
        })
        for (const l of langs) {
          const longest = longestOf(l.code)
          for (const id of ids(l)) {
            await page.goto(`http://site.localhost/${l.prefix}${pages[id]}`.replace(/([^:])\/\/+/g, '$1/'), { waitUntil: 'load' })
            await page.evaluate(() => document.fonts.ready)
            const found = new Set(await page.evaluate(measure, width))
            if (longest) { await page.evaluate(stress, longest); for (const f of await page.evaluate(measure, width)) found.add(`${f} (longest state)`) }
            for (const f of found) problems.push(`site layout ${label} ${width}px ${l.code} ${id}: ${f}`)
          }
        }
        await page.close()
      }
    } finally { await browser.close() }
  }
  return { problems, notes }
}
