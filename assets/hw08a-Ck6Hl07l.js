const n="hw08a",e="HW08 Part A",t="YOLOv3 with OpenCV DNN: confidence filter, NMS, NMS thresholds",o="HW08-PART-A.ipynb",i="detect",s=[{t:"code",s:"%pip install tensorflow opencv-python matplotlib numpy",o:`Requirement already satisfied: tensorflow in /opt/anaconda3/lib/python3.11/site-packages (2.12.0)
Requirement already satisfied: opencv-python in /opt/anaconda3/lib/python3.11/site-packages (5.0.0.93)
Requirement already satisfied: matplotlib in /opt/anaconda3/lib/python3.11/site-packages (3.8.0)
Requirement already satisfied: numpy in /opt/anaconda3/lib/python3.11/site-packages (2.4.6)
Requirement already satisfied: absl-py>=1.0.0 in /opt/anaconda3/lib/python3.11/site-packages (from tensorflow) (2.1.0)
Requirement already satisfied: astunparse>=1.6.0 in /opt/anaconda3/lib/python3.11/site-packages (from tensorflow) (1.6.3)
Requirement already satisfied: flatbuffers>=2.0 in /opt/anaconda3/lib/python3.11/site-packages (from tensorflow) (24.3.25)
Collecting gast<=0.4.0,>=0.2.1 (from tensorflow)
  Downloading gast-0.4.0-py3-none-any.whl.metadata (1.1 kB)
Requirement already satisfied: google-pasta>=0.1.1 in /opt/anaconda3/lib/python3.11/site-packages (from tensorflow) (0.2.0)
Requirement already satisfied: h5py>=2.9.0 in /opt/anaconda3/lib/python3.11/site-packages (from tensorflow) (3.11.0)
Collecting jax>=0.3.15 (from tensorflow)
  Downloading jax-0.10.2-py3-none-any.whl.metadata (13 kB)
Requirement already satisfied: libclang>=13.0.0 in /opt/anaconda3/lib/python3.11/site-packages (from tensorflow) (18.1.1)
Collecting numpy
  Downloading numpy-1.23.5-cp311-cp311-macosx_11_0_arm64.whl.metadata (2.3 kB)
Requirement already satisfied: opt-einsum>=2.3.2 in /opt/anaconda3/lib/python3
...`},{t:"md",s:"# Download YOLOv3 weights"},{t:"code",s:`%pip install -q huggingface_hub

from huggingface_hub import hf_hub_download
from pathlib import Path

weights_path = hf_hub_download(
    repo_id="homohapiens/darknet-yolov4",
    filename="yolov3.weights",
    local_dir="."
)

print("Downloaded:", weights_path)
print("Size:", round(Path(weights_path).stat().st_size / 1024**2, 1), "MB")`,o:`Note: you may need to restart the kernel to use updated packages.
Downloaded: /Users/amrindersingh/Desktop/FALL_2026/Physical_Computing/oct_29/yolov3.weights
Size: 236.5 MB`},{t:"code",s:`import tensorflow as tf
import numpy as np
import cv2

print("TensorFlow:", tf.__version__)
print("Keras:", tf.keras.__version__)
print("OpenCV:", cv2.__version__)`,o:`TensorFlow: 2.12.0
Keras: 2.12.0
OpenCV: 4.11.0`},{t:"code",s:`from urllib.request import urlretrieve

urlretrieve(
    "https://raw.githubusercontent.com/pjreddie/darknet/master/cfg/yolov3.cfg",
    "yolov3.cfg"
)

urlretrieve(
    "https://raw.githubusercontent.com/pjreddie/darknet/master/data/coco.names",
    "coco.names"
)

print("Configuration and class names downloaded!")`,o:"Configuration and class names downloaded!"},{t:"md",s:"# Load YOLOV3"},{t:"code",s:`# Load YOLOv3 architecture and pretrained weights
model = cv2.dnn.readNetFromDarknet(
    "yolov3.cfg",
    "yolov3.weights"
)

# Get the three detection output layers
output_layers = model.getUnconnectedOutLayersNames()

# Load object class names
with open("coco.names") as f:
    classes = [line.strip() for line in f]

print("YOLOv3 loaded successfully!")
print("Detection layers:", len(output_layers))
print("Object classes:", len(classes))`,o:`YOLOv3 loaded successfully!
Detection layers: 3
Object classes: 80`},{t:"code",s:`import matplotlib.pyplot as plt

# Load image
image = cv2.imread("test.jpg")

# Convert BGR to RGB for display
image_rgb = cv2.cvtColor(image, cv2.COLOR_BGR2RGB)

# Display image
plt.imshow(image_rgb)
plt.axis("off")
plt.show()`,fig:!0},{t:"code",s:`# Prepare image for YOLOv3
blob = cv2.dnn.blobFromImage(
    image,
    scalefactor=1/255.0,
    size=(416, 416),
    swapRB=True,
    crop=False
)

# Give the image to the model
model.setInput(blob)

# Run inference
predictions = model.forward(output_layers)

print("Prediction completed!")
print("Number of output layers:", len(predictions))`,o:`Prediction completed!
Number of output layers: 3`},{t:"code",s:`height, width = image.shape[:2]

boxes = []
confidences = []
class_ids = []

for output in predictions:
    for detection in output:
        scores = detection[5:]
        class_id = np.argmax(scores)
        confidence = float(detection[4] * scores[class_id])

        if confidence > 0.5:
            cx, cy, w, h = detection[:4]

            x = int((cx - w / 2) * width)
            y = int((cy - h / 2) * height)

            boxes.append([
                x, y,
                int(w * width),
                int(h * height)
            ])
            confidences.append(confidence)
            class_ids.append(class_id)

print("Detected candidate boxes:", len(boxes))`,o:"Detected candidate boxes: 20"},{t:"code",s:`indices = cv2.dnn.NMSBoxes(
    boxes,
    confidences,
    score_threshold=0.5,
    nms_threshold=0.5
)

indices = np.array(indices).flatten()

print("Before NMS:", len(boxes))
print("After NMS:", len(indices))`,o:`Before NMS: 20
After NMS: 6`},{t:"code",s:`before_nms = image.copy()

for i, (x, y, w, h) in enumerate(boxes):
    cv2.rectangle(
        before_nms,
        (x, y),
        (x + w, y + h),
        (0, 165, 255),
        2
    )

    label = f"{classes[class_ids[i]]}: {confidences[i]:.2f}"

    cv2.putText(
        before_nms, label, (x, max(y - 10, 15)),
        cv2.FONT_HERSHEY_SIMPLEX, 0.5,
        (0, 165, 255), 2
    )

plt.figure(figsize=(12, 8))
plt.imshow(cv2.cvtColor(before_nms, cv2.COLOR_BGR2RGB))
plt.title(f"Before NMS: {len(boxes)} candidate boxes")
plt.axis("off")
plt.show()`,fig:!0},{t:"code",s:`after_nms = image.copy()

for i in indices:
    x, y, w, h = boxes[i]

    cv2.rectangle(
        after_nms,
        (x, y),
        (x + w, y + h),
        (0, 255, 0),
        2
    )

    label = f"{classes[class_ids[i]]}: {confidences[i]:.2f}"

    cv2.putText(
        after_nms, label, (x, max(y - 10, 15)),
        cv2.FONT_HERSHEY_SIMPLEX, 0.5,
        (0, 255, 0), 2
    )

plt.figure(figsize=(12, 8))
plt.imshow(cv2.cvtColor(after_nms, cv2.COLOR_BGR2RGB))
plt.title(f"After NMS: {len(indices)} boxes")
plt.axis("off")
plt.show()`,fig:!0},{t:"code",s:`# Image 1: All raw predictions (no confidence threshold)
raw_image = image.copy()

for output in predictions:
    for detection in output:
        cx, cy, w, h = detection[:4]

        x = int((cx - w/2) * width)
        y = int((cy - h/2) * height)

        cv2.rectangle(
            raw_image,
            (x, y),
            (x + int(w*width), y + int(h*height)),
            (0, 0, 255), 1
        )

# Image 2: Only predictions above 50% confidence
filtered_image = image.copy()

for x, y, w, h in boxes:
    cv2.rectangle(filtered_image, (x, y), (x+w, y+h), (0, 165, 255), 2)

# Image 3: After NMS
nms_image = image.copy()

for i in indices:
    x, y, w, h = boxes[i]
    cv2.rectangle(nms_image, (x, y), (x+w, y+h), (0, 255, 0), 2)

# Display all 3
fig, axes = plt.subplots(1, 3, figsize=(18, 6))

images = [raw_image, filtered_image, nms_image]
titles = ["No Threshold (10,647)", "Confidence > 0.5 (20)", f"After NMS ({len(indices)})"]

for ax, img, title in zip(axes, images, titles):
    ax.imshow(cv2.cvtColor(img, cv2.COLOR_BGR2RGB))
    ax.set_title(title)
    ax.axis("off")

plt.tight_layout()
plt.show()`,fig:!0},{t:"code",s:`thresholds = [0.3, 0.5, 0.8]

fig, axes = plt.subplots(1, 3, figsize=(18, 6))

for ax, threshold in zip(axes, thresholds):

    # Apply NMS with different thresholds
    indices = cv2.dnn.NMSBoxes(
        boxes,
        confidences,
        score_threshold=0.5,
        nms_threshold=threshold
    )

    indices = np.array(indices).flatten()

    result = image.copy()

    # Draw remaining bounding boxes
    for i in indices:
        x, y, w, h = boxes[i]

        cv2.rectangle(
            result, (x, y), (x+w, y+h),
            (0, 255, 0), 2
        )

        label = f"{classes[class_ids[i]]}: {confidences[i]:.2f}"

        cv2.putText(
            result, label, (x, max(y-10, 15)),
            cv2.FONT_HERSHEY_SIMPLEX,
            0.5, (0, 255, 0), 2
        )

    ax.imshow(cv2.cvtColor(result, cv2.COLOR_BGR2RGB))
    ax.set_title(f"NMS = {threshold} | Boxes = {len(indices)}")
    ax.axis("off")

    print(f"NMS {threshold}: {len(indices)} boxes")

plt.tight_layout()
plt.show()`,o:`NMS 0.3: 6 boxes
NMS 0.5: 6 boxes
NMS 0.8: 11 boxes`,fig:!0},{t:"md",s:`### Purpose of Non-Maximum Suppression (NMS)

NMS removes duplicate overlapping bounding boxes predicted by an object detection model. It uses IoU (Intersection over Union), calculated as the intersection area divided by the union area, to determine which boxes to remove.

### Experiment Results

We tested three NMS thresholds:

- **0.3:** 6 boxes remained.
- **0.5:** 6 boxes remained.
- **0.8:** 11 boxes remained.

**Observation:** The thresholds 0.3 and 0.5 produced the same results. However, at 0.8, more overlapping boxes remained because the higher threshold allows greater overlap before removing boxes.`}],a={id:n,title:e,desc:t,file:o,topic:i,cells:s};export{s as cells,a as default,t as desc,o as file,n as id,e as title,i as topic};
