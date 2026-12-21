#!/usr/bin/env python3
"""Generate fictional raster posters with only Python stdlib and ffmpeg."""
import colorsys
import math
import pathlib
import subprocess
import tempfile

out = pathlib.Path(__file__).resolve().parent / 'posters'
out.mkdir(exist_ok=True)
with tempfile.TemporaryDirectory() as tmp:
    folder = pathlib.Path(tmp)
    for i in range(1, 49):
        hue = (i * 0.61803398875) % 1
        a = colorsys.hsv_to_rgb(hue, .67, .83)
        b = colorsys.hsv_to_rgb((hue + .18) % 1, .75, .18)
        data = bytearray()
        for y in range(450):
            t = y / 449
            for x in range(300):
                glow = max(0, 1 - math.hypot((x-150)/160, (y-150)/180))
                hill = y > 280 + 40 * math.sin(x/69 + i)
                sun = (x-(70+i*17%160))**2 + (y-110)**2 < (24+i%24)**2
                for k in range(3):
                    val = (a[k]*(1-t)+b[k]*t)*(.68+.32*glow)
                    if hill: val *= .44
                    if sun: val = .90 if k < 2 else .68
                    data.append(int(255*min(1,val)))
        (folder / f'poster-{i:03d}.ppm').write_bytes(b'P6\n300 450\n255\n'+data)
    subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-framerate','1','-i',str(folder/'poster-%03d.ppm'),'-frames:v','48','-q:v','3',str(out/'poster-%03d.jpg')],check=True)
