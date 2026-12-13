const e="hw10a",t="HW10 Part A",n="BLIP VQA: is there a car? forced yes/no answers, accuracy",r="HW10A.ipynb",s="blip",o=[{t:"code",s:`import json
import torch
from PIL import Image
from transformers import BlipProcessor, BlipForQuestionAnswering

print("Imports OK")`,o:"Imports OK"},{t:"code",s:`model_name = "Salesforce/blip-vqa-base"

processor = BlipProcessor.from_pretrained(model_name)
model = BlipForQuestionAnswering.from_pretrained(model_name)
model.eval()

print("Loaded:", model_name)`,o:"Loaded: Salesforce/blip-vqa-base"},{t:"code",s:`with open("car_dataset/label.json") as f:
    dataset = json.load(f)

print("Items:", len(dataset))
print(dataset[0])`,o:`Items: 10
{'file': '01.jpg', 'question': 'Is there a car in this image?', 'answer': 'yes'}`},{t:"code",s:`item = dataset[0]
image = Image.open(f"car_dataset/{item['file']}").convert("RGB")

inputs = processor(image, item["question"], return_tensors="pt")

with torch.no_grad():
    out = model.generate(**inputs)

answer = processor.decode(out[0], skip_special_tokens=True)
print("Question:", item["question"])
print("BLIP says:", answer, "| Truth:", item["answer"])
image`,o:`Question: Is there a car in this image?
BLIP says: yes | Truth: yes`,fig:!0},{t:"code",s:`yes_id = processor.tokenizer.convert_tokens_to_ids("yes")
no_id = processor.tokenizer.convert_tokens_to_ids("no")

def forced_choice(image, question):
    inputs = processor(image, question, return_tensors="pt")
    with torch.no_grad():
        out = model.generate(**inputs, max_new_tokens=1,
                             output_scores=True, return_dict_in_generate=True)
    logits = out.scores[0][0]
    two = torch.stack([logits[yes_id], logits[no_id]])
    p_yes, p_no = torch.softmax(two, dim=0).tolist()
    return ("yes" if p_yes > p_no else "no"), p_yes

pred, p_yes = forced_choice(image, item["question"])
print(f"Forced answer: {pred} | P(yes) = {p_yes:.2f} | Truth: {item['answer']}")`,o:"Forced answer: yes | P(yes) = 0.97 | Truth: yes"},{t:"code",s:`results = []

for item in dataset:
    img = Image.open(f"car_dataset/{item['file']}").convert("RGB")
    pred, p_yes = forced_choice(img, item["question"])
    correct = pred == item["answer"]
    results.append({"file": item["file"], "truth": item["answer"],
                    "pred": pred, "p_yes": p_yes, "correct": correct})
    print(f"{item['file']}  truth={item['answer']:3s}  pred={pred:3s}  P(yes)={p_yes:.2f}  {'✅' if correct else '❌'}")`,o:`01.jpg  truth=yes  pred=yes  P(yes)=0.97  ✅
02.jpg  truth=yes  pred=yes  P(yes)=0.98  ✅
03.jpg  truth=yes  pred=yes  P(yes)=1.00  ✅
04.jpg  truth=no   pred=no   P(yes)=0.01  ✅
05.jpg  truth=no   pred=no   P(yes)=0.01  ✅
06.jpg  truth=no   pred=no   P(yes)=0.01  ✅
07.jpg  truth=no   pred=no   P(yes)=0.01  ✅
08.jpg  truth=no   pred=no   P(yes)=0.01  ✅
09.jpg  truth=no   pred=no   P(yes)=0.03  ✅
10.jpg  truth=no   pred=no   P(yes)=0.01  ✅`},{t:"code",s:`inputs = processor(image, "What is in this image?", return_tensors="pt")
with torch.no_grad():
    out = model.generate(**inputs)
print(processor.decode(out[0], skip_special_tokens=True))`,o:"car"},{t:"code",s:`for item in dataset:
    img = Image.open(f"car_dataset/{item['file']}").convert("RGB")
    inputs = processor(img, "What is in this image?", return_tensors="pt")
    with torch.no_grad():
        out = model.generate(**inputs)
    answer = processor.decode(out[0], skip_special_tokens=True)
    print(f"{item['file']}  truth(car?)={item['answer']:3s}  BLIP says: {answer}")`,o:`01.jpg  truth(car?)=yes  BLIP says: car
02.jpg  truth(car?)=yes  BLIP says: blue car
03.jpg  truth(car?)=yes  BLIP says: road
04.jpg  truth(car?)=no   BLIP says: dog
05.jpg  truth(car?)=no   BLIP says: parrot
06.jpg  truth(car?)=no   BLIP says: tiger
07.jpg  truth(car?)=no   BLIP says: horse
08.jpg  truth(car?)=no   BLIP says: boats
09.jpg  truth(car?)=no   BLIP says: boat
10.jpg  truth(car?)=no   BLIP says: google`},{t:"code",s:`import numpy as np
import matplotlib.pyplot as plt

CLASSES = ["yes", "no"]
idx = {"yes": 0, "no": 1}

cm = np.zeros((2, 2), dtype=int)
for r in results:
    cm[idx[r["truth"]], idx[r["pred"]]] += 1

accuracy = np.trace(cm) / cm.sum()
print(f"Accuracy: {accuracy:.0%}  ({np.trace(cm)} of {cm.sum()} correct)")

fig, ax = plt.subplots(figsize=(4, 4))
ax.imshow(cm, cmap="Blues")
ax.set_xticks([0, 1], ["car (yes)", "no car (no)"])
ax.set_yticks([0, 1], ["car (yes)", "no car (no)"])
ax.set_xlabel("BLIP predicted")
ax.set_ylabel("True answer")
ax.set_title("BLIP VQA: Is there a car?")
for i in range(2):
    for j in range(2):
        ax.text(j, i, cm[i, j], ha="center", va="center", fontsize=16)
plt.show()`,o:"Accuracy: 100%  (10 of 10 correct)",fig:!0}],a={id:e,title:t,desc:n,file:r,topic:s,cells:o};export{o as cells,a as default,n as desc,r as file,e as id,t as title,s as topic};
