#!/usr/bin/env bash
# Installs the motion-director skill for Claude Code (or any agent that reads a skills folder)
# and checks that this machine can render video.
#   ./install.sh                 -> ~/.claude/skills/motion-director
#   ./install.sh /path/to/skills -> /path/to/skills/motion-director
set -euo pipefail
here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
dest_root="${1:-$HOME/.claude/skills}"
dest="$dest_root/motion-director"
mkdir -p "$dest_root"
if [ -e "$dest" ]; then
  backup="$dest.bak.$(date +%Y%m%d%H%M%S)"
  mv "$dest" "$backup"
  echo "Existing copy moved to $backup"
fi
cp -R "$here/skills/motion-director" "$dest"
echo "Installed to $dest"
echo
if command -v node >/dev/null 2>&1; then
  node "$dest/scripts/doctor.mjs" || true
else
  echo "Node.js 22+ is not installed. The skill can still plan and write films;"
  echo "install Node 22+, ffmpeg and a Chromium-family browser to render them."
fi
