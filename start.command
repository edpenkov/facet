#!/bin/zsh
# Double-click in Finder: installs what is missing, starts the site and opens it.
cd "$(dirname "$0")" || exit 1
if ! command -v node >/dev/null; then
  for d in /opt/homebrew/bin /usr/local/bin "$HOME/.volta/bin" "$HOME/.local/bin"; do [[ -x "$d/node" ]] && export PATH="$d:$PATH"; done
  [[ -s "$HOME/.nvm/nvm.sh" ]] && source "$HOME/.nvm/nvm.sh"
fi
if ! command -v node >/dev/null; then
  echo "Node.js 20.9 or newer is needed. Install the LTS version from nodejs.org and open this file again."; read -k 1; exit 1
fi
if ! node -e 'const [a,b]=process.versions.node.split(".").map(Number);process.exit(a>20||(a===20&&b>=9)?0:1)'; then
  echo "Node $(node -v) is too old, 20.9 or newer is needed. Update it from nodejs.org."; read -k 1; exit 1
fi
if [[ ! -d node_modules/next ]]; then
  echo "First start: installing dependencies..."
  npm install || { echo "npm install failed, see the error above."; read -k 1; exit 1; }
fi
PORT=3000
while nc -z localhost $PORT 2>/dev/null; do PORT=$((PORT + 1)); done
echo "Site: http://localhost:$PORT  (close this window to stop it)"
( until nc -z localhost $PORT 2>/dev/null; do sleep 0.5; done; open "http://localhost:$PORT" ) &
npx next dev -p $PORT
