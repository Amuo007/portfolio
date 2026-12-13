const e="hw11a",n="HW11 Part A",t="Unsupervised segmentation: K-means, elbow method, Mean Shift",s="HW-a11.ipynb",a="segment",i=[{t:"md",s:`#1
**Supervised segmentation**
- The model is trained on photos where every pixel has already been labeled by a person, like "road," "sky," or "car."
- Because it learned from labels, it can actually recognize and name what each region is.
- It needs a lot of labeled data and training time, which can be expensive to collect.
- Two well-known methods are **U-Net** (often used for medical scans) and **Mask R-CNN** (outlines each object separately).

**Unsupervised segmentation**
- There are no labels and no training. Pixels are grouped only by how similar they look, like color or brightness.
- It can tell which pixels belong together, but it doesn't know what they are, so it just calls them group 1, group 2, and so on.
- It's fast and works on any image right away, but it can mix up different objects that happen to have similar colors.
- Two well-known methods are **K-means clustering** (you choose the number of groups) and **Mean Shift clustering** (it finds the number of groups on its own).`},{t:"md",s:`## Well-Known Methods

**Supervised**
- **U-Net**: learns from labeled images and is commonly used to outline things in medical scans.
- **Mask R-CNN**: finds each object in a photo and colors in its exact shape.

**Unsupervised**
- **K-means**: groups pixels by color into a number of groups you pick.
- **Mean Shift**: groups pixels by color too, but figures out how many groups there should be on its own.`},{t:"code",s:`import numpy as np
import matplotlib.pyplot as plt
from PIL import Image
from sklearn.cluster import KMeans, MeanShift, estimate_bandwidth

print("Imports OK")`,o:"Imports OK"},{t:"code",s:`img = np.array(Image.open("01.jpeg").convert("RGB"))
print("Shape:", img.shape)

plt.imshow(img)
plt.axis("off")
plt.show()`,o:"Shape: (350, 613, 3)",fig:!0},{t:"code",s:`pixels = img.reshape(-1, 3).astype(float)
print("Pixels:", pixels.shape)

def kmeans_segment(k):
    km = KMeans(n_clusters=k, n_init=10, random_state=42)
    labels = km.fit_predict(pixels)
    centers = km.cluster_centers_.astype(np.uint8)
    segmented = centers[labels].reshape(img.shape)
    return segmented, km.inertia_`,o:"Pixels: (214550, 3)"},{t:"code",s:`ks = [2, 3, 5, 8]
fig, axes = plt.subplots(1, len(ks) + 1, figsize=(18, 4))

axes[0].imshow(img)
axes[0].set_title("Original")

for ax, k in zip(axes[1:], ks):
    seg, _ = kmeans_segment(k)
    ax.imshow(seg)
    ax.set_title(f"K = {k}")

for ax in axes:
    ax.axis("off")
plt.show()`,fig:!0},{t:"code",s:`k_values = range(1, 11)
inertias = []

for k in k_values:
    _, inertia = kmeans_segment(k)
    inertias.append(inertia)
    print(f"K={k}  inertia={inertia:,.0f}")

plt.plot(list(k_values), inertias, marker="o")
plt.xlabel("K (number of color groups)")
plt.ylabel("Inertia (how messy the groups are)")
plt.title("Elbow method")
plt.grid(True)
plt.show()`,o:`K=1  inertia=3,804,902,753
K=2  inertia=1,723,256,292
K=3  inertia=988,082,635
K=4  inertia=720,285,512
K=5  inertia=493,533,506
K=6  inertia=401,725,263
K=7  inertia=340,317,227
K=8  inertia=291,632,827
K=9  inertia=258,932,665
K=10  inertia=231,167,536`,fig:!0},{t:"code",s:`rng = np.random.default_rng(42)
sample = pixels[rng.choice(len(pixels), 10000, replace=False)]

bw = estimate_bandwidth(sample, quantile=0.1, random_state=42)
ms = MeanShift(bandwidth=bw, bin_seeding=True)
ms.fit(sample)

ms_labels = ms.predict(pixels)
ms_centers = ms.cluster_centers_.astype(np.uint8)
ms_img = ms_centers[ms_labels].reshape(img.shape)

print(f"Bandwidth: {bw:.1f} | Groups found: {len(ms_centers)}")`,o:"Bandwidth: 53.1 | Groups found: 9"},{t:"code",s:`km5, _ = kmeans_segment(5)

fig, axes = plt.subplots(1, 3, figsize=(15, 4))
for ax, im, title in zip(axes, [img, km5, ms_img],
                         ["Original", "K-means (K=5)", f"Mean Shift ({len(ms_centers)} groups)"]):
    ax.imshow(im)
    ax.set_title(title)
    ax.axis("off")
plt.show()`,fig:!0},{t:"md",s:`## K-means Results

I tried K = 2, 3, 5, and 8. With K = 2 the image was just two colors and very blocky. As K went up, more detail came back, and by K = 8 it looked close to the original, like a poster filter.

## Elbow Method

Inertia dropped a lot from K = 1 to K = 3, kept dropping until K = 5, and then barely changed after that. So the best K is about **5**. That matched what I saw: K = 5 already showed the main regions clearly.

## Mean Shift Results

Mean Shift found **___ groups** on its own, without me choosing a number. Compared to K-means (K = 5), it looked [similar / more detailed / simpler]. It was nice not having to pick K, but it was much slower, so I trained it on 10,000 sample pixels.m`},{t:"md",s:`Yes. Thresholding splits an image into regions (usually foreground and background) by picking a brightness cutoff: pixels brighter than the cutoff go in one group, and darker pixels go in the other. It doesn't use any labeled data or training, so it counts as unsupervised. Methods like **Otsu's method** even choose the cutoff automatically by looking at the image's brightness values. It's basically the simplest version of clustering, with just 2 groups based on brightness alone.

Differences between K-means and Mean Shift

- **Number of groups:** K-means needs you to choose K ahead of time. Mean Shift figures out the number of groups on its own.
- **Main setting:** K-means depends on K. Mean Shift depends on the bandwidth, which is how big an area it looks at around each point.
- **Shape of groups:** K-means tends to make round, evenly sized groups. Mean Shift can find groups of different shapes and sizes.
- **Speed:** K-means is fast, even on large images. Mean Shift is much slower, which is why I trained it on a sample of 10,000 pixels.

## Limitations

**K-means**
- You have to pick K yourself, and the elbow method doesn't always give a clear answer.
- It only looks at color, so two separate objects with similar colors get merged into the same group.
- Results can change depending on the random starting points.

**Mean Shift**
- It's slow on large images because it compares each point with its neighbors.
- The result depends heavily on the bandwidth: too large and everything merges, too small and you get too many tiny groups.
- Like K-means, it only knows "these pixels look similar," not what the objects actually are.`},{t:"code",s:`ks = range(2, 11)
fig, axes = plt.subplots(3, 3, figsize=(15, 9))

for ax, k in zip(axes.flat, ks):
    seg, _ = kmeans_segment(k)
    ax.imshow(seg)
    ax.set_title(f"K = {k}")
    ax.axis("off")

plt.tight_layout()
plt.show()`,fig:!0},{t:"code",s:`K = 6
km = KMeans(n_clusters=K, n_init=10, random_state=42)
labels = km.fit_predict(pixels).reshape(img.shape[:2])

rows = (K + 2) // 3
fig, axes = plt.subplots(rows, 3, figsize=(15, 4 * rows))

for i, ax in enumerate(axes.flat):
    ax.axis("off")
    if i >= K:
        continue
    mask = labels == i
    show = np.full_like(img, 255)
    show[mask] = img[mask]
    ax.imshow(show)
    ax.set_title(f"Group {i + 1}  ({mask.mean():.0%} of pixels)")

plt.tight_layout()
plt.show()`,fig:!0}],o={id:e,title:n,desc:t,file:s,topic:a,cells:i};export{i as cells,o as default,t as desc,s as file,e as id,n as title,a as topic};
