// SPDX-License-Identifier: GPL-3.0-only
// The landing page's two bar lists (site/_includes/lean.html): the installed sizes
// (bench/results/app-size.json), and the core against the browser on the same job (the medians
// of rust-* and web-*). Drawn in HTML from site/_data/landing.json, so they follow bench/results;
// check-docs.sh fails when the file is stale.
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'

export function writeLanding(root, size, rust, web) {
  const r1 = (v) => Math.round(v * 10) / 10
  const mb = (bytes) => Math.round(bytes / 1e6)
  const landing = {
    sizes: [
      ...size.apps.map((a) => ({ name: a.name, mb: mb(a.kib * 1024) })),
      ...size.published.map((a) => ({ name: a.name, mb: a.mb, published: true })),
    ],
    speed: {
      photos: rust.photos,
      previewMs: { rust: r1(rust.previewWarmP50Ms), web: r1(web.previewWarmP50Ms) },
      memoryMb: { rust: mb(rust.peakRssBytes), web: mb(web.peakRssBytes) },
    },
  }
  writeFileSync(join(root, 'site/_data/landing.json'), `${JSON.stringify(landing, null, 2)}\n`)
}
