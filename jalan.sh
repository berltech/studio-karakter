#!/bin/bash
# Argumen: nama hasil, lalu pilihan render.py
cd "$(dirname "$0")" || exit 1; mkdir -p hasil/bingkai; rm -f hasil/bingkai/*.jpg; n=$1; shift
sudo docker run --rm --ipc=host --cpus 7 -v "$PWD:/k:ro" -v "$PWD/hasil/bingkai:/tmp/bingkai" mcr.microsoft.com/playwright/python:v1.55.0-noble sh -c "pip install -q playwright==1.55.0 2>/dev/null; timeout 3400 python /k/render.py $n $*"
