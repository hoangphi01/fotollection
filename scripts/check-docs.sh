#!/usr/bin/env bash
# Consistency checks for the docs-as-code framework (see docs/adr/0006-docs-as-code.md).
# Portable to macOS bash 3.2. Exits non-zero on any failure.
set -euo pipefail

cd "$(dirname "$0")/.."

PRD=docs/PRD.md
ROADMAP=docs/ROADMAP.md
STATUS=docs/STATUS.md
ADR_INDEX=docs/adr/README.md
DOCS_INDEX=docs/README.md

failures=0
fail() {
  echo "  ✗ $1"
  failures=$((failures + 1))
}

# Requirement IDs are defined only by `### FR-NNN — Title` headings in the PRD.
defined_ids() {
  grep -oE '^### (FR|NFR)-[0-9]{3}' "$PRD" | sed 's/^### //'
}

echo "• Requirement IDs are unique in PRD"
dupes=$(defined_ids | sort | uniq -d)
for id in $dupes; do fail "$id is defined more than once in $PRD"; done

echo "• Every FR is scheduled in ROADMAP and tracked in STATUS"
for id in $(defined_ids | grep '^FR-'); do
  count=$(grep -cE "^\| $id \|" "$ROADMAP" || true)
  [ "$count" -eq 1 ] || fail "$id appears $count times in $ROADMAP table (expected exactly 1)"
  grep -qE "^\| $id \|" "$STATUS" || fail "$id has no row in $STATUS"
done

echo "• Every NFR is tracked in STATUS"
for id in $(defined_ids | grep '^NFR-'); do
  grep -qE "^\| $id \|" "$STATUS" || fail "$id has no row in $STATUS"
done

echo "• No orphan requirement IDs referenced anywhere"
referenced=$(grep -rhoE '\b(FR|NFR)-[0-9]{3}\b' --include='*.md' . | sort -u)
for id in $referenced; do
  defined_ids | grep -qx "$id" || fail "$id is referenced but not defined in $PRD"
done

echo "• Every ADR file is listed in the ADR index"
for f in docs/adr/[0-9][0-9][0-9][0-9]-*.md; do
  name=$(basename "$f")
  [ "$name" = "0000-template.md" ] && continue
  grep -q "($name)" "$ADR_INDEX" || fail "$name is not listed in $ADR_INDEX"
done

