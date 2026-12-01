import sys, glob
from PIL import Image, ImageDraw
files = sys.argv[2:]
out = sys.argv[1]
W = 360; H = 640
cols = min(6, len(files))
rows = (len(files) + cols - 1) // cols
c = Image.new('RGB', (cols * (W + 8), rows * (H + 30)), (40, 40, 40))
d = ImageDraw.Draw(c)
for i, f in enumerate(files):
    im = Image.open(f).convert('RGB').resize((W, H))
    x = (i % cols) * (W + 8); y = (i // cols) * (H + 30)
    c.paste(im, (x, y + 26)); d.text((x + 4, y + 6), f.split('/')[-1][:44], fill=(255, 255, 255))
c.save(out, quality=88)
