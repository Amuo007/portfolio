const e="hw08b",n="HW08 Part B",o="OWLv2 open-vocabulary person detection, padded crops",s="hw8 partb.ipynb",t="detect",r=[{t:"code",s:"%pip install transformers torch pillow requests scipy",o:`Collecting transformers
  Downloading transformers-5.22.1-py3-none-any.whl.metadata (31 kB)
Collecting torch
  Downloading torch-2.15.0-cp314-cp314-macosx_14_0_arm64.whl.metadata (36 kB)
Requirement already satisfied: pillow in /opt/anaconda3/lib/python3.14/site-packages (12.3.0)
Requirement already satisfied: requests in /opt/anaconda3/lib/python3.14/site-packages (2.34.2)
Requirement already satisfied: scipy in /opt/anaconda3/lib/python3.14/site-packages (1.18.0)
Collecting huggingface-hub<3.0,>=1.31.0 (from transformers)
  Downloading huggingface_hub-2.4.0-py3-none-any.whl.metadata (16 kB)
Requirement already satisfied: numpy>=1.17 in /opt/anaconda3/lib/python3.14/site-packages (from transformers) (2.4.6)
Requirement already satisfied: packaging>=20.0 in /opt/anaconda3/lib/python3.14/site-packages (from transformers) (26.0)
Requirement already satisfied: pyyaml>=5.1 in /opt/anaconda3/lib/python3.14/site-packages (from transformers) (6.0.3)
Requirement already satisfied: regex>=2025.10.22 in /opt/anaconda3/lib/python3.14/site-packages (from transformers) (2026.5.9)
Collecting tokenizers<0.24.0,>=0.23.1 (from transformers)
  Using cached tokenizers-0.23.3-cp310-abi3-macosx_11_0_arm64.whl.metadata (9.8 kB)
Requirement already satisfied: typer in /opt/anaconda3/lib/python3.14/site-packages (from transformers) (0.25.1)
Collecting safetensors>=0.8.0 (from transformers)
  Using cached safetensors-0.8.0-cp310-abi3-macosx_11_0_arm64.whl.metadata (4.2 kB)
Requirement already satisfi
...`},{t:"code",s:`import os
import requests
import torch
from PIL import Image, ImageDraw
from transformers import Owlv2Processor, Owlv2ForObjectDetection

import sys
from io import BytesIO
print("Python:", sys.executable)
print("Torch:", torch.__version__)
print("All good")`,o:`Python: /opt/anaconda3/bin/python
Torch: 2.15.0
All good`},{t:"code",s:`model_name = "google/owlv2-base-patch16-ensemble"

processor = Owlv2Processor.from_pretrained(model_name)
model = Owlv2ForObjectDetection.from_pretrained(model_name)

device = "mps" if torch.backends.mps.is_available() else "cpu"
model = model.to(device)
model.eval()

print("Model loaded on:", device)`,o:"Model loaded on: mps"},{t:"code",s:`

url = "https://i.insider.com/5834bb2e70296624008b4907?width=800&format=jpeg&auto=webp"

headers = {"User-Agent": "Mozilla/5.0"}
response = requests.get(url, headers=headers, timeout=30)
response.raise_for_status()

image = Image.open(BytesIO(response.content)).convert("RGB")

print("Size:", image.size)
image`,o:"Size: (800, 400)",fig:!0},{t:"code",s:`text_labels = [["person", "man", "woman", "people", "girl", "boy", "human"]]

inputs = processor(text=text_labels, images=image, return_tensors="pt").to(device)

with torch.no_grad():
    outputs = model(**inputs)

print("Scores shape:", outputs.logits.shape)
print("Boxes shape:", outputs.pred_boxes.shape)`,o:`Scores shape: torch.Size([1, 3600, 7])
Boxes shape: torch.Size([1, 3600, 4])`},{t:"code",s:`THRESHOLD = 0.20
MAX_DETECTIONS = 15

W, H = image.size
side = max(W, H)
target_sizes = torch.tensor([[side, side]], device=device)

results = processor.post_process_grounded_object_detection(
    outputs=outputs,
    target_sizes=target_sizes,
    threshold=THRESHOLD,
    text_labels=text_labels,
)[0]

scores = results["scores"]
boxes = results["boxes"]
labels = results["labels"]

order = scores.argsort(descending=True)[:MAX_DETECTIONS]

words = text_labels[0]
for i in order:
    print(f"{words[labels[i]]:8s}  score={scores[i]:.2f}  box={[round(v) for v in boxes[i].tolist()]}")

print("\\nKept:", len(order), "out of", len(scores), "above threshold")`,o:`person    score=0.36  box=[219, 111, 286, 302]
person    score=0.36  box=[450, 113, 536, 321]
person    score=0.35  box=[393, 104, 463, 304]
person    score=0.35  box=[271, 110, 336, 301]
person    score=0.35  box=[329, 113, 398, 304]
person    score=0.35  box=[0, 138, 44, 304]
person    score=0.35  box=[587, 116, 677, 327]
person    score=0.34  box=[670, 114, 767, 342]
person    score=0.34  box=[742, 109, 801, 340]
person    score=0.33  box=[70, 118, 157, 304]
person    score=0.32  box=[23, 130, 97, 304]
person    score=0.32  box=[125, 111, 226, 306]
person    score=0.29  box=[526, 112, 600, 317]
Kept: 13 out of 13 above threshold`},{t:"code",s:`PAD_RATIO = 0.10
os.makedirs("person_crops", exist_ok=True)

kept = []

for rank, i in enumerate(order.tolist(), start=1):
    x1, y1, x2, y2 = boxes[i].tolist()

    bw = x2 - x1
    bh = y2 - y1
    pad_x = bw * PAD_RATIO
    pad_y = bh * PAD_RATIO

    x1 = max(0, int(x1 - pad_x))
    y1 = max(0, int(y1 - pad_y))
    x2 = min(W, int(x2 + pad_x))
    y2 = min(H, int(y2 + pad_y))

    crop = image.crop((x1, y1, x2, y2))

    label = words[labels[i]]
    score = scores[i].item()
    filename = f"person_crops/person_{rank:02d}_{label}_{score:.2f}.png"
    crop.save(filename)

    kept.append((x1, y1, x2, y2, label, score))
    print("Saved", filename)`,o:`Saved person_crops/person_01_person_0.36.png
Saved person_crops/person_02_person_0.36.png
Saved person_crops/person_03_person_0.35.png
Saved person_crops/person_04_person_0.35.png
Saved person_crops/person_05_person_0.35.png
Saved person_crops/person_06_person_0.35.png
Saved person_crops/person_07_person_0.35.png
Saved person_crops/person_08_person_0.34.png
Saved person_crops/person_09_person_0.34.png
Saved person_crops/person_10_person_0.33.png
Saved person_crops/person_11_person_0.32.png
Saved person_crops/person_12_person_0.32.png
Saved person_crops/person_13_person_0.29.png`},{t:"code",s:`annotated = image.copy()
draw = ImageDraw.Draw(annotated)

for rank, (x1, y1, x2, y2, label, score) in enumerate(kept, start=1):
    draw.rectangle([x1, y1, x2, y2], outline="lime", width=3)

    text = f"{rank} {label} {score:.2f}"
    tx, ty = x1, max(0, y1 - 14)
    text_box = draw.textbbox((tx, ty), text)
    draw.rectangle(text_box, fill="lime")
    draw.text((tx, ty), text, fill="black")

annotated.save("detected_persons.png")
annotated`,fig:!0},{t:"md",s:`Discussion: effect of confidence threshold and padding ratio

Confidence threshold. The threshold made the biggest difference. At 0.20, the model found 13 people, one box per person, which matched the photo well. When I raised it to 0.40, nothing was detected at all. That’s because the highest score in my image was only about 0.36, so every box got filtered out. OWLv2’s scores tend to run low, so a cutoff that seems reasonable on paper can remove everything. When I lowered it to 0.05, the opposite happened: the model returned a lot of extra boxes, including weak and overlapping guesses that weren’t useful. So a threshold that’s too high misses real people, and one that’s too low lets in junk. For this image, 0.20 was the right balance.

Padding ratio. Padding had a smaller effect. With no padding, the crops still looked good, because the model’s boxes already fit each person pretty accurately. With too much padding, the crops started to look off: they pulled in extra background and parts of the people standing next to them, since everyone was close together. A small padding like 0.10 is a safe middle ground. It leaves a little room in case a box is slightly tight, without grabbing the neighbors.`}],a={id:e,title:n,desc:o,file:s,topic:t,cells:r};export{r as cells,a as default,o as desc,s as file,e as id,n as title,t as topic};