echo "• Every top-level doc is linked from the docs index"
for f in docs/*.md; do
  name=$(basename "$f")
  [ "$name" = "README.md" ] && continue
  grep -q "($name)" "$DOCS_INDEX" || fail "$name is not linked from $DOCS_INDEX"
done

echo "• Every doc has a status/last-reviewed header"
for f in docs/*.md; do
  [ "$(basename "$f")" = "README.md" ] && continue
  head -n 5 "$f" | grep -qE 'Last (reviewed|updated):' || fail "$f lacks a 'Last reviewed:' header"
done

echo "• Text files hold no broken encoding (mojibake, U+FFFD, invisible control characters; LESSONS 2026-11-20)"
# A full-width colon broken into "ï¼" and an invisible U+009A showed as "�" on GitHub (README.ja.md).
while IFS= read -r hit; do fail "$hit"; done < <(python3 -I - <<'PY'
import pathlib, re
files = [*pathlib.Path('.').glob('README*.md'), pathlib.Path('CHANGELOG.md'), pathlib.Path('CONTRIBUTING.md'),
         *pathlib.Path('docs').rglob('*.md'), *pathlib.Path('site/_data/i18n').glob('*.yml'),
         *pathlib.Path('site/_includes/perf').glob('*.md'), *pathlib.Path('ui/src/locales').glob('*.json')]
bad = re.compile('[\u0080-\u009f\ufffd\u200b\u202a-\u202e]|Ã[\u0080-\u00bf]|â€|ï¼')
for f in files:
    for n, line in enumerate(f.read_text(encoding='utf-8', errors='replace').splitlines(), 1):
        m = bad.search(line)
        if m:
            print(f"{f}:{n}: broken text {m.group()!r}")
PY
)
echo "• README.vi.md mirrors README.md (same sections, same charts)"
if [ -f README.vi.md ]; then
  en_sections=$(grep -c '^## ' README.md)
  vi_sections=$(grep -c '^## ' README.vi.md)
  [ "$en_sections" -eq "$vi_sections" ] || fail "README.md has $en_sections sections, README.vi.md has $vi_sections"
  for img in $(grep -oE 'docs/images/bench[a-z-]*\.svg' README.md | sort -u); do
    vi_img="${img%.svg}-vi.svg"
    grep -q "$vi_img" README.vi.md || fail "README.vi.md does not show $vi_img (README.md shows $img)"
  done
  grep -q 'README.vi.md' README.md || fail "README.md has no link to README.vi.md"
else
  fail "README.vi.md is missing"
fi

echo "• USER_GUIDE.vi.md mirrors USER_GUIDE.md, and the manual's screenshots exist on the site and in the app (ADR-0031, FR-110)"
if [ -f docs/USER_GUIDE.vi.md ]; then
  # Chapter anchors, chapter and section numbers and screenshots, in order.
  outline() { grep -E '^(##+ [0-9.]+|<!-- (chapter|shot): )' "$1" | sed -E 's/^(##+ [0-9.]+).*/\1/; s/^<!-- (chapter|shot): ([a-z0-9-]+).*/\1 \2/'; }
  diff <(outline docs/USER_GUIDE.md) <(outline docs/USER_GUIDE.vi.md) >/dev/null \
    || fail "USER_GUIDE.md and USER_GUIDE.vi.md differ in chapters, anchors or screenshots (diff the two outlines)"
  for f in docs/USER_GUIDE.md docs/USER_GUIDE.vi.md; do
    # Every chapter title comes right after its <!-- chapter: id --> marker and a blank line.
    bad=$(awk '/^## / && prev2 !~ /^<!-- chapter: [a-z0-9-]+ -->$/ { print } { prev2 = prev1; prev1 = $0 }' "$f")
    [ -z "$bad" ] || fail "$f: a chapter without a <!-- chapter: id --> line above it: $bad"
    bad=$(grep -E '^<!-- shot:' "$f" | grep -vE '^<!-- shot: [a-z0-9-]+ \| [^"]+ -->$' || true)
    [ -z "$bad" ] || fail "$f: a screenshot marker is not '<!-- shot: name | alt text -->' (no double quotes): $bad"
  done
  for name in $(grep -oE '^<!-- shot: [a-z0-9-]+' docs/USER_GUIDE.md | sed 's/.* //' | sort -u); do
    for v in en-light en-dark vi-light vi-dark; do
      [ -f "site/assets/img/$name-$v.webp" ] || fail "the manual shows $name, but site/assets/img/$name-$v.webp is missing"
      # The manual inside the app (FR-110) shows the same pictures, smaller, offline.
      [ -f "ui/public/manual/$name-$v.webp" ] || fail "the app's manual shows $name, but ui/public/manual/$name-$v.webp is missing (scripts/app-pictures.sh)"
    done
  done
else
  fail "docs/USER_GUIDE.vi.md is missing"
fi

echo "• Chart budgets match OPTIMIZATION.md §3"
for id in NFR-001 NFR-002 NFR-003 NFR-004; do
  text=$(grep -oE "\"$id\": \{[^}]*\"text\": \"[^\"]*\"" bench/results/budgets.json | sed -E 's/.*"text": "([^"]*)"/\1/')
  [ -n "$text" ] || { fail "bench/results/budgets.json has no text for $id"; continue; }
  grep -E "^\| \[$id\]" docs/OPTIMIZATION.md | grep -qF "$text" || fail "$id budget '$text' in bench/results/budgets.json does not match docs/OPTIMIZATION.md §3"
done

echo "• One app version everywhere (RELEASE.md §1)"
version=$(sed -nE 's/^version = "([^"]+)"$/\1/p' Cargo.toml | head -n 1)
grep -q "\"version\": \"$version\"" ui/package.json || fail "ui/package.json version differs from Cargo.toml ($version)"
grep -A1 '"name": "fotollection-ui"' package-lock.json | grep -q "\"version\": \"$version\"" \
  || fail "package-lock.json version of fotollection-ui differs from Cargo.toml ($version)"
grep -q '"version"' src-tauri/tauri.conf.json && fail "tauri.conf.json must not carry its own version"
# 0.0.1 is the pre-release placeholder; every real version has its CHANGELOG section.
[ "$version" = "0.0.1" ] || grep -q "^## \[$version\]" CHANGELOG.md || fail "CHANGELOG.md has no section for $version"

echo "• The Wiki's timeline has this MINOR version, and every picture it names (site/_data/timeline.yml)"
# Each MINOR release adds its milestone (DOCS_GUIDE.md, "A release"); a patch adds none.
if [ "$version" != "0.0.1" ]; then
  minor=${version%.*}
  grep -q "^- version: \"$minor\"" site/_data/timeline.yml || fail "site/_data/timeline.yml has no milestone for v$minor: add it with scripts/timeline-shot.sh"
