# HW12 Part A: 3 prompt methods per image (point, point + negative point, box) -> masks/, results.csv, figures/.
# Needs the "SAM functions" block. The images are saved into images/ so the click/outline tools use the same pixels.
# ---------------- SETTINGS: change these ----------------
IMAGE_DIR = "images"
SAMPLES = ["coffee", "chelsea", "astronaut"]   # scikit-image photos saved into images/ (HW12 Part B uses these)
PROMPTS_FILE = "prompts.json"                  # written by the click tool; if missing, PROMPTS below are used
PROMPTS = {                                    # pixel (x, y) positions: x = column, y = row
    "coffee.png":    {"positive": [300, 225], "negative": [[140, 300]], "box": [180, 12, 430, 312]},
    "chelsea.png":   {"positive": [250, 150], "negative": [[430, 230]], "box": [5, 5, 440, 299]},
    "astronaut.png": {"positive": [190, 300], "negative": [[40, 150]],  "box": [10, 20, 420, 511]},
}
# --------------------------------------------------------

os.makedirs(IMAGE_DIR, exist_ok=True)
for name in SAMPLES:
    path = os.path.join(IMAGE_DIR, f"{name}.png")
    if not os.path.exists(path):
        from skimage import data
        Image.fromarray(getattr(data, name)()).save(path)
if os.path.exists(PROMPTS_FILE):
    with open(PROMPTS_FILE) as f:
        saved = json.load(f)
    if saved:
        PROMPTS = saved
    else:
        print(f"{PROMPTS_FILE} is empty (click tool closed early?): using PROMPTS from the settings")
print(json.dumps(PROMPTS, indent=1))

os.makedirs("masks", exist_ok=True)
os.makedirs("figures", exist_ok=True)
predictor = load_sam()
TITLES = {"point": "Point", "posneg": "Pos + neg", "box": "Box"}
rows = []

for fname, p in PROMPTS.items():
    name = os.path.splitext(fname)[0]
    image = np.array(Image.open(os.path.join(IMAGE_DIR, fname)).convert("RGB"))
    predictor.set_image(image)                       # the image is encoded once, prompts are cheap
    runs = {"point": dict(points=[p["positive"]], labels=[1]),
            "posneg": dict(points=[p["positive"]] + p["negative"], labels=[1] + [0] * len(p["negative"])),
            "box": dict(box=p["box"])}
    fig, axes = plt.subplots(1, 3, figsize=(18, 5))
    for ax, (method, kw) in zip(axes, runs.items()):
        mask, scores, best = run_sam(predictor, **kw)
        Image.fromarray((mask * 255).astype(np.uint8)).save(f"masks/{name}_{method}.png")
        overlay(ax, image, mask)
        draw_prompts(ax, p, method)
        ax.set_title(f"{name} {TITLES[method]}: score {best:.3f}")
        rows.append({"image": name, "method": method, "candidate_scores": [round(float(s), 4) for s in scores],
                     "selected_score": round(best, 4), "mask_file": f"{name}_{method}.png"})
        print(f"{name:10} {method:7} score={best:.4f} -> masks/{name}_{method}.png")
    plt.tight_layout()
    plt.savefig(f"figures/{name}_figure.png", dpi=110)
    plt.show()

df = pd.DataFrame(rows)
df.to_csv("results.csv", index=False)
print(df)
