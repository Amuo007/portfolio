const n="hw12a",e="HW12 Part A",o="SAM (ViT-B) masks from point, point + negative, and box prompts",s="HW12A.ipynb",i="segment",t=[{t:"code",s:"%pip install torchvision",o:`Collecting torchvision
  Downloading torchvision-0.29.2-py3-none-macosx_14_0_arm64.whl.metadata (5.7 kB)
Requirement already satisfied: numpy in /opt/anaconda3/lib/python3.14/site-packages (from torchvision) (2.4.6)
Requirement already satisfied: torch>=2.14.0 in /opt/anaconda3/lib/python3.14/site-packages (from torchvision) (2.15.0)
Requirement already satisfied: pillow!=8.3.*,>=5.3.0 in /opt/anaconda3/lib/python3.14/site-packages (from torchvision) (12.3.0)
Requirement already satisfied: filelock in /opt/anaconda3/lib/python3.14/site-packages (from torch>=2.14.0->torchvision) (3.29.4)
Requirement already satisfied: typing-extensions>=4.13.0 in /opt/anaconda3/lib/python3.14/site-packages (from torch>=2.14.0->torchvision) (4.16.0)
Requirement already satisfied: setuptools>=77.0.3 in /opt/anaconda3/lib/python3.14/site-packages (from torch>=2.14.0->torchvision) (83.0.0)
Requirement already satisfied: sympy>=1.13.3 in /opt/anaconda3/lib/python3.14/site-packages (from torch>=2.14.0->torchvision) (1.14.0)
Requirement already satisfied: networkx>=2.5.1 in /opt/anaconda3/lib/python3.14/site-packages (from torch>=2.14.0->torchvision) (3.6.1)
Requirement already satisfied: jinja2 in /opt/anaconda3/lib/python3.14/site-packages (from torch>=2.14.0->torchvision) (3.1.6)
Requirement already satisfied: fsspec>=0.8.5 in /opt/anaconda3/lib/python3.14/site-packages (from torch>=2.14.0->torchvision) (2026.4.0)
Requirement already satisfied: mpmath<1.4,>=1.1.0 in /opt/anaconda3/lib/python3.14/s
...`},{t:"code",s:`import os, json, csv
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
from matplotlib.patches import Rectangle
from PIL import Image
from segment_anything import sam_model_registry, SamPredictor`},{t:"code",s:`sam = sam_model_registry["vit_b"](checkpoint="sam_vit_b_01ec64.pth")
sam.eval()
predictor = SamPredictor(sam)
print("SAM ready")`,o:"SAM ready"},{t:"code",s:`with open("prompts.json") as f:
    prompts = json.load(f)
os.makedirs("masks", exist_ok=True)
os.makedirs("figures", exist_ok=True)
print(json.dumps(prompts, indent=1))`,o:`{
 "img1.jpg": {
  "positive": [
   673,
   477
  ],
  "negative": [
   [
    150,
    367
   ]
  ],
  "box": [
   270,
   128,
   1074,
   834
  ]
 },
 "img2.jpg": {
  "positive": [
   1603,
   733
  ],
  "negative": [
   [
    586,
    799
   ]
  ],
  "box": [
   815,
   259,
   2346,
   1825
  ]
 },
 "img3.jpg": {
  "positive": [
   241,
   91
  ],
  "negative": [
   [
    250,
    237
   ]
  ],
  "box": [
   92,
   49,
   439,
   155
  ]
 }
}`},{t:"code",s:`def run_sam(points=None, labels=None, box=None):
    masks, scores, _ = predictor.predict(
        point_coords=np.array(points) if points else None,
        point_labels=np.array(labels) if labels else None,
        box=np.array(box) if box else None,
        multimask_output=True,
    )
    best = int(np.argmax(scores))
    return masks[best], scores, scores[best]`},{t:"code",s:`rows, results = [], {}

for fname, p in prompts.items():
    name = os.path.splitext(fname)[0]
    image = np.array(Image.open(f"images/{fname}").convert("RGB"))
    predictor.set_image(image)

    pos, neg, box = p["positive"], p["negative"], p["box"]
    runs = {
        "point":  dict(points=[pos], labels=[1]),
        "posneg": dict(points=[pos] + neg, labels=[1] + [0] * len(neg)),
        "box":    dict(box=box),
    }

    results[name] = {"image": image, "prompts": p, "runs": {}}
    for method, kw in runs.items():
        mask, cand, best = run_sam(**kw)
        mask_file = f"{name}_{method}.png"
        Image.fromarray((mask * 255).astype(np.uint8)).save(f"masks/{mask_file}")
        results[name]["runs"][method] = (mask, float(best))
        rows.append({
            "image": name, "method": method,
            "positive_point": pos if method != "box" else "",
            "negative_points": neg if method == "posneg" else "",
            "box": box if method == "box" else "",
            "candidate_scores": [round(float(s), 4) for s in cand],
            "selected_score": round(float(best), 4),
            "mask_file": mask_file,
        })
        print(f"{name}  {method:7s}  score={best:.4f}  → masks/{mask_file}")`,o:`img1  point    score=0.9771  → masks/img1_point.png
img1  posneg   score=0.9718  → masks/img1_posneg.png
img1  box      score=0.9351  → masks/img1_box.png
img2  point    score=0.9731  → masks/img2_point.png
img2  posneg   score=0.9672  → masks/img2_posneg.png
img2  box      score=0.9939  → masks/img2_box.png
img3  point    score=0.9695  → masks/img3_point.png
img3  posneg   score=0.9840  → masks/img3_posneg.png
img3  box      score=0.9707  → masks/img3_box.png`},{t:"code",s:`def overlay(ax, image, mask):
    ax.imshow(image)
    color = np.zeros((*mask.shape, 4))
    color[mask] = [0.1, 0.4, 1.0, 0.5]
    ax.imshow(color)
    ax.axis("off")

for name, r in results.items():
    p = r["prompts"]
    fig, axes = plt.subplots(1, 4, figsize=(20, 5))
    titles = {"point": "Point", "posneg": "Pos + neg", "box": "Box"}

    for ax, method in zip(axes[:3], ["point", "posneg", "box"]):
        mask, score = r["runs"][method]
        overlay(ax, r["image"], mask)
        ax.set_title(f"{titles[method]}: score {score:.3f}")
        if method in ("point", "posneg"):
            ax.plot(*p["positive"], marker="*", color="lime", markersize=18, markeredgecolor="black")
        if method == "posneg":
            for n in p["negative"]:
                ax.plot(*n, marker="*", color="red", markersize=18, markeredgecolor="white")
        if method == "box":
            x1, y1, x2, y2 = p["box"]
            ax.add_patch(Rectangle((x1, y1), x2 - x1, y2 - y1, fill=False, edgecolor="yellow", linewidth=2))

    axes[3].imshow(r["runs"]["box"][0], cmap="gray")
    axes[3].set_title(f"Saved: {name}_box.png")
    axes[3].axis("off")

    plt.tight_layout()
    plt.savefig(f"figures/{name}_figure.png", dpi=120)
    plt.show()`,fig:!0},{t:"code",s:`df = pd.DataFrame(rows)
df.to_csv("results.csv", index=False)
df`,o:`  image  method positive_point negative_points                     box  \\
0  img1   point     [673, 477]                                           
1  img1  posneg     [673, 477]    [[150, 367]]                           
2  img1     box                                  [270, 128, 1074, 834]   
3  img2   point    [1603, 733]                                           
4  img2  posneg    [1603, 733]    [[586, 799]]                           
5  img2     box                                 [815, 259, 2346, 1825]   
6  img3   point      [241, 91]                                           
7  img3  posneg      [241, 91]    [[250, 237]]                           
8  img3     box                                     [92, 49, 439, 155]   
           candidate_scores  selected_score        mask_file  
0   [0.901, 0.8658, 0.9771]          0.9771   img1_point.png  
1  [0.9189, 0.9718, 0.9714]          0.9718  img1_posneg.png  
2  [0.9306, 0.9073, 0.9351]          0.9351     img1_box.png  
3  [0.9365, 0.9731, 0.6751]          0.9731   img2_point.png  
4  [0.9672, 0.8711, 0.8361]          0.9672  img2_posneg.png  
5  [0.9939, 0.9522, 0.7036]          0.9939     img2_box.png  
6  [0.9137, 0.9695, 0.8725]          0.9695   img3_point.png  
7    [0.964, 0.984, 0.8872]          0.9840  img3_posneg.png  
8  [0.9707, 0.9529, 0.8943]          0.9707     img3_box.png  `},{t:"md",s:`## Discussion

The dog was the easiest. All three prompts gave almost the same mask since the dog stands out from the blurry grass. For the cup, only the box actually got the cup, even though it missed part of the handle. For the island, the point selected the whole island, but the box only picked the part I drew around, which surprised me. The cup point prompt scored highest (0.977) but only masked the coffee, not the cup, so a high score doesn't mean SAM got what I wanted.`}],a={id:n,title:e,desc:o,file:s,topic:i,cells:t};export{t as cells,a as default,o as desc,s as file,n as id,e as title,i as topic};
