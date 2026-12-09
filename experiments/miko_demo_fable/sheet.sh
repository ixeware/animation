#!/bin/bash
# contact sheet of a time range: sheet.sh video.mp4 out.jpg start end [fps=10] [cols=5] [w=400]
v=$1; o=$2; a=$3; b=$4; fps=${5:-10}; cols=${6:-5}; w=${7:-400}
n=$(python3 -c "import math;print(math.ceil(($b-$a)*$fps))")
rows=$(( (n + cols - 1) / cols ))
ffmpeg -v error -y -ss $a -t $(python3 -c "print($b-$a)") -i "$v" -vf "fps=$fps,scale=$w:-1,tile=${cols}x${rows}:padding=4:color=black" -frames:v 1 -q:v 3 "$o"
