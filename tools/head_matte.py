#!/usr/bin/env python3
"""Cut-out strip of the head for the "head over the frame" effect (BRIEF §5.5, level 2).

Runs the MediaPipe selfie_multiclass_256x256 segmenter (LiteRT) on a head-and-shoulders crop of
every source frame, smooths the matte over time and writes the source rows STRIP_Y0..STRIP_Y1 as
VP9 with alpha. Remotion places it over the top edge of the FaceBox.

usage: python3 tools/head_matte.py video/public/source.mp4 selfie_multiclass_256x256.tflite video/public/head_matte.webm
"""
import subprocess, sys
import cv2, numpy as np
from ai_edge_litert.interpreter import Interpreter

STRIP_Y0, STRIP_Y1 = 400, 576          # source rows kept in the strip (must match layers.tsx)
CROP = (180, 300, 720)                 # x0, y0, size of the square fed to the model
src, model, out = sys.argv[1:4]

it = Interpreter(model_path=model); it.allocate_tensors()
inp = it.get_input_details()[0]; outp = it.get_output_details()[0]
cap = cv2.VideoCapture(src)
W = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH)); H = STRIP_Y1 - STRIP_Y0
ff = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "bgra", "-s", f"{W}x{H}", "-r", "30",
                       "-i", "-", "-c:v", "libvpx-vp9", "-pix_fmt", "yuva420p", "-crf", "18", "-b:v", "0",
                       "-auto-alt-ref", "0", "-row-mt", "1", out], stdin=subprocess.PIPE)
x0, y0, s = CROP
prev = None
n = 0
while True:
    ok, bgr = cap.read()
    if not ok:
        break
    crop = bgr[y0:y0 + s, x0:x0 + s]
    x = cv2.resize(cv2.cvtColor(crop, cv2.COLOR_BGR2RGB), (256, 256), interpolation=cv2.INTER_AREA).astype(np.float32) / 255
    it.set_tensor(inp['index'], x[None]); it.invoke()
    y = it.get_tensor(outp['index'])[0]
    e = np.exp(y - y.max(-1, keepdims=True)); y = e / e.sum(-1, keepdims=True)
    a = cv2.resize(1 - y[..., 0], (s, s), interpolation=cv2.INTER_CUBIC)
    full = np.zeros(bgr.shape[:2], np.float32); full[y0:y0 + s, x0:x0 + s] = a
    m = np.clip((full - 0.30) / 0.40, 0, 1)                  # firm up the soft edges
    m = prev * 0.35 + m * 0.65 if prev is not None else m     # temporal smoothing against flicker
    prev = m
    m = cv2.GaussianBlur(m, (0, 0), 1.2)
    strip = bgr[STRIP_Y0:STRIP_Y1]
    alpha = (m[STRIP_Y0:STRIP_Y1] * 255).astype(np.uint8)
    ff.stdin.write(np.dstack([strip, alpha]).tobytes())
    n += 1
ff.stdin.close(); ff.wait()
print(f"{n} frames -> {out}", file=sys.stderr)
