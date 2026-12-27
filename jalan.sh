#!/bin/bash
# Argumen: halaman, lalu pilihan render.py. HASIL dan DATA boleh diatur dari luar.
cd "$(dirname "$0")" || exit 1; B=${HASIL:-hasil/bingkai}; mkdir -p "$B"; rm -f "${B:?}"/*.jpg
D=(); [ -n "$DATA" ] && D=(-v "$(realpath "$DATA"):/k/data.json:ro")
sudo docker run --rm --init --ipc=host --cpus "${CPU:-6}" -e PEKERJA="${PEKERJA:-6}" -v "$PWD:/k:ro" -v "$(realpath "$B"):/tmp/bingkai" "${D[@]}" studio-render timeout 7000 python /k/render.py "$@"