fi
for shot in $(sed -nE 's/.*file: ([a-z0-9.-]+),.*/\1/p' site/_data/timeline.yml); do
  [ -f "site/assets/img/timeline/$shot.webp" ] || fail "site/_data/timeline.yml names $shot, missing in site/assets/img/timeline/"
done

echo "• Every relative link between the docs reaches a file and its anchor (CI's link check, run here too)"
# CI checks links and anchors with lychee; this catches a renamed file or heading before the push
# (LESSONS 2026-11-16: the roadmap's phases went and RELEASE.md still linked #phase-1--mvp).
python3 -I - <<'PY' || fail "a relative link points at a file or an anchor that does not exist (above)"
import pathlib, re, sys

def slugs(path):
    """GitHub's heading anchors of a Markdown file, plus explicit ids."""
    out, seen = set(), {}
    text = path.read_text(encoding="utf-8")
    text = re.sub(r"```.*?```", "", text, flags=re.S)
    for m in re.finditer(r"^#{1,6} +(.+?) *#*$", text, re.M):
        h = re.sub(r"<[^>]+>", "", m.group(1))
        h = re.sub(r"\[([^\]]*)\]\([^)]*\)", r"\1", h)
        s = re.sub(r"[^\w\- ]", "", h.lower().replace("`", "")).replace(" ", "-")
        n = seen.get(s, 0)
        seen[s] = n + 1
        out.add(s if n == 0 else f"{s}-{n}")
    out.update(re.findall(r"<a (?:id|name)=\"([^\"]+)\"", text))
    return out

bad = 0
cache = {}
files = [pathlib.Path(p) for p in ("README.md", "README.vi.md", "CHANGELOG.md", "CONTRIBUTING.md")] + sorted(pathlib.Path("docs").rglob("*.md"))
for f in files:
    if not f.exists():
        continue
    for m in re.finditer(r"\]\(([^)#\s]*\.md)?(?:#([^)\s]+))?\)", f.read_text(encoding="utf-8")):
        target, anchor = m.group(1), m.group(2)
        if not target and not anchor:
            continue
        if target and "://" in target:
            continue
        path = (f.parent / target) if target else f
        if not path.exists():
            print(f"  {f}: {target}")
            bad += 1
            continue
        if anchor and not re.fullmatch(r"L\d+(-L\d+)?", anchor):
            key = path.resolve()
            if key not in cache:
                cache[key] = slugs(path)
            if anchor.lower() not in cache[key]:
                print(f"  {f}: {target or ''}#{anchor}")
                bad += 1
sys.exit(1 if bad else 0)
PY

echo "• Releases carry no developer tools (SECURITY.md)"
# Tauri opens the web inspector in debug builds only, unless its `devtools` feature is on.
grep -E '^tauri = ' src-tauri/Cargo.toml | grep -q 'devtools' && fail "src-tauri/Cargo.toml turns on tauri's devtools feature: releases would have Inspect Element"
grep -rn 'open_devtools' src-tauri/src | grep -v 'cfg(debug_assertions)' && fail "open_devtools called outside a debug-only block"

# Markdown style, the same rules and version as CI (docs.yml), so a passing check-docs.sh
# means a green docs workflow. Skipped only where npx is missing.
echo "• The website's depth tokens match the app's (site.css and ui/src/index.css)"
for token in --shade --highlight --lip --lip-mix; do
  # RollSense's column (FR-141) shades its own lips; the website has no such column.
  app=$(grep -E "^\s*$token:" ui/src/index.css | grep -v 'theme-sense:' | sed 's/^ *//' | sort -u)
  web=$(grep -E "^\s*$token:" site/assets/css/site.css | sed 's/^ *//' | sort -u)
  [ "$app" = "$web" ] || fail "$token differs between ui/src/index.css and site/assets/css/site.css"
done

echo "• The website links its stylesheets and scripts by their content's hash (LESSONS 2026-11-13)"
if grep -rnE "'/assets/(css|js)/[^']+' \| relative_url" site/_layouts site/_includes; then
  fail "link these through | bust, not | relative_url, so a deploy never serves a new page on old CSS or JS"
fi

