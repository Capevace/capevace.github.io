#!/bin/zsh
# Records each featured project's art (components/projects/art/*) to
# WEBM + GIF, plus a PNG still, for use outside the site (e.g. mateffy.org).
#
#   scripts/export-art.sh [slug[:seconds] ...]   (default: all featured projects,
#                                                 each recorded for one loop)
#
# Needs the dev server on :5300, agent-browser and ffmpeg. Output goes to
# public/projects/art/exports/<slug>.{webm,gif,png} (served by the site, too).
set -e
cd "${0:A:h}/.."
BASE=${BASE:-http://localhost:5300}
SECONDS_TO_RECORD=${SECONDS_TO_RECORD:-6}
OUT=public/projects/art/exports
TMP=$(mktemp -d)
S=(--session art-export)
mkdir -p $OUT

slugs=("$@")
if (( ${#slugs} == 0 )); then
  # seconds = one full animation loop, so the GIF/WEBM loops seamlessly
  slugs=(briefkasten:7.6 struktur:7.6 dialekt:12.6 gesetz:9 datamark:12 laraperf:10 optiwire:11
         laravel-tenants:8 laravel-rust-wasm:7.2 laravel-job-progress:6.4 laravel-introspect:9 thesis-data-wizard:5
         beer-robot:10 cabinet-for-laravel:9 chrome-dino-machine-learning:9)
fi

agent-browser $S --headed open "about:blank" >/dev/null 2>&1
agent-browser $S set viewport 768 384 >/dev/null

for entry in $slugs; do
  slug=${entry%%:*}
  secs=$SECONDS_TO_RECORD; [[ $entry == *:* ]] && secs=${entry#*:}
  echo "→ $slug (${secs}s)"
  # Still frame (inactive state)
  agent-browser $S open "$BASE/art-lab.html?export=$slug&active=0" >/dev/null 2>&1
  agent-browser $S wait 1500 >/dev/null
  agent-browser $S screenshot "$OUT/$slug.png" >/dev/null

  # Animation (active from the first frame)
  agent-browser $S record start "$TMP/$slug.webm" "$BASE/art-lab.html?export=$slug&active=1" >/dev/null
  sleep $(( secs + 1 ))
  agent-browser $S record stop >/dev/null

  # The recorder stores frames only when something changes (variable frame
  # rate), so resample to a constant rate and pad the end with the last frame.
  dur=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$TMP/$slug.webm")
  ss=0; (( dur > secs )) && ss=0.6
  pad="tpad=stop_mode=clone:stop_duration=$secs"
  ffmpeg -loglevel error -y -ss $ss -i "$TMP/$slug.webm" \
    -vf "crop=768:384:0:0,fps=30,$pad" -t $secs -c:v libvpx-vp9 -b:v 0 -crf 33 -an "$OUT/$slug.webm"
  ffmpeg -loglevel error -y -ss $ss -i "$TMP/$slug.webm" \
    -vf "crop=768:384:0:0,fps=20,$pad,scale=384:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=128:stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=4" \
    -t $secs "$OUT/$slug.gif"
  ls -la "$OUT/$slug".* | awk '{print "   " $5 "\t" $9}'
done

agent-browser $S close >/dev/null 2>&1 || true
rm -rf $TMP
