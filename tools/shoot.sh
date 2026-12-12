#!/bin/sh
blender -b --factory-startup -t 8 --python-exit-code 1 -P tools/render.py -- "$@" > /tmp/lowline-render.log 2>&1 || tail /tmp/lowline-render.log
