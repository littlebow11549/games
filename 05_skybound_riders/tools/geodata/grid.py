"""Projection and file identifiers for the shared SR-17.1 grids."""
import math

CITIES = {
    'shanghai': ('03', 121.491, 31.235, 12288),
    'tokyo': ('04', 139.766, 35.673, 12288),
    'hollywood': ('05', -118.369, 34.049, 14336),
}


def frame(name):
    code, lon, lat, radius = CITIES[name]
    # WGS84 differential at the origin. The game uses metres, south is +Z.
    k = 1 - .00669437999014 * math.sin(math.radians(lat)) ** 2
    a = math.pi / 180 * 6378137
    return (code, lon, lat, radius,
            a * math.cos(math.radians(lat)) / math.sqrt(k),
            a * (1 - .00669437999014) / k ** 1.5)
