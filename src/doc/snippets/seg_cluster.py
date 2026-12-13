# HW11 Part A: unsupervised segmentation = group pixels by color. No labels, no training.
import os
from io import BytesIO

import numpy as np
import requests
import matplotlib.pyplot as plt
from PIL import Image
from sklearn.cluster import KMeans, MeanShift, estimate_bandwidth

SAMPLES = ("coffee", "chelsea", "astronaut", "rocket")     # photos built into scikit-image


def load_rgb(source):
    """File path, URL, or a scikit-image sample name ("coffee", "chelsea", ...) -> RGB array (H, W, 3)."""
    if source in SAMPLES:
        from skimage import data
        return getattr(data, source)()
    if str(source).startswith("http"):
        r = requests.get(source, headers={"User-Agent": "Mozilla/5.0"}, timeout=30)
        r.raise_for_status()
        return np.array(Image.open(BytesIO(r.content)).convert("RGB"))
    return np.array(Image.open(source).convert("RGB"))


def kmeans_segment(img, k, seed=42):
    """Every pixel gets the color of its group center. Returns (segmented image, group of each pixel, inertia)."""
    pixels = img.reshape(-1, 3).astype(float)
    km = KMeans(n_clusters=k, n_init=10, random_state=seed)
    labels = km.fit_predict(pixels)
    segmented = km.cluster_centers_.astype(np.uint8)[labels].reshape(img.shape)
    return segmented, labels.reshape(img.shape[:2]), km.inertia_


def elbow(img, ks=range(1, 11)):
    """Inertia for every K (how far pixels are from their group color). Best K = where the curve bends."""
    inertias = []
    for k in ks:
        inertias.append(kmeans_segment(img, k)[2])
        print(f"K={k:2}  inertia={inertias[-1]:,.0f}")
    plt.plot(list(ks), inertias, marker="o")
    plt.xlabel("K (number of color groups)")
    plt.ylabel("Inertia")
    plt.title("Elbow method")
    plt.grid(True)
    plt.show()
    return inertias


def meanshift_segment(img, quantile=0.1, sample=10000, seed=42):
    """Mean Shift finds the number of groups by itself. It is slow, so it learns from a random sample
    of pixels, then labels every pixel. Returns (segmented image, labels, number of groups, bandwidth)."""
    pixels = img.reshape(-1, 3).astype(float)
    rng = np.random.default_rng(seed)
    sub = pixels[rng.choice(len(pixels), min(sample, len(pixels)), replace=False)]
    bw = estimate_bandwidth(sub, quantile=quantile, random_state=seed)
    ms = MeanShift(bandwidth=bw, bin_seeding=True).fit(sub)
    labels = ms.predict(pixels)
    segmented = ms.cluster_centers_.astype(np.uint8)[labels].reshape(img.shape)
    return segmented, labels.reshape(img.shape[:2]), len(ms.cluster_centers_), bw


def otsu_segment(img):
    """Thresholding = the simplest unsupervised segmentation: 2 groups by brightness.
    Otsu picks the cut-off automatically. Returns (mask, threshold)."""
    from skimage.color import rgb2gray
    from skimage.filters import threshold_otsu
    gray = rgb2gray(img)
    t = threshold_otsu(gray)
    return gray > t, t


def show_row(images, titles, size=4.5):
    fig, axes = plt.subplots(1, len(images), figsize=(size * len(images), size))
    for ax, im, t in zip(np.atleast_1d(axes), images, titles):
        ax.imshow(im, cmap="gray" if im.ndim == 2 else None)
        ax.set_title(t)
        ax.axis("off")
    plt.tight_layout()
    plt.show()


def show_groups(img, labels, cols=3):
    """Each group on its own (other pixels white) with its share of the image."""
    k = int(labels.max()) + 1
    rows = (k + cols - 1) // cols
    fig, axes = plt.subplots(rows, cols, figsize=(5 * cols, 4 * rows), squeeze=False)
    for i, ax in enumerate(axes.flat):
        ax.axis("off")
        if i < k:
            mask = labels == i
            show = np.full_like(img, 255)
            show[mask] = img[mask]
            ax.imshow(show)
            ax.set_title(f"Group {i + 1} ({mask.mean():.0%} of pixels)")
    plt.tight_layout()
    plt.show()
