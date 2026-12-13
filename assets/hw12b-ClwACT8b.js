const e="hw12b",n="HW12 Part B",t="SAM masks vs your own outlines: IoU table, error maps",a="hw12-b.ipynb",s="segment",o=[{t:"code",s:`import os, json
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
from PIL import Image
from outline_tool import outlines_to_mask   # same function the tool uses

IMAGES = ["img1", "img2", "img3"]
METHODS = ["point", "posneg", "box"]
NAMES = {"point": "Point", "posneg": "Pos + neg", "box": "Box"}
os.makedirs("figures", exist_ok=True)`},{t:"code",s:`os.makedirs("test_images", exist_ok=True)
Image.new("RGB", (400, 300), (200, 200, 200)).save("test_images/test.png")
print("Now run in Terminal:  python outline_tool.py test_images")`,o:"Now run in Terminal:  python outline_tool.py test_images"},{t:"code",s:`t = json.load(open("outlines_test_images.json"))["test.png"]
W, H, outs = t["width"], t["height"], t["outlines"]

outer = np.array(outs[0]["points"])
w, h = np.ptp(outer[:, 0]), np.ptp(outer[:, 1])
outer_area = outlines_to_mask(outs[:1], W, H).sum()
print(f"Check 1 - rectangle: {w:.0f} x {h:.0f} = {w * h:.0f} px expected, {outer_area} px filled")

if len(outs) > 1:
    inner = np.array(outs[1]["points"])
    hole_expected = np.ptp(inner[:, 0]) * np.ptp(inner[:, 1])
    full_area = outlines_to_mask(outs, W, H).sum()
    print(f"Check 2 - hole: about {hole_expected:.0f} px expected removed, {outer_area - full_area} px removed")

saved_mask = np.array(Image.open("ref_masks/test_ref.png")) > 0
print("Check 3 - re-created mask matches saved image:", np.array_equal(saved_mask, outlines_to_mask(outs, W, H)))`,o:`Check 1 - rectangle: 89 x 97 = 8698 px expected, 7169 px filled
Check 3 - re-created mask matches saved image: True`},{t:"code",s:`outl = json.load(open("outlines_images.json"))
refs, preds = {}, {}

for name in IMAGES:
    o = outl[f"{name}.jpg"]
    ref = np.array(Image.open(f"ref_masks/{name}_ref.png")) > 0
    rebuilt = outlines_to_mask(o["outlines"], o["width"], o["height"])
    print(f"{name}: re-created mask matches saved: {np.array_equal(ref, rebuilt)}")
    refs[name] = ref
    for m in METHODS:
        pred = np.array(Image.open(f"masks/{name}_{m}.png")) > 0
        assert pred.shape == ref.shape, f"Size mismatch {name} {m}: {pred.shape} vs {ref.shape}"
        preds[(name, m)] = pred
print("All mask sizes match.")`,o:`img1: re-created mask matches saved: True
img2: re-created mask matches saved: True
img3: re-created mask matches saved: True
All mask sizes match.`},{t:"code",s:`def iou(pred, ref):
    union = np.logical_or(pred, ref).sum()
    if union == 0:
        print("Empty union!")
        return float("nan")
    return np.logical_and(pred, ref).sum() / union

table = pd.DataFrame({NAMES[m]: [iou(preds[(n, m)], refs[n]) for n in IMAGES] for m in METHODS},
                     index=IMAGES)
table.loc["Mean"] = table.mean()
display(table.round(3))

best = table.loc["Mean"].idxmax()
per_image = table.drop("Mean").idxmax(axis=1)
print("Best method on average:", best)
print("Best per image:", per_image.to_dict())
print("Best on every image?", (per_image == best).all())`,o:`      Point  Pos + neg    Box
img1  0.703      0.733  0.462
img2  0.912      0.913  0.912
img3  0.937      0.937  0.837
Mean  0.851      0.861  0.737
Best method on average: Pos + neg
Best per image: {'img1': 'Pos + neg', 'img2': 'Pos + neg', 'img3': 'Point'}
Best on every image? False`},{t:"code",s:`for name in IMAGES:
    img = np.array(Image.open(f"images/{name}.jpg").convert("RGB"))
    ref = refs[name]
    fig, axes = plt.subplots(1, 5, figsize=(25, 5))

    axes[0].imshow(img)
    axes[0].set_title("Original")

    ref_rgba = np.zeros((*ref.shape, 4), np.uint8)
    ref_rgba[ref] = [255, 230, 0, 130]
    axes[1].imshow(img)
    axes[1].imshow(ref_rgba)
    axes[1].set_title("My reference")

    for ax, m in zip(axes[2:], METHODS):
        pred = preds[(name, m)]
        rgba = np.zeros((*ref.shape, 4), np.uint8)
        rgba[pred & ref] = [0, 200, 0, 140]      # green: in both
        rgba[pred & ~ref] = [230, 0, 0, 160]     # red: extra (only SAM)
        rgba[~pred & ref] = [0, 80, 255, 160]    # blue: missed (only reference)
        ax.imshow(img)
        ax.imshow(rgba)
        ax.set_title(f"{NAMES[m]} (IoU {iou(pred, ref):.3f})\\ngreen both | red extra | blue missed")

    for ax in axes:
        ax.axis("off")
    plt.tight_layout()
    plt.savefig(f"figures/{name}_iou_map.png", dpi=110)
    plt.show()`,fig:!0},{t:"code",s:`res = pd.read_csv("results.csv")
scores = res.pivot(index="image", columns="method", values="selected_score")[METHODS].rename(columns=NAMES)
compare = pd.concat({"SAM score": scores, "IoU": table.drop("Mean")}, axis=1).round(3)
display(compare)`,o:`       SAM score                     IoU                 
method     Point Pos + neg    Box  Point Pos + neg    Box
img1       0.977     0.972  0.935  0.703     0.733  0.462
img2       0.973     0.967  0.994  0.912     0.913  0.912
img3       0.970     0.984  0.971  0.937     0.937  0.837`},{t:"md",s:`## Task 3 & 4 – IoU results

| Image | Point | Pos + neg | Box |
|---|---|---|---|
| img1 (cup) | 0.703 | 0.733 | 0.462 |
| img2 (puppy) | 0.912 | 0.913 | 0.912 |
| img3 (island) | 0.937 | 0.937 | 0.837 |
| **Mean** | **0.851** | **0.861** | **0.737** |

The best method on average was **pos + neg (mean IoU 0.861)**. It was not the best on every image: on the island, point and pos + neg tied at 0.937, and on the puppy all three methods were almost the same.`},{t:"md",s:`## Task 5 – Visual comparison

On the puppy, all three masks were mostly green, with only thin red and blue edges around the fur, which matches the high IoU (about 0.91). On the island, the box mask had a large blue area because SAM only segmented the part inside my box, while my outline covered the whole island, which explains its lower IoU (0.837). On the cup, [the box mask showed red where SAM added extra pixels and blue where it missed part of the handle and the holes inside the cup], which matches its low IoU of 0.462. Overall, the IoU values agreed with what I saw in the maps.`},{t:"md",s:`## Task 6 – Discussion

SAM's score is SAM's own guess of how good its mask is, while IoU measures how much the mask actually overlaps my hand-drawn outline. SAM scored itself above 0.93 every time, but the real IoU ranged from 0.46 to 0.94; for example, the cup box mask scored 0.935 but only had an IoU of 0.462. Prompt placement matters because a single point is ambiguous, so SAM may pick just part of the object, while a box limits SAM to exactly the area I draw, which hurt on the island. Object boundaries also matter: fuzzy edges like fur or the cliff are hard to match exactly, and my own outline affects IoU too, since a different definition (like including the coffee in the cup) would change the score. With only three images, one unusual image can change the average a lot, so this test can't show which method is best in general.`}],r={id:e,title:n,desc:t,file:a,topic:s,cells:o};export{o as cells,r as default,t as desc,a as file,e as id,n as title,s as topic};
