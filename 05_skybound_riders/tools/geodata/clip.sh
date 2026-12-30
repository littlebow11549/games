#!/bin/sh
# Run in a scratch directory containing the Geofabrik 2026-12-29 sources.
# Include complete ways and multipolygons beyond the surface raster.
set -eu
clip() {
    osmium extract --strategy smart -S types=multipolygon \
      --bbox "$3" -o "$1.tmp.osm.pbf" --overwrite "$2-261229.osm.pbf"
    mv "$1.tmp.osm.pbf" "$1.osm.pbf"
}
clip shanghai shanghai 121.35,31.11,121.632,31.36
clip tokyo kanto 139.618,35.55,139.914,35.796
clip hollywood socal -118.54,33.91,-118.198,34.188
