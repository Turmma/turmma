#!/bin/sh
# Pre-run da rotina da vigia, uma por Orquestrador (X9, RF17). O Maestri o roda por `$SHELL -i -c`, e por isso ele recebe o
# nome da rotina:
#
#   tools/processo/vigia-pre-run.sh "Vigia do processo"             o pre-run
#   tools/processo/vigia-pre-run.sh "Vigia do processo 2" --teste   imprime a decisão e sai 0, para provar o caminho
#
# Acha o terminal da rotina no `routines.json` do Maestri, roda o filtro (`vigia.ts`) no checkout deste arquivo, o térreo, e,
# se ele não pede, o quadro das linhas do andar da spec daquele terminal: linha ociosa com tarefa que parte. Imprime `/vigia` e
# sai 0 quando há o que olhar; sai 1, sem imprimir nada, quando não há (com código 0 e saída vazia o Maestri digitaria
# `{{output}}` literal no terminal). Cada execução deixa uma linha em ~/.local/state/vigia-pre-run.log.

repo="$(cd "$(dirname "$0")/../.." && pwd)" || exit 1
rotina="${1:-Vigia do processo}"
rotinas="$HOME/.maestri/routines.json"
log="$HOME/.local/state/vigia-pre-run.log"

# O Maestri é AppImage: o CLI e o socket mudam de lugar a cada abertura; vale o mais novo.
if [ -z "${MAESTRI_CLI:-}" ] || [ ! -x "$MAESTRI_CLI" ]; then
  MAESTRI_CLI=$(ls -td /tmp/.mount_Maestr*/resources/cli/maestri 2>/dev/null | head -1)
fi
export MAESTRI_CLI
[ -z "$MAESTRI_CLI" ] || PATH="$(dirname "$MAESTRI_CLI"):$PATH"
command -v node >/dev/null 2>&1 || PATH="$PATH:$(ls -d "$HOME"/.nvm/versions/node/*/bin 2>/dev/null | sort -V | tail -1)"
export PATH
if [ -z "${MAESTRI_SOCKET:-}" ]; then
  MAESTRI_SOCKET=$(ls -t /tmp/maestri-*/maestri.sock 2>/dev/null | head -1)
  export MAESTRI_SOCKET
fi

# A identidade é a do terminal que a rotina acorda: é ela que diz de quem é o que o filtro e o quadro olham.
ids=$(node -e '
const rotina = JSON.parse(require("fs").readFileSync(process.argv[1], "utf8")).payload.find((item) => item.name === process.argv[2])
if (rotina) console.log(`${rotina.terminalId ?? ""} ${rotina.workspaceId ?? ""}`)
' "$rotinas" "$rotina" 2>/dev/null)
if [ -n "$ids" ]; then
  MAESTRI_TERMINAL_ID=${ids%% *}
  MAESTRI_WORKSPACE_ID=${ids#* }
  export MAESTRI_TERMINAL_ID MAESTRI_WORKSPACE_ID
fi

decide() {
  cd "$repo" || { echo "/vigia"; return; }
  saida=$(node tools/processo/vigia.ts 2>/dev/null) || saida="/vigia"
  if [ -n "$saida" ]; then echo "/vigia"; return; fi
  # Na dúvida, acorda: o andar que não se sabe achar não é o mesmo que não haver andar.
  andar=$(node tools/processo/vigia.ts --andar 2>/dev/null) || { echo "/vigia"; return; }
  if [ -n "$andar" ]; then
    # O quadro que não roda (pasta que sumiu, recusa, erro) também é dúvida: o código se lê antes do `grep`, que o perderia.
    quadro=$(cd "$andar" && node tools/processo/linhas.ts 2>/dev/null) || { echo "/vigia"; return; }
    if printf '%s\n' "$quadro" | grep -q '^Partem agora'; then echo "/vigia"; fi
  fi
}

decisao=$(decide)
mkdir -p "$(dirname "$log")"
printf '%s rotina=%s decisao=%s terminal=%s\n' "$(date -u +%FT%TZ)" "$rotina" "${decisao:-nada}" "${MAESTRI_TERMINAL_ID:-?}" >>"$log"

if [ "${2:-}" = "--teste" ]; then
  echo "vigia-pre-run ok: ${decisao:-nada a olhar}"
  exit 0
fi
[ -n "$decisao" ] || exit 1
echo "$decisao"
