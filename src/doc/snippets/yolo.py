# HW08 Part A: YOLOv3 with OpenCV's DNN module (no PyTorch / TensorFlow needed).
# Needs OpenCV 4.x: OpenCV 5 removed cv2.dnn.readNetFromDarknet  ->  %pip install "opencv-python<5"
import os
from urllib.request import urlretrieve

import cv2
import numpy as np
import requests
import matplotlib.pyplot as plt

YOLO_DIR = os.path.expanduser("~/datasets/yolov3")     # downloaded once, shared by every notebook


def get_yolo_files(folder=YOLO_DIR):
    """Download yolov3.cfg (the layers), coco.names (80 class names) and yolov3.weights (236 MB) once."""
    os.makedirs(folder, exist_ok=True)
    for name, url in {"yolov3.cfg": "https://raw.githubusercontent.com/pjreddie/darknet/master/cfg/yolov3.cfg",
                      "coco.names": "https://raw.githubusercontent.com/pjreddie/darknet/master/data/coco.names"}.items():
        if not os.path.exists(os.path.join(folder, name)):
            urlretrieve(url, os.path.join(folder, name))
    if not os.path.exists(os.path.join(folder, "yolov3.weights")):
        from huggingface_hub import hf_hub_download        # same source as the homework
        hf_hub_download(repo_id="homohapiens/darknet-yolov4", filename="yolov3.weights", local_dir=folder)
    print("YOLO files ready in", folder)


def load_yolo(folder=YOLO_DIR):
    """Returns (net, names of the 3 output layers, list of 80 class names)."""
    net = cv2.dnn.readNetFromDarknet(os.path.join(folder, "yolov3.cfg"), os.path.join(folder, "yolov3.weights"))
    out_layers = net.getUnconnectedOutLayersNames()      # 3 detection layers = 3 scales (13, 26, 52 grid)
    with open(os.path.join(folder, "coco.names")) as f:
        classes = [line.strip() for line in f]
    print(f"YOLOv3 loaded: {len(out_layers)} detection layers, {len(classes)} classes")
    return net, out_layers, classes


def load_image_bgr(source):
    """File path or http(s) URL -> OpenCV image (BGR)."""
    if str(source).startswith("http"):
        data = requests.get(source, headers={"User-Agent": "Mozilla/5.0"}, timeout=30).content
        img = cv2.imdecode(np.frombuffer(data, np.uint8), cv2.IMREAD_COLOR)
    else:
        img = cv2.imread(str(source))
    if img is None:
        raise FileNotFoundError(f"Could not read the image: {source}")
    return img


def yolo_forward(net, out_layers, image, size=416):
    """Run YOLO once. Returns 3 arrays; every row is one candidate box:
    cx, cy, w, h (0..1 of the image), objectness, then 80 class scores."""
    blob = cv2.dnn.blobFromImage(image, scalefactor=1 / 255.0, size=(size, size), swapRB=True, crop=False)
    net.setInput(blob)
    return net.forward(out_layers)


def decode(outputs, image, conf_threshold=0.5):
    """Keep candidates with confidence = objectness x best class score above the threshold
    (conf_threshold=-1 keeps all of them). Returns boxes [x, y, w, h] in pixels, confidences, class ids."""
    H, W = image.shape[:2]
    boxes, confs, ids = [], [], []
    for out in outputs:
        for det in out:
            scores = det[5:]
            cid = int(np.argmax(scores))
            conf = float(det[4] * scores[cid])
            if conf > conf_threshold:
                cx, cy, w, h = det[:4]
                boxes.append([int((cx - w / 2) * W), int((cy - h / 2) * H), int(w * W), int(h * H)])
                confs.append(conf)
                ids.append(cid)
    return boxes, confs, ids


def nms(boxes, confs, conf_threshold=0.5, nms_threshold=0.5):
    """Non-maximum suppression: when boxes overlap more than nms_threshold (IoU), keep only the most
    confident one. Returns the indices of the boxes that survive."""
    if not boxes:
        return []
    keep = cv2.dnn.NMSBoxes(boxes, confs, conf_threshold, nms_threshold)
    return [int(i) for i in np.array(keep).flatten()]


def iou_xywh(a, b):
    """IoU of two boxes [x, y, w, h] = overlap area / combined area. 0 = no overlap, 1 = same box."""
    iw = max(0, min(a[0] + a[2], b[0] + b[2]) - max(a[0], b[0]))
    ih = max(0, min(a[1] + a[3], b[1] + b[3]) - max(a[1], b[1]))
    inter = iw * ih
    union = a[2] * a[3] + b[2] * b[3] - inter
    return inter / union if union else 0.0


def draw(image, boxes, confs=None, ids=None, classes=None, keep=None, color=(0, 255, 0), thickness=2):
    """Copy of the image with boxes (and "label: confidence" when classes is given).
    keep = indices to draw (default: all). color is BGR: (0, 255, 0) green, (0, 165, 255) orange."""
    out = image.copy()
    for i in range(len(boxes)) if keep is None else keep:
        x, y, w, h = boxes[i]
        cv2.rectangle(out, (x, y), (x + w, y + h), color, thickness)
        if classes is not None:
            cv2.putText(out, f"{classes[ids[i]]}: {confs[i]:.2f}", (x, max(y - 8, 15)),
                        cv2.FONT_HERSHEY_SIMPLEX, 0.5, color, 2)
    return out


def show_bgr(images, titles, size=6):
    """Show OpenCV (BGR) images side by side."""
    fig, axes = plt.subplots(1, len(images), figsize=(size * len(images), size))
    for ax, img, title in zip(np.atleast_1d(axes), images, titles):
        ax.imshow(cv2.cvtColor(img, cv2.COLOR_BGR2RGB))
        ax.set_title(title)
        ax.axis("off")
    plt.tight_layout()
    plt.show()
