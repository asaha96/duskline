#!/bin/zsh
cd "${0:A:h}" || exit 1
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
port="${PORT:-4173}"
url="http://localhost:$port"
if curl --noproxy '*' -fsS "$url/" 2>/dev/null | grep -q '<title>Duskline'; then
  open "$url"
  exit 0
fi
if ! command -v node >/dev/null; then
  echo "Duskline needs Node.js 22 or newer on the host."
  exit 1
fi
if [[ ! -f node_modules/three/build/three.module.js || ! -f node_modules/ws/index.js ]]; then
  npm ci || exit 1
fi
echo "Keep this window open while playing. Press Control-C here to stop the server."
(sleep 1; open "$url") &
exec node server.js
