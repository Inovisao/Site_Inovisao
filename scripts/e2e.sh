#!/usr/bin/env bash
# Sobe a pilha inteira num ambiente descartável e roda os testes de ponta a ponta.
#
# Usa portas próprias (Strapi 1340, site 4330) para não disputar com o servidor
# de desenvolvimento, e um banco SQLite novo a cada execução: assim o seed de
# desenvolvimento roda do zero e os dados são sempre os mesmos. O mesmo script
# vale no CI e na máquina de quem desenvolve.
set -euo pipefail

raiz="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
porta_api="${E2E_API_PORT:-1340}"
porta_site="${E2E_SITE_PORT:-4330}"
senha="${INOVISAO_DEV_ADMIN_PASSWORD:-Inovisao@2026}"
trabalho="$(mktemp -d)"
# O Strapi resolve DATABASE_FILENAME a partir da pasta do backend, então o banco
# descartável fica em backend/.tmp (ignorado pelo Git) e é apagado no fim.
banco=".tmp/e2e-$$.db"
pids=()
# Cada serviço sobe no próprio grupo de processos (job control ligado) para que o
# encerramento alcance o filho de verdade: matar só o "npm" deixava o Strapi vivo
# segurando a porta, e o banco apagado embaixo dele fazia a execução seguinte
# responder 500 em toda escrita.
set -m

encerrar() {
  local status=$?
  for pid in "${pids[@]:-}"; do
    kill -TERM -- "-$pid" 2>/dev/null || kill -TERM "$pid" 2>/dev/null || true
  done
  sleep 1
  for pid in "${pids[@]:-}"; do kill -KILL -- "-$pid" 2>/dev/null || true; done
  wait 2>/dev/null || true
  rm -rf "$trabalho" "$raiz/backend/$banco"
  exit $status
}
trap encerrar EXIT INT TERM

# Porta ocupada significa servidor de outra execução: os testes falariam contra
# dados alheios, então é melhor parar aqui e dizer quem está lá.
livre() {
  local porta="$1" nome="$2"
  command -v lsof >/dev/null 2>&1 || return 0
  if lsof -nP -iTCP:"$porta" -sTCP:LISTEN >/dev/null 2>&1; then
    echo "::error::a porta $porta ($nome) já está em uso:"
    lsof -nP -iTCP:"$porta" -sTCP:LISTEN
    exit 1
  fi
}
livre "$porta_api" "backend"
livre "$porta_site" "site"

aguardar() {
  local url="$1" nome="$2" log="$3"
  for _ in $(seq 1 90); do
    if curl -fsS -o /dev/null "$url" 2>/dev/null; then echo "  $nome no ar"; return 0; fi
    sleep 2
  done
  echo "::error::$nome nao subiu em 180s"; tail -40 "$log"; return 1
}

chave() { openssl rand -base64 16; }

echo "-> backend (porta $porta_api, banco novo)"
(
  cd "$raiz/backend"
  HOST=0.0.0.0 PORT="$porta_api" \
  APP_KEYS="$(chave),$(chave)" API_TOKEN_SALT="$(chave)" ADMIN_JWT_SECRET="$(chave)" \
  TRANSFER_TOKEN_SALT="$(chave)" JWT_SECRET="$(chave)" ENCRYPTION_KEY="$(chave)" \
  DATABASE_CLIENT=sqlite DATABASE_FILENAME="$banco" \
  INOVISAO_DEV_ADMIN_ENABLED=true INOVISAO_DEV_ADMIN_PASSWORD="$senha" \
  INOVISAO_FOTOS_NO_BANCO=true \
  INOVISAO_DEV_SEED_ENABLED=true STRAPI_ADMIN_AUTO_OPEN=false \
  NODE_ENV=development npm run develop
) > "$trabalho/backend.log" 2>&1 &
pids+=($!)
disown %% 2>/dev/null || true
aguardar "http://localhost:$porta_api/api/members" "backend" "$trabalho/backend.log"

echo "-> site (porta $porta_site, build de producao)"
(
  cd "$raiz/frontend"
  PUBLIC_STRAPI_URL="http://localhost:$porta_api" PUBLIC_TRILHA_EXEMPLO=true npm run build
) > "$trabalho/build.log" 2>&1 || { echo "::error::build do site falhou"; tail -40 "$trabalho/build.log"; exit 1; }
(
  cd "$raiz/frontend"
  npm run preview -- --port "$porta_site"
) > "$trabalho/site.log" 2>&1 &
pids+=($!)
disown %% 2>/dev/null || true
aguardar "http://localhost:$porta_site/pt-br" "site" "$trabalho/site.log"

echo "-> testes"
cd "$raiz/frontend"
if ! E2E_BASE_URL="http://localhost:$porta_site" \
  INOVISAO_DEV_ADMIN_PASSWORD="$senha" \
  E2E_API_URL="http://localhost:$porta_api" \
  npx playwright test "$@"; then
  # Um erro 500 na tela não diz nada sem o rastro do servidor: os logs vão para
  # um lugar que sobrevive à limpeza, e o fim do log do backend sai cru (filtrar
  # por "error" já esconde o rastro mais de uma vez).
  destino="${E2E_LOG_DIR:-$raiz/frontend/playwright-report/logs}"
  mkdir -p "$destino"
  cp "$trabalho"/*.log "$destino" 2>/dev/null || true
  echo "--- backend (fim do log; completo em $destino) ---"
  tail -60 "$trabalho/backend.log"
  exit 1
fi
