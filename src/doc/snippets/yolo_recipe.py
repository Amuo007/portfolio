# HW08 Part A: detect objects, then compare no threshold / confidence filter / NMS, and NMS thresholds.
# Needs the "YOLOv3 functions" block.
# ---------------- SETTINGS: change these ----------------
IMAGE = "https://raw.githubusercontent.com/pjreddie/darknet/master/data/dog.jpg"   # or your file: "test.jpg"
CONF = 0.5                   # keep boxes with confidence above this
NMS = 0.5                    # boxes overlapping more than this (IoU) are duplicates -> removed
NMS_TRY = [0.3, 0.5, 0.8]    # NMS thresholds to compare (higher = more overlap allowed = more boxes)
INPUT_SIZE = 416             # 320 = faster, 416 = homework, 608 = finds smaller objects
# --------------------------------------------------------

get_yolo_files()
net, out_layers, classes = load_yolo()
image = load_image_bgr(IMAGE)
outputs = yolo_forward(net, out_layers, image, INPUT_SIZE)

all_boxes, _, _ = decode(outputs, image, conf_threshold=-1)     # every raw prediction
boxes, confs, ids = decode(outputs, image, CONF)                # confidence filter
keep = nms(boxes, confs, CONF, NMS)                             # remove duplicates
print(f"All predictions: {len(all_boxes)} | confidence > {CONF}: {len(boxes)} | after NMS: {len(keep)}")
for i in keep:
    print(f"  {classes[ids[i]]:12} {confs[i]:.2f}  box={boxes[i]}")

show_bgr([draw(image, all_boxes, color=(0, 0, 255), thickness=1),
          draw(image, boxes, confs, ids, classes, color=(0, 165, 255)),
          draw(image, boxes, confs, ids, classes, keep)],
         [f"No threshold ({len(all_boxes)})", f"Confidence > {CONF} ({len(boxes)})", f"After NMS ({len(keep)})"])

# The most-overlapping pairs: these duplicates are what NMS removes
pairs = sorted(((iou_xywh(boxes[a], boxes[b]), a, b) for a in range(len(boxes)) for b in range(a + 1, len(boxes))),
               reverse=True)[:5]
for value, a, b in pairs:
    print(f"IoU {value:.2f}: {classes[ids[a]]} {confs[a]:.2f}  vs  {classes[ids[b]]} {confs[b]:.2f}")

# Compare NMS thresholds
kept = {t: nms(boxes, confs, CONF, t) for t in NMS_TRY}
for t, k in kept.items():
    print(f"NMS {t}: {len(k)} boxes")
show_bgr([draw(image, boxes, confs, ids, classes, kept[t]) for t in NMS_TRY],
         [f"NMS = {t} | boxes = {len(kept[t])}" for t in NMS_TRY])
