# HW11 Part B: semantic segmentation (a class for every pixel) of a video, frame by frame with OpenCV.
# Both models: MobileNetV3 backbone, pretrained on the 21 Pascal VOC classes (person, car, dog, ...).
import os
import time
from urllib.request import urlretrieve

import cv2
import numpy as np
import torch
import matplotlib.pyplot as plt
from torchvision.models.segmentation import (deeplabv3_mobilenet_v3_large, DeepLabV3_MobileNet_V3_Large_Weights,
                                             lraspp_mobilenet_v3_large, LRASPP_MobileNet_V3_Large_Weights)


def load_seg_models():
    """Returns ({"DeepLabV3": model, "LR-ASPP": model}, class names, preprocessing)."""
    dl_w = DeepLabV3_MobileNet_V3_Large_Weights.DEFAULT
    lr_w = LRASPP_MobileNet_V3_Large_Weights.DEFAULT
    models = {"DeepLabV3": deeplabv3_mobilenet_v3_large(weights=dl_w).eval(),
              "LR-ASPP": lraspp_mobilenet_v3_large(weights=lr_w).eval()}
    classes = dl_w.meta["categories"]
    print(len(classes), "classes:", classes)
    return models, classes, dl_w.transforms()


def get_video(source):
    """A file path, or a URL that is downloaded once. Prints size, FPS, frames, length."""
    if str(source).startswith("http"):
        path = os.path.basename(source.split("?")[0])
        if not os.path.exists(path):
            urlretrieve(source, path)
        source = path
    cap = cv2.VideoCapture(source)
    if not cap.isOpened():
        raise FileNotFoundError(f"OpenCV cannot open the video: {source}")
    fps, n = cap.get(cv2.CAP_PROP_FPS), int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
    w, h = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH)), int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    cap.release()
    print(f"{source}: {w}x{h} | FPS {fps:.1f} | {n} frames | {n / fps:.1f} s")
    return source


def segment(model, frame_bgr, preprocess):
    """One BGR frame -> class number for every pixel (same size as the frame)."""
    rgb = cv2.cvtColor(frame_bgr, cv2.COLOR_BGR2RGB)
    x = preprocess(torch.from_numpy(rgb).permute(2, 0, 1)).unsqueeze(0)
    with torch.no_grad():
        out = model(x)["out"]
    mask = out.argmax(1)[0].numpy().astype(np.uint8)
    return cv2.resize(mask, (frame_bgr.shape[1], frame_bgr.shape[0]), interpolation=cv2.INTER_NEAREST)


PALETTE = np.random.default_rng(0).integers(0, 255, size=(21, 3), dtype=np.uint8)
PALETTE[0] = [0, 0, 0]          # background = black


def colorize(frame_bgr, mask, alpha=0.5):
    """Blend a color per class over the frame."""
    color = np.ascontiguousarray(PALETTE[mask][:, :, ::-1])
    return cv2.addWeighted(frame_bgr, 1 - alpha, color, alpha, 0)


def segment_video(video, models, preprocess, out_path="output_side_by_side.mp4", out_w=480,
                  max_seconds=10, sample_every=18):
    """Original | model 1 | model 2 side by side into an .mp4. Returns (sample frames, ms per frame, frames)."""
    cap = cv2.VideoCapture(video)
    fps = cap.get(cv2.CAP_PROP_FPS)
    out_h = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT) * out_w / cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    writer = cv2.VideoWriter(out_path, cv2.VideoWriter_fourcc(*"mp4v"), fps, (out_w * (len(models) + 1), out_h))
    samples, times, n = [], {name: 0.0 for name in models}, 0
    while n < int(fps * max_seconds):
        ok, frame = cap.read()
        if not ok:
            break
        frame = cv2.resize(frame, (out_w, out_h))
        panels, masks = [frame.copy()], {}
        for name, model in models.items():
            t0 = time.time()
            masks[name] = segment(model, frame, preprocess)
            times[name] += time.time() - t0
            panels.append(colorize(frame, masks[name]))
        for img, label in zip(panels, ["Original"] + list(models)):
            cv2.putText(img, label, (10, 25), cv2.FONT_HERSHEY_SIMPLEX, 0.7, (255, 255, 255), 2)
        writer.write(np.hstack(panels))
        if n % sample_every == 0:
            samples.append((panels, masks))
        n += 1
    cap.release()
    writer.release()
    ms = {name: 1000 * t / max(n, 1) for name, t in times.items()}
    print(f"Processed {n} frames -> {out_path}")
    for name, v in ms.items():
        print(f"{name}: {v:.0f} ms per frame ({1000 / v:.1f} frames per second)")
    return samples, ms, n


def show_samples(samples, classes, every=2):
    """Sample frames: original and each model, titled with the classes it found."""
    show = samples[::every]
    fig, axes = plt.subplots(len(show), len(show[0][0]), figsize=(5 * len(show[0][0]), 4 * len(show)), squeeze=False)
    for row, (panels, masks) in zip(axes, show):
        titles = ["Original"] + [f"{name}: {[classes[i] for i in np.unique(m) if i != 0]}" for name, m in masks.items()]
        for ax, img, t in zip(row, panels, titles):
            ax.imshow(cv2.cvtColor(img, cv2.COLOR_BGR2RGB))
            ax.set_title(t, fontsize=9)
            ax.axis("off")
    plt.tight_layout()
    plt.show()
