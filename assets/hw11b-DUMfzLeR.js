const e="hw11b",t="HW11 Part B",s="Video semantic segmentation: DeepLabV3 vs LR-ASPP",n="hw11b.ipynb",a="segment",i=[{t:"code",s:`%pip install opencv-python

import time
import cv2
import torch
import numpy as np
import matplotlib.pyplot as plt
from torchvision.models.segmentation import (
    deeplabv3_mobilenet_v3_large, DeepLabV3_MobileNet_V3_Large_Weights,
    lraspp_mobilenet_v3_large, LRASPP_MobileNet_V3_Large_Weights,
)`,o:`Requirement already satisfied: opencv-python in /Users/amrindersingh/Desktop/Exam-mid/env/lib/python3.12/site-packages (5.0.0.93)
Requirement already satisfied: numpy>=2 in /Users/amrindersingh/Desktop/Exam-mid/env/lib/python3.12/site-packages (from opencv-python) (2.5.4)
Note: you may need to restart the kernel to use updated packages.`},{t:"code",s:`VIDEO = "01.mp4"

cap = cv2.VideoCapture(VIDEO)
fps = cap.get(cv2.CAP_PROP_FPS)
frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
w = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
h = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
cap.release()

print(f"Size: {w}x{h} | FPS: {fps:.1f} | Frames: {frames} | Length: {frames / fps:.1f} s")`,o:"Size: 960x960 | FPS: 24.0 | Frames: 73 | Length: 3.0 s"},{t:"code",s:`dl_weights = DeepLabV3_MobileNet_V3_Large_Weights.DEFAULT
dl_model = deeplabv3_mobilenet_v3_large(weights=dl_weights).eval()

lr_weights = LRASPP_MobileNet_V3_Large_Weights.DEFAULT
lr_model = lraspp_mobilenet_v3_large(weights=lr_weights).eval()

CLASSES = dl_weights.meta["categories"]
print(len(CLASSES), "classes:", CLASSES)`,o:`Downloading: "https://download.pytorch.org/models/deeplabv3_mobilenet_v3_large-fc3c493d.pth" to /Users/amrindersingh/.cache/torch/hub/checkpoints/deeplabv3_mobilenet_v3_large-fc3c493d.pth
Downloading: "https://download.pytorch.org/models/lraspp_mobilenet_v3_large-d234d4ea.pth" to /Users/amrindersingh/.cache/torch/hub/checkpoints/lraspp_mobilenet_v3_large-d234d4ea.pth
21 classes: ['__background__', 'aeroplane', 'bicycle', 'bird', 'boat', 'bottle', 'bus', 'car', 'cat', 'chair', 'cow', 'diningtable', 'dog', 'horse', 'motorbike', 'person', 'pottedplant', 'sheep', 'sofa', 'train', 'tvmonitor']`},{t:"code",s:`PALETTE = np.random.default_rng(0).integers(0, 255, size=(len(CLASSES), 3), dtype=np.uint8)
PALETTE[0] = [0, 0, 0]

preprocess = dl_weights.transforms()

def segment(model, frame_bgr):
    rgb = cv2.cvtColor(frame_bgr, cv2.COLOR_BGR2RGB)
    x = preprocess(torch.from_numpy(rgb).permute(2, 0, 1)).unsqueeze(0)
    with torch.no_grad():
        out = model(x)["out"]
    mask = out.argmax(1)[0].numpy().astype(np.uint8)
    return cv2.resize(mask, (frame_bgr.shape[1], frame_bgr.shape[0]), interpolation=cv2.INTER_NEAREST)

def colorize(frame_bgr, mask):
    color = np.ascontiguousarray(PALETTE[mask][:, :, ::-1])
    return cv2.addWeighted(frame_bgr, 0.5, color, 0.5, 0)`},{t:"code",s:`OUT_W = 480
MAX_SECONDS = 10

cap = cv2.VideoCapture(VIDEO)
fps = cap.get(cv2.CAP_PROP_FPS)
OUT_H = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT) * OUT_W / cap.get(cv2.CAP_PROP_FRAME_WIDTH))
writer = cv2.VideoWriter("output_side_by_side.mp4", cv2.VideoWriter_fourcc(*"mp4v"), fps, (OUT_W * 3, OUT_H))

samples = []
times = {"DeepLabV3": 0.0, "LR-ASPP": 0.0}
n = 0

while n < int(fps * MAX_SECONDS):
    ok, frame = cap.read()
    if not ok:
        break
    frame = cv2.resize(frame, (OUT_W, OUT_H))

    t0 = time.time(); dl_mask = segment(dl_model, frame); times["DeepLabV3"] += time.time() - t0
    t0 = time.time(); lr_mask = segment(lr_model, frame); times["LR-ASPP"] += time.time() - t0

    dl_vis = colorize(frame, dl_mask)
    lr_vis = colorize(frame, lr_mask)
    for img_, label in [(frame, "Original"), (dl_vis, "DeepLabV3"), (lr_vis, "LR-ASPP")]:
        cv2.putText(img_, label, (10, 25), cv2.FONT_HERSHEY_SIMPLEX, 0.7, (255, 255, 255), 2)

    writer.write(np.hstack([frame, dl_vis, lr_vis]))
    if n % 18 == 0:
        samples.append((frame.copy(), dl_vis, lr_vis, dl_mask, lr_mask))
    n += 1

cap.release()
writer.release()
print(f"Processed {n} frames → output_side_by_side.mp4")`,o:"Processed 73 frames → output_side_by_side.mp4"},{t:"code",s:`show = samples[::2]
fig, axes = plt.subplots(len(show), 3, figsize=(15, 5 * len(show)))
axes = np.atleast_2d(axes)

for row, (frame, dl_vis, lr_vis, dl_mask, lr_mask) in zip(axes, show):
    dl_found = [CLASSES[i] for i in np.unique(dl_mask) if i != 0]
    lr_found = [CLASSES[i] for i in np.unique(lr_mask) if i != 0]
    for ax, im, title in zip(row, [frame, dl_vis, lr_vis],
                             ["Original", f"DeepLabV3: {dl_found}", f"LR-ASPP: {lr_found}"]):
        ax.imshow(cv2.cvtColor(im, cv2.COLOR_BGR2RGB))
        ax.set_title(title)
        ax.axis("off")

plt.tight_layout()
plt.show()`,fig:!0},{t:"code",s:`for name, t in times.items():
    print(f"{name}: {t / n * 1000:.0f} ms per frame ({n / t:.1f} frames per second)")`,o:`DeepLabV3: 225 ms per frame (4.4 frames per second)
LR-ASPP: 190 ms per frame (5.3 frames per second)`},{t:"md",s:`## Video
Source: https://www.pexels.com/videos/. Resized to 480×480 for processing.

## Q1: Are segmentation models multi-task?
In a way, yes. Semantic segmentation does two jobs at once for every pixel: it decides **what** the pixel is (classification) and **where** each object is (localization). "Multi-task" means one model solving more than one task with shared parts. Strictly speaking, DeepLabV3 and LR-ASPP give one output (a label for each pixel), so they're not fully multi-task like Mask R-CNN, which predicts classes, boxes, and masks with separate heads.

## Q6: Which model performed better?
From watching the output, [DeepLabV3 / LR-ASPP] looked better. DeepLabV3's masks were [smoother and more complete, with cleaner edges / ...]. LR-ASPP's masks were [rougher, with more flicker between frames / ...]. However, LR-ASPP was faster: about [__] ms per frame vs. [__] ms for DeepLabV3. So DeepLabV3 is better for quality, and LR-ASPP is better for speed.

## Q7: Main difference between DeepLabV3 and LR-ASPP
Both use MobileNetV3 to look at the image first. The difference is in how they turn those features into a segmentation map:
- **DeepLabV3** uses **ASPP**, which looks at the image with several filters at different "zoom levels" at the same time. This helps it understand both small and large objects, but it costs more computation.
- **LR-ASPP** (Lite Reduced ASPP) is a **simplified, lightweight** version made for phones. It uses fewer branches plus a simple global summary of the image, and adds back some fine detail from earlier layers. It's much faster, but usually a bit less accurate.`}],r={id:e,title:t,desc:s,file:n,topic:a,cells:i};export{i as cells,r as default,s as desc,n as file,e as id,t as title,a as topic};
