#!/bin/zsh
# Double-click in Finder: installs what is missing, starts the site and opens it.
cd "$(dirname "$0")" || exit 1
if ! command -v node >/dev/null; then
  for d in /opt/homebrew/bin /usr/local/bin "$HOME/.volta/bin" "$HOME/.local/bin"; do [[ -x "$d/node" ]] && export PATH="$d:$PATH"; done
  [[ -s "$HOME/.nvm/nvm.sh" ]] && source "$HOME/.nvm/nvm.sh"
fi
if ! command -v node >/dev/null; then
  echo "Нужен Node.js 20.9 или новее. Поставь LTS с nodejs.org и запусти этот файл ещё раз."; read -k 1; exit 1
fi
if ! node -e 'const [a,b]=process.versions.node.split(".").map(Number);process.exit(a>20||(a===20&&b>=9)?0:1)'; then
  echo "Node $(node -v) слишком старый, нужен 20.9 или новее. Обнови его с nodejs.org."; read -k 1; exit 1
fi
if [[ ! -d node_modules/next ]]; then
  echo "Первый запуск: ставлю зависимости..."
  npm install || { echo "npm install не прошёл, текст ошибки выше."; read -k 1; exit 1; }
fi
PORT=3000
while nc -z localhost $PORT 2>/dev/null; do PORT=$((PORT + 1)); done
echo "Сайт: http://localhost:$PORT  (закрой это окно, чтобы остановить)"
( until nc -z localhost $PORT 2>/dev/null; do sleep 0.5; done; open "http://localhost:$PORT" ) &
npx next dev -p $PORT
