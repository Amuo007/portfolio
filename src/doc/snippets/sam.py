# HW12: Segment Anything (SAM, ViT-B). Prompts are points (+ positive / - negative) or a box; no text.
# Needs: %pip install segment-anything   (+ the 375 MB checkpoint, downloaded once by load_sam)
import json
import os
from urllib.request import urlretrieve

import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
from matplotlib.patches import Rectangle
from PIL import Image, ImageDraw
from segment_anything import sam_model_registry, SamPredictor

SAM_URL = "https://dl.fbaipublicfiles.com/segment_anything/sam_vit_b_01ec64.pth"
SAM_CHECKPOINT = os.path.expanduser("~/datasets/sam_vit_b_01ec64.pth")


def load_sam(checkpoint=None):
    """SAM ViT-B predictor. Uses sam_vit_b_01ec64.pth next to the notebook if it is there,
    otherwise SAM_CHECKPOINT (downloaded the first time)."""
    if checkpoint is None:
        checkpoint = "sam_vit_b_01ec64.pth" if os.path.exists("sam_vit_b_01ec64.pth") else SAM_CHECKPOINT
    if not os.path.exists(checkpoint):
        os.makedirs(os.path.dirname(os.path.abspath(checkpoint)), exist_ok=True)
        print("Downloading the SAM checkpoint (375 MB)...")
        urlretrieve(SAM_URL, checkpoint)
    sam = sam_model_registry["vit_b"](checkpoint=checkpoint)
    sam.eval()
    print("SAM ready:", checkpoint)
    return SamPredictor(sam)


def run_sam(predictor, points=None, labels=None, box=None):
    """predictor.set_image(image) first. SAM returns 3 candidate masks with its own quality score each;
    keep the best-scored one (never choose by IoU: that would use the answer).
    labels: 1 = positive point (object), 0 = negative point (not object). box = [x1, y1, x2, y2].
    Returns (mask, all 3 scores, best score)."""
    masks, scores, _ = predictor.predict(
        point_coords=np.array(points) if points else None,
        point_labels=np.array(labels) if labels else None,
        box=np.array(box) if box else None,
        multimask_output=True)
    best = int(np.argmax(scores))
    return masks[best], scores, float(scores[best])


def overlay(ax, image, mask, color=(0.1, 0.4, 1.0, 0.5)):
    ax.imshow(image)
    rgba = np.zeros((*mask.shape, 4))
    rgba[mask] = color
    ax.imshow(rgba)
    ax.axis("off")


def draw_prompts(ax, prompt, method):
    """Green star = positive point, red star = negative point, yellow = box."""
    if method in ("point", "posneg"):
        ax.plot(*prompt["positive"], marker="*", color="lime", markersize=18, markeredgecolor="black")
    if method == "posneg":
        for n in prompt["negative"]:
            ax.plot(*n, marker="*", color="red", markersize=18, markeredgecolor="white")
    if method == "box":
        x1, y1, x2, y2 = prompt["box"]
        ax.add_patch(Rectangle((x1, y1), x2 - x1, y2 - y1, fill=False, edgecolor="yellow", linewidth=2))


def iou(pred, ref):
    """IoU = |prediction AND reference| / |prediction OR reference| (nonzero pixels = object)."""
    pred, ref = np.asarray(pred) > 0, np.asarray(ref) > 0
    assert pred.shape == ref.shape, f"Mask sizes differ: {pred.shape} vs {ref.shape}"
    union = np.logical_or(pred, ref).sum()
    if union == 0:
        print("Empty union: both masks are empty")
        return float("nan")
    return np.logical_and(pred, ref).sum() / union


def error_map(ax, image, pred, ref, title=""):
    """Green = in both, red = extra (only SAM), blue = missed (only your reference)."""
    pred, ref = np.asarray(pred) > 0, np.asarray(ref) > 0
    rgba = np.zeros((*ref.shape, 4), np.uint8)
    rgba[pred & ref] = [0, 200, 0, 140]
    rgba[pred & ~ref] = [230, 0, 0, 160]
    rgba[~pred & ref] = [0, 80, 255, 160]
    ax.imshow(image)
    ax.imshow(rgba)
    ax.set_title(f"{title} IoU {iou(pred, ref):.3f}\ngreen both | red extra | blue missed", fontsize=9)
    ax.axis("off")


def outlines_to_mask(outlines, width, height):
    """Rebuild a mask from saved outline points: "add" outlines fill in, "cut" outlines remove, in order."""
    m = Image.new("L", (width, height), 0)
    d = ImageDraw.Draw(m)
    for o in outlines:
        d.polygon([tuple(p) for p in o["points"]], fill=255 if o["mode"] == "add" else 0)
    return np.array(m) > 0
