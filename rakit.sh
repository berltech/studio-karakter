#!/bin/bash
# Render penuh lalu gabung dengan suara. Argumen: folder proyek, halaman.
cd "$(dirname "$0")" || exit 1; P=$1; a=$(date +%s); ./jalan.sh "$2" 2>&1 | tail -8
b=$(date +%s); echo "{\"tahap\": \"Render gambar\", \"detik\": $((b-a))}" >> $P/waktu.jsonl
ffmpeg -v error -y -framerate 24 -i hasil/bingkai/%05d.jpg -i $P/campur.wav -map 0:v -map 1:a -c:v libx264 -preset medium -crf 18 -pix_fmt yuv420p -c:a aac -b:a 160k -shortest -movflags +faststart $P/video.mp4 || exit 1
c=$(date +%s); echo "{\"tahap\": \"Gabung video dan suara\", \"detik\": $((c-b))}" >> $P/waktu.jsonl; echo $c > $P/selesai
cat $P/waktu.jsonl; echo "total $((c-$(cat $P/mulai))) detik"; ffprobe -v error -show_entries stream=codec_name,width,height:format=duration,size -of csv=p=0 $P/video.mp4
