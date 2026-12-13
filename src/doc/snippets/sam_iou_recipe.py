# HW12 Part B: compare SAM's 9 masks with your own outlines -> IoU table, mean row, error maps, score vs IoU.
# Needs the "SAM functions" block, Part A's masks/ + results.csv, and ref_masks/ from the outline tool.
# ---------------- SETTINGS: change these ----------------
IMAGE_DIR = "images"
OUTLINES_FILE = "outlines_images.json"     # outline tool output: python outline_tool.py images
REF_DIR = "ref_masks"                      # <name>_ref.png
METHODS = ["point", "posneg", "box"]
NAMES = {"point": "Point", "posneg": "Pos + neg", "box": "Box"}
# --------------------------------------------------------

with open(OUTLINES_FILE) as f:
    outlines = json.load(f)
images, refs, preds = {}, {}, {}
for fname, o in outlines.items():
    name = os.path.splitext(fname)[0]
    images[name] = np.array(Image.open(os.path.join(IMAGE_DIR, fname)).convert("RGB"))
    refs[name] = np.array(Image.open(os.path.join(REF_DIR, f"{name}_ref.png"))) > 0
    rebuilt = outlines_to_mask(o["outlines"], o["width"], o["height"])
    print(f"{name}: mask re-created from the saved points matches the saved image: {np.array_equal(rebuilt, refs[name])}")
    for m in METHODS:
        preds[(name, m)] = np.array(Image.open(f"masks/{name}_{m}.png")) > 0
        assert preds[(name, m)].shape == refs[name].shape, f"Size mismatch: {name} {m}"
print("All mask sizes match.")

table = pd.DataFrame({NAMES[m]: [iou(preds[(n, m)], refs[n]) for n in refs] for m in METHODS}, index=list(refs))
table.loc["Mean"] = table.mean()
print(table.round(3))
best = table.loc["Mean"].idxmax()
per_image = table.drop("Mean").idxmax(axis=1)
print("Best method on average:", best)
print("Best per image:", per_image.to_dict())
print("Best on every image?", bool((per_image == best).all()))

for name in refs:
    fig, axes = plt.subplots(1, 5, figsize=(25, 5))
    axes[0].imshow(images[name])
    axes[0].set_title("Original")
    axes[0].axis("off")
    overlay(axes[1], images[name], refs[name], color=(1.0, 0.9, 0.0, 0.5))
    axes[1].set_title("My reference")
    for ax, m in zip(axes[2:], METHODS):
        error_map(ax, images[name], preds[(name, m)], refs[name], NAMES[m])
    plt.tight_layout()
    plt.savefig(f"figures/{name}_iou_map.png", dpi=110)
    plt.show()

# SAM's own score vs the real IoU (a high score does not mean the mask matches what you wanted)
res = pd.read_csv("results.csv")
scores = res.pivot(index="image", columns="method", values="selected_score")[METHODS].rename(columns=NAMES)
print(pd.concat({"SAM score": scores, "IoU": table.drop("Mean")}, axis=1).round(3))