echo "• The motion tokens match: the app, the splash, the website and TRANS_ANIMATION.md (FR-100)"
for token in --motion-fast --motion-base --motion-slow --motion-base-out --motion-slow-out --delay-hint --delay-stale --ease-enter --ease-exit --ease-move; do
  # The value as declared, not the reduced mode's `var(...)` aliases.
  value=$({ grep -E "^\s*$token: [^v]" ui/src/index.css || true; } | sed -E "s/^ *$token: *//; s/;.*//" | sort -u)
  [ -n "$value" ] || { fail "$token is not declared in ui/src/index.css"; continue; }
  web=$({ grep -E "^\s*$token: [^v]" site/assets/css/site.css || true; } | sed -E "s/^ *$token: *//; s/;.*//" | sort -u)
  [ "$value" = "$web" ] || fail "$token is '$value' in ui/src/index.css but '$web' in site/assets/css/site.css"
  splash=$({ grep -E "^\s*$token: [^v]" ui/public/splash.css || true; } | sed -E "s/^ *$token: *//; s/;.*//" | sort -u)
  [ -z "$splash" ] || [ "$value" = "$splash" ] || fail "$token is '$value' in ui/src/index.css but '$splash' in ui/public/splash.css"
  grep -F "\`$token\`" docs/TRANS_ANIMATION.md | grep -qF "\`$value\`" || fail "$token: docs/TRANS_ANIMATION.md's table does not give '$value'"
done

echo "• The website's footnotes: each page's list, cited and written in both languages"
node scripts/check-footnotes.mjs || fail "site footnotes: fix site/_data/footnotes.yml or the notes in site/_data/i18n/<code>.yml (site/README.md)"

echo "• The metainfo's releases follow the CHANGELOG's Highlights (scripts/metainfo-releases.mjs)"
node scripts/metainfo-releases.mjs --check || fail "run node scripts/metainfo-releases.mjs and commit the metainfo"
echo "• The Flatpak's files follow the .deb's metainfo (scripts/flatpak-files.mjs)"
node scripts/flatpak-files.mjs --check || fail "run node scripts/flatpak-files.mjs and commit src-tauri/linux/flatpak/"

echo "• The website's languages: none named in a template, words and placeholders after English"
# With the site's packages installed (npm ci) it also builds the site and fails on English shown
# on a published language's pages; the pages workflow always does.
if [ -d node_modules/@11ty/eleventy ]; then i18n_mode=--build; else i18n_mode=; fi
node scripts/check-site-i18n.mjs $i18n_mode || fail "site languages: see the lines above (site/README.md, site/_data/languages.yml)"

echo "• ROADMAP and STATUS give every FR the same quarter (ADR-0053)"
awk '
  FNR == 1 { file++ }
  file == 1 && /^## (20[0-9][0-9]-Q[1-4]|Shipped)( |$)/ { when = $2; next }
  file == 1 && /^## / { when = "" }
  file == 1 && when != "" && match($0, /^\| FR-[0-9][0-9][0-9] \|/) { id = substr($0, 3, 6); if (!(id in road)) road[id] = when }
  file == 2 && match($0, /^\| FR-[0-9][0-9][0-9] \|/) { split($0, f, "|"); gsub(/ /, "", f[2]); gsub(/ /, "", f[4]); st[f[2]] = f[4] }
  END {
    for (id in road) if (!(id in st)) print id " has no row in STATUS"; else if (st[id] != road[id]) print id " is " road[id] " in ROADMAP but " st[id] " in STATUS"
    for (id in st) if (!(id in road)) print id " has no quarter in ROADMAP"
  }
' "$ROADMAP" "$STATUS" | while read -r line; do echo "  ✗ $line"; done | tee /tmp/check-docs-phase.$$
[ -s /tmp/check-docs-phase.$$ ] && fail "quarters differ between ROADMAP and STATUS"
rm -f /tmp/check-docs-phase.$$

echo "• The README's roadmap chart matches ROADMAP, STATUS and PRD (node bench/chart.mjs)"
python3 -I - <<'PY' || fail "docs/images/roadmap*.svg is stale: run node bench/chart.mjs"
import re, sys
status = {m[0]: (m[1], m[2]) for m in re.findall(r"^\| (FR-\d{3}) \|[^|]*\| ([^|]+?) \| ([^|]+?) \|", open("docs/STATUS.md").read(), re.M)}
prio, cur = {}, None
for line in open("docs/PRD.md").read().split("\n"):
    h = re.match(r"^### (FR-\d{3}) ", line)
    if h:
        cur = h.group(1); continue
    p = re.match(r"^\*\*(P[0-3])", line)
    if cur and p and cur not in prio:
        prio[cur] = p.group(1)
done = sum(1 for w, s in status.values() if s == "Done")
p0 = [i for i, p in prio.items() if p == "P0"]
p0done = sum(1 for i in p0 if status.get(i, ("", ""))[1] == "Done")
want = f"{p0done} of {len(p0)} checks done. {done} of {len(status)} planned to 2028."
svg = open("docs/images/roadmap.svg").read()
desc = re.search(r"<desc[^>]*>([^<]*)</desc>", svg).group(1)
quarters = re.findall(r"^## (20\d\d-Q[1-4]) — ", open("docs/ROADMAP.md").read(), re.M)
ok = desc.startswith(want) and all(f"{q}:" in desc for q in quarters)
if not ok:
    print(f"  wanted: {want} with {len(quarters)} quarters; the chart says: {desc[:120]}")
