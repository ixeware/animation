"""Verify exported files, using the original study's luminance SSIM at the user's resolution."""
from pathlib import Path
import json
import sys
import numpy as np
from PIL import Image
from framematch.compare import ssim

ref = np.array(Image.open(sys.argv[1]).convert("RGB"), dtype=float)
gray = np.array([0.2126, 0.7152, 0.0722])
assert ref.shape == (298, 532, 3)
results = []
for file in map(Path, sys.argv[2:]):
    im = Image.open(file).convert("RGB")
    if im.size == (1920, 1080):
        # For the optional registered version with the screenshot border only.
        im = im.resize((532, 298), Image.Resampling.BOX)
    assert im.size == (532, 298)
    x = np.asarray(im, dtype=float)
    n = np.any(x != ref, axis=-1).sum()
    results.append(dict(name=file.name,ssim=ssim(ref@gray,x@gray),mae=float(abs(x-ref).mean()),differing=int(n)))
print(json.dumps(results, indent=2))
