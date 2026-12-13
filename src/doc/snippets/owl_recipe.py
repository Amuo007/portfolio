# HW08 Part B: find people with text prompts, keep the best boxes, save padded crops, draw green boxes.
# Needs the "OWLv2 functions" block.
# ---------------- SETTINGS: change these ----------------
IMAGE = "http://images.cocodataset.org/val2017/000000252219.jpg"   # any URL, or a file: "people.jpg"
PROMPTS = ["person", "man", "woman", "people", "girl", "boy", "human"]
THRESHOLD = 0.20        # OWLv2 scores are low (often 0.2-0.4): 0.5 can find nothing
MAX_DETECTIONS = 15     # keep at most this many (best first)
PAD_RATIO = 0.10        # 10% extra space around each box before cropping
OUT_DIR = "person_crops"
# --------------------------------------------------------

processor, model = load_owlv2()
image = load_pil(IMAGE)
print("Image size:", image.size)

dets = owl_detect(processor, model, image, PROMPTS, THRESHOLD, MAX_DETECTIONS)
for label, score, box in dets:
    print(f"{label:8} score={score:.2f} box={[round(v) for v in box]}")

padded, paths = save_crops(image, dets, PAD_RATIO, OUT_DIR)
annotated = draw_dets(image, padded)
annotated.save("detected_persons.png")
plt.figure(figsize=(12, 7))
plt.imshow(annotated)
plt.title(f"{len(dets)} detections (threshold {THRESHOLD}, padding {PAD_RATIO})")
plt.axis("off")
plt.show()
show_crops(paths)

# For the discussion: how many boxes each threshold keeps (one model run, then filter)
everything = owl_detect(processor, model, image, PROMPTS, threshold=0.01, max_det=10_000)
for t in [0.05, 0.10, 0.20, 0.30, 0.40]:
    print(f"threshold {t:.2f}: {sum(s > t for _, s, _ in everything)} boxes")