sys.exit(0 if ok else 1)
PY

echo "• Every chart bench/chart.mjs draws matches bench/results (issue #4: results committed without their charts)"
# chart.mjs writes in place, so its files are copied aside, drawn again, compared and put back.
snap=$(mktemp -d)
drawn="docs/images site/assets/img/charts site/_data/charts.json site/_data/landing.json bench/results/summary.json"
for p in $drawn; do mkdir -p "$snap/$(dirname "$p")"; cp -R "$p" "$snap/$p"; done
node bench/chart.mjs >/dev/null
stale=$(for p in $drawn; do diff -rq "$snap/$p" "$p" || true; done 2>&1 | sed -E 's/^Files .* and (.*) differ$/\1/' | tr '\n' ' ')
for p in docs/images site/assets/img/charts; do cp -R "$snap/$p/." "$p/"; done
cp "$snap/site/_data/charts.json" site/_data/charts.json
cp "$snap/site/_data/landing.json" site/_data/landing.json
cp "$snap/bench/results/summary.json" bench/results/summary.json
rm -rf "$snap"
[ -n "$stale" ] && fail "charts are stale, run node bench/chart.mjs: $stale"

echo "• Code health: files and functions within their thresholds or on the watch list (docs/CODE_HEALTH.md)"
node scripts/code-health.mjs || fail "code health: see the lines above (docs/CODE_HEALTH.md, scripts/code-health.json)"

echo "• Every lesson has an Area that the Rules table of LESSONS.md lists (the process review, 2026-11-12)"
awk '
  /^## Rules/ { rules = 1; next }
  /^## / { rules = 0; dated = ($0 ~ /^## (20[0-9][0-9]-|Before )/) }
  rules && /^### / { area[$2] = 1; next }
  dated && /^### / { if (title != "" && !tagged) print "no Area: " title; title = $0; tagged = 0; next }
  dated && /^- \*\*Area:\*\*/ {
    tagged = 1; line = $0; sub(/^- \*\*Area:\*\* */, "", line); n = split(line, tags, /, */)
    for (i = 1; i <= n; i++) if (!(tags[i] in area)) print "unknown Area " tags[i] ": " title
  }
  END { if (title != "" && !tagged) print "no Area: " title }
' docs/LESSONS.md | while read -r line; do echo "  ✗ $line"; done | tee /tmp/check-docs-areas.$$
[ -s /tmp/check-docs-areas.$$ ] && fail "a lesson without a known Area (docs/LESSONS.md, Rules)"
rm -f /tmp/check-docs-areas.$$

echo "• Every FR marked Done has its test (TESTING.md §2): a fn fr_NNN_ in the code, or a reason in scripts/fr-tests-exempt.txt"
untested=""
for fr in $(grep -E '^\| FR-[0-9]+ \|[^|]*\|[^|]*\| Done ' "$STATUS" | grep -oE '^\| FR-[0-9]+' | grep -oE '[0-9]+'); do
  grep -q "^FR-$fr " scripts/fr-tests-exempt.txt && continue
  grep -rqE "fn fr_${fr}_" crates src-tauri/src || untested="$untested FR-$fr"
done
[ -z "$untested" ] || fail "Done without a test:$untested (write its fr_NNN_ test, or name the check that covers it in scripts/fr-tests-exempt.txt)"

echo "• Code changes come with docs (DOCS_GUIDE.md)"
scripts/check-docs-with-code.sh || fail "code changed without docs; add the doc rows of DOCS_GUIDE.md, or [no-docs] with a reason in the message"

echo "• Markdown lint (markdownlint-cli2)"
if command -v npx >/dev/null 2>&1; then
  npx -y markdownlint-cli2@0.17.2 "**/*.md" "#node_modules" "#target" >/tmp/check-docs-mdlint.$$ 2>&1 \
    || { grep -E "^[^ ]+\.md:" /tmp/check-docs-mdlint.$$ | sed 's/^/  ✗ /'; fail "markdownlint found problems"; }
  rm -f /tmp/check-docs-mdlint.$$
else
  echo "  (npx not found: markdownlint skipped)"
fi

if [ "$failures" -gt 0 ]; then
  echo "check-docs: $failures problem(s) found"
  exit 1
fi
echo "check-docs: all checks passed"
