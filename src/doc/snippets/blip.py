# HW10: BLIP answers questions about an image (VQA) and scores how well a text matches it (ITM).
# Needs: %pip install transformers   (each model downloads once, about 1 GB)
import json
import os

import torch
from PIL import Image
from transformers import (BlipProcessor, BlipForQuestionAnswering, BlipForImageTextRetrieval,
                          BlipForConditionalGeneration)

_BLIP = {}


def blip(kind):
    """Load a BLIP model only once: "vqa", "itm" or "caption". Returns (processor, model)."""
    names = {"vqa": ("Salesforce/blip-vqa-base", BlipForQuestionAnswering),
             "itm": ("Salesforce/blip-itm-base-coco", BlipForImageTextRetrieval),
             "caption": ("Salesforce/blip-image-captioning-base", BlipForConditionalGeneration)}
    if kind not in _BLIP:
        name, model_class = names[kind]
        _BLIP[kind] = (BlipProcessor.from_pretrained(name), model_class.from_pretrained(name).eval())
    return _BLIP[kind]


def vqa_answer(image, question):
    """Free-text answer, e.g. "What is in this image?" -> "blue car"."""
    processor, model = blip("vqa")
    inputs = processor(image, question, return_tensors="pt")
    with torch.no_grad():
        out = model.generate(**inputs, max_new_tokens=10)
    return processor.decode(out[0], skip_special_tokens=True)


def vqa_yes_no(image, question):
    """Forced choice: compare only the scores of "yes" and "no" for the first answer word.
    Returns ("yes" or "no", probability of yes)."""
    processor, model = blip("vqa")
    yes_id = processor.tokenizer.convert_tokens_to_ids("yes")
    no_id = processor.tokenizer.convert_tokens_to_ids("no")
    inputs = processor(image, question, return_tensors="pt")
    with torch.no_grad():
        out = model.generate(**inputs, max_new_tokens=1, output_scores=True, return_dict_in_generate=True)
    logits = out.scores[0][0]
    p_yes, p_no = torch.softmax(torch.stack([logits[yes_id], logits[no_id]]), dim=0).tolist()
    return ("yes" if p_yes > p_no else "no"), p_yes


def itm_score(image, text):
    """Image-text matching: probability (0..1) that the text describes the image."""
    processor, model = blip("itm")
    inputs = processor(images=image, text=text, return_tensors="pt")
    with torch.no_grad():
        out = model(**inputs, use_itm_head=True)
    return torch.softmax(out.itm_score, dim=1)[0, 1].item()


def caption(image):
    """A short description of the image (separate captioning model)."""
    processor, model = blip("caption")
    inputs = processor(image, return_tensors="pt")
    with torch.no_grad():
        out = model.generate(**inputs, max_new_tokens=30)
    return processor.decode(out[0], skip_special_tokens=True)


def load_yes_no_dataset(folder, labels_file="label.json"):
    """List of (image path, "yes"/"no"). Either folder/label.json = [{"file": "01.jpg", "answer": "yes"}, ...]
    or two sub-folders: folder/yes/ and folder/no/."""
    path = os.path.join(folder, labels_file)
    if os.path.exists(path):
        with open(path) as f:
            return [(os.path.join(folder, d["file"]), d["answer"]) for d in json.load(f)]
    items = []
    for answer in ("yes", "no"):
        sub = os.path.join(folder, answer)
        items += [(os.path.join(sub, f), answer) for f in sorted(os.listdir(sub))
                  if f.lower().endswith((".jpg", ".jpeg", ".png", ".webp"))]
    return items
