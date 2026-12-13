# HW08 Part B: OWLv2 finds objects from TEXT prompts ("open vocabulary"): no training, any words.
# Needs: %pip install transformers scipy   (first run downloads the model, about 620 MB)
import os
from io import BytesIO

import requests
import torch
import matplotlib.pyplot as plt
from PIL import Image, ImageDraw
from transformers import Owlv2Processor, Owlv2ForObjectDetection

OWL_DEVICE = "mps" if torch.backends.mps.is_available() else "cpu"


def load_owlv2(name="google/owlv2-base-patch16-ensemble"):
    """Returns (processor, model)."""
    processor = Owlv2Processor.from_pretrained(name)
    model = Owlv2ForObjectDetection.from_pretrained(name).to(OWL_DEVICE).eval()
    print("OWLv2 loaded on", OWL_DEVICE)
    return processor, model


def load_pil(source):
    """File path or URL -> RGB PIL image. Many sites block Python unless it sends a browser User-Agent."""
    if str(source).startswith("http"):
        r = requests.get(source, headers={"User-Agent": "Mozilla/5.0"}, timeout=30)
        r.raise_for_status()
        return Image.open(BytesIO(r.content)).convert("RGB")
    return Image.open(source).convert("RGB")


def owl_detect(processor, model, image, prompts, threshold=0.2, max_det=15):
    """Detections, best first: list of (prompt word, score, [x1, y1, x2, y2] in pixels)."""
    inputs = processor(text=[prompts], images=image, return_tensors="pt").to(OWL_DEVICE)
    with torch.no_grad():
        outputs = model(**inputs)
    side = max(image.size)          # OWLv2 pads the photo to a square, so scale boxes to that square
    res = processor.post_process_grounded_object_detection(
        outputs=outputs, target_sizes=torch.tensor([[side, side]], device=OWL_DEVICE),
        threshold=threshold, text_labels=[prompts])[0]
    order = res["scores"].argsort(descending=True)[:max_det]
    return [(prompts[int(res["labels"][i])], float(res["scores"][i]), res["boxes"][i].tolist())
            for i in order.tolist()]


def save_crops(image, dets, pad_ratio=0.1, folder="person_crops"):
    """Grow every box by pad_ratio of its size on each side, crop it and save a PNG.
    Returns (padded detections, saved file paths)."""
    os.makedirs(folder, exist_ok=True)
    W, H = image.size
    padded, paths = [], []
    for rank, (label, score, (x1, y1, x2, y2)) in enumerate(dets, start=1):
        px, py = (x2 - x1) * pad_ratio, (y2 - y1) * pad_ratio
        box = [max(0, int(x1 - px)), max(0, int(y1 - py)), min(W, int(x2 + px)), min(H, int(y2 + py))]
        path = os.path.join(folder, f"person_{rank:02d}_{label}_{score:.2f}.png")
        image.crop(box).save(path)
        padded.append((label, score, box))
        paths.append(path)
    print(f"Saved {len(paths)} crops in {folder}/")
    return padded, paths


def draw_dets(image, dets, color="lime"):
    """Copy of the image with numbered boxes and "label score" tags."""
    out = image.copy()
    d = ImageDraw.Draw(out)
    for rank, (label, score, box) in enumerate(dets, start=1):
        d.rectangle(box, outline=color, width=3)
        xy = (box[0], max(0, box[1] - 14))
        text = f"{rank} {label} {score:.2f}"
        d.rectangle(d.textbbox(xy, text), fill=color)
        d.text(xy, text, fill="black")
    return out


def show_crops(paths, cols=8):
    """Show saved crops in a grid."""
    if not paths:
        print("No crops to show.")
        return
    rows = (len(paths) + cols - 1) // cols
    fig, axes = plt.subplots(rows, cols, figsize=(2 * cols, 3 * rows), squeeze=False)
    for ax in axes.flat:
        ax.axis("off")
    for ax, p in zip(axes.flat, paths):
        ax.imshow(Image.open(p))
        ax.set_title(os.path.basename(p)[:18], fontsize=8)
    plt.tight_layout()
    plt.show()
