const e="hw10b",t="HW10 Part B",n="BLIP VQA vs image-text matching (ITM) as a car classifier (missing cell restored)",s="HW10b.ipynb",r="blip",o=[{t:"code",s:`import json
import torch
import numpy as np
import matplotlib.pyplot as plt
from PIL import Image
from transformers import BlipProcessor, BlipForQuestionAnswering, BlipForImageTextRetrieval`,o:"Imports OK"},{t:"code",s:`with open("car_dataset/label.json") as f:
    dataset = json.load(f)

QUESTION = "Is this an image of a car? Restrict the answer to yes or no."
print("Images:", len(dataset), "| Cars:", sum(d["answer"] == "yes" for d in dataset))`,o:"Images: 10 | Cars: 3"},{t:"code",s:`vqa_name = "Salesforce/blip-vqa-base"
vqa_processor = BlipProcessor.from_pretrained(vqa_name)
vqa_model = BlipForQuestionAnswering.from_pretrained(vqa_name).eval()

yes_id = vqa_processor.tokenizer.convert_tokens_to_ids("yes")
no_id = vqa_processor.tokenizer.convert_tokens_to_ids("no")

def vqa_yes_no(image, question):
    inputs = vqa_processor(image, question, return_tensors="pt")
    with torch.no_grad():
        out = vqa_model.generate(**inputs, max_new_tokens=1,
                                 output_scores=True, return_dict_in_generate=True)
    logits = out.scores[0][0]
    p_yes, p_no = torch.softmax(torch.stack([logits[yes_id], logits[no_id]]), dim=0).tolist()
    return ("yes" if p_yes > p_no else "no"), p_yes`},{t:"code",s:`def run_vqa(question):
    results = []
    for item in dataset:
        img = Image.open(f"car_dataset/{item['file']}").convert("RGB")
        pred, p_yes = vqa_yes_no(img, question)
        results.append({"file": item["file"], "truth": item["answer"], "pred": pred, "p_yes": p_yes})
        print(f"{item['file']}  truth={item['answer']:3s}  pred={pred:3s}  P(yes)={p_yes:.2f}  {'✅' if pred == item['answer'] else '❌'}")
    return results

vqa_results = run_vqa(QUESTION)`,o:`01.jpg  truth=yes  pred=no   P(yes)=0.49  ❌
02.jpg  truth=yes  pred=no   P(yes)=0.49  ❌
03.jpg  truth=yes  pred=yes  P(yes)=0.64  ✅
04.jpg  truth=no   pred=no   P(yes)=0.07  ✅
05.jpg  truth=no   pred=no   P(yes)=0.22  ✅
06.jpg  truth=no   pred=no   P(yes)=0.12  ✅
07.jpg  truth=no   pred=no   P(yes)=0.07  ✅
08.jpg  truth=no   pred=no   P(yes)=0.10  ✅
09.jpg  truth=no   pred=no   P(yes)=0.08  ✅
10.jpg  truth=no   pred=no   P(yes)=0.16  ✅`},{t:"code",s:`def evaluate(results, title):
    idx = {"yes": 0, "no": 1}
    cm = np.zeros((2, 2), dtype=int)
    for r in results:
        cm[idx[r["truth"]], idx[r["pred"]]] += 1
    acc = np.trace(cm) / cm.sum()
    print(f"{title} accuracy: {acc:.0%} ({np.trace(cm)} of {cm.sum()} correct)")

    fig, ax = plt.subplots(figsize=(4, 4))
    ax.imshow(cm, cmap="Blues")
    ax.set_xticks([0, 1], ["car (yes)", "not car (no)"])
    ax.set_yticks([0, 1], ["car (yes)", "not car (no)"])
    ax.set_xlabel("BLIP predicted")
    ax.set_ylabel("True answer")
    ax.set_title(title)
    for i in range(2):
        for j in range(2):
            ax.text(j, i, cm[i, j], ha="center", va="center", fontsize=16)
    plt.show()
    return acc, cm

vqa_acc, vqa_cm = evaluate(vqa_results, "VQA (yes/no question)")`,o:"VQA (yes/no question) accuracy: 80% (8 of 10 correct)",fig:!0},{t:"code",s:`itm_name = "Salesforce/blip-itm-base-coco"
itm_processor = BlipProcessor.from_pretrained(itm_name)
itm_model = BlipForImageTextRetrieval.from_pretrained(itm_name).eval()`},{t:"code",s:`TEXT = "a photo of a car"

def itm_score(image, text):
    inputs = itm_processor(images=image, text=text, return_tensors="pt")
    with torch.no_grad():
        out = itm_model(**inputs, use_itm_head=True)
    return torch.softmax(out.itm_score, dim=1)[0, 1].item()

itm_scores = []
for item in dataset:
    img = Image.open(f"car_dataset/{item['file']}").convert("RGB")
    p = itm_score(img, TEXT)
    itm_scores.append({"file": item["file"], "truth": item["answer"], "p_match": p})
    print(f"{item['file']}  truth={item['answer']:3s}  match={p:.2f}")`,o:`01.jpg  truth=yes  match=0.16
02.jpg  truth=yes  match=0.14
03.jpg  truth=yes  match=0.00
04.jpg  truth=no   match=0.00
05.jpg  truth=no   match=0.02
06.jpg  truth=no   match=0.00
07.jpg  truth=no   match=0.01
08.jpg  truth=no   match=0.00
09.jpg  truth=no   match=0.01
10.jpg  truth=no   match=0.00`},{t:"code",s:`def itm_classify(threshold):
    return [{**s, "pred": "yes" if s["p_match"] > threshold else "no"} for s in itm_scores]

itm05_acc, itm05_cm = evaluate(itm_classify(0.5), "ITM (threshold 0.5)")
itm01_acc, itm01_cm = evaluate(itm_classify(0.1), "ITM (threshold 0.1)")`,o:`ITM (threshold 0.5) accuracy: 70% (7 of 10 correct)
ITM (threshold 0.1) accuracy: 90% (9 of 10 correct)`,fig:!0},{t:"code",s:`vqa_short = run_vqa("Is this an image of a car?")
vqa_short_acc, vqa_short_cm = evaluate(vqa_short, "VQA (short question)")`,o:`01.jpg  truth=yes  pred=yes  P(yes)=0.99  ✅
02.jpg  truth=yes  pred=yes  P(yes)=1.00  ✅
03.jpg  truth=yes  pred=yes  P(yes)=0.98  ✅
04.jpg  truth=no   pred=no   P(yes)=0.01  ✅
05.jpg  truth=no   pred=no   P(yes)=0.00  ✅
06.jpg  truth=no   pred=no   P(yes)=0.00  ✅
07.jpg  truth=no   pred=no   P(yes)=0.00  ✅
08.jpg  truth=no   pred=no   P(yes)=0.00  ✅
09.jpg  truth=no   pred=no   P(yes)=0.01  ✅
10.jpg  truth=no   pred=no   P(yes)=0.01  ✅
VQA (short question) accuracy: 100% (10 of 10 correct)`,fig:!0},{t:"code",s:`rows = [
    ("VQA (long question)", vqa_acc, vqa_cm),
    ("VQA (short question)", vqa_short_acc, vqa_short_cm),
    ("ITM (threshold 0.5)", itm05_acc, itm05_cm),
    ("ITM (threshold 0.1)", itm01_acc, itm01_cm),
]
print(f"{'Method':24s}{'Accuracy':>10s}{'Cars found':>12s}{'False alarms':>14s}")
for name, acc, cm in rows:
    print(f"{name:24s}{acc:>10.0%}{f'{cm[0,0]} of 3':>12s}{cm[1,0]:>14d}")`,o:`Method                    Accuracy  Cars found  False alarms
VQA (long question)            80%      1 of 3             0
VQA (short question)          100%      3 of 3             0
ITM (threshold 0.5)            70%      0 of 3             0
ITM (threshold 0.1)            90%      2 of 3             0`},{t:"md",s:`## Results

| Method | Accuracy |
|---|---|
| VQA (long question) | 80% |
| VQA (short question) | 100% |
| ITM (threshold 0.5) | 70% |
| ITM (threshold 0.1) | 90% |

## Which approach is better?

VQA was better. With the short question it got all 10 right, because it directly checks if a car is in the image. ITM checks if "a photo of a car" describes the whole image, so its scores were low and it missed the photo where the car was tiny. Wording also mattered: adding "Restrict the answer to yes or no" dropped VQA to 80%.

## BLIP vs. a fine-tuned CNN or ViT

BLIP needs no training or labeled data and can answer different questions without retraining. But it's sensitive to wording and thresholds, and it's slower and less reliable than a model trained for one specific task.

## Open question vs. yes/no question

"What is contained in this image?" asks BLIP to describe the image in its own words. "Is this an image of a car? yes/no" turns it into a classifier with only two answers, which makes it easy to measure accuracy.`}],a={id:e,title:t,desc:n,file:s,topic:r,cells:o};export{o as cells,a as default,n as desc,s as file,e as id,t as title,r as topic};
