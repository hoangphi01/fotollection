// SPDX-License-Identifier: GPL-3.0-only
import { createCn } from 'cn/config'

/** Class merging that knows the density tokens of index.css (`h-control` against `h-11`, the
 * later one wins), as it knows Tailwind's own scale. */
export const cn = createCn({
  extend: { theme: { spacing: ['control', 'hit', 'row', 'icon', 'field', 'block', 'inset', 'card-head', 'bar'] } },
})
