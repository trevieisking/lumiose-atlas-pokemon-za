#!/usr/bin/env bash
# Rebuild the checked-in speech model from scratch Flite v2.2 source and WASI SDK 34.
# Usage: bash scripts/build-atlas-voice.sh /absolute/fresh/flite /absolute/wasi-sdk /absolute/config.sub
set -euo pipefail

atlas_root="$(cd "$(dirname "$0")/.." && pwd)"
flite_source="$(cd "$1" && pwd)"
wasi_sdk="$(cd "$2" && pwd)"
config_sub="$3"
cd "$flite_source"
test "$(git rev-parse HEAD)" = e9e2e37c329dbe98bfeb27a1828ef9a71fa84f88

# Upstream v2.2 predates WASI target detection. The reactor reports fatal errors
# to the worker, which can recreate it. It does not use setjmp/longjmp.
cp "$config_sub" config.sub
python3 - <<'PY'
from pathlib import Path
path = Path("include/cst_error.h")
source = path.read_text()
before = "#else /* not palmos */\n#include <setjmp.h>"
after = ("#elif defined(__wasi__)\n"
         "/* Atlas WASI reactor: recover by recreating the voice after a fatal error. */\n"
         "typedef int jmp_buf;\n# define cst_error() abort()\n" + before)
assert before in source
path.write_text(source.replace(before, after))
PY
printf '%s\n' 'LEXES = cmulex' 'LANGS = usenglish' 'VOXES = cmu_us_slt' > config/atlas_voice.lv
CFLAGS="-O2 -ffunction-sections -fdata-sections" CC="$wasi_sdk/bin/clang" \
  AR="$wasi_sdk/bin/llvm-ar" RANLIB="$wasi_sdk/bin/llvm-ranlib" \
  ./configure --build=x86_64-pc-linux-gnu --host=wasm32-unknown-wasi --disable-shared --disable-sockets \
  --with-audio=none --with-lang=usenglish --with-lex=cmulex --with-vox=cmu_us_slt --with-langvox=atlas_voice
sed -i '/^CFLAGS /s/$/ -DCST_NO_SOCKETS -D_WASI_EMULATED_MMAN -D_WASI_EMULATED_PROCESS_CLOCKS/' config/config
make -C src -j6
make -C lang -j6
flite_lib="$(find build -type d -path '*/lib' -print -quit)"
"$wasi_sdk/bin/clang" -O2 -mexec-model=reactor -Iinclude "$atlas_root/scripts/atlas-flite.c" -L"$flite_lib" \
  -lflite_cmu_us_slt -lflite_usenglish -lflite_cmulex -lflite -lm -lwasi-emulated-mman -lwasi-emulated-process-clocks \
  -Wl,--gc-sections,--strip-all,--export=malloc,--export=free,--export=atlas_render,--export=atlas_samples,--export=atlas_sample_rate,--export=atlas_release \
  -o "$atlas_root/assets/atlas/read-aloud/flite-slt.wasm"
chmod 644 "$atlas_root/assets/atlas/read-aloud/flite-slt.wasm"
