# Colours at matching points of the reference and a render: python3 probe.py ours.jpg
import sys
from PIL import Image
import numpy as np
P = {'head_lit': (840, 440), 'head_mid': (960, 520), 'head_shadow': (1120, 470), 'head_low': (980, 580), 'neck': (975, 625),
     'torso_lit': (880, 760), 'torso_mid': (960, 860), 'torso_shadow': (1040, 800), 'arm_upper': (760, 760), 'fist': (610, 815),
     'pole_top': (640, 150), 'pole_low_left': (540, 950), 'pole_low_right': (690, 950), 'pants': (930, 1040),
     'bg_sky_left': (120, 80), 'bg_left_mid': (200, 600), 'bg_office': (1400, 250), 'bg_office2': (1650, 500), 'bg_trees': (1450, 650), 'bg_shops': (1500, 890), 'bg_street': (300, 1020), 'bg_behind_head': (1230, 420)}
def avg(im, x, y, r=4): return im[y - r:y + r + 1, x - r:x + r + 1].reshape(-1, 3).mean(0).astype(int)
ref = np.asarray(Image.open(__import__('os').environ.get('MIKO_REF', '/mnt/project-files/demo/miko_frame_match/miko_ref_045s.png')).convert('RGB')).astype(int)
our = np.asarray(Image.open(sys.argv[1]).convert('RGB').resize((1920, 1080))).astype(int)
for k, (x, y) in P.items():
    a, b = avg(ref, x, y), avg(our, x, y)
    print(f'{k:15s} ref #{a[0]:02x}{a[1]:02x}{a[2]:02x} {int(a.mean()):3d}   ours #{b[0]:02x}{b[1]:02x}{b[2]:02x} {int(b.mean()):3d}   diff {int(b.mean() - a.mean()):+4d}')
