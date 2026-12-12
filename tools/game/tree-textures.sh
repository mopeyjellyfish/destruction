#!/bin/sh
set -eu
tree=${1:-/tmp/lowline-forest/island_tree_02}
magick "$tree/textures/island_tree_02_leaves_diff_1k.jpg" "$tree/alpha.jpg" -alpha off -compose CopyOpacity -composite -quality 93 assets/web/maple_leaves.webp
magick "$tree/textures/island_tree_02_branches_diff_1k.jpg" -quality 91 assets/web/maple_bark.webp
