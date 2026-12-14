import{r as E,c as Te,g as Ue,j as e,R as qe,a as Ke}from"./client-CrwQxxwm.js";const ee=[{id:"home",title:"Start here",group:"Guide"},{id:"setup",title:"Setup & downloads",group:"Guide"},{id:"vit",nav:"ViT vs CNN",tag:"HW09",title:"ViT vs CNN",hw:"HW09",group:"Topics",likely:"most",why:"tensorflow + keras + kaggle: Vision Transformer from scratch vs a CNN on horses vs camels"},{id:"detect",nav:"Object detection",tag:"HW08",title:"Object detection",hw:"HW08 A · B",group:"Topics",likely:"most",why:"opencv-python: YOLOv3 + NMS thresholds (OWLv2 part needs transformers)"},{id:"segment",nav:"Segmentation",tag:"HW11–12",title:"Segmentation",hw:"HW11 A · B · HW12",group:"Topics",likely:"most",why:"scikit-learn + torchvision + opencv: K-means, Mean Shift, DeepLabV3 vs LR-ASPP (SAM needs segment-anything)"},{id:"transfer",nav:"Transfer learning",tag:"HW03",title:"Transfer learning",hw:"HW03",group:"Topics",likely:"high",why:"torch + torchvision + kaggle: pretrained ResNet50 on a Kaggle folder dataset"},{id:"binary",nav:"Binary metrics",tag:"HW06",title:"Binary metrics: BCE vs CCE",hw:"HW06 B",group:"Topics",likely:"high",why:"scikit-learn + seaborn: confusion matrix, precision, recall, specificity, ROC/AUC"},{id:"cnn",nav:"CNN from scratch",tag:"HW04",title:"CNN from scratch",hw:"HW04",group:"Topics",likely:"high",why:"torch: build a CNN for MNIST-style data, change layers / batch size / activation"},{id:"blip",nav:"BLIP VQA & ITM",tag:"HW10",title:"BLIP: VQA & ITM",hw:"HW10 A · B",group:"Topics",likely:"mid",why:"needs transformers (not in the list): BLIP as a zero-shot car classifier"},{id:"augment",nav:"Data augmentation",tag:"new",title:"Data augmentation",hw:"new: albumentations",group:"Topics",likely:"mid",why:"albumentations is in the list but no homework used it: a possible add-on"},{id:"keras",nav:"Keras",tag:"HW05",title:"Keras: filters & transfer",hw:"HW05 · HW06 A",group:"Topics",likely:"mid",why:"tensorflow + keras: VGG16 filter visualization, Keras transfer learning"},{id:"images",nav:"Image basics",tag:"HW01",title:"Image basics (OpenCV)",hw:"HW01 · HW02 A",group:"Topics",likely:"mid",why:"opencv + scikit-image: channels, histograms, grayscale, threshold"},{id:"llm",nav:"LLM & LangChain",tag:"HW07",title:"LLM & LangChain",hw:"HW02 B · Harness · HW07",group:"Topics",likely:"low",why:"LangChain/Ollama are not in the list (requests is): kept just in case"},{id:"notebooks",title:"Original notebooks",group:"Reference"},{id:"fixes",title:"Fix errors fast",group:"Reference"},{id:"glossary",title:"Glossary",group:"Reference"}],D=(s,t)=>`#/${s}${t?"/"+t:""}`,Ce=E.createContext("home");async function $e(s){try{return await navigator.clipboard.writeText(s),!0}catch{const t=document.createElement("textarea");t.value=s,t.style.position="fixed",t.style.opacity="0",document.body.appendChild(t),t.select();const n=document.execCommand("copy");return t.remove(),n}}const Ye=`# Data augmentation with albumentations: random changes to TRAINING images so the model
# sees more variety (less overfitting). Validation/test images are only resized + normalized.
import numpy as np
import albumentations as A
import matplotlib.pyplot as plt
from albumentations.pytorch import ToTensorV2
from PIL import Image


def albu_train(size=224, strength="medium", imagenet=True):
    """strength: "light", "medium" or "strong". Each transform runs with probability p."""
    aug = [A.HorizontalFlip(p=0.5)]
    if strength in ("medium", "strong"):
        aug += [A.Affine(scale=(0.9, 1.1), translate_percent=(-0.05, 0.05), rotate=(-15, 15), p=0.7),
                A.RandomBrightnessContrast(brightness_limit=0.2, contrast_limit=0.2, p=0.5)]
    if strength == "strong":
        aug += [A.HueSaturationValue(p=0.3), A.GaussianBlur(blur_limit=(3, 5), p=0.2),
                A.CoarseDropout(num_holes_range=(1, 6), hole_height_range=(0.05, 0.15),
                                hole_width_range=(0.05, 0.15), p=0.3)]
    norm = [A.Normalize()] if imagenet else [A.Normalize(mean=0, std=1)]   # ImageNet colors, or 0..1
    return A.Compose([A.Resize(size, size), *aug, *norm, ToTensorV2()])


def albu_eval(size=224, imagenet=True):
    norm = [A.Normalize()] if imagenet else [A.Normalize(mean=0, std=1)]
    return A.Compose([A.Resize(size, size), *norm, ToTensorV2()])


class Albu:
    """Lets an albumentations pipeline be used anywhere a torchvision transform is expected
    (ImageFolder, load_folder_data, predict_image)."""
    def __init__(self, pipeline):
        self.pipeline = pipeline

    def __call__(self, img):
        return self.pipeline(image=np.array(img.convert("RGB")))["image"]


def show_augmented(image_path, pipeline, n=8):
    """Same photo, n random augmentations: check the changes still look realistic."""
    img = np.array(Image.open(image_path).convert("RGB"))
    show_pipe = A.Compose([t for t in pipeline.transforms if not isinstance(t, (A.Normalize, ToTensorV2))])
    cols = 4
    plt.figure(figsize=(3 * cols, 3 * ((n + cols - 1) // cols)))
    for i in range(n):
        plt.subplot((n + cols - 1) // cols, cols, i + 1)
        plt.imshow(show_pipe(image=img)["image"])
        plt.axis("off")
    plt.suptitle("Random augmentations of one image")
    plt.tight_layout()
    plt.show()
`,Ze=`# Train the same model with and without augmentation and compare.
# Needs blocks: Train & evaluate, Metrics, Folder data, Pretrained model, Augmentation.
from pathlib import Path

import kagglehub

# ---------------- SETTINGS: change these ----------------
KAGGLE_SLUG = "akrsnv/horses-and-camels"
DATA_DIR = "dataset"
MODEL_NAME = "resnet18"     # a ResNet (the script fine-tunes its "layer4")
IMG_SIZE = 224
EPOCHS = 5
LR = 1e-4
STRENGTH = "medium"     # "light", "medium", "strong"
# --------------------------------------------------------

if not Path(DATA_DIR).exists():
    kagglehub.dataset_download(KAGGLE_SLUG, output_dir=DATA_DIR)
train_dir, test_dir = find_dir(DATA_DIR, "train"), find_dir(DATA_DIR, "test")

sample = next(Path(train_dir).rglob("*.jp*g"), None) or next(Path(train_dir).rglob("*.png"))
show_augmented(sample, albu_train(IMG_SIZE, STRENGTH))

results = {}
for use_aug in (False, True):
    name = f"augmentation {'ON (' + STRENGTH + ')' if use_aug else 'OFF'}"
    print(f"\\n========== {name}")
    train_tf = Albu(albu_train(IMG_SIZE, STRENGTH)) if use_aug else Albu(albu_eval(IMG_SIZE))
    train_loader, val_loader, test_loader, classes = load_folder_data(
        train_dir, test_dir, size=IMG_SIZE, train_transform=train_tf, eval_transform=Albu(albu_eval(IMG_SIZE)))
    set_seed(42)
    model = pretrained_model(MODEL_NAME, num_classes=len(classes), freeze=True, train_layers=("layer4",))
    history = train_model(model, train_loader, val_loader, epochs=EPOCHS, lr=LR)
    plot_history(history, name)
    r = evaluate(model, test_loader)
    results[name] = {**get_metrics(r["y_true"], r["y_pred"], r["y_prob"], classes),
                     "Train-val acc gap": history["train_acc"][-1] - history["val_acc"][-1]}

print(results_table(results))
print("Smaller train-val gap with augmentation = less overfitting.")
`,Qe=`# HW06: BCE + sigmoid vs CCE + softmax, frozen vs full fine-tuning, with all binary metrics.
# Needs blocks: Train & evaluate, Metrics, Folder data, Pretrained model.
from pathlib import Path

import kagglehub
import pandas as pd

# ---------------- SETTINGS: change these ----------------
KAGGLE_SLUG = "akrsnv/horses-and-camels"
DATA_DIR = "dataset"
MODEL_NAME = "resnet50"
BATCH_SIZE = 32
EPOCHS = 15             # same for every model ("identical hyperparameters")
LR = 3e-4
VAL_PER_CLASS = 20      # HW06: take 20 images per class out of train for validation
MODELS = {              # name -> (head, freeze)
    "Model 1: BCE frozen": ("sigmoid", True),
    "Model 2: CCE frozen": ("softmax", True),
    "Model 3a: BCE full": ("sigmoid", False),
    "Model 3b: CCE full": ("softmax", False),
}
# --------------------------------------------------------

if not Path(DATA_DIR).exists():
    kagglehub.dataset_download(KAGGLE_SLUG, output_dir=DATA_DIR)
train_loader, val_loader, test_loader, classes = load_folder_data(
    find_dir(DATA_DIR, "train"), find_dir(DATA_DIR, "test"), batch_size=BATCH_SIZE, val_split=VAL_PER_CLASS)
print("Positive class (1) =", classes[1], "| Negative class (0) =", classes[0])

results, histories = {}, {}
for name, (head, freeze) in MODELS.items():
    print(f"\\n========== {name}")
    set_seed(42)                                                   # fresh ImageNet weights every time
    model = pretrained_model(MODEL_NAME, num_classes=2, freeze=freeze, head=head)
    histories[name] = train_model(model, train_loader, val_loader, epochs=EPOCHS, lr=LR)
    plot_history(histories[name], f"{name}: learning curve")

    r = evaluate(model, test_loader)
    results[name] = get_metrics(r["y_true"], r["y_pred"], r["y_prob"])
    plot_confusion(r["y_true"], r["y_pred"], classes, f"{name}: confusion matrix")
    plot_roc(r["y_true"], r["y_prob"], f"{name}: ROC")

print(results_table(results))

for name, h in histories.items():                                 # all validation curves on one plot
    plt.plot(range(1, len(h["val_loss"]) + 1), h["val_loss"], "o-", label=name)
plt.xlabel("Epoch")
plt.ylabel("Validation loss")
plt.legend()
plt.title("Convergence and stability")
plt.show()
`,Xe=`# HW10: BLIP answers questions about an image (VQA) and scores how well a text matches it (ITM).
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
`,Je=`# HW10: BLIP as a car classifier: VQA yes/no vs ITM match score -> accuracy, metrics, confusion matrices.
# Needs blocks: Metrics, BLIP functions.
# ---------------- SETTINGS: change these ----------------
DATA_DIR = "car_dataset"     # label.json inside, or yes/ and no/ sub-folders
QUESTION = "Is this an image of a car? Restrict the answer to yes or no."
SHORT_QUESTION = "Is this an image of a car?"
ITM_TEXT = "a photo of a car"
ITM_THRESHOLDS = [0.5, 0.1]                # match probability above this -> "yes"
OPEN_QUESTION = "What is in this image?"   # free answer, for the "what type of task" question
# --------------------------------------------------------

data = load_yes_no_dataset(DATA_DIR)
images = [Image.open(p).convert("RGB") for p, _ in data]
truth = [int(a == "yes") for _, a in data]          # 1 = yes (car) = the positive class
CLASSES = ["no", "yes"]
print(f"{len(data)} images, {sum(truth)} yes")
results = {}


def report(name, preds, probs):
    print(f"\\n===== {name}")
    results[name] = get_metrics(truth, preds, probs if len(set(truth)) == 2 else None, CLASSES)
    plot_confusion(truth, preds, CLASSES, name)


for name, q in [("VQA (long question)", QUESTION), ("VQA (short question)", SHORT_QUESTION)]:
    preds, probs = [], []
    print(f"\\n{name}: {q}")
    for (path, answer), img in zip(data, images):
        pred, p_yes = vqa_yes_no(img, q)
        preds.append(int(pred == "yes"))
        probs.append(p_yes)
        print(f"  {os.path.basename(path):12} truth={answer:3}  pred={pred:3}  P(yes)={p_yes:.2f}  {'✅' if pred == answer else '❌'}")
    report(name, preds, probs)

print(f"\\nITM: '{ITM_TEXT}'")
match = []
for (path, answer), img in zip(data, images):
    match.append(itm_score(img, ITM_TEXT))
    print(f"  {os.path.basename(path):12} truth={answer:3}  match={match[-1]:.2f}")
for t in ITM_THRESHOLDS:
    report(f"ITM (threshold {t})", [int(p > t) for p in match], match)

print(f"\\nOpen question: '{OPEN_QUESTION}'")
for (path, answer), img in zip(data, images):
    print(f"  {os.path.basename(path):12} truth={answer:3}  BLIP says: {vqa_answer(img, OPEN_QUESTION)}")

print(results_table(results))
`,en=`# HW04 Part B experiments: more layers, other batch sizes, other activations -> one table.
# Needs the same blocks as the CNN recipe. Each row trains a fresh model.
import pandas as pd

DATASET = "MNIST"
EPOCHS = 3              # keep small: every experiment trains a new model
BASE = dict(channels=(16,), batch_size=32, activation="relu")   # the starting model

EXPERIMENTS = {
    "base (1 conv)":     {},
    "2 conv layers":     {"channels": (16, 32)},
    "3 conv layers":     {"channels": (16, 32, 64)},
    "batch 64":          {"batch_size": 64},
    "batch 128":         {"batch_size": 128},
    "batch 256":         {"batch_size": 256},
    "tanh":              {"activation": "tanh"},
    "leaky_relu":        {"activation": "leaky_relu"},
    "sigmoid":           {"activation": "sigmoid"},
}

rows, loaders = [], {}
for name, change in EXPERIMENTS.items():
    cfg = {**BASE, **change}
    print(f"\\n===== {name}: {cfg}")
    if cfg["batch_size"] not in loaders:                         # reuse loaders for the same batch size
        loaders[cfg["batch_size"]] = load_builtin(DATASET, batch_size=cfg["batch_size"])
    train_loader, val_loader, test_loader, classes, shape = loaders[cfg["batch_size"]]

    set_seed(42)
    model = make_cnn(shape[0], len(classes), shape[1], channels=cfg["channels"],
                     activation=cfg["activation"], dropout=0.5)
    history = train_model(model, train_loader, val_loader, epochs=EPOCHS, lr=1e-3)
    r = evaluate(model, test_loader)
    rows.append({"Experiment": name, "Test accuracy": r["accuracy"], "Best val accuracy": max(history["val_acc"]),
                 "Seconds per epoch": sum(history["seconds"]) / len(history["seconds"]),
                 "Parameters": sum(p.numel() for p in model.parameters())})

table = pd.DataFrame(rows).set_index("Experiment").round(4)
print(table)
table["Test accuracy"].plot.barh(title="Test accuracy per experiment", xlim=(table["Test accuracy"].min() - 0.01, 1))
plt.show()
`,nn=`# CNN models. BaseCNN / DeepCNN are exactly the HW04 models. make_cnn builds any size from settings.
import torch
from torch import nn


class BaseCNN(nn.Module):
    """HW04 Part A: Conv -> ReLU -> MaxPool -> Flatten -> Dropout -> Fully connected."""
    def __init__(self, in_channels=1, num_classes=10, img_size=28, dropout=0.5):
        super().__init__()
        self.conv = nn.Conv2d(in_channels, 16, kernel_size=3)     # 28x28 -> 26x26 (no padding)
        self.pool = nn.MaxPool2d(2)                              # 26x26 -> 13x13
        self.dropout = nn.Dropout(dropout)
        side = (img_size - 2) // 2
        self.fc = nn.Linear(16 * side * side, num_classes)       # 16 * 13 * 13 = 2704 for MNIST

    def forward(self, x):
        x = self.pool(torch.relu(self.conv(x)))
        x = torch.flatten(x, 1)
        return self.fc(self.dropout(x))


class DeepCNN(nn.Module):
    """HW04 Part B: two Conv layers (padding=1 keeps the size; each pool halves it)."""
    def __init__(self, in_channels=1, num_classes=10, img_size=28, dropout=0.5):
        super().__init__()
        self.conv1 = nn.Conv2d(in_channels, 16, kernel_size=3, padding=1)
        self.conv2 = nn.Conv2d(16, 32, kernel_size=3, padding=1)
        self.pool = nn.MaxPool2d(2)
        self.dropout = nn.Dropout(dropout)
        side = img_size // 4                                     # 28 -> 14 -> 7
        self.fc = nn.Linear(32 * side * side, num_classes)       # 32 * 7 * 7 = 1568

    def forward(self, x):
        x = self.pool(torch.relu(self.conv1(x)))
        x = self.pool(torch.relu(self.conv2(x)))
        x = torch.flatten(x, 1)
        return self.fc(self.dropout(x))


ACTIVATIONS = {"relu": nn.ReLU, "leaky_relu": nn.LeakyReLU, "elu": nn.ELU,
               "gelu": nn.GELU, "tanh": nn.Tanh, "sigmoid": nn.Sigmoid}


def make_cnn(in_channels=1, num_classes=10, img_size=28, channels=(16, 32), kernel_size=3,
             padding=1, activation="relu", dropout=0.5, hidden=0, batchnorm=False):
    """Build a CNN from settings. Every number in \`channels\` adds one block:
    Conv (kernel_size) -> [BatchNorm] -> activation -> MaxPool 2x2 (halves height and width).
    Then Flatten -> [Linear(hidden) -> activation] -> Dropout -> Linear(num_classes).
    The flatten size is computed for you, so any image size works."""
    act = ACTIVATIONS[activation]
    layers, c = [], in_channels
    for out in channels:
        layers.append(nn.Conv2d(c, out, kernel_size, padding=padding))
        if batchnorm:
            layers.append(nn.BatchNorm2d(out))
        layers += [act(), nn.MaxPool2d(2)]
        c = out
    features = nn.Sequential(*layers)

    with torch.no_grad():                                        # push a fake image through to get the size
        n = features(torch.zeros(1, in_channels, img_size, img_size)).numel()

    head = [nn.Flatten()]
    if hidden:
        head += [nn.Linear(n, hidden), act()]
        n = hidden
    head += [nn.Dropout(dropout), nn.Linear(n, num_classes)]
    return nn.Sequential(features, *head)
`,tn=`# HW04: CNN from scratch. Needs blocks: Train & evaluate, Metrics, Built-in data, CNN models.
# ---------------- SETTINGS: change these ----------------
DATASET = "MNIST"       # "MNIST", "FashionMNIST" or "CIFAR10"
VAL_FRACTION = 0.1      # 10% of the training images are used for validation
BATCH_SIZE = 32         # images per weight update (try 64, 128, 256)
EPOCHS = 10             # full passes over the training images
LR = 0.001              # learning rate: size of each learning step
OPTIMIZER = "adam"      # "adam" or "sgd"
DROPOUT = 0.5           # fraction of neurons switched off during training
ACTIVATION = "relu"     # "relu", "leaky_relu", "elu", "gelu", "tanh", "sigmoid"
CHANNELS = (16, 32)     # one number per conv layer: (16,) = 1 layer, (16, 32, 64) = 3 layers
# --------------------------------------------------------

set_seed(42)
train_loader, val_loader, test_loader, classes, shape = load_builtin(
    DATASET, val_fraction=VAL_FRACTION, batch_size=BATCH_SIZE)

model = make_cnn(in_channels=shape[0], num_classes=len(classes), img_size=shape[1],
                 channels=CHANNELS, activation=ACTIVATION, dropout=DROPOUT)
# model = BaseCNN(in_channels=shape[0], num_classes=len(classes), img_size=shape[1])  # exact HW04 Part A model
print(model)
count_params(model)

history = train_model(model, train_loader, val_loader, epochs=EPOCHS, lr=LR, optimizer=OPTIMIZER)
plot_history(history, f"{DATASET} CNN")

r = evaluate(model, test_loader)
print(f"\\nTest accuracy: {r['accuracy']:.2%}")
get_metrics(r["y_true"], r["y_pred"], class_names=classes)
plot_confusion(r["y_true"], r["y_pred"], classes, f"{DATASET} confusion matrix")
show_mistakes(r["y_true"], r["y_pred"], classes)
show_predictions(model, test_loader, classes, n=8, imagenet=False)
`,sn=`# Built-in datasets (download automatically): MNIST, FashionMNIST, CIFAR10.
import os
import torch
from torch.utils.data import DataLoader, Subset
from torchvision import datasets, transforms


def load_builtin(name="MNIST", root="~/datasets", val_fraction=0.1, batch_size=32, seed=42, train_transform=None):
    """name: "MNIST" (handwritten digits 28x28 gray), "FashionMNIST" (clothes 28x28 gray),
    "CIFAR10" (10 objects 32x32 color). val_fraction=0.1 -> 10% of training images become validation.
    train_transform: optional augmentation for training images only.
    Returns train_loader, val_loader, test_loader, class_names, input_shape (C, H, W)."""
    root = os.path.expanduser(root)            # one shared folder -> download only once
    data_class = getattr(datasets, name)
    plain = transforms.ToTensor()                                   # image -> numbers 0..1, shape [C, H, W]
    full_train = data_class(root, train=True, download=True, transform=train_transform or plain)
    full_plain = data_class(root, train=True, download=True, transform=plain)
    test = data_class(root, train=False, download=True, transform=plain)

    n_val = int(len(full_train) * val_fraction)
    order = torch.randperm(len(full_train), generator=torch.Generator().manual_seed(seed)).tolist()
    train = Subset(full_train, order[n_val:])
    val = Subset(full_plain, order[:n_val])                         # validation never augmented

    shape = tuple(full_plain[0][0].shape)
    print(f"{name}: train {len(train)} | val {len(val)} | test {len(test)} | image shape {shape}")
    return (DataLoader(train, batch_size=batch_size, shuffle=True),
            DataLoader(val, batch_size=batch_size),
            DataLoader(test, batch_size=batch_size),
            list(full_train.classes), shape)
`,an=`# Any image folder dataset:  folder/<class_name>/*.jpg   (horses vs camels, most Kaggle sets)
from pathlib import Path

import numpy as np
import torch
import matplotlib.pyplot as plt
from torch.utils.data import DataLoader, Subset
from torchvision import datasets, transforms
from sklearn.model_selection import train_test_split

IMAGENET_MEAN = [0.485, 0.456, 0.406]
IMAGENET_STD = [0.229, 0.224, 0.225]


def find_dir(root, name="train"):
    """Find a sub-folder by name anywhere under root (Kaggle zips often nest folders)."""
    root = Path(root)
    if (root / name).is_dir():
        return root / name
    for p in sorted(root.rglob("*")):
        if p.is_dir() and p.name.lower() == name.lower():
            return p
    return None


def get_transforms(size=224, imagenet=True, augment=False):
    """(train_transform, eval_transform). imagenet=True scales colors the way pretrained models expect.
    augment=True adds random flips/rotations/color changes to TRAINING images only."""
    norm = [transforms.Normalize(IMAGENET_MEAN, IMAGENET_STD)] if imagenet else []
    aug = [transforms.RandomHorizontalFlip(), transforms.RandomRotation(15),
           transforms.ColorJitter(0.2, 0.2, 0.2)] if augment else []
    train_tf = transforms.Compose([transforms.Resize((size, size)), *aug, transforms.ToTensor(), *norm])
    eval_tf = transforms.Compose([transforms.Resize((size, size)), transforms.ToTensor(), *norm])
    return train_tf, eval_tf


def _split(targets, idx, n, seed):
    """Stratified split of idx: n = fraction (0.2) or images per class (int, e.g. 20)."""
    labels = np.array(targets)[idx]
    if isinstance(n, int):
        rng = np.random.default_rng(seed)
        picked = np.concatenate([rng.choice(idx[labels == c], n, replace=False) for c in np.unique(labels)])
        return np.setdiff1d(idx, picked), picked
    return train_test_split(idx, test_size=n, random_state=seed, stratify=labels)


def load_folder_data(train_dir, test_dir=None, size=224, batch_size=32, val_split=0.2, test_split=0.2,
                     augment=False, imagenet=True, train_transform=None, eval_transform=None, seed=42):
    """train_dir/<class>/*.jpg (and the same layout for test_dir).
    val_split: 0.2 = 20% of train for validation, or an int = that many images PER CLASS (HW06: 20).
    No test_dir? test_split of the images become the test set (also stratified = same class balance).
    Returns train_loader, val_loader, test_loader, class_names."""
    default_train, default_eval = get_transforms(size, imagenet, augment)
    train_tf, eval_tf = train_transform or default_train, eval_transform or default_eval
    full_train = datasets.ImageFolder(train_dir, transform=train_tf)
    full_eval = datasets.ImageFolder(train_dir, transform=eval_tf)   # same images, no augmentation

    idx = np.arange(len(full_train))
    if test_dir:
        test_ds = datasets.ImageFolder(test_dir, transform=eval_tf)
        assert test_ds.class_to_idx == full_train.class_to_idx, "train/test class folders differ"
    else:
        idx, test_idx = _split(full_train.targets, idx, test_split, seed)
        test_ds = Subset(full_eval, test_idx)
    train_idx, val_idx = _split(full_train.targets, idx, val_split, seed)

    g = torch.Generator().manual_seed(seed)
    train_loader = DataLoader(Subset(full_train, train_idx), batch_size=batch_size, shuffle=True, generator=g)
    val_loader = DataLoader(Subset(full_eval, val_idx), batch_size=batch_size)
    test_loader = DataLoader(test_ds, batch_size=batch_size)

    counts = lambda ids: np.bincount(np.array(full_train.targets)[ids], minlength=len(full_train.classes))
    test_counts = np.bincount(test_ds.targets if test_dir else np.array(full_train.targets)[test_idx],
                              minlength=len(full_train.classes))
    print("Classes:", full_train.class_to_idx)
    for name, c in [("train", counts(train_idx)), ("val", counts(val_idx)), ("test", test_counts)]:
        print(f"  {name:5}: {int(c.sum()):5} images  per class {c.tolist()}")
    return train_loader, val_loader, test_loader, full_train.classes


def to_display(img_tensor, imagenet=True):
    """Tensor [C,H,W] -> picture for plt.imshow (undoes the ImageNet color scaling)."""
    img = img_tensor.detach().cpu()
    if imagenet and img.shape[0] == 3:
        img = img * torch.tensor(IMAGENET_STD)[:, None, None] + torch.tensor(IMAGENET_MEAN)[:, None, None]
    img = img.clamp(0, 1).permute(1, 2, 0).numpy()
    return img.squeeze(-1) if img.shape[-1] == 1 else img


def show_batch(loader, class_names, n=8, imagenet=True):
    """Show n images from a loader with their labels."""
    images, labels = next(iter(loader))
    print("Batch shape [batch, channels, height, width]:", tuple(images.shape))
    n = min(n, len(images))
    cols = min(n, 4)
    rows = (n + cols - 1) // cols
    plt.figure(figsize=(3 * cols, 3 * rows))
    for i in range(n):
        plt.subplot(rows, cols, i + 1)
        img = to_display(images[i], imagenet)
        plt.imshow(img, cmap="gray" if img.ndim == 2 else None)
        plt.title(class_names[labels[i].item()])
        plt.axis("off")
    plt.tight_layout()
    plt.show()
`,rn=`# Image basics with OpenCV + Matplotlib (HW01). Every function works on RGB or gray images.
import cv2
import numpy as np
import matplotlib.pyplot as plt


def load_image(path):
    """Read an image file as RGB. (OpenCV reads BGR = blue first, so we flip it.)"""
    img = cv2.imread(str(path))
    if img is None:
        raise FileNotFoundError(f"Could not read {path} - check the file name and folder")
    return cv2.cvtColor(img, cv2.COLOR_BGR2RGB)


def show(img, title=""):
    """Display one image. 2-D (gray) images are shown in gray automatically."""
    plt.figure()
    plt.imshow(img, cmap="gray" if img.ndim == 2 else None)
    plt.title(title)
    plt.axis("off")
    plt.show()


def show_grid(images, titles=None, cols=4):
    """Display several images side by side."""
    rows = (len(images) + cols - 1) // cols
    plt.figure(figsize=(3.5 * cols, 3.5 * rows))
    for i, img in enumerate(images):
        plt.subplot(rows, cols, i + 1)
        plt.imshow(img, cmap="gray" if img.ndim == 2 else None)
        plt.title(titles[i] if titles else "")
        plt.axis("off")
    plt.tight_layout()
    plt.show()


def image_info(img):
    """Height, width, channels and number of pixels."""
    height, width = img.shape[:2]
    channels = 1 if img.ndim == 2 else img.shape[2]
    info = {"height": height, "width": width, "channels": channels, "pixels": height * width}
    print(info)
    return info


def split_channels(img_rgb):
    """Returns the R, G, B channels as three gray (2-D) images."""
    return cv2.split(img_rgb)


def to_gray(img_rgb):
    """RGB -> grayscale. A weighted mix: 0.299 R + 0.587 G + 0.114 B (not one channel)."""
    return cv2.cvtColor(img_rgb, cv2.COLOR_RGB2GRAY)


def histogram(channel):
    """Unnormalized histogram: how many pixels have each value 0..255 (256 numbers)."""
    return cv2.calcHist([channel], [0], None, [256], [0, 256]).flatten()


def plot_histogram(img, title="Histogram"):
    """Plot pixel counts for each value 0-255. RGB images get one line per channel."""
    plt.figure()
    if img.ndim == 2:
        plt.plot(histogram(img), color="black")
    else:
        for i, color in enumerate(["red", "green", "blue"]):
            plt.plot(histogram(img[:, :, i]), color=color, label=color)
        plt.legend()
    plt.title(title)
    plt.xlabel("Pixel value (bins)")
    plt.ylabel("# of pixels")
    plt.xlim([0, 256])
    plt.show()


def threshold(gray, T=127, mode="binary"):
    """Black/white image. mode: "binary" (above T -> 255), "inverse", "otsu" (picks T itself),
    "adaptive" (a different T for each small area - good for uneven lighting)."""
    if mode == "adaptive":
        return cv2.adaptiveThreshold(gray, 255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C, cv2.THRESH_BINARY, 11, 2)
    flag = {"binary": cv2.THRESH_BINARY, "inverse": cv2.THRESH_BINARY_INV,
            "otsu": cv2.THRESH_BINARY + cv2.THRESH_OTSU}[mode]
    used_T, binary = cv2.threshold(gray, T, 255, flag)
    print("Threshold used:", used_T, "| values left:", np.unique(binary))
    return binary


def resize(img, width, height):
    return cv2.resize(img, (width, height))


def blur(img, k=5):
    """Gaussian blur with a k x k window (k must be odd). Removes noise, softens edges."""
    return cv2.GaussianBlur(img, (k, k), 0)


def equalize(gray):
    """Histogram equalization: spreads pixel values over 0-255 -> more contrast."""
    return cv2.equalizeHist(gray)


def canny_edges(gray, low=100, high=200):
    """Edge map (white = edge). Lower thresholds -> more edges."""
    return cv2.Canny(gray, low, high)
`,on=`# HW01 Part A + B in one go. Needs the "Image functions" block above.
IMAGE_PATH = "cat.png"   # your image file (same folder as the notebook)
T = 127                  # threshold value: pixels above T become white (255), the rest black (0)

# a) load (BGR -> RGB) and show
img = load_image(IMAGE_PATH)
show(img, "Task a: Original image")

# b) pixels, height, width, channels
image_info(img)

# c) the three color channels
R, G, B = split_channels(img)
show_grid([R, G, B], ["Channel R", "Channel G", "Channel B"], cols=3)

# d) unnormalized histograms of R, G, B
for channel, name in [(R, "R"), (G, "G"), (B, "B")]:
    plot_histogram(channel, f"Task d: Channel {name} histogram")

# e) grayscale
gray = to_gray(img)
show(gray, "Task e: Grayscale")

# f) gray image info (2-D, so 1 channel; same number of pixels)
image_info(gray)

# g) grayscale histogram
plot_histogram(gray, "Task g: Grayscale histogram")

# Part B a) binary threshold
binary = threshold(gray, T)
show(binary, f"Binary threshold (T={T})")

# Part B b) histogram of the thresholded image: only two spikes, 0 and 255
h = histogram(binary)
print("Black pixels (0):", int(h[0]), "| White pixels (255):", int(h[255]), "| Total:", int(h.sum()))
plot_histogram(binary, "Thresholded image histogram")

# Numbers to back up your written answers
for name, ch in [("R", R), ("G", G), ("B", B), ("Gray", gray)]:
    print(f"{name:5} mean={ch.mean():6.2f}  median={np.median(ch):5.1f}  peak at {int(np.argmax(histogram(ch)))}")
`,ln=`# Same jobs with scikit-image (skimage). Use if the task says "scikit-image".
# skimage reads RGB directly and often works with values 0..1 instead of 0..255.
import numpy as np
import matplotlib.pyplot as plt
from skimage import io, color, filters, feature, exposure, transform, util

img = io.imread("cat.png")                 # RGB (some PNGs have a 4th alpha channel)
if img.ndim == 3 and img.shape[2] == 4:
    img = color.rgba2rgb(img)              # drop transparency -> 3 channels
gray = color.rgb2gray(img)                 # 2-D, values 0.0 .. 1.0

T = filters.threshold_otsu(gray)           # best threshold, picked automatically
binary = gray > T                          # True/False image

edges = feature.canny(gray, sigma=2)       # bigger sigma -> fewer, smoother edges
sobel = filters.sobel(gray)                # edge strength
equalized = exposure.equalize_hist(gray)   # more contrast
small = transform.resize(img, (128, 128))  # (height, width)
gray_255 = util.img_as_ubyte(gray)         # back to 0..255 integers

hist, bins = exposure.histogram(gray_255)  # pixel counts per value
plt.plot(bins, hist)
plt.title(f"Gray histogram (Otsu T = {T:.2f} on a 0-1 scale)")
plt.show()

fig, ax = plt.subplots(1, 4, figsize=(16, 4))
for a, im, title in zip(ax, [gray, binary, edges, equalized], ["gray", "Otsu binary", "Canny edges", "equalized"]):
    a.imshow(im, cmap="gray")
    a.set_title(title)
    a.axis("off")
plt.show()
`,cn=`# Download a Kaggle dataset. Public datasets need NO login with options 1 and 2.
# The "slug" is the part of the Kaggle URL after /datasets/  ->  owner/dataset-name
SLUG = "akrsnv/horses-and-camels"
OUT_DIR = "dataset"

# Option 1: kagglehub (pip install kagglehub)  - what the homeworks used
import kagglehub

path = kagglehub.dataset_download(SLUG, output_dir=OUT_DIR)
print("Downloaded to:", path)

# Option 2: kaggle command line (the "kaggle" package is in the exam install list).
# In Jupyter, put ! in front:
#   !kaggle datasets download akrsnv/horses-and-camels -p dataset --unzip
#
# Option 3: browser -> dataset page -> Download -> unzip into a folder named "dataset".

# See what is inside (you need to know where "train" and "test" are)
from pathlib import Path

for p in sorted(Path(OUT_DIR).rglob("*")):
    if p.is_dir():
        print(p, "->", len(list(p.glob("*"))), "items")
`,dn=`# HW04 in Keras: CNN from scratch on MNIST / Fashion-MNIST / CIFAR-10. Needs the Metrics block.
import numpy as np
import keras
import matplotlib.pyplot as plt

# ---------------- SETTINGS: change these ----------------
DATASET = "mnist"          # "mnist", "fashion_mnist", "cifar10"
EPOCHS = 10
BATCH_SIZE = 32
FILTERS = [16, 32]         # one conv layer per number
ACTIVATION = "relu"
DROPOUT = 0.5
# --------------------------------------------------------

(x_train, y_train), (x_test, y_test) = getattr(keras.datasets, DATASET).load_data()
if x_train.ndim == 3:                       # gray images: add the channel axis -> (N, 28, 28, 1)
    x_train, x_test = x_train[..., None], x_test[..., None]
x_train, x_test = x_train / 255.0, x_test / 255.0          # pixel values 0..1
y_train, y_test = y_train.ravel(), y_test.ravel()
num_classes = int(y_train.max()) + 1

model = keras.Sequential([keras.Input(x_train.shape[1:])])
for f in FILTERS:
    model.add(keras.layers.Conv2D(f, 3, padding="same", activation=ACTIVATION))
    model.add(keras.layers.MaxPooling2D(2))
model.add(keras.layers.Flatten())
model.add(keras.layers.Dropout(DROPOUT))
model.add(keras.layers.Dense(num_classes, activation="softmax"))
model.compile(optimizer="adam", loss="sparse_categorical_crossentropy", metrics=["accuracy"])
model.summary()

history = model.fit(x_train, y_train, validation_split=0.1, epochs=EPOCHS, batch_size=BATCH_SIZE)
loss, acc = model.evaluate(x_test, y_test, verbose=0)
print(f"Test accuracy: {acc:.2%}")

y_pred = model.predict(x_test, verbose=0).argmax(1)
plot_confusion(y_test, y_pred, [str(i) for i in range(num_classes)])
`,hn=`# What a layer outputs for a REAL photo (feature maps / activations). Needs \`model\` from above.
import numpy as np
import keras
import matplotlib.pyplot as plt

IMAGE_PATH = "cat.png"
LAYER = "block1_conv1"
N_MAPS = 8

img = keras.utils.load_img(IMAGE_PATH, target_size=(224, 224))
x = keras.applications.vgg16.preprocess_input(   # VGG16 color scaling; other models: their own preprocess_input
    np.expand_dims(keras.utils.img_to_array(img), 0))
extractor = keras.Model(inputs=model.inputs, outputs=model.get_layer(LAYER).output)
maps = extractor(x)[0].numpy()                     # shape (height, width, filters)
print("Feature map shape:", maps.shape)

plt.figure(figsize=(12, 6))
for i in range(N_MAPS):
    plt.subplot(2, 4, i + 1)
    plt.imshow(maps[:, :, i], cmap="viridis")      # bright = this filter found its pattern here
    plt.title(f"Map {i + 1}")
    plt.axis("off")
plt.suptitle(f"{LAYER} feature maps")
plt.tight_layout()
plt.show()
`,mn=`# HW05: what does each filter look for? Start from a gray noise image and change the PIXELS
# (gradient ascent) so one filter fires as strongly as possible. Model weights never change.
import numpy as np
import tensorflow as tf
import keras
import matplotlib.pyplot as plt

# ---------------- SETTINGS: change these ----------------
MODEL_NAME = "VGG16"      # "VGG16", "VGG19", "ResNet50V2", "ResNet50", "MobileNetV2"...
LAYERS = ["block1_conv1", "block2_conv1", "block3_conv1", "block4_conv1", "block5_conv1"]
N_FILTERS = 8             # first 8 filters of every layer
IMG_SIZE = 128            # size of the generated image
STEPS = 30                # gradient ascent steps (more = clearer pattern, slower)
STEP_SIZE = 10.0          # how much the pixels change per step (the "learning rate")
# --------------------------------------------------------

model = getattr(keras.applications, MODEL_NAME)(weights="imagenet", include_top=False)
conv_names = [l.name for l in model.layers if isinstance(l, keras.layers.Conv2D)]
print("Conv layers you can pick:", conv_names)
# VGG16 names: conv1_1 = block1_conv1, conv2_1 = block2_conv1, ..., conv5_1 = block5_conv1


def filter_pattern(layer_name, filter_index, size=IMG_SIZE, steps=STEPS, step_size=STEP_SIZE):
    """Image that maximizes the mean activation of one filter. Returns RGB in [0, 1]."""
    extractor = keras.Model(inputs=model.inputs, outputs=model.get_layer(layer_name).output)
    img = tf.random.uniform((1, size, size, 3), minval=0.4, maxval=0.6)    # gray-ish noise
    for _ in range(steps):
        with tf.GradientTape() as tape:
            tape.watch(img)
            activation = extractor(img)
            loss = tf.reduce_mean(activation[:, 2:-2, 2:-2, filter_index])  # ignore border pixels
        grads = tf.math.l2_normalize(tape.gradient(loss, img))              # same-size steps
        img = img + step_size * grads                                        # ASCENT: go uphill
    x = img[0].numpy()
    x = (x - x.mean()) / (x.std() + 1e-5) * 0.15 + 0.5                       # spread values for display
    return np.clip(x, 0, 1)


def show_filters(layer_name, n=N_FILTERS):
    cols = 4
    plt.figure(figsize=(3 * cols, 3 * ((n + cols - 1) // cols)))
    for i in range(n):
        plt.subplot((n + cols - 1) // cols, cols, i + 1)
        plt.imshow(filter_pattern(layer_name, i))
        plt.title(f"Filter {i + 1}")
        plt.axis("off")
    plt.suptitle(layer_name)
    plt.tight_layout()
    plt.show()


for layer_name in LAYERS:
    show_filters(layer_name)
`,pn=`# Keras transfer learning on a folder dataset (HW06 Part A / HW03 in Keras), with HW06 metrics.
# Needs the Metrics block for get_metrics / plot_confusion / plot_roc.
import numpy as np
import tensorflow as tf
import keras
import matplotlib.pyplot as plt

# ---------------- SETTINGS: change these ----------------
TRAIN_DIR = "dataset/train"
TEST_DIR = "dataset/test"
BASE = "ResNet50"         # "ResNet50", "VGG16", "MobileNetV2", "EfficientNetB0"
IMG_SIZE = 224
BATCH_SIZE = 32
EPOCHS = 10
LR = 1e-3
HEAD = "sigmoid"          # "sigmoid" = 1 output + BCE,  "softmax" = N outputs + CCE (one-hot labels)
FINE_TUNE = False         # False = base frozen (only the new head learns), True = everything learns
AUGMENT = True
# --------------------------------------------------------

PREPROCESS = {"ResNet50": keras.applications.resnet50.preprocess_input,
              "VGG16": keras.applications.vgg16.preprocess_input,
              "MobileNetV2": keras.applications.mobilenet_v2.preprocess_input,
              "EfficientNetB0": keras.applications.efficientnet.preprocess_input}[BASE]
label_mode = "binary" if HEAD == "sigmoid" else "categorical"   # categorical = one-hot labels

train_ds, val_ds = keras.utils.image_dataset_from_directory(
    TRAIN_DIR, validation_split=0.2, subset="both", seed=42,
    image_size=(IMG_SIZE, IMG_SIZE), batch_size=BATCH_SIZE, label_mode=label_mode)
test_ds = keras.utils.image_dataset_from_directory(
    TEST_DIR, image_size=(IMG_SIZE, IMG_SIZE), batch_size=BATCH_SIZE, label_mode=label_mode, shuffle=False)
class_names = train_ds.class_names
print("Classes:", class_names)

base = getattr(keras.applications, BASE)(weights="imagenet", include_top=False,
                                         input_shape=(IMG_SIZE, IMG_SIZE, 3), pooling="avg")
base.trainable = FINE_TUNE

inputs = keras.Input((IMG_SIZE, IMG_SIZE, 3))
x = inputs
if AUGMENT:                                       # these layers only act during training
    x = keras.layers.RandomFlip("horizontal")(x)
    x = keras.layers.RandomRotation(0.1)(x)
x = PREPROCESS(x)
x = base(x, training=False)                       # keeps BatchNorm statistics fixed
x = keras.layers.Dropout(0.25)(x)
if HEAD == "sigmoid":
    outputs = keras.layers.Dense(1, activation="sigmoid")(x)
    loss = "binary_crossentropy"
else:
    outputs = keras.layers.Dense(len(class_names), activation="softmax")(x)
    loss = "categorical_crossentropy"
model = keras.Model(inputs, outputs)
model.compile(optimizer=keras.optimizers.Adam(LR if not FINE_TUNE else LR / 10), loss=loss, metrics=["accuracy"])
model.summary(show_trainable=True)

history = model.fit(train_ds, validation_data=val_ds, epochs=EPOCHS,
                    callbacks=[keras.callbacks.EarlyStopping(patience=3, restore_best_weights=True)])

h = history.history
fig, ax = plt.subplots(1, 2, figsize=(11, 4))
for i, key in enumerate(["loss", "accuracy"]):
    ax[i].plot(h[key], "o-", label="train")
    ax[i].plot(h["val_" + key], "o--", label="validation")
    ax[i].set_title(key)
    ax[i].set_xlabel("Epoch")
    ax[i].legend()
plt.show()

# Test-set metrics (labels back to 0/1 integers, P(class 1) for ROC)
probs = model.predict(test_ds)
y_true = np.concatenate([y.numpy() for _, y in test_ds])
if HEAD == "sigmoid":
    y_prob, y_true = probs.ravel(), y_true.ravel().astype(int)
    y_pred = (y_prob >= 0.5).astype(int)
else:
    y_true, y_pred = y_true.argmax(1), probs.argmax(1)
    y_prob = probs[:, 1] if len(class_names) == 2 else None
get_metrics(list(y_true), list(y_pred), y_prob, class_names)
plot_confusion(y_true, y_pred, class_names)
if y_prob is not None:
    plot_roc(y_true, y_prob)
`,un=`# HW07: chatbot with vision (LLaVA), camera, web search, short + long memory.
# pip install langchain-core langchain-ollama langchain-community langchain-huggingface sentence-transformers faiss-cpu ddgs
# Needs blocks: LangChain basics, Intent router.   ollama pull mistral  +  ollama pull llava
import base64
import mimetypes
import shutil
from collections import deque
from datetime import datetime
from pathlib import Path

import cv2
from langchain_core.messages import HumanMessage, AIMessage


# ---------- vision ----------
def ask_about_image(vlm, image_path, question="Describe this image."):
    path = Path(image_path).expanduser()
    if not path.is_file():
        return f"Image not found: {image_path}"
    mime = mimetypes.guess_type(str(path))[0] or "image/jpeg"
    b64 = base64.b64encode(path.read_bytes()).decode()
    msg = HumanMessage(content=[{"type": "text", "text": question},
                                {"type": "image_url", "image_url": {"url": f"data:{mime};base64,{b64}"}}])
    return str(vlm.invoke([msg]).content).strip()


def capture_camera(path="camera_capture.jpg", camera_index=0):
    """One webcam photo -> saved file path (None if there is no camera / no permission)."""
    cam = cv2.VideoCapture(camera_index)
    ok, frame = cam.read() if cam.isOpened() else (False, None)
    cam.release()
    if not ok:
        return None
    cv2.imwrite(path, frame)
    return path


# ---------- web search (DuckDuckGo, no API key) ----------
def web_search(query, max_results=5):
    try:
        from ddgs import DDGS
        return [{"title": r.get("title", ""), "url": r.get("href", ""), "snippet": r.get("body", "")}
                for r in DDGS().text(query, max_results=max_results)]
    except Exception as error:
        print("[web] search failed:", error)
        return []


# ---------- memory ----------
class ShortMemory:
    """Last N question/answer turns of this session (forgotten on restart)."""
    def __init__(self, turns=5):
        self.turns = deque(maxlen=turns)

    def add(self, question, answer):
        self.turns.append((question, answer))

    def messages(self):
        out = []
        for q, a in self.turns:
            out += [HumanMessage(content=q), AIMessage(content=a)]
        return out

    def clear(self):
        self.turns.clear()


class LongMemory:
    """Facts saved in a FAISS vector store on disk (survives restarts). Search by MEANING."""
    def __init__(self, path="faiss_memory", model_name="sentence-transformers/all-MiniLM-L6-v2"):
        from langchain_community.vectorstores import FAISS
        from langchain_huggingface import HuggingFaceEmbeddings
        self.FAISS, self.path = FAISS, path
        self.embeddings = HuggingFaceEmbeddings(model_name=model_name)
        self.db = (FAISS.load_local(path, self.embeddings, allow_dangerous_deserialization=True)
                   if Path(path).exists() else None)   # only load an index you created yourself

    def add(self, text):
        meta = {"time": datetime.now().isoformat()}
        if self.db is None:
            self.db = self.FAISS.from_texts([text], self.embeddings, metadatas=[meta])
        else:
            self.db.add_texts([text], metadatas=[meta])
        self.db.save_local(self.path)

    def search(self, query, k=3):
        return [] if self.db is None else [d.page_content for d in self.db.similarity_search(query, k=k)]

    def clear(self):
        self.db = None
        shutil.rmtree(self.path, ignore_errors=True)


# ---------- the chatbot ----------
llm = get_llm("mistral")
vlm = get_llm("llava")
short_memory = ShortMemory(turns=5)
long_memory = LongMemory("faiss_memory")


def chatbot(question, image_path=None):
    """Route by intent, use tools/memory, answer, remember the turn."""
    intent = classify_intent(llm, question, has_image=image_path is not None)
    print("[intent]", intent)

    if intent == "image_analysis":
        answer = ask_about_image(vlm, image_path, question) if image_path else "Please attach an image."
    elif intent == "camera_request":
        path = capture_camera()
        answer = ask_about_image(vlm, path, question) if path else "Camera not available."
    elif intent == "ask_time":
        answer = datetime.now().astimezone().strftime("It is %I:%M %p on %A, %B %d, %Y.")
    elif intent == "memory_write":
        long_memory.add(question)
        answer = "Got it, I'll remember that."
    else:                                   # chat, memory_read, web_search
        context = ""
        memories = long_memory.search(question)
        if memories:
            context += "Saved memories:\\n" + "\\n".join(memories) + "\\n\\n"
        if intent == "web_search":
            results = web_search(question)
            context += "Web results:\\n" + "\\n".join(f"- {r['title']} ({r['url']}): {r['snippet']}" for r in results)
        answer = ask(llm, f"{context}\\nQuestion: {question}",
                     system=system_prompt("Use the context if relevant. Cite URLs when using web results."),
                     history=short_memory.messages())

    short_memory.add(question, answer)
    print("Assistant:", answer)
    return answer


chatbot("Remember that my favorite movie is Avengers: Endgame.")
chatbot("What is my favorite movie?")
chatbot("What is the current date and time?")
`,gn=`# HW-Harness: the LLM sorts each message into an intent, then a router calls the right tool.
# Needs the LangChain basics block (get_llm). Includes accuracy + confusion matrix of the classifier.
import re
import matplotlib.pyplot as plt
from sklearn.metrics import accuracy_score, ConfusionMatrixDisplay

INTENTS = {                                   # name -> description the LLM reads (edit freely)
    "chat": "General conversation or knowledge questions.",
    "ask_time": "Asking for the current date or time.",
    "memory_write": "Asking to remember or save information.",
    "memory_read": "Asking to recall information saved earlier.",
    "web_search": "Needs recent, live or online information (news, weather, prices).",
    "camera_request": "Asking to use the webcam or take a picture.",
    "image_analysis": "Asking about an attached image.",
}


def classify_intent(llm, message, intents=INTENTS, default="chat", has_image=False):
    """LLM picks exactly one intent name. Rule shortcuts first (fast and reliable)."""
    if has_image:
        return "image_analysis"
    if re.match(r"\\s*(remember|save|note)\\b", message, re.I):
        return "memory_write"
    rules = "\\n".join(f"- {name}: {desc}" for name, desc in intents.items())
    prompt = (f"Classify the user message into exactly one intent.\\n\\nIntents:\\n{rules}\\n\\n"
              f"User message: {message}\\n\\nReturn ONLY the intent name.")
    reply = str(llm.invoke(prompt).content).strip().lower()
    for name in sorted(intents, key=len, reverse=True):      # accept "Intent: ask_time." etc.
        if re.search(rf"\\b{re.escape(name)}\\b", reply):
            return name
    return default


def evaluate_intents(classify, test_data, labels=None):
    """classify: message -> intent.  test_data: [(message, expected_intent), ...]."""
    y_true = [label for _, label in test_data]
    y_pred = [classify(message) for message, _ in test_data]
    acc = accuracy_score(y_true, y_pred)
    print(f"Accuracy: {acc:.2%}")
    for (message, expected), got in zip(test_data, y_pred):
        if expected != got:
            print(f"  '{message}' -> expected {expected}, got {got}")
    labels = labels or sorted(set(y_true) | set(y_pred))
    ConfusionMatrixDisplay.from_predictions(y_true, y_pred, labels=labels, xticks_rotation=45,
                                            cmap="Blues", colorbar=False)
    plt.title("Intent confusion matrix")
    plt.tight_layout()
    plt.show()
    return acc


llm = get_llm("mistral")
test_data = [
    ("Hello!", "chat"), ("Explain neural networks", "chat"),
    ("What time is it?", "ask_time"), ("What's today's date?", "ask_time"),
    ("Remember my name is John", "memory_write"), ("Save my favorite food as pizza", "memory_write"),
    ("What is my name?", "memory_read"), ("Recall my favorite food", "memory_read"),
    ("Search the internet for AI news", "web_search"), ("Google the weather forecast", "web_search"),
    ("Turn on my webcam", "camera_request"), ("Take a picture with my camera", "camera_request"),
]
evaluate_intents(lambda m: classify_intent(llm, m), test_data, labels=list(INTENTS))
`,fn=`# LangChain + Ollama basics (HW02 Part B, HW-Harness).
# pip install langchain-core langchain-ollama      then: ollama pull mistral
import json
import re
from datetime import datetime

from langchain_ollama import ChatOllama
from langchain_core.messages import SystemMessage, HumanMessage


def get_llm(model="mistral", temperature=0, base_url="http://localhost:11434"):
    """temperature 0 = same answer every time (best for classifying); higher = more creative."""
    return ChatOllama(model=model, temperature=temperature, base_url=base_url)


def system_prompt(extra=""):
    """Hidden instructions + today's date/time (the model can't know it otherwise)."""
    now = datetime.now().astimezone()
    return (f"You are a helpful AI assistant.\\nCurrent date and time: {now:%A, %Y-%m-%d %H:%M %Z}\\n"
            f"Answer clearly and concisely. Never invent facts or sources.\\n{extra}")


def ask(llm, question, system=None, history=None):
    """One question -> answer text. history = earlier messages (e.g. ShortMemory().messages())."""
    messages = [SystemMessage(content=system or system_prompt())]
    messages += list(history or [])
    messages.append(HumanMessage(content=question))
    return str(llm.invoke(messages).content).strip()


def parse_json(text, default=None):
    """Pull the first {...} or [...] out of model text. Returns default if none parses."""
    match = re.search(r"\\{[\\s\\S]*\\}|\\[[\\s\\S]*\\]", str(text))
    if not match:
        return default
    try:
        return json.loads(match.group())
    except json.JSONDecodeError:
        return default


def ask_json(llm, prompt, default=None):
    """Ask for JSON and get a Python dict/list back."""
    return parse_json(ask(llm, prompt + "\\n\\nReturn ONLY valid JSON, no other text."), default)


llm = get_llm("mistral")
print(ask(llm, "What is the current time?"))     # correct now: the time is in the system prompt
`,_n=`# Talk to a local Ollama model with ONLY \`requests\` (no LangChain needed - requests is in the exam list).
# Ollama must be running (open the Ollama app, or \`ollama serve\`) and the model pulled (\`ollama pull mistral\`).
import base64
import json
import re
from datetime import datetime

import requests

OLLAMA = "http://localhost:11434"
MODEL = "mistral"          # any model from \`ollama list\`; vision needs "llava"


def ask(prompt, system=None, model=MODEL, history=None, temperature=0):
    """One question -> answer text. history = earlier [{"role": ..., "content": ...}] messages."""
    messages = ([{"role": "system", "content": system}] if system else []) + list(history or [])
    messages.append({"role": "user", "content": prompt})
    r = requests.post(f"{OLLAMA}/api/chat", json={"model": model, "messages": messages, "stream": False,
                                                 "options": {"temperature": temperature}}, timeout=300)
    r.raise_for_status()
    return r.json()["message"]["content"].strip()


def ask_json(prompt, model=MODEL, default=None):
    """Ask for JSON and get a Python dict/list back (format="json" forces valid JSON)."""
    r = requests.post(f"{OLLAMA}/api/chat", json={"model": model, "format": "json", "stream": False,
                                                 "messages": [{"role": "user", "content": prompt}]}, timeout=300)
    text = r.json()["message"]["content"]
    match = re.search(r"\\{[\\s\\S]*\\}|\\[[\\s\\S]*\\]", text)
    try:
        return json.loads(match.group()) if match else default
    except json.JSONDecodeError:
        return default


def ask_image(image_path, question="Describe this image.", model="llava"):
    """Send a picture to a vision model (llava)."""
    b64 = base64.b64encode(open(image_path, "rb").read()).decode()
    r = requests.post(f"{OLLAMA}/api/chat", json={"model": model, "stream": False, "messages": [
        {"role": "user", "content": question, "images": [b64]}]}, timeout=300)
    return r.json()["message"]["content"].strip()


def system_prompt():
    """The model can't know today's date: put it in the (hidden) system prompt."""
    return f"You are a helpful assistant. Current date and time: {datetime.now().astimezone():%A %Y-%m-%d %H:%M %Z}."


print(ask("What time is it?", system=system_prompt()))
print(ask_json('What should I remember from: "Remember my favorite color is blue"? '
               'Answer as JSON like {"key": "favorite food", "value": "pizza"}'))
`,bn=`# Tools = Python functions the LLM may call (HW02 Part B fix: the model can't read a clock).
from datetime import datetime

from langchain_ollama import ChatOllama
from langchain_core.tools import tool
from langchain_core.messages import HumanMessage, ToolMessage


@tool
def get_current_time() -> str:
    """Returns the current local date and time."""     # the LLM reads this docstring to decide
    return datetime.now().astimezone().strftime("%Y-%m-%d %I:%M:%S %p %Z")


@tool
def add_numbers(a: float, b: float) -> float:
    """Adds two numbers and returns the sum."""
    return a + b


def run_with_tools(llm, question, tools, max_rounds=3):
    """Let the LLM call tools until it can answer. Returns the final answer text.
    Needs a tool-capable model in Ollama: mistral, llama3.1, qwen2.5."""
    llm_tools = llm.bind_tools(tools)
    by_name = {t.name: t for t in tools}
    messages = [HumanMessage(content=question)]
    for _ in range(max_rounds):
        reply = llm_tools.invoke(messages)
        messages.append(reply)
        if not reply.tool_calls:                         # no tool needed -> final answer
            return str(reply.content)
        for call in reply.tool_calls:                    # run each tool the model asked for
            result = by_name[call["name"]].invoke(call["args"])
            print(f"[tool] {call['name']}({call['args']}) -> {result}")
            messages.append(ToolMessage(content=str(result), tool_call_id=call["id"]))
    return str(llm.invoke(messages).content)


llm = ChatOllama(model="mistral", temperature=0)
print(run_with_tools(llm, "What time is it right now?", [get_current_time, add_numbers]))
`,xn=`# Metrics and plots: confusion matrix, accuracy, precision, recall, specificity, F1, ROC/AUC.
# Works with the output of evaluate() (PyTorch) or with any y_true / y_pred lists (Keras too).
import numpy as np
import pandas as pd
pd.set_option("display.max_columns", 30)
pd.set_option("display.width", 220)
import seaborn as sns
import matplotlib.pyplot as plt
from sklearn.metrics import (accuracy_score, precision_score, recall_score, f1_score,
                             confusion_matrix, roc_curve, roc_auc_score, classification_report)


def get_metrics(y_true, y_pred, y_prob=None, class_names=None):
    """2 classes (0 = negative, 1 = positive): accuracy, precision, sensitivity (recall),
    specificity, F1, AUC (AUC needs y_prob = probability of class 1).
    More classes: accuracy + macro averages (the average over classes)."""
    if len(set(y_true) | set(y_pred)) <= 2 and (class_names is None or len(class_names) == 2):
        tn, fp, fn, tp = confusion_matrix(y_true, y_pred, labels=[0, 1]).ravel()
        m = {
            "Accuracy": (tp + tn) / (tp + tn + fp + fn),
            "Precision": tp / (tp + fp) if tp + fp else 0.0,
            "Sensitivity (Recall)": tp / (tp + fn) if tp + fn else 0.0,
            "Specificity": tn / (tn + fp) if tn + fp else 0.0,
            "F1": 2 * tp / (2 * tp + fp + fn) if tp else 0.0,
        }
        if y_prob is not None:
            m["AUC"] = roc_auc_score(y_true, y_prob)
        print(f"TP={tp} TN={tn} FP={fp} FN={fn}")
    else:
        m = {
            "Accuracy": accuracy_score(y_true, y_pred),
            "Precision (macro)": precision_score(y_true, y_pred, average="macro", zero_division=0),
            "Recall (macro)": recall_score(y_true, y_pred, average="macro", zero_division=0),
            "F1 (macro)": f1_score(y_true, y_pred, average="macro", zero_division=0),
        }
        print(classification_report(y_true, y_pred, target_names=class_names, zero_division=0))
    for k, v in m.items():
        print(f"{k:22} {v:.4f}")
    return {k: float(v) for k, v in m.items()}


def plot_confusion(y_true, y_pred, class_names, title="Confusion matrix"):
    """Rows = actual class, columns = predicted class. The diagonal = correct answers."""
    cm = confusion_matrix(y_true, y_pred, labels=range(len(class_names)))
    size = max(4, 0.6 * len(class_names) + 2)
    plt.figure(figsize=(size + 1, size))
    sns.heatmap(cm, annot=True, fmt="d", cmap="Blues", cbar=False,
                xticklabels=class_names, yticklabels=class_names)
    plt.xlabel("Predicted")
    plt.ylabel("Actual")
    plt.title(title)
    plt.tight_layout()
    plt.show()
    return cm


def plot_roc(y_true, y_prob, title="ROC curve"):
    """True positive rate vs false positive rate at every threshold. AUC: 1 = perfect, 0.5 = guessing."""
    fpr, tpr, _ = roc_curve(y_true, y_prob)
    auc = roc_auc_score(y_true, y_prob)
    plt.figure(figsize=(5, 5))
    plt.plot(fpr, tpr, label=f"AUC = {auc:.3f}")
    plt.plot([0, 1], [0, 1], "--", color="gray", label="random guess")
    plt.xlabel("False positive rate (1 - specificity)")
    plt.ylabel("True positive rate (sensitivity)")
    plt.title(title)
    plt.legend()
    plt.show()
    return auc


def show_mistakes(y_true, y_pred, class_names):
    """Count each kind of mistake, e.g. 'camel predicted as horse: 2'."""
    cm = confusion_matrix(y_true, y_pred, labels=range(len(class_names)))
    print(f"Correct: {np.trace(cm)}/{cm.sum()}")
    for i, actual in enumerate(class_names):
        for j, pred in enumerate(class_names):
            if i != j and cm[i, j]:
                print(f"  {actual} predicted as {pred}: {cm[i, j]}")


def show_predictions(model, loader, class_names, n=8, imagenet=True, device="cpu"):
    """Grid of test images with predicted (P) vs actual (A) label. Red title = wrong."""
    import torch
    model.to(device).eval()
    images, labels = next(iter(loader))
    with torch.no_grad():
        out = model(images.to(device)).cpu()
    preds = to_probs(model, out).argmax(1)
    n = min(n, len(images))
    cols = min(n, 4)
    rows = (n + cols - 1) // cols
    plt.figure(figsize=(3 * cols, 3.3 * rows))
    for i in range(n):
        img = images[i]
        if imagenet and img.shape[0] == 3:                  # undo ImageNet normalization for display
            img = img * torch.tensor([0.229, 0.224, 0.225])[:, None, None] + torch.tensor([0.485, 0.456, 0.406])[:, None, None]
        img = img.clamp(0, 1).permute(1, 2, 0).numpy().squeeze()
        plt.subplot(rows, cols, i + 1)
        plt.imshow(img, cmap="gray" if img.ndim == 2 else None)
        ok = preds[i] == labels[i]
        plt.title(f"P: {class_names[preds[i]]}\\nA: {class_names[labels[i]]}", color="green" if ok else "red")
        plt.axis("off")
    plt.tight_layout()
    plt.show()


def results_table(results):
    """results = {"Model name": metrics_dict, ...} -> one row per model, sorted best first."""
    table = pd.DataFrame(results).T.round(4)
    return table.sort_values(table.columns[0], ascending=False)
`,yn=`"""Outline tool: trace reference outlines (add + cut) and save mask PNG + points JSON.
Save as outline_tool.py next to the images/ folder, then in Terminal:
    conda activate pc-final && python outline_tool.py images
-> ref_masks/<name>_ref.png and outlines_images.json"""
import json, os, sys
import numpy as np
import matplotlib.pyplot as plt
from PIL import Image, ImageDraw

for k in ("keymap.back", "keymap.quit", "keymap.home", "keymap.copy"):
    if k in plt.rcParams:
        plt.rcParams[k] = []


def outlines_to_mask(outlines, width, height):
    """Rebuild the mask from saved points: 'add' outlines fill in, 'cut' outlines remove, in order."""
    m = Image.new("L", (width, height), 0)
    d = ImageDraw.Draw(m)
    for o in outlines:
        d.polygon([tuple(p) for p in o["points"]], fill=255 if o["mode"] == "add" else 0)
    return np.array(m) > 0


def run(img_dir="images", only=None):
    out_json = f"outlines_{os.path.basename(os.path.normpath(img_dir))}.json"
    mask_dir = "ref_masks"
    os.makedirs(mask_dir, exist_ok=True)
    saved = json.load(open(out_json)) if os.path.exists(out_json) else {}

    files = sorted(f for f in os.listdir(img_dir) if f.lower().endswith((".jpg", ".jpeg", ".png")))
    if only:
        files = [f for f in files if f == only]
    print("Controls: click = add point | click first point or 'c' = close outline | "
          "'x' = cut mode | 'a' = add mode | 'z' = undo | Enter = save & next", flush=True)

    for f in files:
        stem = os.path.splitext(f)[0]
        img = np.array(Image.open(os.path.join(img_dir, f)).convert("RGB"))
        H, W = img.shape[:2]
        st = {"outlines": list(saved.get(f, {}).get("outlines", [])),
              "current": [], "mode": "add", "done": False}

        fig, ax = plt.subplots(figsize=(11, 8))
        ax.imshow(img)
        fill = ax.imshow(np.zeros((H, W, 4), np.uint8), interpolation="nearest")
        line, = ax.plot([], [], "-o", color="cyan", markersize=4, linewidth=1.5)
        drawn = []

        def refresh_title():
            area = outlines_to_mask(st["outlines"], W, H).mean()
            n_add = sum(o["mode"] == "add" for o in st["outlines"])
            n_cut = len(st["outlines"]) - n_add
            nxt = "adds" if st["mode"] == "add" else "CUTS"
            ax.set_title(f"{f} | outlines: {n_add} adding, {n_cut} cutting | area: {100 * area:.1f}% of image | "
                         f"next outline {nxt}\\nclick: add point | click first point or c: close | "
                         "a: add mode | x: cut mode | z: undo | Enter: save & next", fontsize=9)

        def refresh_fill():
            m = outlines_to_mask(st["outlines"], W, H)
            rgba = np.zeros((H, W, 4), np.uint8)
            rgba[m] = [255, 230, 0, 115]
            fill.set_data(rgba)
            for l in drawn:
                l.remove()
            drawn.clear()
            for o in st["outlines"]:
                pts = np.array(o["points"] + [o["points"][0]])
                drawn.append(ax.plot(pts[:, 0], pts[:, 1], linewidth=1.5,
                                     color="cyan" if o["mode"] == "add" else "magenta")[0])

        def refresh_line():
            cur = np.array(st["current"]) if st["current"] else np.empty((0, 2))
            line.set_data(cur[:, 0], cur[:, 1])
            line.set_color("cyan" if st["mode"] == "add" else "magenta")
            refresh_title()
            fig.canvas.draw_idle()

        def close_outline():
            if len(st["current"]) < 3:
                print("An outline needs at least 3 points.", flush=True)
                return
            st["outlines"].append({"mode": st["mode"],
                                   "points": [[round(px, 1), round(py, 1)] for px, py in st["current"]]})
            st["current"] = []
            refresh_fill()
            refresh_line()
            print(f"Outline closed ({st['outlines'][-1]['mode']}). Total outlines: {len(st['outlines'])}", flush=True)

        def on_click(e):
            tb = fig.canvas.toolbar
            if e.inaxes != ax or e.button != 1 or (tb is not None and tb.mode):
                return
            cur = st["current"]
            if len(cur) >= 3:
                fx, fy = ax.transData.transform(cur[0])
                if np.hypot(e.x - fx, e.y - fy) < 15:
                    close_outline()
                    return
            cur.append([float(e.xdata), float(e.ydata)])
            refresh_line()

        def on_key(e):
            if e.key == "a":
                st["mode"] = "add"
            elif e.key == "x":
                st["mode"] = "cut"
            elif e.key == "c":
                close_outline()
                return
            elif e.key == "z":
                if st["current"]:
                    st["current"].pop()
                elif st["outlines"]:
                    st["outlines"].pop()
                    refresh_fill()
            elif e.key in ("enter", "return"):
                if st["current"]:
                    print("Close the current outline first (click its first point or press c).", flush=True)
                    return
                if not any(o["mode"] == "add" for o in st["outlines"]):
                    print("Draw at least one adding outline first.", flush=True)
                    return
                st["done"] = True
                plt.close(fig)
                return
            refresh_line()

        fig.canvas.mpl_connect("button_press_event", on_click)
        fig.canvas.mpl_connect("key_press_event", on_key)
        refresh_fill()
        refresh_line()
        plt.show()

        if not st["done"]:
            print(f, "skipped (window closed without pressing Enter)", flush=True)
            continue
        m = outlines_to_mask(st["outlines"], W, H)
        Image.fromarray((m * 255).astype(np.uint8)).save(os.path.join(mask_dir, f"{stem}_ref.png"))
        saved[f] = {"width": W, "height": H, "outlines": st["outlines"]}
        with open(out_json, "w") as fp:
            json.dump(saved, fp, indent=2)
        print(f"{f}: {len(st['outlines'])} outlines, area {100 * m.mean():.1f}% -> "
              f"{mask_dir}/{stem}_ref.png, points in {out_json}", flush=True)


if __name__ == "__main__":
    run(sys.argv[1] if len(sys.argv) > 1 else "images",
        sys.argv[2] if len(sys.argv) > 2 else None)`,vn=`# HW08 Part B: OWLv2 finds objects from TEXT prompts ("open vocabulary"): no training, any words.
# Needs: %pip install transformers scipy   (first run downloads the model, about 620 MB)
import os
from io import BytesIO

import requests
import torch
import matplotlib.pyplot as plt
from PIL import Image, ImageDraw
from transformers import Owlv2Processor, Owlv2ForObjectDetection

OWL_DEVICE = "mps" if torch.backends.mps.is_available() else "cpu"


def load_owlv2(name="google/owlv2-base-patch16-ensemble"):
    """Returns (processor, model)."""
    processor = Owlv2Processor.from_pretrained(name)
    model = Owlv2ForObjectDetection.from_pretrained(name).to(OWL_DEVICE).eval()
    print("OWLv2 loaded on", OWL_DEVICE)
    return processor, model


def load_pil(source):
    """File path or URL -> RGB PIL image. Many sites block Python unless it sends a browser User-Agent."""
    if str(source).startswith("http"):
        r = requests.get(source, headers={"User-Agent": "Mozilla/5.0"}, timeout=30)
        r.raise_for_status()
        return Image.open(BytesIO(r.content)).convert("RGB")
    return Image.open(source).convert("RGB")


def owl_detect(processor, model, image, prompts, threshold=0.2, max_det=15):
    """Detections, best first: list of (prompt word, score, [x1, y1, x2, y2] in pixels)."""
    inputs = processor(text=[prompts], images=image, return_tensors="pt").to(OWL_DEVICE)
    with torch.no_grad():
        outputs = model(**inputs)
    side = max(image.size)          # OWLv2 pads the photo to a square, so scale boxes to that square
    res = processor.post_process_grounded_object_detection(
        outputs=outputs, target_sizes=torch.tensor([[side, side]], device=OWL_DEVICE),
        threshold=threshold, text_labels=[prompts])[0]
    order = res["scores"].argsort(descending=True)[:max_det]
    return [(prompts[int(res["labels"][i])], float(res["scores"][i]), res["boxes"][i].tolist())
            for i in order.tolist()]


def save_crops(image, dets, pad_ratio=0.1, folder="person_crops"):
    """Grow every box by pad_ratio of its size on each side, crop it and save a PNG.
    Returns (padded detections, saved file paths)."""
    os.makedirs(folder, exist_ok=True)
    W, H = image.size
    padded, paths = [], []
    for rank, (label, score, (x1, y1, x2, y2)) in enumerate(dets, start=1):
        px, py = (x2 - x1) * pad_ratio, (y2 - y1) * pad_ratio
        box = [max(0, int(x1 - px)), max(0, int(y1 - py)), min(W, int(x2 + px)), min(H, int(y2 + py))]
        path = os.path.join(folder, f"person_{rank:02d}_{label}_{score:.2f}.png")
        image.crop(box).save(path)
        padded.append((label, score, box))
        paths.append(path)
    print(f"Saved {len(paths)} crops in {folder}/")
    return padded, paths


def draw_dets(image, dets, color="lime"):
    """Copy of the image with numbered boxes and "label score" tags."""
    out = image.copy()
    d = ImageDraw.Draw(out)
    for rank, (label, score, box) in enumerate(dets, start=1):
        d.rectangle(box, outline=color, width=3)
        xy = (box[0], max(0, box[1] - 14))
        text = f"{rank} {label} {score:.2f}"
        d.rectangle(d.textbbox(xy, text), fill=color)
        d.text(xy, text, fill="black")
    return out


def show_crops(paths, cols=8):
    """Show saved crops in a grid."""
    if not paths:
        print("No crops to show.")
        return
    rows = (len(paths) + cols - 1) // cols
    fig, axes = plt.subplots(rows, cols, figsize=(2 * cols, 3 * rows), squeeze=False)
    for ax in axes.flat:
        ax.axis("off")
    for ax, p in zip(axes.flat, paths):
        ax.imshow(Image.open(p))
        ax.set_title(os.path.basename(p)[:18], fontsize=8)
    plt.tight_layout()
    plt.show()
`,wn=`# HW08 Part B: find people with text prompts, keep the best boxes, save padded crops, draw green boxes.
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
`,kn=`# Pretrained ImageNet model with a new last layer (transfer learning, HW03 / HW06).
from torch import nn
from torchvision import models


def pretrained_model(name="resnet50", num_classes=2, freeze=True, train_layers=(), head="logits"):
    """name: "resnet18", "resnet50", "vgg16", "mobilenet_v2", "efficientnet_b0", "densenet121", "vit_b_16"...
    freeze=True  -> only the new last layer learns, plus any blocks in train_layers, e.g. ("layer4",)
    freeze=False -> every layer learns (full fine-tuning).
    head: "logits"  -> num_classes raw scores (loss does sigmoid/softmax inside, most stable)
          "sigmoid" -> 1 output + Sigmoid  (binary cross-entropy, HW06 Model 1)
          "softmax" -> num_classes outputs + Softmax (categorical cross-entropy, HW06 Model 2)"""
    model = getattr(models, name)(weights="DEFAULT")              # DEFAULT = best ImageNet weights

    if freeze:
        for p in model.parameters():
            p.requires_grad = False
        for layer in train_layers:
            for p in model.get_submodule(layer).parameters():
                p.requires_grad = True

    def new_head(in_features):
        if head == "sigmoid":
            return nn.Sequential(nn.Linear(in_features, 1), nn.Sigmoid())
        if head == "softmax":
            return nn.Sequential(nn.Linear(in_features, num_classes), nn.Softmax(dim=1))
        return nn.Linear(in_features, num_classes)

    if hasattr(model, "fc"):                                      # ResNet family
        model.fc = new_head(model.fc.in_features)
    elif hasattr(model, "heads"):                                 # Vision Transformer
        model.heads.head = new_head(model.heads.head.in_features)
    elif isinstance(model.classifier, nn.Linear):                 # DenseNet
        model.classifier = new_head(model.classifier.in_features)
    else:                                                         # VGG, MobileNet, EfficientNet
        model.classifier[-1] = new_head(model.classifier[-1].in_features)

    model.head_type = head                                        # train_model reads this to pick the loss
    return model


def show_layers(model):
    """Top-level blocks and whether each one learns (Trainable), is locked (Frozen), or both (Partly)."""
    for name, block in model.named_children():
        params = list(block.parameters())
        if params:
            n = sum(p.numel() for p in params)
            t = sum(p.numel() for p in params if p.requires_grad)
            status = "Trainable" if t == n else ("Frozen" if t == 0 else f"Partly ({t:,} learn)")
            print(f"{name:12} {n:>12,} params  {status}")
`,jn=`# HW12 Part A click tool. Save as prompt_tool.py next to the images/ folder, then in Terminal:
#   conda activate pc-final && python prompt_tool.py      -> writes prompts.json
import json, os
import matplotlib.pyplot as plt
from matplotlib.patches import Rectangle
from PIL import Image

IMG_DIR = "images"
OUT = "prompts.json"

files = sorted(f for f in os.listdir(IMG_DIR) if f.lower().endswith((".jpg", ".jpeg", ".png")))
prompts = {}

for f in files:
    img = Image.open(os.path.join(IMG_DIR, f)).convert("RGB")
    p = {"positive": None, "negative": [], "box": None}
    press = {}
    artists = []
    fig, ax = plt.subplots(figsize=(10, 7))
    ax.imshow(img)

    def redraw():
        for a in artists:
            a.remove()
        artists.clear()
        if p["box"]:
            x1, y1, x2, y2 = p["box"]
            artists.append(ax.add_patch(Rectangle((x1, y1), x2 - x1, y2 - y1,
                                                  fill=False, edgecolor="yellow", linewidth=2)))
        if p["positive"]:
            artists.append(ax.plot(*p["positive"], marker="*", color="lime",
                                   markersize=18, markeredgecolor="black")[0])
        for n in p["negative"]:
            artists.append(ax.plot(*n, marker="*", color="red",
                                   markersize=18, markeredgecolor="white")[0])
        ax.set_title(f"{f} | positive={p['positive']} negative={p['negative']} box={p['box']}\\n"
                     "click: +point | shift-click or right-click: -point | drag: box | c: clear | Enter: next",
                     fontsize=9)
        fig.canvas.draw_idle()

    def on_press(e):
        tb = fig.canvas.toolbar
        if e.inaxes != ax or (tb is not None and tb.mode):
            return
        press.update(xy=(e.xdata, e.ydata), button=e.button, key=e.key)

    def on_release(e):
        if "xy" not in press or e.inaxes != ax:
            press.clear()
            return
        x0, y0 = press["xy"]
        x1, y1 = e.xdata, e.ydata
        if abs(x1 - x0) < 5 and abs(y1 - y0) < 5:
            pt = [int(round(x0)), int(round(y0))]
            if press["button"] == 3 or press["key"] == "shift":
                p["negative"] = [pt]
            else:
                p["positive"] = pt
        else:
            p["box"] = [int(round(min(x0, x1))), int(round(min(y0, y1))),
                        int(round(max(x0, x1))), int(round(max(y0, y1)))]
        press.clear()
        redraw()

    def on_key(e):
        if e.key == "c":
            p.update(positive=None, negative=[], box=None)
            redraw()
        elif e.key == "enter":
            if p["positive"] and p["negative"] and p["box"]:
                plt.close(fig)
            else:
                print("Need 1 positive point, 1 negative point, and 1 box first.")

    fig.canvas.mpl_connect("button_press_event", on_press)
    fig.canvas.mpl_connect("button_release_event", on_release)
    fig.canvas.mpl_connect("key_press_event", on_key)
    redraw()
    plt.show()

    if p["positive"] and p["negative"] and p["box"]:
        prompts[f] = p
        print(f, p)
    else:
        print(f, "skipped (window closed before all prompts were entered)")

with open(OUT, "w") as fp:
    json.dump(prompts, fp, indent=2)
print("Saved", OUT)`,Tn=`# HW12: Segment Anything (SAM, ViT-B). Prompts are points (+ positive / - negative) or a box; no text.
# Needs: %pip install segment-anything   (+ the 375 MB checkpoint, downloaded once by load_sam)
import json
import os
from urllib.request import urlretrieve

import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
from matplotlib.patches import Rectangle
from PIL import Image, ImageDraw
from segment_anything import sam_model_registry, SamPredictor

SAM_URL = "https://dl.fbaipublicfiles.com/segment_anything/sam_vit_b_01ec64.pth"
SAM_CHECKPOINT = os.path.expanduser("~/datasets/sam_vit_b_01ec64.pth")


def load_sam(checkpoint=None):
    """SAM ViT-B predictor. Uses sam_vit_b_01ec64.pth next to the notebook if it is there,
    otherwise SAM_CHECKPOINT (downloaded the first time)."""
    if checkpoint is None:
        checkpoint = "sam_vit_b_01ec64.pth" if os.path.exists("sam_vit_b_01ec64.pth") else SAM_CHECKPOINT
    if not os.path.exists(checkpoint):
        os.makedirs(os.path.dirname(os.path.abspath(checkpoint)), exist_ok=True)
        print("Downloading the SAM checkpoint (375 MB)...")
        urlretrieve(SAM_URL, checkpoint)
    sam = sam_model_registry["vit_b"](checkpoint=checkpoint)
    sam.eval()
    print("SAM ready:", checkpoint)
    return SamPredictor(sam)


def run_sam(predictor, points=None, labels=None, box=None):
    """predictor.set_image(image) first. SAM returns 3 candidate masks with its own quality score each;
    keep the best-scored one (never choose by IoU: that would use the answer).
    labels: 1 = positive point (object), 0 = negative point (not object). box = [x1, y1, x2, y2].
    Returns (mask, all 3 scores, best score)."""
    masks, scores, _ = predictor.predict(
        point_coords=np.array(points) if points else None,
        point_labels=np.array(labels) if labels else None,
        box=np.array(box) if box else None,
        multimask_output=True)
    best = int(np.argmax(scores))
    return masks[best], scores, float(scores[best])


def overlay(ax, image, mask, color=(0.1, 0.4, 1.0, 0.5)):
    ax.imshow(image)
    rgba = np.zeros((*mask.shape, 4))
    rgba[mask] = color
    ax.imshow(rgba)
    ax.axis("off")


def draw_prompts(ax, prompt, method):
    """Green star = positive point, red star = negative point, yellow = box."""
    if method in ("point", "posneg"):
        ax.plot(*prompt["positive"], marker="*", color="lime", markersize=18, markeredgecolor="black")
    if method == "posneg":
        for n in prompt["negative"]:
            ax.plot(*n, marker="*", color="red", markersize=18, markeredgecolor="white")
    if method == "box":
        x1, y1, x2, y2 = prompt["box"]
        ax.add_patch(Rectangle((x1, y1), x2 - x1, y2 - y1, fill=False, edgecolor="yellow", linewidth=2))


def iou(pred, ref):
    """IoU = |prediction AND reference| / |prediction OR reference| (nonzero pixels = object)."""
    pred, ref = np.asarray(pred) > 0, np.asarray(ref) > 0
    assert pred.shape == ref.shape, f"Mask sizes differ: {pred.shape} vs {ref.shape}"
    union = np.logical_or(pred, ref).sum()
    if union == 0:
        print("Empty union: both masks are empty")
        return float("nan")
    return np.logical_and(pred, ref).sum() / union


def error_map(ax, image, pred, ref, title=""):
    """Green = in both, red = extra (only SAM), blue = missed (only your reference)."""
    pred, ref = np.asarray(pred) > 0, np.asarray(ref) > 0
    rgba = np.zeros((*ref.shape, 4), np.uint8)
    rgba[pred & ref] = [0, 200, 0, 140]
    rgba[pred & ~ref] = [230, 0, 0, 160]
    rgba[~pred & ref] = [0, 80, 255, 160]
    ax.imshow(image)
    ax.imshow(rgba)
    ax.set_title(f"{title} IoU {iou(pred, ref):.3f}\\ngreen both | red extra | blue missed", fontsize=9)
    ax.axis("off")


def outlines_to_mask(outlines, width, height):
    """Rebuild a mask from saved outline points: "add" outlines fill in, "cut" outlines remove, in order."""
    m = Image.new("L", (width, height), 0)
    d = ImageDraw.Draw(m)
    for o in outlines:
        d.polygon([tuple(p) for p in o["points"]], fill=255 if o["mode"] == "add" else 0)
    return np.array(m) > 0
`,Sn=`# HW12 Part B: compare SAM's 9 masks with your own outlines -> IoU table, mean row, error maps, score vs IoU.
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
`,An=`# HW12 Part A: 3 prompt methods per image (point, point + negative point, box) -> masks/, results.csv, figures/.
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
`,Nn=`# HW11 Part A: unsupervised segmentation = group pixels by color. No labels, no training.
import os
from io import BytesIO

import numpy as np
import requests
import matplotlib.pyplot as plt
from PIL import Image
from sklearn.cluster import KMeans, MeanShift, estimate_bandwidth

SAMPLES = ("coffee", "chelsea", "astronaut", "rocket")     # photos built into scikit-image


def load_rgb(source):
    """File path, URL, or a scikit-image sample name ("coffee", "chelsea", ...) -> RGB array (H, W, 3)."""
    if source in SAMPLES:
        from skimage import data
        return getattr(data, source)()
    if str(source).startswith("http"):
        r = requests.get(source, headers={"User-Agent": "Mozilla/5.0"}, timeout=30)
        r.raise_for_status()
        return np.array(Image.open(BytesIO(r.content)).convert("RGB"))
    return np.array(Image.open(source).convert("RGB"))


def kmeans_segment(img, k, seed=42):
    """Every pixel gets the color of its group center. Returns (segmented image, group of each pixel, inertia)."""
    pixels = img.reshape(-1, 3).astype(float)
    km = KMeans(n_clusters=k, n_init=10, random_state=seed)
    labels = km.fit_predict(pixels)
    segmented = km.cluster_centers_.astype(np.uint8)[labels].reshape(img.shape)
    return segmented, labels.reshape(img.shape[:2]), km.inertia_


def elbow(img, ks=range(1, 11)):
    """Inertia for every K (how far pixels are from their group color). Best K = where the curve bends."""
    inertias = []
    for k in ks:
        inertias.append(kmeans_segment(img, k)[2])
        print(f"K={k:2}  inertia={inertias[-1]:,.0f}")
    plt.plot(list(ks), inertias, marker="o")
    plt.xlabel("K (number of color groups)")
    plt.ylabel("Inertia")
    plt.title("Elbow method")
    plt.grid(True)
    plt.show()
    return inertias


def meanshift_segment(img, quantile=0.1, sample=10000, seed=42):
    """Mean Shift finds the number of groups by itself. It is slow, so it learns from a random sample
    of pixels, then labels every pixel. Returns (segmented image, labels, number of groups, bandwidth)."""
    pixels = img.reshape(-1, 3).astype(float)
    rng = np.random.default_rng(seed)
    sub = pixels[rng.choice(len(pixels), min(sample, len(pixels)), replace=False)]
    bw = estimate_bandwidth(sub, quantile=quantile, random_state=seed)
    ms = MeanShift(bandwidth=bw, bin_seeding=True).fit(sub)
    labels = ms.predict(pixels)
    segmented = ms.cluster_centers_.astype(np.uint8)[labels].reshape(img.shape)
    return segmented, labels.reshape(img.shape[:2]), len(ms.cluster_centers_), bw


def otsu_segment(img):
    """Thresholding = the simplest unsupervised segmentation: 2 groups by brightness.
    Otsu picks the cut-off automatically. Returns (mask, threshold)."""
    from skimage.color import rgb2gray
    from skimage.filters import threshold_otsu
    gray = rgb2gray(img)
    t = threshold_otsu(gray)
    return gray > t, t


def show_row(images, titles, size=4.5):
    fig, axes = plt.subplots(1, len(images), figsize=(size * len(images), size))
    for ax, im, t in zip(np.atleast_1d(axes), images, titles):
        ax.imshow(im, cmap="gray" if im.ndim == 2 else None)
        ax.set_title(t)
        ax.axis("off")
    plt.tight_layout()
    plt.show()


def show_groups(img, labels, cols=3):
    """Each group on its own (other pixels white) with its share of the image."""
    k = int(labels.max()) + 1
    rows = (k + cols - 1) // cols
    fig, axes = plt.subplots(rows, cols, figsize=(5 * cols, 4 * rows), squeeze=False)
    for i, ax in enumerate(axes.flat):
        ax.axis("off")
        if i < k:
            mask = labels == i
            show = np.full_like(img, 255)
            show[mask] = img[mask]
            ax.imshow(show)
            ax.set_title(f"Group {i + 1} ({mask.mean():.0%} of pixels)")
    plt.tight_layout()
    plt.show()
`,En=`# HW11 Part A: K-means with several K, elbow method, Mean Shift, each group alone, Otsu threshold.
# Needs the "K-means / Mean Shift functions" block.
# ---------------- SETTINGS: change these ----------------
IMAGE = "coffee"          # your file ("01.jpeg"), a URL, or a built-in: "coffee", "chelsea", "astronaut"
KS = [2, 3, 5, 8]         # K values to compare side by side
ELBOW_KS = range(1, 11)   # K values for the elbow plot (slow on big photos: about 1 s per K)
GROUPS_K = 5              # show each group of this K separately
MS_QUANTILE = 0.1         # Mean Shift bandwidth: smaller -> more groups
MS_SAMPLE = 10000         # pixels Mean Shift learns from
# --------------------------------------------------------

img = load_rgb(IMAGE)
print("Image shape:", img.shape, "| pixels:", img.shape[0] * img.shape[1])

show_row([img] + [kmeans_segment(img, k)[0] for k in KS], ["Original"] + [f"K = {k}" for k in KS])
inertias = elbow(img, ELBOW_KS)

ms_img, ms_labels, n_groups, bw = meanshift_segment(img, MS_QUANTILE, MS_SAMPLE)
print(f"Mean Shift: bandwidth {bw:.1f} -> {n_groups} groups found")
km_img, km_labels, _ = kmeans_segment(img, GROUPS_K)
show_row([img, km_img, ms_img], ["Original", f"K-means (K={GROUPS_K})", f"Mean Shift ({n_groups} groups)"])
show_groups(img, km_labels)

mask, t = otsu_segment(img)
show_row([img, mask], ["Original", f"Otsu threshold (t = {t:.2f}): 2 groups"])
`,In=`# HW11 Part B: semantic segmentation (a class for every pixel) of a video, frame by frame with OpenCV.
# Both models: MobileNetV3 backbone, pretrained on the 21 Pascal VOC classes (person, car, dog, ...).
import os
import time
from urllib.request import urlretrieve

import cv2
import numpy as np
import torch
import matplotlib.pyplot as plt
from torchvision.models.segmentation import (deeplabv3_mobilenet_v3_large, DeepLabV3_MobileNet_V3_Large_Weights,
                                             lraspp_mobilenet_v3_large, LRASPP_MobileNet_V3_Large_Weights)


def load_seg_models():
    """Returns ({"DeepLabV3": model, "LR-ASPP": model}, class names, preprocessing)."""
    dl_w = DeepLabV3_MobileNet_V3_Large_Weights.DEFAULT
    lr_w = LRASPP_MobileNet_V3_Large_Weights.DEFAULT
    models = {"DeepLabV3": deeplabv3_mobilenet_v3_large(weights=dl_w).eval(),
              "LR-ASPP": lraspp_mobilenet_v3_large(weights=lr_w).eval()}
    classes = dl_w.meta["categories"]
    print(len(classes), "classes:", classes)
    return models, classes, dl_w.transforms()


def get_video(source):
    """A file path, or a URL that is downloaded once. Prints size, FPS, frames, length."""
    if str(source).startswith("http"):
        path = os.path.basename(source.split("?")[0])
        if not os.path.exists(path):
            urlretrieve(source, path)
        source = path
    cap = cv2.VideoCapture(source)
    if not cap.isOpened():
        raise FileNotFoundError(f"OpenCV cannot open the video: {source}")
    fps, n = cap.get(cv2.CAP_PROP_FPS), int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
    w, h = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH)), int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    cap.release()
    print(f"{source}: {w}x{h} | FPS {fps:.1f} | {n} frames | {n / fps:.1f} s")
    return source


def segment(model, frame_bgr, preprocess):
    """One BGR frame -> class number for every pixel (same size as the frame)."""
    rgb = cv2.cvtColor(frame_bgr, cv2.COLOR_BGR2RGB)
    x = preprocess(torch.from_numpy(rgb).permute(2, 0, 1)).unsqueeze(0)
    with torch.no_grad():
        out = model(x)["out"]
    mask = out.argmax(1)[0].numpy().astype(np.uint8)
    return cv2.resize(mask, (frame_bgr.shape[1], frame_bgr.shape[0]), interpolation=cv2.INTER_NEAREST)


PALETTE = np.random.default_rng(0).integers(0, 255, size=(21, 3), dtype=np.uint8)
PALETTE[0] = [0, 0, 0]          # background = black


def colorize(frame_bgr, mask, alpha=0.5):
    """Blend a color per class over the frame."""
    color = np.ascontiguousarray(PALETTE[mask][:, :, ::-1])
    return cv2.addWeighted(frame_bgr, 1 - alpha, color, alpha, 0)


def segment_video(video, models, preprocess, out_path="output_side_by_side.mp4", out_w=480,
                  max_seconds=10, sample_every=18):
    """Original | model 1 | model 2 side by side into an .mp4. Returns (sample frames, ms per frame, frames)."""
    cap = cv2.VideoCapture(video)
    fps = cap.get(cv2.CAP_PROP_FPS)
    out_h = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT) * out_w / cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    writer = cv2.VideoWriter(out_path, cv2.VideoWriter_fourcc(*"mp4v"), fps, (out_w * (len(models) + 1), out_h))
    samples, times, n = [], {name: 0.0 for name in models}, 0
    while n < int(fps * max_seconds):
        ok, frame = cap.read()
        if not ok:
            break
        frame = cv2.resize(frame, (out_w, out_h))
        panels, masks = [frame.copy()], {}
        for name, model in models.items():
            t0 = time.time()
            masks[name] = segment(model, frame, preprocess)
            times[name] += time.time() - t0
            panels.append(colorize(frame, masks[name]))
        for img, label in zip(panels, ["Original"] + list(models)):
            cv2.putText(img, label, (10, 25), cv2.FONT_HERSHEY_SIMPLEX, 0.7, (255, 255, 255), 2)
        writer.write(np.hstack(panels))
        if n % sample_every == 0:
            samples.append((panels, masks))
        n += 1
    cap.release()
    writer.release()
    ms = {name: 1000 * t / max(n, 1) for name, t in times.items()}
    print(f"Processed {n} frames -> {out_path}")
    for name, v in ms.items():
        print(f"{name}: {v:.0f} ms per frame ({1000 / v:.1f} frames per second)")
    return samples, ms, n


def show_samples(samples, classes, every=2):
    """Sample frames: original and each model, titled with the classes it found."""
    show = samples[::every]
    fig, axes = plt.subplots(len(show), len(show[0][0]), figsize=(5 * len(show[0][0]), 4 * len(show)), squeeze=False)
    for row, (panels, masks) in zip(axes, show):
        titles = ["Original"] + [f"{name}: {[classes[i] for i in np.unique(m) if i != 0]}" for name, m in masks.items()]
        for ax, img, t in zip(row, panels, titles):
            ax.imshow(cv2.cvtColor(img, cv2.COLOR_BGR2RGB))
            ax.set_title(t, fontsize=9)
            ax.axis("off")
    plt.tight_layout()
    plt.show()
`,Pn=`# HW11 Part B: DeepLabV3 vs LR-ASPP on a short video -> side-by-side .mp4, sample frames, speed.
# Needs the "DeepLabV3 / LR-ASPP functions" block.
# ---------------- SETTINGS: change these ----------------
VIDEO = "https://raw.githubusercontent.com/opencv/opencv/4.x/samples/data/vtest.avi"   # or your file: "01.mp4"
OUT_W = 480                # frames are resized to this width (keeps it fast)
MAX_SECONDS = 10           # only the first N seconds
SAMPLE_EVERY = 18          # keep every 18th frame for the figure
# --------------------------------------------------------

models, classes, preprocess = load_seg_models()
video = get_video(VIDEO)
samples, ms_per_frame, n = segment_video(video, models, preprocess, "output_side_by_side.mp4",
                                         OUT_W, MAX_SECONDS, SAMPLE_EVERY)
show_samples(samples, classes)

# Pixel share of each class per model, over the sampled frames (helps the "which is better" answer)
for name in models:
    counts = np.bincount(np.concatenate([m[name].ravel() for _, m in samples]), minlength=len(classes))
    found = {classes[i]: f"{c / counts.sum():.1%}" for i, c in enumerate(counts) if c and i != 0}
    print(f"{name}: {found}")
`,Ln=`# Run this first. It checks every library and picks the fastest device.
import importlib

# import name -> pip name (they are not always the same)
LIBS = {
    "numpy": "numpy", "pandas": "pandas", "matplotlib": "matplotlib", "seaborn": "seaborn",
    "sklearn": "scikit-learn", "PIL": "pillow", "cv2": "opencv-python", "skimage": "scikit-image",
    "tqdm": "tqdm", "requests": "requests", "torch": "torch", "torchvision": "torchvision",
    "tensorflow": "tensorflow", "keras": "keras", "albumentations": "albumentations",
}
for name, pip_name in LIBS.items():
    try:
        module = importlib.import_module(name)
        print(f"OK       {name:15} {getattr(module, '__version__', '')}")
    except Exception as error:
        print(f"MISSING  {name:15} fix: pip install {pip_name}   ({type(error).__name__})")

import torch

DEVICE = "cuda" if torch.cuda.is_available() else ("mps" if torch.backends.mps.is_available() else "cpu")
print("\\nDevice:", DEVICE, "(mps = Apple GPU, cuda = NVIDIA GPU, cpu = no GPU)")
`,Rn=`# One training loop for every PyTorch model (CNN from scratch or pretrained).
# The loss is picked for you from the model's last layer:
#   1 output  + sigmoid  -> binary cross-entropy (BCE)
#   N outputs + softmax  -> categorical cross-entropy (CCE) with one-hot labels
#   raw scores (logits)  -> the same losses, with sigmoid/softmax done inside the loss
import copy
import random
import time

import numpy as np
import torch
import matplotlib.pyplot as plt
from torch import nn
from torch.nn import functional as F
from PIL import Image

DEVICE = "cuda" if torch.cuda.is_available() else ("mps" if torch.backends.mps.is_available() else "cpu")


def set_seed(seed=42):
    """Same random numbers every run -> repeatable results."""
    random.seed(seed)
    np.random.seed(seed)
    torch.manual_seed(seed)


def _head(model):
    return getattr(model, "head_type", "logits")


def compute_loss(model, out, y):
    head = _head(model)
    if head == "sigmoid":                                   # out = P(class 1), shape [batch, 1]
        return F.binary_cross_entropy(out.squeeze(1), y.float())
    if head == "softmax":                                   # out = probabilities, rows add up to 1
        one_hot = F.one_hot(y, out.shape[1]).float()        # e.g. camel = [1, 0], horse = [0, 1]
        return -(one_hot * torch.log(out + 1e-7)).sum(dim=1).mean()
    if out.shape[1] == 1:
        return F.binary_cross_entropy_with_logits(out.squeeze(1), y.float())
    return F.cross_entropy(out, y)


def to_probs(model, out):
    """Model output -> probability of every class, shape [batch, classes]."""
    if out.shape[1] == 1:
        p = out if _head(model) == "sigmoid" else torch.sigmoid(out)
        return torch.cat([1 - p, p], dim=1)
    return out if _head(model) == "softmax" else torch.softmax(out, dim=1)


def _train_mode(model):
    # Frozen BatchNorm layers stay in eval mode so their saved statistics don't change.
    model.train()
    for m in model.modules():
        if isinstance(m, nn.modules.batchnorm._BatchNorm) and not any(p.requires_grad for p in m.parameters()):
            m.eval()


def evaluate(model, loader, device=DEVICE):
    """Test a model (no learning). Returns a dict:
    loss, accuracy, y_true, y_pred, probs (N x classes), y_prob (P(class 1), only for 2 classes)."""
    model.to(device).eval()
    total_loss, y_true, y_pred, probs = 0.0, [], [], []
    with torch.no_grad():
        for x, y in loader:
            x, y = x.to(device), y.to(device)
            out = model(x)
            total_loss += compute_loss(model, out, y).item() * len(y)
            p = to_probs(model, out)
            y_true += y.cpu().tolist()
            y_pred += p.argmax(1).cpu().tolist()
            probs.append(p.cpu())
    probs = torch.cat(probs).numpy()
    return {
        "loss": total_loss / len(y_true),
        "accuracy": float(np.mean(np.array(y_true) == np.array(y_pred))),
        "y_true": y_true,
        "y_pred": y_pred,
        "probs": probs,
        "y_prob": probs[:, 1] if probs.shape[1] == 2 else None,
    }


def train_model(model, train_loader, val_loader=None, epochs=5, lr=1e-3, optimizer="adam",
                weight_decay=0.0, patience=None, save_path=None, device=DEVICE):
    """Train, check validation after every epoch, and keep the best epoch's weights.
    optimizer: "adam" or "sgd".  patience: stop early after this many epochs with no
    validation improvement (None = never stop early).
    Returns history: train_loss, train_acc, val_loss, val_acc, seconds (one value per epoch)."""
    model.to(device)
    params = [p for p in model.parameters() if p.requires_grad]     # frozen layers are skipped
    if optimizer == "sgd":
        opt = torch.optim.SGD(params, lr=lr, momentum=0.9, weight_decay=weight_decay)
    else:
        opt = torch.optim.Adam(params, lr=lr, weight_decay=weight_decay)

    history = {"train_loss": [], "train_acc": [], "val_loss": [], "val_acc": [], "seconds": []}
    best_key, best_state, bad_epochs = None, None, 0

    for epoch in range(1, epochs + 1):
        start = time.perf_counter()
        _train_mode(model)
        loss_sum, correct, seen = 0.0, 0, 0
        for x, y in train_loader:
            x, y = x.to(device), y.to(device)
            out = model(x)
            loss = compute_loss(model, out, y)
            opt.zero_grad()
            loss.backward()
            opt.step()
            loss_sum += loss.item() * len(y)
            correct += (to_probs(model, out).argmax(1) == y).sum().item()
            seen += len(y)

        history["train_loss"].append(loss_sum / seen)
        history["train_acc"].append(correct / seen)
        msg = f"Epoch {epoch}/{epochs} | train loss {loss_sum / seen:.4f} acc {correct / seen:.2%}"

        if val_loader is not None:
            r = evaluate(model, val_loader, device)
            history["val_loss"].append(r["loss"])
            history["val_acc"].append(r["accuracy"])
            msg += f" | val loss {r['loss']:.4f} acc {r['accuracy']:.2%}"
            key = (r["accuracy"], -r["loss"])               # best = higher accuracy, then lower loss
            if best_key is None or key > best_key:
                best_key, best_state, bad_epochs = key, copy.deepcopy(model.state_dict()), 0
                msg += "  <- best"
            else:
                bad_epochs += 1

        history["seconds"].append(time.perf_counter() - start)
        print(msg + f" | {history['seconds'][-1]:.1f}s")
        if patience and bad_epochs >= patience:
            print(f"Early stop: no improvement for {patience} epochs.")
            break

    if best_state is not None:
        model.load_state_dict(best_state)                   # go back to the best epoch
        print(f"Restored best epoch: val acc {best_key[0]:.2%}")
    if save_path:
        torch.save(model.state_dict(), save_path)
    return history


def plot_history(history, title=""):
    """Loss and accuracy curves (train vs validation). Gap growing = overfitting."""
    epochs = range(1, len(history["train_loss"]) + 1)
    fig, ax = plt.subplots(1, 2, figsize=(11, 4))
    ax[0].plot(epochs, history["train_loss"], "o-", label="train")
    ax[1].plot(epochs, history["train_acc"], "o-", label="train")
    if history["val_loss"]:
        ax[0].plot(epochs, history["val_loss"], "o--", label="validation")
        ax[1].plot(epochs, history["val_acc"], "o--", label="validation")
    ax[0].set_title("Loss (lower is better)")
    ax[1].set_title("Accuracy (higher is better)")
    for a in ax:
        a.set_xlabel("Epoch")
        a.legend()
        a.grid(alpha=0.3)
    fig.suptitle(title)
    plt.tight_layout()
    plt.show()


def predict_image(model, path, transform, class_names, device=DEVICE):
    """Classify one image file. transform = the eval transform used for the test set."""
    model.to(device).eval()
    x = transform(Image.open(path).convert("RGB")).unsqueeze(0).to(device)
    with torch.no_grad():
        p = to_probs(model, model(x))[0]
    i = int(p.argmax())
    print(f"{path}: {class_names[i]} ({p[i]:.1%} sure)")
    return class_names[i], float(p[i])


def count_params(model):
    """Total and trainable (learning) parameter counts."""
    total = sum(p.numel() for p in model.parameters())
    trainable = sum(p.numel() for p in model.parameters() if p.requires_grad)
    print(f"Total params: {total:,} | Trainable: {trainable:,}")
    return total, trainable
`,Cn=`# HW03: transfer learning on a folder dataset + compare which layers to fine-tune.
# Needs blocks: Train & evaluate, Metrics, Folder data, Pretrained model.
from pathlib import Path

import kagglehub
import pandas as pd

# ---------------- SETTINGS: change these ----------------
KAGGLE_SLUG = "akrsnv/horses-and-camels"   # or set DATA_DIR to a folder you already have
DATA_DIR = "dataset"
MODEL_NAME = "resnet50"     # "resnet18" is ~3x faster if time is short
IMG_SIZE = 224              # pretrained ImageNet models expect 224 x 224
BATCH_SIZE = 16
EPOCHS = 5
LR = 1e-4                   # small steps: we only adjust weights that are already good
VAL_SPLIT = 0.2             # 20% of train -> validation (or an int like 20 = 20 images per class)
AUGMENT = False             # True = random flips/rotations on training images
CONFIGS = {                 # name -> blocks that learn (rest frozen). ResNet names; VGG16: ("features.28",)
    "A: layer4 + fc": ("layer4",),
    "B: layer3 + layer4 + fc": ("layer3", "layer4"),
}
# --------------------------------------------------------

if not Path(DATA_DIR).exists():
    kagglehub.dataset_download(KAGGLE_SLUG, output_dir=DATA_DIR)
train_dir, test_dir = find_dir(DATA_DIR, "train"), find_dir(DATA_DIR, "test")
train_loader, val_loader, test_loader, classes = load_folder_data(
    train_dir or DATA_DIR, test_dir, size=IMG_SIZE, batch_size=BATCH_SIZE, val_split=VAL_SPLIT, augment=AUGMENT)
show_batch(train_loader, classes)

results, histories, models_ = {}, {}, {}
for name, layers in CONFIGS.items():
    print(f"\\n========== Configuration {name}")
    set_seed(42)
    model = pretrained_model(MODEL_NAME, num_classes=len(classes), freeze=True, train_layers=layers)
    show_layers(model)
    _, trainable = count_params(model)
    histories[name] = train_model(model, train_loader, val_loader, epochs=EPOCHS, lr=LR)
    r = evaluate(model, test_loader)
    results[name] = {**get_metrics(r["y_true"], r["y_pred"], r["y_prob"], classes),
                     "Best val acc": max(histories[name]["val_acc"]), "Trainable params": trainable,
                     "Minutes": sum(histories[name]["seconds"]) / 60}
    plot_history(histories[name], name)
    plot_confusion(r["y_true"], r["y_pred"], classes, f"{name} (test)")
    models_[name] = model

table = results_table(results)
print(table)
best = max(results, key=lambda n: (results[n]["Best val acc"], -results[n]["Trainable params"]))
print("\\nSelected configuration (by validation accuracy, then fewer parameters):", best)
`,Fn=`# HW09: image folder -> tf.data pipelines for Keras (train / validation / test split).
# Works for any folder whose images sit in class-named folders, e.g. data/train/horse/1.jpg or data/horse/1.jpg
# (the class = the name of the folder the image is in).
import os
import time
from glob import glob

import numpy as np
import tensorflow as tf
import keras
from keras import layers, ops
import matplotlib.pyplot as plt
from PIL import Image


def list_images(root, exts=(".jpg", ".jpeg", ".png", ".bmp")):
    """All image paths under root + integer labels (from the folder name) + the class names."""
    paths = sorted(p for p in glob(os.path.join(root, "**", "*"), recursive=True) if p.lower().endswith(exts))
    names = sorted({os.path.basename(os.path.dirname(p)) for p in paths})
    labels = np.array([names.index(os.path.basename(os.path.dirname(p))) for p in paths])
    print("Images per class:", {n: int((labels == i).sum()) for i, n in enumerate(names)})
    return np.array(paths), labels, names


def split_indices(n, train=0.70, val=0.15, seed=42):
    """Shuffle 0..n-1 and cut it into train / validation / test index arrays (70 / 15 / 15)."""
    idx = np.random.default_rng(seed).permutation(n)
    n_train, n_val = int(train * n), int(val * n)
    return idx[:n_train], idx[n_train:n_train + n_val], idx[n_train + n_val:]


def make_ds(paths, labels, img_size=224, batch_size=32, shuffle=False):
    """tf.data pipeline: read file -> decode -> resize -> pixels 0..1 -> batches."""
    def load(path, label):
        img = tf.io.read_file(path)
        img = tf.image.decode_image(img, channels=3, expand_animations=False)
        img = tf.image.resize(img, (img_size, img_size)) / 255.0
        return img, label

    ds = tf.data.Dataset.from_tensor_slices((paths, labels))
    if shuffle:
        ds = ds.shuffle(len(paths), seed=42)
    return ds.map(load, num_parallel_calls=tf.data.AUTOTUNE).batch(batch_size).prefetch(tf.data.AUTOTUNE)
`,Mn=`# HW09: Vision Transformer (ViT) from scratch + the Part B CNN, both in Keras, plus training helpers.
# Run the "Image folder -> tf.data" block first: it has the imports.
class Patches(layers.Layer):
    """Cut every image into patch_size x patch_size squares and flatten each square into one vector."""
    def __init__(self, patch_size, **kwargs):
        super().__init__(**kwargs)
        self.patch_size = patch_size

    def call(self, images):
        patches = ops.image.extract_patches(images, size=self.patch_size)
        batch = ops.shape(patches)[0]
        return ops.reshape(patches, (batch, -1, self.patch_size * self.patch_size * images.shape[-1]))


class PatchEncoder(layers.Layer):
    """Patch vector -> projection_dim numbers (Dense) + a learned position embedding (where the patch was)."""
    def __init__(self, num_patches, projection_dim, **kwargs):
        super().__init__(**kwargs)
        self.num_patches = num_patches
        self.projection = layers.Dense(projection_dim)
        self.position_embedding = layers.Embedding(input_dim=num_patches, output_dim=projection_dim)

    def call(self, patch):
        positions = ops.expand_dims(ops.arange(0, self.num_patches), axis=0)
        return self.projection(patch) + self.position_embedding(positions)


def mlp(x, units, dropout):
    for u in units:
        x = layers.Dense(u, activation="gelu")(x)
        x = layers.Dropout(dropout)(x)
    return x


def transformer_block(x, num_heads, key_dim, mlp_units, dropout=0.1):
    """LayerNorm -> multi-head self-attention -> add (skip), LayerNorm -> MLP -> add (skip)."""
    x1 = layers.LayerNormalization(epsilon=1e-6)(x)
    attn = layers.MultiHeadAttention(num_heads=num_heads, key_dim=key_dim, dropout=dropout)(x1, x1)
    x2 = layers.Add()([attn, x])
    x3 = layers.LayerNormalization(epsilon=1e-6)(x2)
    x3 = mlp(x3, mlp_units, dropout)
    return layers.Add()([x3, x2])


def build_vit(img_size=224, patch_size=16, projection_dim=64, num_heads=4, num_layers=4, num_classes=2):
    """HW09 ViT: patches -> patch encoder -> transformer blocks -> average -> softmax."""
    num_patches = (img_size // patch_size) ** 2
    inputs = keras.Input(shape=(img_size, img_size, 3))
    x = Patches(patch_size)(inputs)
    x = PatchEncoder(num_patches, projection_dim)(x)
    for _ in range(num_layers):
        x = transformer_block(x, num_heads, projection_dim, [projection_dim * 2, projection_dim])
    x = layers.LayerNormalization(epsilon=1e-6)(x)
    x = layers.GlobalAveragePooling1D()(x)
    x = layers.Dropout(0.3)(x)
    outputs = layers.Dense(num_classes, activation="softmax")(x)
    print(f"ViT: {num_patches} patches of {patch_size}x{patch_size} pixels")
    return keras.Model(inputs, outputs, name="ViT")


def build_cnn(img_size=224, num_classes=2, filters=(32, 64, 128, 256), dense=256, dropout=0.5):
    """HW09 Part B CNN: [Conv 3x3 + ReLU -> MaxPool 2] per filter count -> Flatten -> Dense -> softmax."""
    model = keras.Sequential([keras.Input(shape=(img_size, img_size, 3))], name="CNN")
    for f in filters:
        model.add(layers.Conv2D(f, 3, activation="relu"))
        model.add(layers.MaxPooling2D(2))
    model.add(layers.Flatten())
    model.add(layers.Dense(dense, activation="relu"))
    model.add(layers.Dropout(dropout))
    model.add(layers.Dense(num_classes, activation="softmax"))
    return model


def train_and_time(model, train_ds, val_ds, epochs=20, lr=1e-3):
    """Adam + sparse categorical cross-entropy (integer labels). Returns (history, seconds)."""
    model.compile(optimizer=keras.optimizers.Adam(learning_rate=lr),
                  loss="sparse_categorical_crossentropy", metrics=["accuracy"])
    start = time.time()
    history = model.fit(train_ds, validation_data=val_ds, epochs=epochs, verbose=2)
    seconds = time.time() - start
    print(f"{model.name} training time: {seconds:.1f} s ({seconds / 60:.2f} min)")
    return history, seconds


def plot_keras_history(history, title=""):
    """Loss and accuracy per epoch, train vs validation."""
    h = history.history
    fig, (a, b) = plt.subplots(1, 2, figsize=(11, 4))
    a.plot(h["loss"], label="train")
    a.plot(h["val_loss"], label="validation")
    a.set_title(f"{title} loss")
    b.plot(h["accuracy"], label="train")
    b.plot(h["val_accuracy"], label="validation")
    b.set_title(f"{title} accuracy")
    for ax in (a, b):
        ax.set_xlabel("epoch")
        ax.legend()
    plt.tight_layout()
    plt.show()


def predict_labels(model, ds):
    """Predicted class index for every image in ds (ds must not be shuffled)."""
    return np.argmax(model.predict(ds, verbose=0), axis=1)


def show_patches(path, patch_size=16, img_size=224):
    """Draw one image cut into the patches the ViT reads (each patch = one token)."""
    img = np.array(Image.open(path).convert("RGB").resize((img_size, img_size)))
    n = img_size // patch_size
    fig, axes = plt.subplots(n, n, figsize=(6, 6))
    for r in range(n):
        for c in range(n):
            axes[r, c].imshow(img[r * patch_size:(r + 1) * patch_size, c * patch_size:(c + 1) * patch_size])
            axes[r, c].axis("off")
    plt.suptitle(f"{n} x {n} = {n * n} patches of {patch_size}x{patch_size}")
    plt.show()
`,On=`# HW09: ViT from scratch vs a CNN on horses vs camels: same data, same training settings.
# Needs blocks: Metrics, Image folder -> tf.data, ViT + CNN models.
import kagglehub
import pandas as pd

# ---------------- SETTINGS: change these ----------------
KAGGLE_SLUG = "akrsnv/horses-and-camels"
DATA_DIR = "horses_camels"      # used as it is if the folder exists, otherwise downloaded into it
IMG_SIZE = 224                  # must be a multiple of PATCH_SIZE
PATCH_SIZE = 16                 # 224 / 16 = 14 -> 14 x 14 = 196 patches
PROJECTION_DIM = 64             # numbers per patch token
NUM_HEADS = 4                   # attention heads
TRANSFORMER_LAYERS = 4
BATCH_SIZE = 32
EPOCHS = 20
LR = 1e-3
SPLIT = (0.70, 0.15)            # train, validation; the rest (15%) = test
MODELS = ["ViT", "CNN"]         # ["ViT"] = Part A only
# --------------------------------------------------------

keras.utils.set_random_seed(42)
if not os.path.exists(DATA_DIR):
    kagglehub.dataset_download(KAGGLE_SLUG, output_dir=DATA_DIR)
paths, labels, class_names = list_images(DATA_DIR)
tr, va, te = split_indices(len(paths), *SPLIT)
train_ds = make_ds(paths[tr], labels[tr], IMG_SIZE, BATCH_SIZE, shuffle=True)
val_ds = make_ds(paths[va], labels[va], IMG_SIZE, BATCH_SIZE)
test_ds = make_ds(paths[te], labels[te], IMG_SIZE, BATCH_SIZE)
print(f"Train {len(tr)} | Validation {len(va)} | Test {len(te)} | Classes {class_names}")
show_patches(paths[tr[0]], PATCH_SIZE, IMG_SIZE)

builders = {"ViT": lambda: build_vit(IMG_SIZE, PATCH_SIZE, PROJECTION_DIM, NUM_HEADS, TRANSFORMER_LAYERS, len(class_names)),
            "CNN": lambda: build_cnn(IMG_SIZE, len(class_names))}
rows = {}
for name in MODELS:
    print(f"\\n========== {name}")
    model = builders[name]()
    model.summary()
    history, seconds = train_and_time(model, train_ds, val_ds, EPOCHS, LR)
    plot_keras_history(history, name)
    loss, acc = model.evaluate(test_ds, verbose=0)
    y_pred = predict_labels(model, test_ds)
    cm = plot_confusion(labels[te], y_pred, class_names, f"{name} confusion matrix (test)")
    rows[name] = {"Test accuracy": acc, "Test loss": loss, "Mistakes": int(len(te) - np.trace(cm)),
                  "Best val acc": max(history.history["val_accuracy"]), "Train seconds": seconds,
                  "Parameters": model.count_params()}

table = pd.DataFrame(rows).T
table[["Mistakes", "Parameters"]] = table[["Mistakes", "Parameters"]].astype(int)
print(table.round(4))
`,Dn=`# Run ONCE before the exam (internet needed; CIFAR10 alone can take 30+ min). Everything is saved on disk,
# so during the exam nothing big has to download. Safe to re-run: finished items are skipped.
import os

root = os.path.expanduser("~/datasets")          # load_builtin() reads from this same folder

# 1) PyTorch datasets (CIFAR10 comes from a slow server - this is the long one)
from torchvision import datasets, models
for name in ["MNIST", "FashionMNIST", "CIFAR10"]:
    for train in (True, False):
        getattr(datasets, name)(root, train=train, download=True)
    print("ok dataset", name)

# 2) PyTorch pretrained weights (saved in ~/.cache/torch)
for m in ["resnet18", "resnet50", "mobilenet_v2", "efficientnet_b0"]:   # add "vgg16" (528 MB) if you want it
    getattr(models, m)(weights="DEFAULT")
    print("ok torch model", m)

# 3) Keras weights + datasets (saved in ~/.keras)
import keras
for m in ["VGG16", "ResNet50", "ResNet50V2", "MobileNetV2"]:
    getattr(keras.applications, m)(weights="imagenet", include_top=False)
    print("ok keras model", m)
for d in ["mnist", "fashion_mnist", "cifar10"]:
    getattr(keras.datasets, d).load_data()
    print("ok keras dataset", d)

# 4) Horses vs camels (pip install kagglehub)
import kagglehub
print(kagglehub.dataset_download("akrsnv/horses-and-camels", output_dir=os.path.join(root, "horses-and-camels")))

# 5) HW08-HW12 models (about 4 GB in total). Same folders the Detection / BLIP / Segmentation scripts use.
from urllib.request import urlretrieve
from huggingface_hub import hf_hub_download

yolo = os.path.join(root, "yolov3")                      # YOLOv3 (HW08 A): 236 MB
os.makedirs(yolo, exist_ok=True)
for name, url in {"yolov3.cfg": "https://raw.githubusercontent.com/pjreddie/darknet/master/cfg/yolov3.cfg",
                  "coco.names": "https://raw.githubusercontent.com/pjreddie/darknet/master/data/coco.names"}.items():
    if not os.path.exists(os.path.join(yolo, name)):
        urlretrieve(url, os.path.join(yolo, name))
if not os.path.exists(os.path.join(yolo, "yolov3.weights")):
    hf_hub_download(repo_id="homohapiens/darknet-yolov4", filename="yolov3.weights", local_dir=yolo)
print("ok yolov3 in", yolo)

sam = os.path.join(root, "sam_vit_b_01ec64.pth")         # SAM ViT-B (HW12): 375 MB
if not os.path.exists(sam):
    urlretrieve("https://dl.fbaipublicfiles.com/segment_anything/sam_vit_b_01ec64.pth", sam)
print("ok sam", sam)

from torchvision.models import segmentation               # DeepLabV3 / LR-ASPP (HW11 B)
segmentation.deeplabv3_mobilenet_v3_large(weights="DEFAULT")
segmentation.lraspp_mobilenet_v3_large(weights="DEFAULT")
print("ok deeplabv3 + lraspp")

from transformers import (Owlv2Processor, Owlv2ForObjectDetection, BlipProcessor, BlipForQuestionAnswering,
                          BlipForImageTextRetrieval, BlipForConditionalGeneration)
for name, model_class, processor_class in [               # saved in ~/.cache/huggingface
        ("google/owlv2-base-patch16-ensemble", Owlv2ForObjectDetection, Owlv2Processor),   # HW08 B
        ("Salesforce/blip-vqa-base", BlipForQuestionAnswering, BlipProcessor),              # HW10
        ("Salesforce/blip-itm-base-coco", BlipForImageTextRetrieval, BlipProcessor),        # HW10 B
        ("Salesforce/blip-image-captioning-base", BlipForConditionalGeneration, BlipProcessor)]:
    processor_class.from_pretrained(name)
    model_class.from_pretrained(name)
    print("ok", name)
`,zn=`# HW08 Part A: YOLOv3 with OpenCV's DNN module (no PyTorch / TensorFlow needed).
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
`,Hn=`# HW08 Part A: detect objects, then compare no threshold / confidence filter / NMS, and NMS thresholds.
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
`,Bn=Object.assign({"./snippets/augment.py":Ye,"./snippets/augment_recipe.py":Ze,"./snippets/binary_recipe.py":Qe,"./snippets/blip.py":Xe,"./snippets/blip_recipe.py":Je,"./snippets/cnn_experiments.py":en,"./snippets/cnn_models.py":nn,"./snippets/cnn_recipe.py":tn,"./snippets/data_builtin.py":sn,"./snippets/folder_data.py":an,"./snippets/image_basics.py":rn,"./snippets/image_recipe.py":on,"./snippets/image_skimage.py":ln,"./snippets/kaggle_download.py":cn,"./snippets/keras_cnn.py":dn,"./snippets/keras_feature_maps.py":hn,"./snippets/keras_filters.py":mn,"./snippets/keras_transfer.py":pn,"./snippets/llm_chatbot.py":un,"./snippets/llm_intents.py":gn,"./snippets/llm_langchain.py":fn,"./snippets/llm_requests.py":_n,"./snippets/llm_tools.py":bn,"./snippets/metrics.py":xn,"./snippets/outline_tool.py":yn,"./snippets/owl.py":vn,"./snippets/owl_recipe.py":wn,"./snippets/pretrained.py":kn,"./snippets/prompt_tool.py":jn,"./snippets/sam.py":Tn,"./snippets/sam_iou_recipe.py":Sn,"./snippets/sam_recipe.py":An,"./snippets/seg_cluster.py":Nn,"./snippets/seg_cluster_recipe.py":En,"./snippets/seg_video.py":In,"./snippets/seg_video_recipe.py":Pn,"./snippets/setup_check.py":Ln,"./snippets/train_eval.py":Rn,"./snippets/transfer_recipe.py":Cn,"./snippets/vit_data.py":Fn,"./snippets/vit_model.py":Mn,"./snippets/vit_recipe.py":On,"./snippets/warmup.py":Dn,"./snippets/yolo.py":zn,"./snippets/yolo_recipe.py":Hn}),Wn=s=>Bn[`./snippets/${s}.py`],Z={setup_check:{title:"Check libraries + device",page:"setup"},kaggle_download:{title:"Download a Kaggle dataset",page:"setup"},warmup:{title:"Pre-download everything (run before the exam)",page:"setup"},image_basics:{title:"Image functions (OpenCV)",page:"images"},image_recipe:{title:"HW01 tasks a-i",page:"images"},image_skimage:{title:"Same with scikit-image",page:"images"},train_eval:{title:"Train & evaluate (PyTorch)",page:"cnn"},metrics:{title:"Metrics & plots",page:"binary"},data_builtin:{title:"Built-in datasets (MNIST, FashionMNIST, CIFAR10)",page:"cnn"},cnn_models:{title:"CNN models",page:"cnn"},cnn_recipe:{title:"Train a CNN (settings)",page:"cnn"},cnn_experiments:{title:"Experiments: layers, batch sizes, activations",page:"cnn"},folder_data:{title:"Folder dataset (ImageFolder)",page:"transfer"},pretrained:{title:"Pretrained model + new head",page:"transfer"},transfer_recipe:{title:"Compare fine-tuning configurations (settings)",page:"transfer"},binary_recipe:{title:"BCE vs CCE, frozen vs full (settings)",page:"binary"},augment:{title:"Augmentation functions (albumentations)",page:"augment"},augment_recipe:{title:"With vs without augmentation (settings)",page:"augment"},keras_filters:{title:"Filter visualization (settings)",page:"keras"},keras_feature_maps:{title:"Feature maps of a real image",page:"keras"},keras_transfer:{title:"Keras transfer learning + metrics (settings)",page:"keras"},keras_cnn:{title:"Keras CNN on MNIST (settings)",page:"keras"},llm_requests:{title:"Ollama with only requests",page:"llm"},llm_langchain:{title:"LangChain basics",page:"llm"},llm_tools:{title:"Tools (function calling)",page:"llm"},llm_intents:{title:"Intent router + accuracy",page:"llm"},llm_chatbot:{title:"Full chatbot (memory, web, vision)",page:"llm"},yolo:{title:"YOLOv3 functions (OpenCV DNN)",page:"detect"},yolo_recipe:{title:"YOLO + NMS experiment (settings)",page:"detect"},owl:{title:"OWLv2 functions (text-prompt detection)",page:"detect"},owl_recipe:{title:"Find people + save crops (settings)",page:"detect"},vit_data:{title:"Image folder -> tf.data",page:"vit"},vit_model:{title:"ViT + CNN models (Keras)",page:"vit"},vit_recipe:{title:"Train ViT vs CNN (settings)",page:"vit"},blip:{title:"BLIP functions (VQA, yes/no, ITM, caption)",page:"blip"},blip_recipe:{title:"VQA vs ITM classifier (settings)",page:"blip"},seg_cluster:{title:"K-means / Mean Shift functions",page:"segment"},seg_cluster_recipe:{title:"K, elbow, Mean Shift, Otsu (settings)",page:"segment"},seg_video:{title:"DeepLabV3 / LR-ASPP functions (video)",page:"segment"},seg_video_recipe:{title:"Segment a video, compare models (settings)",page:"segment"},sam:{title:"SAM functions (prompts, masks, IoU)",page:"segment"},sam_recipe:{title:"SAM: point vs pos+neg vs box (settings)",page:"segment"},sam_iou_recipe:{title:"SAM masks vs your outlines: IoU (settings)",page:"segment"},prompt_tool:{title:"Click tool: prompt_tool.py (run in Terminal)",page:"segment"},outline_tool:{title:"Outline tool: outline_tool.py (run in Terminal)",page:"segment"}};for(const[s,t]of Object.entries(Z))t.id=s,t.code=(Wn(s)||`# missing snippet ${s}`).trimEnd()+`
`,t.lines=t.code.split(`
`).length-1;const fe={image:{title:"Image basics (HW01)",blocks:["image_basics","image_recipe"]},cnn:{title:"CNN from scratch (HW04)",blocks:["train_eval","metrics","data_builtin","cnn_models","cnn_recipe"]},cnn_exp:{title:"CNN experiments (HW04 Part B)",blocks:["train_eval","metrics","data_builtin","cnn_models","cnn_experiments"]},transfer:{title:"Transfer learning (HW03)",blocks:["train_eval","metrics","folder_data","pretrained","transfer_recipe"]},binary:{title:"Binary metrics, BCE vs CCE (HW06)",blocks:["train_eval","metrics","folder_data","pretrained","binary_recipe"]},augment:{title:"Augmentation (albumentations)",blocks:["train_eval","metrics","folder_data","pretrained","augment","augment_recipe"]},keras_filters:{title:"Filter visualization (HW05)",blocks:["keras_filters","keras_feature_maps"]},keras_transfer:{title:"Keras transfer learning (HW06 in Keras)",blocks:["metrics","keras_transfer"]},keras_cnn:{title:"Keras CNN (HW04 in Keras)",blocks:["metrics","keras_cnn"]},llm_harness:{title:"Intent router (HW-Harness)",blocks:["llm_langchain","llm_intents"]},llm_chatbot:{title:"Chatbot (HW07)",blocks:["llm_langchain","llm_intents","llm_chatbot"]},yolo:{title:"YOLOv3 + NMS (HW08 Part A)",blocks:["yolo","yolo_recipe"]},owl:{title:"OWLv2 people + crops (HW08 Part B)",blocks:["owl","owl_recipe"]},vit:{title:"ViT vs CNN (HW09)",blocks:["metrics","vit_data","vit_model","vit_recipe"]},blip:{title:"BLIP VQA vs ITM (HW10)",blocks:["metrics","blip","blip_recipe"]},seg_cluster:{title:"K-means + Mean Shift (HW11 Part A)",blocks:["seg_cluster","seg_cluster_recipe"]},seg_video:{title:"DeepLabV3 vs LR-ASPP video (HW11 Part B)",blocks:["seg_video","seg_video_recipe"]},sam:{title:"SAM prompts (HW12 Part A)",blocks:["sam","sam_recipe"]},sam_iou:{title:"SAM IoU vs your outlines (HW12 Part B)",blocks:["sam","sam_iou_recipe"]}};function Fe(s){const t=fe[s];return t.blocks.map((n,r)=>`# ===== [${r+1}/${t.blocks.length}] ${Z[n].title} =====
${Z[n].code}`).join(`

`)}function Gn(s){return Fe(s).split(`
`).length}function Me(s,t){const n=i=>i.replace(/\n+$/,"").split(`
`).map((y,S,R)=>S<R.length-1?y+`
`:y),r={cells:t.map(i=>i.type==="md"?{cell_type:"markdown",metadata:{},source:n(i.text)}:{cell_type:"code",metadata:{},execution_count:null,outputs:[],source:n(i.text)}),metadata:{kernelspec:{display_name:"Python 3",language:"python",name:"python3"},language_info:{name:"python"}},nbformat:4,nbformat_minor:5},d=new Blob([JSON.stringify(r,null,1)],{type:"application/x-ipynb+json"}),c=URL.createObjectURL(d),g=document.createElement("a");g.href=c,g.download=s,document.body.appendChild(g),g.click(),g.remove(),setTimeout(()=>URL.revokeObjectURL(c),1e3)}function Vn(s){const t=fe[s],n=[{type:"md",text:`# ${t.title}
Run the cells top to bottom. Change only the SETTINGS in the last cell.`}];t.blocks.forEach((r,d)=>{n.push({type:"md",text:`## ${d+1}. ${Z[r].title}`}),n.push({type:"code",text:Z[r].code})}),Me(`${s}.ipynb`,n)}const _e={accuracy:["Accuracy","Out of all predictions, the fraction that were right. (TP + TN) / everything. Misleading when one class is much bigger than the other."],activation:["Activation function","A small math step after each layer that decides how strongly a neuron 'fires'. Without it the whole network could only learn straight-line rules. Examples: ReLU, sigmoid, tanh."],adam:["Adam","The most common optimizer. It adjusts the learning step size for every weight automatically, so it usually works well without tuning."],albumentations:["albumentations","A Python library for image augmentation: flips, rotations, brightness changes, blur, crops, etc. Fast, and works with PyTorch through ToTensorV2."],auc:["AUC","Area Under the ROC Curve. One number for how well the model ranks positives above negatives: 1.0 = perfect, 0.5 = coin flip."],augmentation:["Data augmentation","Making extra training images by randomly changing the ones you have (flip, rotate, brighten...). The model sees more variety, so it memorizes less and generalizes better. Only done on TRAINING images."],backbone:["Base model (backbone)","The big pretrained part of a network (e.g. ResNet50 without its last layer). It turns an image into useful features; you add your own small classifier on top."],batch:["Batch","A small group of images processed together before the weights are updated once. batch_size=32 means 32 images per update."],batchnorm:["Batch normalization","A layer that re-scales the numbers flowing through the network to a steady range, which makes training faster and more stable. It keeps running averages that should not change when the layer is frozen."],bce:["Binary cross-entropy (BCE)","The loss for yes/no problems with ONE output (a probability from sigmoid). Small when the predicted probability is close to the true 0 or 1."],bgr:["BGR","OpenCV stores color as Blue-Green-Red, the reverse of the usual RGB. Convert with cv2.cvtColor(img, cv2.COLOR_BGR2RGB) before showing it, or the colors look wrong (blue-ish)."],binary:["Binary classification","Choosing between exactly two classes, e.g. camel vs horse. Class 1 is called 'positive', class 0 'negative'."],channel:["Channel","One layer of numbers in an image. Color images have 3 (red, green, blue); grayscale has 1. Inside a CNN, each filter makes its own channel."],checkpoint:["Checkpoint","A saved copy of the model's weights (a .pt or .keras file) so you can reload the best version later."],cce:["Categorical cross-entropy (CCE)","The loss for picking ONE class out of several, using softmax outputs and one-hot labels. Small when the true class gets a high probability."],classifier:["Classifier (head)","The last layer(s) that turn features into class scores. In transfer learning you replace the original 1,000-class head with your own (e.g. 2 classes)."],cnn:["CNN (convolutional neural network)","A neural network for images. Small filters slide over the picture to find patterns (edges, textures, shapes), layer after layer."],confusion:["Confusion matrix","A table of actual class (rows) vs predicted class (columns). The diagonal holds the correct answers; everything else shows which classes get mixed up."],convergence:["Convergence","When the loss stops going down much, training has 'converged' - more epochs will not help a lot."],conv:["Convolution layer (Conv2D)","A layer of small filters (e.g. 3x3) that slide across the image and respond to a pattern wherever it appears."],cuda:["CUDA / MPS / CPU","Where the math runs. cuda = NVIDIA GPU, mps = Apple Silicon GPU (your Mac), cpu = normal processor (slowest)."],dataloader:["DataLoader","PyTorch helper that serves the dataset in shuffled batches during training."],dense:["Dense / Linear / Fully connected layer","A layer where every input connects to every output. Keras calls it Dense, PyTorch calls it Linear (nn.Linear)."],dropout:["Dropout","During training, randomly switch off a fraction of neurons (0.5 = half) each step, so the network cannot depend on any single one. Reduces overfitting. Turned off automatically when testing."],embedding:["Embedding","A list of numbers that represents the MEANING of a text (or image). Similar meanings give similar numbers, so you can search by meaning."],epoch:["Epoch","One full pass over all training images. 10 epochs = the model sees every training image 10 times."],f1:["F1 score","One number that balances precision and recall (their harmonic mean). High only when both are high."],faiss:["FAISS / vector store","A database that stores embeddings and finds the most similar ones fast. Used as long-term memory for a chatbot."],featuremap:["Feature map (activation)","The output image of one filter: bright where the filter found its pattern, dark elsewhere."],filter:["Filter (kernel)","A tiny grid of learned weights (e.g. 3x3) that slides over the image. Each filter learns to detect one pattern."],finetune:["Fine-tuning","Unfreezing some (or all) pretrained layers and training them a little with a small learning rate, so they adapt to your data."],flatten:["Flatten","Turns the 3-D stack of feature maps into one long list of numbers so a Linear/Dense layer can read it."],freeze:["Freeze","Lock a layer's weights so they do not change during training (requires_grad=False in PyTorch, trainable=False in Keras)."],gradient:["Gradient","For every weight (or pixel): which direction, and how much, to change it to make the loss go down (or the activation go up)."],ascent:["Gradient ascent","Changing the INPUT IMAGE step by step in the direction that makes a filter fire more. Used to visualize what a filter looks for. The model weights stay fixed."],descent:["Gradient descent","How networks learn: nudge every weight a little in the direction that lowers the loss, repeat many times."],grayscale:["Grayscale","A one-channel image where each pixel is brightness 0 (black) to 255 (white). Made from a weighted mix of R, G and B."],histogram:["Histogram","A count of how many pixels have each value 0-255. 'Unnormalized' means raw counts (not percentages)."],hyperparameter:["Hyperparameter","A setting YOU choose before training (epochs, batch size, learning rate, dropout...). The model learns the weights; you pick the hyperparameters."],imagefolder:["ImageFolder","PyTorch dataset that reads images from folder/class_name/picture.jpg. The folder names become the class names (alphabetical: camel = 0, horse = 1)."],imagenet:["ImageNet","A huge dataset (1.28 million photos, 1,000 classes) used to pretrain models like ResNet50 and VGG16."],inference:["Inference","Using a trained model to make predictions (no learning). model.eval() + torch.no_grad()."],intent:["Intent","What the user wants (ask the time, save a memory, search the web...). A chatbot classifies the intent first, then routes to the right tool."],kaggle:["Kaggle","A website with free datasets and competitions. A dataset's 'slug' is owner/name from its URL, e.g. akrsnv/horses-and-camels."],keras:["Keras / TensorFlow","Google's deep learning library. Keras is the easy high-level part: model.compile(), model.fit(), model.evaluate()."],curve:["Learning curve","Plot of loss (or accuracy) per epoch for training and validation. Shows if the model is learning, overfitting or underfitting."],lr:["Learning rate (LR)","How big each learning step is. Too high: loss jumps around or explodes. Too low: learns very slowly. Typical: 1e-3 from scratch, 1e-4 for fine-tuning."],llm:["LLM","Large language model: a text model like Mistral that predicts the next words. It knows nothing after its training cutoff and cannot see the clock unless you give it tools."],llava:["LLaVA (VLM)","A vision-language model: it reads an image + a question and answers in text. Run locally with Ollama."],logits:["Logits","The raw scores a network outputs before sigmoid/softmax turns them into probabilities. Can be any number, negative too."],loss:["Loss","One number for how wrong the model is. Training tries to make it smaller. Lower = better."],maxpool:["Max pooling","Shrinks a feature map by keeping only the biggest value in each small window (2x2 halves height and width). Cuts computation and makes the model care less about exact position."],mnist:["MNIST","70,000 tiny (28x28) grayscale images of handwritten digits 0-9: 60,000 for training, 10,000 for testing."],normalize:["Normalization","Rescaling pixel values to a standard range. Pretrained ImageNet models expect each color channel shifted by mean [0.485, 0.456, 0.406] and divided by std [0.229, 0.224, 0.225]."],onehot:["One-hot encoding","Writing a class as a list with a single 1: camel = [1, 0], horse = [0, 1]. Used with softmax + categorical cross-entropy."],ollama:["Ollama","An app that runs LLMs on your own computer and answers requests at http://localhost:11434."],optimizer:["Optimizer","The rule that updates the weights from the gradients. Adam is the usual choice; SGD is simpler and sometimes generalizes better."],overfit:["Overfitting","The model memorizes the training images instead of learning general rules: training accuracy keeps rising while validation gets worse. Fix: augmentation, dropout, fewer epochs, freeze more layers."],padding:["Padding","Adding a border of zeros around the image before a convolution so the output keeps the same size (padding=1 for a 3x3 filter)."],params:["Parameters (weights)","The numbers the model learns. 'Trainable' parameters change during training; frozen ones don't."],pixel:["Pixel","One dot of the image. In 8-bit images each pixel value is 0 to 255 per channel."],precision:["Precision","Of everything the model CALLED positive, how much really was positive. TP / (TP + FP). High precision = few false alarms."],pretrained:["Pretrained model","A model already trained on a big dataset (ImageNet). Its early layers already detect edges, textures and shapes, which you reuse."],pytorch:["PyTorch","Meta's deep learning library (import torch). You write the training loop yourself; torchvision adds image datasets and pretrained models."],recall:["Sensitivity (Recall)","Of all REAL positives, how many the model found. TP / (TP + FN). High recall = few misses."],relu:["ReLU","The most common activation: negative numbers become 0, positive numbers stay. Simple and fast."],resnet:["ResNet50","A 50-layer CNN with 'skip connections' (shortcuts that help very deep networks train). In PyTorch its blocks are conv1, layer1-layer4, and fc (the head)."],roc:["ROC curve","Try every threshold from 1 down to 0; at each one plot true positive rate (sensitivity) vs false positive rate (1 - specificity). The closer it hugs the top-left corner, the better."],seed:["Random seed","A starting number for randomness. Same seed = same shuffles and same starting weights = repeatable results."],sigmoid:["Sigmoid","Squashes any number into 0..1, read as a probability. Used with ONE output for binary problems (or for multi-label problems)."],softmax:["Softmax","Turns several scores into probabilities that add up to 1. Used when each image belongs to exactly ONE of several classes."],specificity:["Specificity","Of all REAL negatives, how many the model correctly called negative. TN / (TN + FP)."],stratified:["Stratified split","Splitting data so every part keeps the same class balance (e.g. 50% camels / 50% horses in train, validation and test)."],stride:["Stride","How many pixels a filter jumps each step. Stride 2 halves the output size."],systemprompt:["System prompt","Hidden instructions sent to the LLM before the user's message (role, rules, today's date)."],temperature:["Temperature","LLM randomness. 0 = always the same, most likely answer (best for classifying). Higher = more creative and varied."],tensor:["Tensor","PyTorch's array of numbers (like a NumPy array that can live on the GPU). Image batches have shape [batch, channels, height, width]."],testset:["Test set","Images kept aside until the very end to measure final performance. Never used to train or to choose settings."],threshold:["Threshold","A cut-off value. Image thresholding: pixels above T become white (255), the rest black (0). Classification: probability above 0.5 = class 1."],tool:["Tool (function calling)","A normal Python function the LLM is allowed to ask you to run (e.g. get_current_time). The docstring tells the model when to use it."],trainset:["Training set","The images the model actually learns from."],transfer:["Transfer learning","Reusing a model trained on a big dataset (ImageNet) for your own smaller task, by replacing and training its last layer(s). Works well with little data."],transform:["Transform","A step applied to every image as it is loaded: resize, convert to tensor, normalize, augment."],underfit:["Underfitting","The model has not learned enough: both training and validation loss are still high or still dropping. Fix: more epochs, higher learning rate, bigger model, unfreeze more."],validation:["Validation set","Images held out from training and checked after every epoch. Used to pick the best epoch/settings and spot overfitting, without touching the test set."],vgg:["VGG16","A 16-layer CNN made of simple 3x3 conv blocks (block1_conv1 ... block5_conv3). Popular for filter visualization because its layers are easy to name."],vlm:["VLM","Vision-language model: takes an image and text, answers in text (LLaVA)."],attention:["Self-attention","Each token (patch or word) looks at every other token and takes a weighted mix of them; the weights say how relevant each one is. Multi-head = several attention patterns in parallel."],bandwidth:["Bandwidth (Mean Shift)","The radius Mean Shift looks around each point. Big bandwidth = few large groups; small = many tiny groups. estimate_bandwidth(quantile=...) picks one from the data."],blip:["BLIP","A vision-language model (ViT image encoder + BERT-style text model). One model can caption, answer questions (VQA) and score image-text matches (ITM)."],confidence:["Confidence (detection)","How sure the detector is about a box. In YOLO: objectness (is there an object?) × the best class score."],deeplab:["DeepLabV3","A semantic segmentation model. Its ASPP module uses several dilated (atrous) convolutions in parallel to see small and large context. More accurate, slower than LR-ASPP."],elbow:["Elbow method","Plot inertia (how far pixels are from their group center) for K = 1, 2, 3... The best K is where the curve bends and stops dropping fast."],iou:["IoU (intersection over union)","Overlap of two boxes or masks divided by the area they cover together. 1 = identical, 0 = no overlap. Used by NMS and to score masks against a reference."],itm:["ITM (image-text matching)","A BLIP head that outputs the probability that a text describes an image, e.g. P('a photo of a car' matches this photo)."],kmeans:["K-means","Groups points (here pixel colors) into K clusters: assign each to the nearest center, move centers to the average, repeat. You must choose K."],lraspp:["LR-ASPP","Lite Reduced ASPP: a lightweight segmentation head for phones (one branch + a global-pooling attention gate + low-level detail). Faster than DeepLabV3, slightly less accurate."],meanshift:["Mean Shift","Clustering that moves every point toward the densest nearby area until it settles; points that end at the same peak form a group. Finds the number of groups itself."],nms:["NMS (non-maximum suppression)","Removes duplicate boxes: keep the most confident box, delete others that overlap it more than the NMS threshold (IoU), repeat."],owlv2:["OWLv2","Google's open-vocabulary detector: finds boxes for any text prompt ('person', 'red car') without training, by matching image patches to text like CLIP."],patch:["Patch (ViT)","A small square piece of the image (e.g. 16 x 16 pixels). A ViT flattens each patch into one token; 224 x 224 with 16 x 16 patches = 196 tokens."],sam:["SAM (Segment Anything)","Meta's promptable segmentation model: give it points (+ object / - not object) or a box and it returns 3 candidate masks with quality scores. No text prompts in the original SAM."],segmentation:["Segmentation","Labeling every pixel. Semantic: a class per pixel (person, car). Instance: each object separately. Unsupervised: groups by similarity without class names."],vit:["Vision Transformer (ViT)","Classifies images with a transformer: image -> patches -> tokens + position embeddings -> self-attention blocks -> class. Needs lots of data or pretraining."],vqa:["VQA (visual question answering)","Give the model an image and a question, it generates an answer ('Is there a car?' -> 'yes')."],yolo:["YOLO","'You Only Look Once': a one-stage detector that predicts boxes and classes for a whole grid in one pass. YOLOv3 predicts at 3 scales (13, 26, 52 grids at 416 px)."],anchor:["Anchor box","A preset box shape (tall, wide, square) at each grid cell. The detector only predicts small adjustments to it. YOLOv3 uses 3 anchors per cell at each of its 3 scales."],objectness:["Objectness","YOLO's score for 'is there any object in this box at all?' (0-1). Confidence = objectness x the best class score."],coco:["COCO","A big public dataset of everyday photos with 80 object classes (person, car, dog...). YOLOv3's coco.names file lists those 80 names."],openvocab:["Open-vocabulary","The model is not limited to a fixed class list: you type any words ('red car', 'face') and it looks for them. The opposite is closed-set (YOLO knows only its 80 COCO classes)."],zeroshot:["Zero-shot","Using a model on a task or class it was never trained on, with no extra training: you just describe the class in text (BLIP, OWLv2)."],blob:["Blob (cv2.dnn)","The image packed the way the network wants it: resized (416 x 416), scaled to 0-1, BGR swapped to RGB, shape 1 x 3 x H x W. Made by cv2.dnn.blobFromImage."],token:["Token","One item in the sequence a transformer reads: a word piece for text, a patch for a ViT. Each token is a vector of numbers."],posembed:["Position embedding","Numbers added to each token that say where it was (which patch position). Without it a transformer cannot tell the order or layout of the patches."],inductivebias:["Inductive bias","Assumptions built into a model. A CNN assumes nearby pixels belong together and a pattern means the same thing anywhere, so it learns from less data than a ViT."],layernorm:["LayerNorm","Rescales the numbers inside each token to mean 0 and spread 1 before attention and the MLP, so training stays stable."],mlp:["MLP","Multi-layer perceptron: a few Dense (fully connected) layers in a row. In a transformer block it comes after attention."],skip:["Skip (residual) connection","Adds a layer's input to its output (x + f(x)) or copies early features forward, so information and gradients are not lost in deep networks (ResNet, transformers, U-Net)."],mask:["Mask","A black-and-white image the same size as the photo: white (True) = pixels that belong to the object, black = everything else."],inertia:["Inertia (K-means)","Sum of squared distances from every pixel to its group's center. Lower = tighter groups. It always drops as K grows, which is why you look for the elbow."],otsu:["Otsu's threshold","Picks the black/white cut-off automatically: the brightness value that best separates the histogram into two groups."],aspp:["ASPP (atrous spatial pyramid pooling)","DeepLabV3's head: several atrous (dilated, 'with holes') convolutions side by side, each seeing a different-sized area, plus whole-image pooling."],mobilenet:["MobileNetV3","A small, fast CNN made for phones. Used here as the backbone (feature extractor) for DeepLabV3 and LR-ASPP."],unet:["U-Net","A segmentation network shaped like a U: the encoder shrinks the image to learn what is there, the decoder grows it back, and skip connections copy fine detail across."],groundtruth:["Ground truth","The correct answers (labels or reference masks) that predictions are compared against."],fps:["FPS","Frames per second. 1000 / (milliseconds per frame). Higher = faster."],caption:["Captioning","The model writes a short sentence describing the image ('a blue car parked on a street')."],mps:["MPS","Metal Performance Shaders: the Mac's GPU in PyTorch (device='mps'). Faster than the CPU on Apple chips."]},te=[{id:"hw01a",title:"HW01 Part A",desc:"OpenCV image basics: load, size, channels, histograms, grayscale",file:"HW01_PartA_Amrinder_Singh.ipynb",topic:"image",n:16},{id:"hw01b",title:"HW01 Part B",desc:"Binary threshold, its histogram, commentary answers",file:"HW01_PartB_Amrinder_Singh.ipynb",topic:"image",n:10},{id:"hw02a",title:"HW02 Part A",desc:"Show an image (environment check)",file:"HW2-A.ipynb",topic:"image",n:4},{id:"hw02b",title:"HW02 Part B",desc:"LangChain + Ollama: ask Mistral the time, fix it with a tool (missing cell restored)",file:"HW-2B.ipynb",topic:"llm",n:11},{id:"hw03a",title:"HW03 Part A",desc:"Horses vs camels input pipeline (PyTorch)",file:"HW03-Report-PartA-Amrinder-Singh.ipynb",topic:"transfer",n:13},{id:"hw03b",title:"HW03 Part B",desc:"ResNet50 transfer learning: two freezing configurations compared",file:"Report-PartB-Amrinder-Singh.ipynb",topic:"transfer",n:71},{id:"hw04a",title:"HW04 Part A",desc:"MNIST: base CNN from scratch (PyTorch)",file:"HW04-ICA – Part A.ipynb",topic:"cnn",n:14},{id:"hw04b",title:"HW04 Part B",desc:"MNIST: train 10 epochs, confusion matrix, deeper CNN",file:"HW04-ICA – Part B.ipynb",topic:"cnn",n:15},{id:"hw05b",title:"HW05 Part B",desc:"VGG16: visualize what filters learn (Keras)",file:"HW05-PartB-Report-Singh.ipynb",topic:"keras",n:33},{id:"hw06a",title:"HW06 Part A",desc:"Keras ResNet50 base model",file:"HW-6PART-A.ipynb",topic:"keras",n:4},{id:"hw06b",title:"HW06 Part B",desc:"BCE vs CCE, frozen vs full fine-tuning, binary metrics",file:"HW06_PartB.ipynb",topic:"binary",n:39},{id:"harness",title:"HW Harness",desc:"Intent router with Mistral + LLaVA, classifier accuracy",file:"HW-Harness.ipynb",topic:"llm",n:33},{id:"hw07",title:"HW07",desc:"Chatbot: memory (FAISS), web search, camera, LLaVA",file:"HW7.ipynb",topic:"llm",n:45},{id:"hw08a",title:"HW08 Part A",desc:"YOLOv3 with OpenCV DNN: confidence filter, NMS, NMS thresholds",file:"HW08-PART-A.ipynb",topic:"detect",n:16},{id:"hw08b",title:"HW08 Part B",desc:"OWLv2 open-vocabulary person detection, padded crops",file:"hw8 partb.ipynb",topic:"detect",n:9},{id:"hw09a",title:"HW09 Part A",desc:"Vision Transformer from scratch (Keras) on horses vs camels",file:"hw-ica9.ipynb",topic:"vit",n:17},{id:"hw09b",title:"HW09 Part B",desc:"ViT vs CNN: accuracy, loss, mistakes, training time, parameters",file:"hw-icb9.ipynb",topic:"vit",n:23},{id:"hw10a",title:"HW10 Part A",desc:"BLIP VQA: is there a car? forced yes/no answers, accuracy",file:"HW10A.ipynb",topic:"blip",n:9},{id:"hw10b",title:"HW10 Part B",desc:"BLIP VQA vs image-text matching (ITM) as a car classifier (missing cell restored)",file:"HW10b.ipynb",topic:"blip",n:11},{id:"hw11a",title:"HW11 Part A",desc:"Unsupervised segmentation: K-means, elbow method, Mean Shift",file:"HW-a11.ipynb",topic:"segment",n:13},{id:"hw11b",title:"HW11 Part B",desc:"Video semantic segmentation: DeepLabV3 vs LR-ASPP",file:"hw11b.ipynb",topic:"segment",n:8},{id:"hw12a",title:"HW12 Part A",desc:"SAM (ViT-B) masks from point, point + negative, and box prompts",file:"HW12A.ipynb",topic:"segment",n:9},{id:"hw12b",title:"HW12 Part B",desc:"SAM masks vs your own outlines: IoU table, error maps",file:"hw12-b.ipynb",topic:"segment",n:10}],Un=Object.freeze(Object.defineProperty({__proto__:null,default:te},Symbol.toStringTag,{value:"Module"})),qn=[["Confusion matrix","binary","block-metrics","plot_confusion heatmap seaborn"],["Precision, recall, sensitivity, specificity, F1","binary","formulas","metrics formula TP TN FP FN"],["ROC curve and AUC","binary","block-metrics","plot_roc roc_auc_score"],["Learning curve: overfitting or underfitting?","binary","curves","loss vs epochs discuss well-trained"],["Sigmoid + BCE vs softmax + CCE","binary","settings","head one-hot single output two outputs"],["Freeze layers / fine-tune layer4","transfer","layers","requires_grad train_layers unfreeze"],["Layer names for VGG16, MobileNet, EfficientNet","transfer","layers","features classifier"],["Use a different Kaggle dataset","transfer","settings","KAGGLE_SLUG download"],["Dataset without train/test folders","transfer","settings","split test_split"],["Shape math / flatten size","cnn","shapes","mat1 mat2 2704 1568 padding"],["Batch size experiment","cnn","block-cnn_experiments","64 128 256"],["More conv layers / activation functions","cnn","block-cnn_experiments","tanh relu sigmoid deeper"],["Epoch vs batch","cnn","theory","difference"],["Max pooling purpose","cnn","theory","pool"],["Validation set purpose","cnn","theory","why validation"],["Data augmentation with albumentations","augment","blocks","flip rotate brightness"],["albumentations transform names (v2)","augment","cheatsheet","Affine RandomResizedCrop GaussNoise CoarseDropout"],["Visualize VGG16 filters","keras","filters","gradient ascent block1_conv1"],["Feature maps of a real image","keras","block-keras_feature_maps","activations"],["PyTorch vs Keras translation","keras","translate","Dense Linear fit"],["Histogram of R G B channels","images","block-image_basics","calcHist"],["Binary threshold / Otsu","images","block-image_basics","threshold 127"],["Grayscale vs one channel","images","theory","weights"],["Ask Ollama without LangChain","llm","requests","requests api chat"],["LLM tool for the current time","llm","block-llm_tools","@tool get_current_time"],["Intent classification accuracy","llm","block-llm_intents","router harness"],["Chatbot memory FAISS web search LLaVA","llm","block-llm_chatbot","HW07"],["Create the exam environment","setup","env","conda pip install"],["Pre-download datasets and weights","setup","block-warmup","CIFAR slow"],["Save / load a model","cnn","block-train_eval","torch.save load_state_dict"],["Predict a single image","cnn","block-train_eval","predict_image"],["Early stopping","cnn","block-train_eval","patience"],["YOLOv3 object detection","detect","block-yolo_recipe","yolo darknet cv2.dnn readNetFromDarknet coco"],["NMS threshold experiment","detect","theory","non-maximum suppression NMSBoxes 0.3 0.5 0.8"],["IoU of two boxes","detect","block-yolo","intersection over union iou_xywh"],["Find people with text prompts (OWLv2)","detect","block-owl_recipe","owlv2 open vocabulary person crops padding"],["Confidence threshold and padding discussion","detect","theory","owlv2 threshold pad_ratio"],["Vision Transformer from scratch","vit","block-vit_model","vit patches patch encoder transformer keras"],["ViT vs CNN comparison","vit","settings","accuracy training time parameters"],["Number of patches","vit","numbers","196 patch size 16 224"],["BLIP visual question answering","blip","block-blip","vqa yes no forced choice"],["BLIP image-text matching threshold","blip","block-blip_recipe","itm threshold 0.5 0.1"],["BLIP vs fine-tuned CNN / ViT","blip","theory","advantages disadvantages zero-shot"],["K-means image segmentation","segment","block-seg_cluster","kmeans clusters colors"],["Elbow method for K","segment","block-seg_cluster_recipe","inertia best k"],["Mean Shift segmentation","segment","block-seg_cluster","meanshift bandwidth estimate_bandwidth"],["Supervised vs unsupervised segmentation","segment","theory","u-net mask r-cnn thresholding"],["Video segmentation DeepLabV3 vs LR-ASPP","segment","block-seg_video_recipe","deeplab lraspp mobilenetv3 video frames"],["DeepLabV3 vs LR-ASPP difference","segment","theory","aspp atrous"],["SAM point / box prompts","segment","block-sam_recipe","segment anything positive negative box"],["SAM IoU table vs reference outlines","segment","block-sam_iou_recipe","iou mean best method error map"],["Click tool / outline tool","segment","tools","prompt_tool outline_tool matplotlib"],["Make label.json for BLIP","blip","data","labels yes no car_dataset"],["Count objects / people in an image","detect","ifs","how many counter count detections"],["Detect only one class (person, car, dog)","detect","ifs","filter class keep only"],["Draw bounding boxes with labels","detect","block-yolo","rectangle putText draw boxes"],["Crop and save each detected object","detect","block-owl","crops save folder padding person_crops"],["Detect faces / any object from text","detect","ifs","owlv2 prompts face car open vocabulary"],["Change patch size, heads or layers (ViT)","vit","ifs","patch_size num_heads transformer_layers projection_dim"],["Compare accuracy, time and parameters (table)","vit","block-vit_recipe","training time params table compare models"],["Caption an image (BLIP)","blip","block-blip","caption describe image text"],["Zero-shot classification with a text question","blip","theory","no training classifier yes no blip"],["BLIP accuracy and confusion matrix vs labels","blip","block-blip_recipe","ground truth accuracy get_metrics"],["Segment my own photo into K colors","segment","ifs","own image kmeans k colors clusters"],["Otsu automatic threshold","segment","block-seg_cluster","otsu threshold unsupervised binary"],["Save the segmented video (mp4)","segment","block-seg_video","VideoWriter output mp4 side by side frames"],["Which classes are in the video (pixel %)","segment","block-seg_video_recipe","per-class pixel share person"],["Speed / FPS of two models","segment","numbers","ms per frame fps timing faster"],["Mean IoU and best prompt method","segment","block-sam_iou_recipe","mean row best every image table"],["Error map: extra and missed pixels","segment","block-sam","error_map green red blue"]];function Kn(){const s=[];for(const t of ee)s.push({type:"Page",title:t.title,sub:t.hw||t.group,text:t.why||"",to:[t.id]});for(const[t,n,r,d]of qn)s.push({type:"Task",title:t,sub:ee.find(c=>c.id===n).title,text:d,to:[n,r]});for(const t of Object.values(Z)){s.push({type:"Code block",title:t.title,sub:ee.find(n=>n.id===t.page).title,text:t.id,to:[t.page,"block-"+t.id]});for(const n of t.code.matchAll(/^(?:def|class) (\w+)\s*\(([^)]*)\)?/gm))n[1].startsWith("_")||s.push({type:"Function",title:`${n[1]}(${n[2].length>40?n[2].slice(0,40)+"…":n[2]})`,sub:t.title,text:n[1],to:[t.page,"block-"+t.id]});for(const n of t.code.matchAll(/^([A-Z][A-Z_]{2,}) = (.+?)(?:\s+#\s*(.*))?$/gm))s.push({type:"Setting",title:n[1],sub:n[3]||t.title,text:n[2],to:[t.page,"block-"+t.id]})}for(const[t,[n,r]]of Object.entries(_e))s.push({type:"Word",title:n,sub:r,text:"",to:["glossary",t]});for(const t of te)s.push({type:"Notebook",title:t.title,sub:t.desc,text:t.file,to:["notebooks",t.id]});return s}let Se;const $n={Task:0,Page:1,Function:2,Setting:3,"Code block":4,Word:5,Notebook:6};function Yn(s,t=40){Se||=Kn();const n=s.toLowerCase().split(/\s+/).filter(Boolean);if(!n.length)return[];const r=[];for(const d of Se){const c=d.title.toLowerCase(),g=`${c} ${(d.sub||"").toLowerCase()} ${d.text.toLowerCase()}`;let i=0,y=!0;for(const S of n)if(c.startsWith(S))i+=6;else if(c.includes(S))i+=4;else if(g.includes(S))i+=1;else{y=!1;break}y&&r.push({...d,score:i-$n[d.type]*.3})}return r.sort((d,c)=>c.score-d.score).slice(0,t)}const Zn="http://192.168.1.252:13305/v1",Oe="Qwen3.8-Flash-Next-GGUF-IQ4_NL",be="doc-try2",Qn="You help with a Physical Computing course: OpenCV, PyTorch CNNs, transfer learning, Keras, classification metrics, augmentation. Answer like a Jupyter notebook: short explanations in markdown, and complete runnable Python in ```python code blocks.",ae={id:"hw2-try-2",title:"HW2 try 2",desc:"Type a question ending in & in search",file:Oe,topic:"llm"};function ce(){try{return JSON.parse(localStorage.getItem(be))||{messages:[],cells:[]}}catch{return{messages:[],cells:[]}}}function Xn(s){try{localStorage.setItem(be,JSON.stringify(s))}catch{}}function Jn(s){const t=[];let n=0;for(const d of s.matchAll(/```(\w*)\n([\s\S]*?)```/g)){const c=s.slice(n,d.index).trim();c&&t.push({type:"md",source:c});const g=["","python","py"].includes(d[1].toLowerCase());t.push(g?{type:"code",source:d[2].trimEnd()}:{type:"md",source:d[0]}),n=d.index+d[0].length}const r=s.slice(n).trim();return r&&t.push({type:"md",source:r}),t}async function et(s){const n=[...ce().messages,{role:"user",content:s}];let r;try{r=await fetch(`${Zn}/chat/completions`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({model:Oe,messages:[{role:"system",content:Qn},...n]})})}catch{throw new Error("Can't reach Lemonade. Run the site locally (npm run dev) on the same network as the server.")}if(!r.ok)throw new Error(`Lemonade error ${r.status}`);const c=((await r.json()).choices?.[0]?.message?.content||"").replace(/<think>[\s\S]*?<\/think>/g,"").trim(),g=ce();g.messages=[...g.messages,{role:"user",content:s},{role:"assistant",content:c}],g.cells=[...g.cells,{type:"md",source:`**Q:** ${s}`},...Jn(c).map(i=>({...i,ai:!0}))],Xn(g)}const nt=()=>ce().cells.length>0;function tt(){try{localStorage.removeItem(be)}catch{}}async function st(){return{...ae,cells:ce().cells.map(s=>({t:s.type,s:s.source,ai:s.ai}))}}var pe={exports:{}},Ae;function at(){return Ae||(Ae=1,(function(s){var t=typeof window<"u"?window:typeof WorkerGlobalScope<"u"&&self instanceof WorkerGlobalScope?self:{};/**
 * Prism: Lightweight, robust, elegant syntax highlighting
 *
 * @license MIT <https://opensource.org/licenses/MIT>
 * @author Lea Verou <https://lea.verou.me>
 * @namespace
 * @public
 */var n=(function(r){var d=/(?:^|\s)lang(?:uage)?-([\w-]+)(?=\s|$)/i,c=0,g={},i={manual:r.Prism&&r.Prism.manual,disableWorkerMessageHandler:r.Prism&&r.Prism.disableWorkerMessageHandler,util:{encode:function l(o){return o instanceof y?new y(o.type,l(o.content),o.alias):Array.isArray(o)?o.map(l):o.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/\u00a0/g," ")},type:function(l){return Object.prototype.toString.call(l).slice(8,-1)},objId:function(l){return l.__id||Object.defineProperty(l,"__id",{value:++c}),l.__id},clone:function l(o,h){h=h||{};var p,u;switch(i.util.type(o)){case"Object":if(u=i.util.objId(o),h[u])return h[u];p={},h[u]=p;for(var x in o)o.hasOwnProperty(x)&&(p[x]=l(o[x],h));return p;case"Array":return u=i.util.objId(o),h[u]?h[u]:(p=[],h[u]=p,o.forEach(function(A,b){p[b]=l(A,h)}),p);default:return o}},getLanguage:function(l){for(;l;){var o=d.exec(l.className);if(o)return o[1].toLowerCase();l=l.parentElement}return"none"},setLanguage:function(l,o){l.className=l.className.replace(RegExp(d,"gi"),""),l.classList.add("language-"+o)},currentScript:function(){if(typeof document>"u")return null;if(document.currentScript&&document.currentScript.tagName==="SCRIPT")return document.currentScript;try{throw new Error}catch(p){var l=(/at [^(\r\n]*\((.*):[^:]+:[^:]+\)$/i.exec(p.stack)||[])[1];if(l){var o=document.getElementsByTagName("script");for(var h in o)if(o[h].src==l)return o[h]}return null}},isActive:function(l,o,h){for(var p="no-"+o;l;){var u=l.classList;if(u.contains(o))return!0;if(u.contains(p))return!1;l=l.parentElement}return!!h}},languages:{plain:g,plaintext:g,text:g,txt:g,extend:function(l,o){var h=i.util.clone(i.languages[l]);for(var p in o)h[p]=o[p];return h},insertBefore:function(l,o,h,p){p=p||i.languages;var u=p[l],x={};for(var A in u)if(u.hasOwnProperty(A)){if(A==o)for(var b in h)h.hasOwnProperty(b)&&(x[b]=h[b]);h.hasOwnProperty(A)||(x[A]=u[A])}var M=p[l];return p[l]=x,i.languages.DFS(i.languages,function(W,X){X===M&&W!=l&&(this[W]=x)}),x},DFS:function l(o,h,p,u){u=u||{};var x=i.util.objId;for(var A in o)if(o.hasOwnProperty(A)){h.call(o,A,o[A],p||A);var b=o[A],M=i.util.type(b);M==="Object"&&!u[x(b)]?(u[x(b)]=!0,l(b,h,null,u)):M==="Array"&&!u[x(b)]&&(u[x(b)]=!0,l(b,h,A,u))}}},plugins:{},highlightAll:function(l,o){i.highlightAllUnder(document,l,o)},highlightAllUnder:function(l,o,h){var p={callback:h,container:l,selector:'code[class*="language-"], [class*="language-"] code, code[class*="lang-"], [class*="lang-"] code'};i.hooks.run("before-highlightall",p),p.elements=Array.prototype.slice.apply(p.container.querySelectorAll(p.selector)),i.hooks.run("before-all-elements-highlight",p);for(var u=0,x;x=p.elements[u++];)i.highlightElement(x,o===!0,p.callback)},highlightElement:function(l,o,h){var p=i.util.getLanguage(l),u=i.languages[p];i.util.setLanguage(l,p);var x=l.parentElement;x&&x.nodeName.toLowerCase()==="pre"&&i.util.setLanguage(x,p);var A=l.textContent,b={element:l,language:p,grammar:u,code:A};function M(X){b.highlightedCode=X,i.hooks.run("before-insert",b),b.element.innerHTML=b.highlightedCode,i.hooks.run("after-highlight",b),i.hooks.run("complete",b),h&&h.call(b.element)}if(i.hooks.run("before-sanity-check",b),x=b.element.parentElement,x&&x.nodeName.toLowerCase()==="pre"&&!x.hasAttribute("tabindex")&&x.setAttribute("tabindex","0"),!b.code){i.hooks.run("complete",b),h&&h.call(b.element);return}if(i.hooks.run("before-highlight",b),!b.grammar){M(i.util.encode(b.code));return}if(o&&r.Worker){var W=new Worker(i.filename);W.onmessage=function(X){M(X.data)},W.postMessage(JSON.stringify({language:b.language,code:b.code,immediateClose:!0}))}else M(i.highlight(b.code,b.grammar,b.language))},highlight:function(l,o,h){var p={code:l,grammar:o,language:h};if(i.hooks.run("before-tokenize",p),!p.grammar)throw new Error('The language "'+p.language+'" has no grammar.');return p.tokens=i.tokenize(p.code,p.grammar),i.hooks.run("after-tokenize",p),y.stringify(i.util.encode(p.tokens),p.language)},tokenize:function(l,o){var h=o.rest;if(h){for(var p in h)o[p]=h[p];delete o.rest}var u=new k;return j(u,u.head,l),R(l,u,o,u.head,0),T(u)},hooks:{all:{},add:function(l,o){var h=i.hooks.all;h[l]=h[l]||[],h[l].push(o)},run:function(l,o){var h=i.hooks.all[l];if(!(!h||!h.length))for(var p=0,u;u=h[p++];)u(o)}},Token:y};r.Prism=i;function y(l,o,h,p){this.type=l,this.content=o,this.alias=h,this.length=(p||"").length|0}y.stringify=function l(o,h){if(typeof o=="string")return o;if(Array.isArray(o)){var p="";return o.forEach(function(M){p+=l(M,h)}),p}var u={type:o.type,content:l(o.content,h),tag:"span",classes:["token",o.type],attributes:{},language:h},x=o.alias;x&&(Array.isArray(x)?Array.prototype.push.apply(u.classes,x):u.classes.push(x)),i.hooks.run("wrap",u);var A="";for(var b in u.attributes)A+=" "+b+'="'+(u.attributes[b]||"").replace(/"/g,"&quot;")+'"';return"<"+u.tag+' class="'+u.classes.join(" ")+'"'+A+">"+u.content+"</"+u.tag+">"};function S(l,o,h,p){l.lastIndex=o;var u=l.exec(h);if(u&&p&&u[1]){var x=u[1].length;u.index+=x,u[0]=u[0].slice(x)}return u}function R(l,o,h,p,u,x){for(var A in h)if(!(!h.hasOwnProperty(A)||!h[A])){var b=h[A];b=Array.isArray(b)?b:[b];for(var M=0;M<b.length;++M){if(x&&x.cause==A+","+M)return;var W=b[M],X=W.inside,ve=!!W.lookbehind,we=!!W.greedy,Be=W.alias;if(we&&!W.pattern.global){var We=W.pattern.toString().match(/[imsuy]*$/)[0];W.pattern=RegExp(W.pattern.source,We+"g")}for(var ke=W.pattern||W,G=p.next,$=u;G!==o.tail&&!(x&&$>=x.reach);$+=G.value.length,G=G.next){var ne=G.value;if(o.length>l.length)return;if(!(ne instanceof y)){var re=1,K;if(we){if(K=S(ke,$,l,ve),!K||K.index>=l.length)break;var ie=K.index,Ge=K.index+K[0].length,J=$;for(J+=G.value.length;ie>=J;)G=G.next,J+=G.value.length;if(J-=G.value.length,$=J,G.value instanceof y)continue;for(var se=G;se!==o.tail&&(J<Ge||typeof se.value=="string");se=se.next)re++,J+=se.value.length;re--,ne=l.slice($,J),K.index-=$}else if(K=S(ke,0,ne,ve),!K)continue;var ie=K.index,oe=K[0],de=ne.slice(0,ie),je=ne.slice(ie+oe.length),he=$+ne.length;x&&he>x.reach&&(x.reach=he);var le=G.prev;de&&(le=j(o,le,de),$+=de.length),F(o,le,re);var Ve=new y(A,X?i.tokenize(oe,X):oe,Be,oe);if(G=j(o,le,Ve),je&&j(o,G,je),re>1){var me={cause:A+","+M,reach:he};R(l,o,h,G.prev,$,me),x&&me.reach>x.reach&&(x.reach=me.reach)}}}}}}function k(){var l={value:null,prev:null,next:null},o={value:null,prev:l,next:null};l.next=o,this.head=l,this.tail=o,this.length=0}function j(l,o,h){var p=o.next,u={value:h,prev:o,next:p};return o.next=u,p.prev=u,l.length++,u}function F(l,o,h){for(var p=o.next,u=0;u<h&&p!==l.tail;u++)p=p.next;o.next=p,p.prev=o,l.length-=u}function T(l){for(var o=[],h=l.head.next;h!==l.tail;)o.push(h.value),h=h.next;return o}if(!r.document)return r.addEventListener&&(i.disableWorkerMessageHandler||r.addEventListener("message",function(l){var o=JSON.parse(l.data),h=o.language,p=o.code,u=o.immediateClose;r.postMessage(i.highlight(p,i.languages[h],h)),u&&r.close()},!1)),i;var I=i.util.currentScript();I&&(i.filename=I.src,I.hasAttribute("data-manual")&&(i.manual=!0));function L(){i.manual||i.highlightAll()}if(!i.manual){var H=document.readyState;H==="loading"||H==="interactive"&&I&&I.defer?document.addEventListener("DOMContentLoaded",L):window.requestAnimationFrame?window.requestAnimationFrame(L):window.setTimeout(L,16)}return i})(t);s.exports&&(s.exports=n),typeof Te<"u"&&(Te.Prism=n),n.languages.markup={comment:{pattern:/<!--(?:(?!<!--)[\s\S])*?-->/,greedy:!0},prolog:{pattern:/<\?[\s\S]+?\?>/,greedy:!0},doctype:{pattern:/<!DOCTYPE(?:[^>"'[\]]|"[^"]*"|'[^']*')+(?:\[(?:[^<"'\]]|"[^"]*"|'[^']*'|<(?!!--)|<!--(?:[^-]|-(?!->))*-->)*\]\s*)?>/i,greedy:!0,inside:{"internal-subset":{pattern:/(^[^\[]*\[)[\s\S]+(?=\]>$)/,lookbehind:!0,greedy:!0,inside:null},string:{pattern:/"[^"]*"|'[^']*'/,greedy:!0},punctuation:/^<!|>$|[[\]]/,"doctype-tag":/^DOCTYPE/i,name:/[^\s<>'"]+/}},cdata:{pattern:/<!\[CDATA\[[\s\S]*?\]\]>/i,greedy:!0},tag:{pattern:/<\/?(?!\d)[^\s>\/=$<%]+(?:\s(?:\s*[^\s>\/=]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s'">=]+(?=[\s>]))|(?=[\s/>])))+)?\s*\/?>/,greedy:!0,inside:{tag:{pattern:/^<\/?[^\s>\/]+/,inside:{punctuation:/^<\/?/,namespace:/^[^\s>\/:]+:/}},"special-attr":[],"attr-value":{pattern:/=\s*(?:"[^"]*"|'[^']*'|[^\s'">=]+)/,inside:{punctuation:[{pattern:/^=/,alias:"attr-equals"},{pattern:/^(\s*)["']|["']$/,lookbehind:!0}]}},punctuation:/\/?>/,"attr-name":{pattern:/[^\s>\/]+/,inside:{namespace:/^[^\s>\/:]+:/}}}},entity:[{pattern:/&[\da-z]{1,8};/i,alias:"named-entity"},/&#x?[\da-f]{1,8};/i]},n.languages.markup.tag.inside["attr-value"].inside.entity=n.languages.markup.entity,n.languages.markup.doctype.inside["internal-subset"].inside=n.languages.markup,n.hooks.add("wrap",function(r){r.type==="entity"&&(r.attributes.title=r.content.replace(/&amp;/,"&"))}),Object.defineProperty(n.languages.markup.tag,"addInlined",{value:function(d,c){var g={};g["language-"+c]={pattern:/(^<!\[CDATA\[)[\s\S]+?(?=\]\]>$)/i,lookbehind:!0,inside:n.languages[c]},g.cdata=/^<!\[CDATA\[|\]\]>$/i;var i={"included-cdata":{pattern:/<!\[CDATA\[[\s\S]*?\]\]>/i,inside:g}};i["language-"+c]={pattern:/[\s\S]+/,inside:n.languages[c]};var y={};y[d]={pattern:RegExp(/(<__[^>]*>)(?:<!\[CDATA\[(?:[^\]]|\](?!\]>))*\]\]>|(?!<!\[CDATA\[)[\s\S])*?(?=<\/__>)/.source.replace(/__/g,function(){return d}),"i"),lookbehind:!0,greedy:!0,inside:i},n.languages.insertBefore("markup","cdata",y)}}),Object.defineProperty(n.languages.markup.tag,"addAttribute",{value:function(r,d){n.languages.markup.tag.inside["special-attr"].push({pattern:RegExp(/(^|["'\s])/.source+"(?:"+r+")"+/\s*=\s*(?:"[^"]*"|'[^']*'|[^\s'">=]+(?=[\s>]))/.source,"i"),lookbehind:!0,inside:{"attr-name":/^[^\s=]+/,"attr-value":{pattern:/=[\s\S]+/,inside:{value:{pattern:/(^=\s*(["']|(?!["'])))\S[\s\S]*(?=\2$)/,lookbehind:!0,alias:[d,"language-"+d],inside:n.languages[d]},punctuation:[{pattern:/^=/,alias:"attr-equals"},/"|'/]}}}})}}),n.languages.html=n.languages.markup,n.languages.mathml=n.languages.markup,n.languages.svg=n.languages.markup,n.languages.xml=n.languages.extend("markup",{}),n.languages.ssml=n.languages.xml,n.languages.atom=n.languages.xml,n.languages.rss=n.languages.xml,(function(r){var d=/(?:"(?:\\(?:\r\n|[\s\S])|[^"\\\r\n])*"|'(?:\\(?:\r\n|[\s\S])|[^'\\\r\n])*')/;r.languages.css={comment:/\/\*[\s\S]*?\*\//,atrule:{pattern:RegExp("@[\\w-](?:"+/[^;{\s"']|\s+(?!\s)/.source+"|"+d.source+")*?"+/(?:;|(?=\s*\{))/.source),inside:{rule:/^@[\w-]+/,"selector-function-argument":{pattern:/(\bselector\s*\(\s*(?![\s)]))(?:[^()\s]|\s+(?![\s)])|\((?:[^()]|\([^()]*\))*\))+(?=\s*\))/,lookbehind:!0,alias:"selector"},keyword:{pattern:/(^|[^\w-])(?:and|not|only|or)(?![\w-])/,lookbehind:!0}}},url:{pattern:RegExp("\\burl\\((?:"+d.source+"|"+/(?:[^\\\r\n()"']|\\[\s\S])*/.source+")\\)","i"),greedy:!0,inside:{function:/^url/i,punctuation:/^\(|\)$/,string:{pattern:RegExp("^"+d.source+"$"),alias:"url"}}},selector:{pattern:RegExp(`(^|[{}\\s])[^{}\\s](?:[^{};"'\\s]|\\s+(?![\\s{])|`+d.source+")*(?=\\s*\\{)"),lookbehind:!0},string:{pattern:d,greedy:!0},property:{pattern:/(^|[^-\w\xA0-\uFFFF])(?!\s)[-_a-z\xA0-\uFFFF](?:(?!\s)[-\w\xA0-\uFFFF])*(?=\s*:)/i,lookbehind:!0},important:/!important\b/i,function:{pattern:/(^|[^-a-z0-9])[-a-z0-9]+(?=\()/i,lookbehind:!0},punctuation:/[(){};:,]/},r.languages.css.atrule.inside.rest=r.languages.css;var c=r.languages.markup;c&&(c.tag.addInlined("style","css"),c.tag.addAttribute("style","css"))})(n),n.languages.clike={comment:[{pattern:/(^|[^\\])\/\*[\s\S]*?(?:\*\/|$)/,lookbehind:!0,greedy:!0},{pattern:/(^|[^\\:])\/\/.*/,lookbehind:!0,greedy:!0}],string:{pattern:/(["'])(?:\\(?:\r\n|[\s\S])|(?!\1)[^\\\r\n])*\1/,greedy:!0},"class-name":{pattern:/(\b(?:class|extends|implements|instanceof|interface|new|trait)\s+|\bcatch\s+\()[\w.\\]+/i,lookbehind:!0,inside:{punctuation:/[.\\]/}},keyword:/\b(?:break|catch|continue|do|else|finally|for|function|if|in|instanceof|new|null|return|throw|try|while)\b/,boolean:/\b(?:false|true)\b/,function:/\b\w+(?=\()/,number:/\b0x[\da-f]+\b|(?:\b\d+(?:\.\d*)?|\B\.\d+)(?:e[+-]?\d+)?/i,operator:/[<>]=?|[!=]=?=?|--?|\+\+?|&&?|\|\|?|[?*/~^%]/,punctuation:/[{}[\];(),.:]/},n.languages.javascript=n.languages.extend("clike",{"class-name":[n.languages.clike["class-name"],{pattern:/(^|[^$\w\xA0-\uFFFF])(?!\s)[_$A-Z\xA0-\uFFFF](?:(?!\s)[$\w\xA0-\uFFFF])*(?=\.(?:constructor|prototype))/,lookbehind:!0}],keyword:[{pattern:/((?:^|\})\s*)catch\b/,lookbehind:!0},{pattern:/(^|[^.]|\.\.\.\s*)\b(?:as|assert(?=\s*\{)|async(?=\s*(?:function\b|\(|[$\w\xA0-\uFFFF]|$))|await|break|case|class|const|continue|debugger|default|delete|do|else|enum|export|extends|finally(?=\s*(?:\{|$))|for|from(?=\s*(?:['"]|$))|function|(?:get|set)(?=\s*(?:[#\[$\w\xA0-\uFFFF]|$))|if|implements|import|in|instanceof|interface|let|new|null|of|package|private|protected|public|return|static|super|switch|this|throw|try|typeof|undefined|var|void|while|with|yield)\b/,lookbehind:!0}],function:/#?(?!\s)[_$a-zA-Z\xA0-\uFFFF](?:(?!\s)[$\w\xA0-\uFFFF])*(?=\s*(?:\.\s*(?:apply|bind|call)\s*)?\()/,number:{pattern:RegExp(/(^|[^\w$])/.source+"(?:"+(/NaN|Infinity/.source+"|"+/0[bB][01]+(?:_[01]+)*n?/.source+"|"+/0[oO][0-7]+(?:_[0-7]+)*n?/.source+"|"+/0[xX][\dA-Fa-f]+(?:_[\dA-Fa-f]+)*n?/.source+"|"+/\d+(?:_\d+)*n/.source+"|"+/(?:\d+(?:_\d+)*(?:\.(?:\d+(?:_\d+)*)?)?|\.\d+(?:_\d+)*)(?:[Ee][+-]?\d+(?:_\d+)*)?/.source)+")"+/(?![\w$])/.source),lookbehind:!0},operator:/--|\+\+|\*\*=?|=>|&&=?|\|\|=?|[!=]==|<<=?|>>>?=?|[-+*/%&|^!=<>]=?|\.{3}|\?\?=?|\?\.?|[~:]/}),n.languages.javascript["class-name"][0].pattern=/(\b(?:class|extends|implements|instanceof|interface|new)\s+)[\w.\\]+/,n.languages.insertBefore("javascript","keyword",{regex:{pattern:RegExp(/((?:^|[^$\w\xA0-\uFFFF."'\])\s]|\b(?:return|yield))\s*)/.source+/\//.source+"(?:"+/(?:\[(?:[^\]\\\r\n]|\\.)*\]|\\.|[^/\\\[\r\n])+\/[dgimyus]{0,7}/.source+"|"+/(?:\[(?:[^[\]\\\r\n]|\\.|\[(?:[^[\]\\\r\n]|\\.|\[(?:[^[\]\\\r\n]|\\.)*\])*\])*\]|\\.|[^/\\\[\r\n])+\/[dgimyus]{0,7}v[dgimyus]{0,7}/.source+")"+/(?=(?:\s|\/\*(?:[^*]|\*(?!\/))*\*\/)*(?:$|[\r\n,.;:})\]]|\/\/))/.source),lookbehind:!0,greedy:!0,inside:{"regex-source":{pattern:/^(\/)[\s\S]+(?=\/[a-z]*$)/,lookbehind:!0,alias:"language-regex",inside:n.languages.regex},"regex-delimiter":/^\/|\/$/,"regex-flags":/^[a-z]+$/}},"function-variable":{pattern:/#?(?!\s)[_$a-zA-Z\xA0-\uFFFF](?:(?!\s)[$\w\xA0-\uFFFF])*(?=\s*[=:]\s*(?:async\s*)?(?:\bfunction\b|(?:\((?:[^()]|\([^()]*\))*\)|(?!\s)[_$a-zA-Z\xA0-\uFFFF](?:(?!\s)[$\w\xA0-\uFFFF])*)\s*=>))/,alias:"function"},parameter:[{pattern:/(function(?:\s+(?!\s)[_$a-zA-Z\xA0-\uFFFF](?:(?!\s)[$\w\xA0-\uFFFF])*)?\s*\(\s*)(?!\s)(?:[^()\s]|\s+(?![\s)])|\([^()]*\))+(?=\s*\))/,lookbehind:!0,inside:n.languages.javascript},{pattern:/(^|[^$\w\xA0-\uFFFF])(?!\s)[_$a-z\xA0-\uFFFF](?:(?!\s)[$\w\xA0-\uFFFF])*(?=\s*=>)/i,lookbehind:!0,inside:n.languages.javascript},{pattern:/(\(\s*)(?!\s)(?:[^()\s]|\s+(?![\s)])|\([^()]*\))+(?=\s*\)\s*=>)/,lookbehind:!0,inside:n.languages.javascript},{pattern:/((?:\b|\s|^)(?!(?:as|async|await|break|case|catch|class|const|continue|debugger|default|delete|do|else|enum|export|extends|finally|for|from|function|get|if|implements|import|in|instanceof|interface|let|new|null|of|package|private|protected|public|return|set|static|super|switch|this|throw|try|typeof|undefined|var|void|while|with|yield)(?![$\w\xA0-\uFFFF]))(?:(?!\s)[_$a-zA-Z\xA0-\uFFFF](?:(?!\s)[$\w\xA0-\uFFFF])*\s*)\(\s*|\]\s*\(\s*)(?!\s)(?:[^()\s]|\s+(?![\s)])|\([^()]*\))+(?=\s*\)\s*\{)/,lookbehind:!0,inside:n.languages.javascript}],constant:/\b[A-Z](?:[A-Z_]|\dx?)*\b/}),n.languages.insertBefore("javascript","string",{hashbang:{pattern:/^#!.*/,greedy:!0,alias:"comment"},"template-string":{pattern:/`(?:\\[\s\S]|\$\{(?:[^{}]|\{(?:[^{}]|\{[^}]*\})*\})+\}|(?!\$\{)[^\\`])*`/,greedy:!0,inside:{"template-punctuation":{pattern:/^`|`$/,alias:"string"},interpolation:{pattern:/((?:^|[^\\])(?:\\{2})*)\$\{(?:[^{}]|\{(?:[^{}]|\{[^}]*\})*\})+\}/,lookbehind:!0,inside:{"interpolation-punctuation":{pattern:/^\$\{|\}$/,alias:"punctuation"},rest:n.languages.javascript}},string:/[\s\S]+/}},"string-property":{pattern:/((?:^|[,{])[ \t]*)(["'])(?:\\(?:\r\n|[\s\S])|(?!\2)[^\\\r\n])*\2(?=\s*:)/m,lookbehind:!0,greedy:!0,alias:"property"}}),n.languages.insertBefore("javascript","operator",{"literal-property":{pattern:/((?:^|[,{])[ \t]*)(?!\s)[_$a-zA-Z\xA0-\uFFFF](?:(?!\s)[$\w\xA0-\uFFFF])*(?=\s*:)/m,lookbehind:!0,alias:"property"}}),n.languages.markup&&(n.languages.markup.tag.addInlined("script","javascript"),n.languages.markup.tag.addAttribute(/on(?:abort|blur|change|click|composition(?:end|start|update)|dblclick|error|focus(?:in|out)?|key(?:down|up)|load|mouse(?:down|enter|leave|move|out|over|up)|reset|resize|scroll|select|slotchange|submit|unload|wheel)/.source,"javascript")),n.languages.js=n.languages.javascript,(function(){if(typeof n>"u"||typeof document>"u")return;Element.prototype.matches||(Element.prototype.matches=Element.prototype.msMatchesSelector||Element.prototype.webkitMatchesSelector);var r="Loading…",d=function(I,L){return"✖ Error "+I+" while fetching file: "+L},c="✖ Error: File does not exist or is empty",g={js:"javascript",py:"python",rb:"ruby",ps1:"powershell",psm1:"powershell",sh:"bash",bat:"batch",h:"c",tex:"latex"},i="data-src-status",y="loading",S="loaded",R="failed",k="pre[data-src]:not(["+i+'="'+S+'"]):not(['+i+'="'+y+'"])';function j(I,L,H){var l=new XMLHttpRequest;l.open("GET",I,!0),l.onreadystatechange=function(){l.readyState==4&&(l.status<400&&l.responseText?L(l.responseText):l.status>=400?H(d(l.status,l.statusText)):H(c))},l.send(null)}function F(I){var L=/^\s*(\d+)\s*(?:(,)\s*(?:(\d+)\s*)?)?$/.exec(I||"");if(L){var H=Number(L[1]),l=L[2],o=L[3];return l?o?[H,Number(o)]:[H,void 0]:[H,H]}}n.hooks.add("before-highlightall",function(I){I.selector+=", "+k}),n.hooks.add("before-sanity-check",function(I){var L=I.element;if(L.matches(k)){I.code="",L.setAttribute(i,y);var H=L.appendChild(document.createElement("CODE"));H.textContent=r;var l=L.getAttribute("data-src"),o=I.language;if(o==="none"){var h=(/\.(\w+)$/.exec(l)||[,"none"])[1];o=g[h]||h}n.util.setLanguage(H,o),n.util.setLanguage(L,o);var p=n.plugins.autoloader;p&&p.loadLanguages(o),j(l,function(u){L.setAttribute(i,S);var x=F(L.getAttribute("data-range"));if(x){var A=u.split(/\r\n?|\n/g),b=x[0],M=x[1]==null?A.length:x[1];b<0&&(b+=A.length),b=Math.max(0,Math.min(b-1,A.length)),M<0&&(M+=A.length),M=Math.max(0,Math.min(M,A.length)),u=A.slice(b,M).join(`
`),L.hasAttribute("data-start")||L.setAttribute("data-start",String(b+1))}H.textContent=u,n.highlightElement(H)},function(u){L.setAttribute(i,R),H.textContent=u})}}),n.plugins.fileHighlight={highlight:function(L){for(var H=(L||document).querySelectorAll(k),l=0,o;o=H[l++];)n.highlightElement(o)}};var T=!1;n.fileHighlight=function(){T||(console.warn("Prism.fileHighlight is deprecated. Use `Prism.plugins.fileHighlight.highlight` instead."),T=!0),n.plugins.fileHighlight.highlight.apply(this,arguments)}})()})(pe)),pe.exports}var rt=at();const ue=Ue(rt);var Ne={},Ee;function it(){return Ee||(Ee=1,Prism.languages.python={comment:{pattern:/(^|[^\\])#.*/,lookbehind:!0,greedy:!0},"string-interpolation":{pattern:/(?:f|fr|rf)(?:("""|''')[\s\S]*?\1|("|')(?:\\.|(?!\2)[^\\\r\n])*\2)/i,greedy:!0,inside:{interpolation:{pattern:/((?:^|[^{])(?:\{\{)*)\{(?!\{)(?:[^{}]|\{(?!\{)(?:[^{}]|\{(?!\{)(?:[^{}])+\})+\})+\}/,lookbehind:!0,inside:{"format-spec":{pattern:/(:)[^:(){}]+(?=\}$)/,lookbehind:!0},"conversion-option":{pattern:/![sra](?=[:}]$)/,alias:"punctuation"},rest:null}},string:/[\s\S]+/}},"triple-quoted-string":{pattern:/(?:[rub]|br|rb)?("""|''')[\s\S]*?\1/i,greedy:!0,alias:"string"},string:{pattern:/(?:[rub]|br|rb)?("|')(?:\\.|(?!\1)[^\\\r\n])*\1/i,greedy:!0},function:{pattern:/((?:^|\s)def[ \t]+)[a-zA-Z_]\w*(?=\s*\()/g,lookbehind:!0},"class-name":{pattern:/(\bclass\s+)\w+/i,lookbehind:!0},decorator:{pattern:/(^[\t ]*)@\w+(?:\.\w+)*/m,lookbehind:!0,alias:["annotation","punctuation"],inside:{punctuation:/\./}},keyword:/\b(?:_(?=\s*:)|and|as|assert|async|await|break|case|class|continue|def|del|elif|else|except|exec|finally|for|from|global|if|import|in|is|lambda|match|nonlocal|not|or|pass|print|raise|return|try|while|with|yield)\b/,builtin:/\b(?:__import__|abs|all|any|apply|ascii|basestring|bin|bool|buffer|bytearray|bytes|callable|chr|classmethod|cmp|coerce|compile|complex|delattr|dict|dir|divmod|enumerate|eval|execfile|file|filter|float|format|frozenset|getattr|globals|hasattr|hash|help|hex|id|input|int|intern|isinstance|issubclass|iter|len|list|locals|long|map|max|memoryview|min|next|object|oct|open|ord|pow|property|range|raw_input|reduce|reload|repr|reversed|round|set|setattr|slice|sorted|staticmethod|str|sum|super|tuple|type|unichr|unicode|vars|xrange|zip)\b/,boolean:/\b(?:False|None|True)\b/,number:/\b0(?:b(?:_?[01])+|o(?:_?[0-7])+|x(?:_?[a-f0-9])+)\b|(?:\b\d+(?:_\d+)*(?:\.(?:\d+(?:_\d+)*)?)?|\B\.\d+(?:_\d+)*)(?:e[+-]?\d+(?:_\d+)*)?j?(?!\w)/i,operator:/[-+%=]=?|!=|:=|\*\*?=?|\/\/?=?|<[<=>]?|>[=>]?|[&|^~]/,punctuation:/[{}[\];(),.:]/},Prism.languages.python["string-interpolation"].inside.interpolation.inside.rest=Prism.languages.python,Prism.languages.py=Prism.languages.python),Ne}it();(function(s){var t="\\b(?:BASH|BASHOPTS|BASH_ALIASES|BASH_ARGC|BASH_ARGV|BASH_CMDS|BASH_COMPLETION_COMPAT_DIR|BASH_LINENO|BASH_REMATCH|BASH_SOURCE|BASH_VERSINFO|BASH_VERSION|COLORTERM|COLUMNS|COMP_WORDBREAKS|DBUS_SESSION_BUS_ADDRESS|DEFAULTS_PATH|DESKTOP_SESSION|DIRSTACK|DISPLAY|EUID|GDMSESSION|GDM_LANG|GNOME_KEYRING_CONTROL|GNOME_KEYRING_PID|GPG_AGENT_INFO|GROUPS|HISTCONTROL|HISTFILE|HISTFILESIZE|HISTSIZE|HOME|HOSTNAME|HOSTTYPE|IFS|INSTANCE|JOB|LANG|LANGUAGE|LC_ADDRESS|LC_ALL|LC_IDENTIFICATION|LC_MEASUREMENT|LC_MONETARY|LC_NAME|LC_NUMERIC|LC_PAPER|LC_TELEPHONE|LC_TIME|LESSCLOSE|LESSOPEN|LINES|LOGNAME|LS_COLORS|MACHTYPE|MAILCHECK|MANDATORY_PATH|NO_AT_BRIDGE|OLDPWD|OPTERR|OPTIND|ORBIT_SOCKETDIR|OSTYPE|PAPERSIZE|PATH|PIPESTATUS|PPID|PS1|PS2|PS3|PS4|PWD|RANDOM|REPLY|SECONDS|SELINUX_INIT|SESSION|SESSIONTYPE|SESSION_MANAGER|SHELL|SHELLOPTS|SHLVL|SSH_AUTH_SOCK|TERM|UID|UPSTART_EVENTS|UPSTART_INSTANCE|UPSTART_JOB|UPSTART_SESSION|USER|WINDOWID|XAUTHORITY|XDG_CONFIG_DIRS|XDG_CURRENT_DESKTOP|XDG_DATA_DIRS|XDG_GREETER_DATA_DIR|XDG_MENU_PREFIX|XDG_RUNTIME_DIR|XDG_SEAT|XDG_SEAT_PATH|XDG_SESSION_DESKTOP|XDG_SESSION_ID|XDG_SESSION_PATH|XDG_SESSION_TYPE|XDG_VTNR|XMODIFIERS)\\b",n={pattern:/(^(["']?)\w+\2)[ \t]+\S.*/,lookbehind:!0,alias:"punctuation",inside:null},r={bash:n,environment:{pattern:RegExp("\\$"+t),alias:"constant"},variable:[{pattern:/\$?\(\([\s\S]+?\)\)/,greedy:!0,inside:{variable:[{pattern:/(^\$\(\([\s\S]+)\)\)/,lookbehind:!0},/^\$\(\(/],number:/\b0x[\dA-Fa-f]+\b|(?:\b\d+(?:\.\d*)?|\B\.\d+)(?:[Ee]-?\d+)?/,operator:/--|\+\+|\*\*=?|<<=?|>>=?|&&|\|\||[=!+\-*/%<>^&|]=?|[?~:]/,punctuation:/\(\(?|\)\)?|,|;/}},{pattern:/\$\((?:\([^)]+\)|[^()])+\)|`[^`]+`/,greedy:!0,inside:{variable:/^\$\(|^`|\)$|`$/}},{pattern:/\$\{[^}]+\}/,greedy:!0,inside:{operator:/:[-=?+]?|[!\/]|##?|%%?|\^\^?|,,?/,punctuation:/[\[\]]/,environment:{pattern:RegExp("(\\{)"+t),lookbehind:!0,alias:"constant"}}},/\$(?:\w+|[#?*!@$])/],entity:/\\(?:[abceEfnrtv\\"]|O?[0-7]{1,3}|U[0-9a-fA-F]{8}|u[0-9a-fA-F]{4}|x[0-9a-fA-F]{1,2})/};s.languages.bash={shebang:{pattern:/^#!\s*\/.*/,alias:"important"},comment:{pattern:/(^|[^"{\\$])#.*/,lookbehind:!0},"function-name":[{pattern:/(\bfunction\s+)[\w-]+(?=(?:\s*\(?:\s*\))?\s*\{)/,lookbehind:!0,alias:"function"},{pattern:/\b[\w-]+(?=\s*\(\s*\)\s*\{)/,alias:"function"}],"for-or-select":{pattern:/(\b(?:for|select)\s+)\w+(?=\s+in\s)/,alias:"variable",lookbehind:!0},"assign-left":{pattern:/(^|[\s;|&]|[<>]\()\w+(?:\.\w+)*(?=\+?=)/,inside:{environment:{pattern:RegExp("(^|[\\s;|&]|[<>]\\()"+t),lookbehind:!0,alias:"constant"}},alias:"variable",lookbehind:!0},parameter:{pattern:/(^|\s)-{1,2}(?:\w+:[+-]?)?\w+(?:\.\w+)*(?=[=\s]|$)/,alias:"variable",lookbehind:!0},string:[{pattern:/((?:^|[^<])<<-?\s*)(\w+)\s[\s\S]*?(?:\r?\n|\r)\2/,lookbehind:!0,greedy:!0,inside:r},{pattern:/((?:^|[^<])<<-?\s*)(["'])(\w+)\2\s[\s\S]*?(?:\r?\n|\r)\3/,lookbehind:!0,greedy:!0,inside:{bash:n}},{pattern:/(^|[^\\](?:\\\\)*)"(?:\\[\s\S]|\$\([^)]+\)|\$(?!\()|`[^`]+`|[^"\\`$])*"/,lookbehind:!0,greedy:!0,inside:r},{pattern:/(^|[^$\\])'[^']*'/,lookbehind:!0,greedy:!0},{pattern:/\$'(?:[^'\\]|\\[\s\S])*'/,greedy:!0,inside:{entity:r.entity}}],environment:{pattern:RegExp("\\$?"+t),alias:"constant"},variable:r.variable,function:{pattern:/(^|[\s;|&]|[<>]\()(?:add|apropos|apt|apt-cache|apt-get|aptitude|aspell|automysqlbackup|awk|basename|bash|bc|bconsole|bg|bzip2|cal|cargo|cat|cfdisk|chgrp|chkconfig|chmod|chown|chroot|cksum|clear|cmp|column|comm|composer|cp|cron|crontab|csplit|curl|cut|date|dc|dd|ddrescue|debootstrap|df|diff|diff3|dig|dir|dircolors|dirname|dirs|dmesg|docker|docker-compose|du|egrep|eject|env|ethtool|expand|expect|expr|fdformat|fdisk|fg|fgrep|file|find|fmt|fold|format|free|fsck|ftp|fuser|gawk|git|gparted|grep|groupadd|groupdel|groupmod|groups|grub-mkconfig|gzip|halt|head|hg|history|host|hostname|htop|iconv|id|ifconfig|ifdown|ifup|import|install|ip|java|jobs|join|kill|killall|less|link|ln|locate|logname|logrotate|look|lpc|lpr|lprint|lprintd|lprintq|lprm|ls|lsof|lynx|make|man|mc|mdadm|mkconfig|mkdir|mke2fs|mkfifo|mkfs|mkisofs|mknod|mkswap|mmv|more|most|mount|mtools|mtr|mutt|mv|nano|nc|netstat|nice|nl|node|nohup|notify-send|npm|nslookup|op|open|parted|passwd|paste|pathchk|ping|pkill|pnpm|podman|podman-compose|popd|pr|printcap|printenv|ps|pushd|pv|quota|quotacheck|quotactl|ram|rar|rcp|reboot|remsync|rename|renice|rev|rm|rmdir|rpm|rsync|scp|screen|sdiff|sed|sendmail|seq|service|sftp|sh|shellcheck|shuf|shutdown|sleep|slocate|sort|split|ssh|stat|strace|su|sudo|sum|suspend|swapon|sync|sysctl|tac|tail|tar|tee|time|timeout|top|touch|tr|traceroute|tsort|tty|umount|uname|unexpand|uniq|units|unrar|unshar|unzip|update-grub|uptime|useradd|userdel|usermod|users|uudecode|uuencode|v|vcpkg|vdir|vi|vim|virsh|vmstat|wait|watch|wc|wget|whereis|which|who|whoami|write|xargs|xdg-open|yarn|yes|zenity|zip|zsh|zypper)(?=$|[)\s;|&])/,lookbehind:!0},keyword:{pattern:/(^|[\s;|&]|[<>]\()(?:case|do|done|elif|else|esac|fi|for|function|if|in|select|then|until|while)(?=$|[)\s;|&])/,lookbehind:!0},builtin:{pattern:/(^|[\s;|&]|[<>]\()(?:\.|:|alias|bind|break|builtin|caller|cd|command|continue|declare|echo|enable|eval|exec|exit|export|getopts|hash|help|let|local|logout|mapfile|printf|pwd|read|readarray|readonly|return|set|shift|shopt|source|test|times|trap|type|typeset|ulimit|umask|unalias|unset)(?=$|[)\s;|&])/,lookbehind:!0,alias:"class-name"},boolean:{pattern:/(^|[\s;|&]|[<>]\()(?:false|true)(?=$|[)\s;|&])/,lookbehind:!0},"file-descriptor":{pattern:/\B&\d\b/,alias:"important"},operator:{pattern:/\d?<>|>\||\+=|=[=~]?|!=?|<<[<-]?|[&\d]?>>|\d[<>]&?|[<>][&=]?|&[>&]?|\|[&|]?/,inside:{"file-descriptor":{pattern:/^\d/,alias:"important"}}},punctuation:/\$?\(\(?|\)\)?|\.\.|[{}[\];\\]/,number:{pattern:/(^|\s)(?:[1-9]\d*|0)(?:[.,]\d+)?\b/,lookbehind:!0}},n.inside=s.languages.bash;for(var d=["comment","function-name","for-or-select","assign-left","parameter","string","environment","function","keyword","builtin","boolean","file-descriptor","operator","punctuation","number"],c=r.variable[1].inside,g=0;g<d.length;g++)c[d[g]]=s.languages.bash[d[g]];s.languages.sh=s.languages.bash,s.languages.shell=s.languages.bash})(Prism);function xe({text:s,label:t="Copy",className:n="",title:r}){const[d,c]=E.useState(!1),g=async i=>{i.stopPropagation();const y=typeof s=="function"?s():s;await $e(y)&&(c(!0),setTimeout(()=>c(!1),1400))};return e.jsx("button",{type:"button",className:`btn ${n} ${d?"is-done":""}`,onClick:g,title:r||t,children:d?"Copied ✓":t})}function Y({code:s,lang:t="python",title:n,maxLines:r=30,note:d}){const c=s.replace(/\n+$/,""),g=c.split(`
`).length,i=g>r+6,[y,S]=E.useState(!i),R=E.useMemo(()=>{const k=ue.languages[t]||ue.languages.python;return ue.highlight(c,k,t)},[c,t]);return e.jsxs("div",{className:"code",children:[e.jsxs("div",{className:"code-head",children:[e.jsx("span",{className:"code-title",children:n||(t==="bash"?"terminal":"python")}),e.jsxs("span",{className:"code-meta",children:[g," lines"]}),e.jsx(xe,{text:c+`
`,label:"Copy",className:"btn-code"})]}),d&&e.jsx("div",{className:"code-note",children:d}),e.jsx("pre",{className:`code-pre ${y?"":"is-collapsed"}`,style:y?void 0:{maxHeight:`${r*1.6}em`},children:e.jsx("code",{className:`language-${t}`,dangerouslySetInnerHTML:{__html:R}})}),i&&e.jsx("button",{type:"button",className:"code-more",onClick:()=>S(!y),children:y?"Show less":`Show all ${g} lines (Copy always copies everything)`})]})}function w({id:s,title:t,maxLines:n,note:r}){const d=Z[s];return e.jsx(Y,{code:d.code,title:t||d.title,maxLines:n,note:r})}function a({k:s,children:t}){const n=_e[s],r=E.useRef(null),[d,c]=E.useState(!1),[g,i]=E.useState(!1);return E.useEffect(()=>{if(!d)return;const y=r.current?.getBoundingClientRect();y&&i(y.left+320>window.innerWidth);const S=R=>!r.current?.contains(R.target)&&c(!1);return document.addEventListener("pointerdown",S),()=>document.removeEventListener("pointerdown",S)},[d]),n?e.jsxs("span",{ref:r,className:"term",tabIndex:0,onMouseEnter:()=>c(!0),onMouseLeave:()=>c(!1),onFocus:()=>c(!0),onBlur:()=>c(!1),onClick:()=>c(!0),children:[t||n[0],d&&e.jsxs("span",{className:`term-pop ${g?"is-right":""}`,role:"tooltip",children:[e.jsx("strong",{children:n[0]}),n[1]]})]}):e.jsx(e.Fragment,{children:t})}function V({type:s="tip",title:t,children:n}){const r={tip:"✓",warn:"!",info:"i",exam:"★"};return e.jsxs("div",{className:`callout callout-${s}`,children:[e.jsx("span",{className:"callout-icon","aria-hidden":"true",children:r[s]}),e.jsxs("div",{children:[t&&e.jsx("div",{className:"callout-title",children:t}),e.jsx("div",{className:"callout-body",children:n})]})]})}function P({head:s,rows:t,className:n=""}){return e.jsx("div",{className:"table-wrap",children:e.jsxs("table",{className:n,children:[s&&e.jsx("thead",{children:e.jsx("tr",{children:s.map((r,d)=>e.jsx("th",{children:r},d))})}),e.jsx("tbody",{children:t.map((r,d)=>e.jsx("tr",{children:r.map((c,g)=>e.jsx("td",{children:c},g))},d))})]})})}function U({rows:s}){return e.jsx(P,{className:"settings",head:["Setting","What it means (plain English)","Try"],rows:s.map(([t,n,r])=>[e.jsx("code",{children:t},"n"),n,r])})}function z({rows:s}){return e.jsx(P,{className:"fns",head:["Function","What it does","Gives back"],rows:s.map(([t,n,r])=>[e.jsx("code",{children:t},"c"),n,r])})}function O({id:s,children:t}){const n=fe[s];return e.jsxs("div",{className:"recipe",children:[e.jsxs("div",{className:"recipe-top",children:[e.jsxs("div",{children:[e.jsx("div",{className:"recipe-kicker",children:"Full working script · tested"}),e.jsx("div",{className:"recipe-title",children:n.title}),e.jsxs("div",{className:"recipe-sub",children:[n.blocks.length," blocks · ",Gn(s)," lines · paste into one cell or download the notebook"]})]}),e.jsxs("div",{className:"recipe-actions",children:[e.jsx(xe,{text:()=>Fe(s),label:"Copy full script",className:"btn-primary"}),e.jsx("button",{type:"button",className:"btn",onClick:()=>Vn(s),children:"Download .ipynb"})]})]}),e.jsx("ol",{className:"recipe-blocks",children:n.blocks.map(r=>e.jsx("li",{children:e.jsx("a",{href:D(Z[r].page,"block-"+r),children:Z[r].title})},r))}),t&&e.jsx("div",{className:"recipe-extra",children:t})]})}function m({id:s,children:t}){const n=E.useContext(Ce);return e.jsxs("h2",{id:s,className:"h2",children:[e.jsx("a",{className:"anchor",href:D(n,s),"aria-hidden":"true",children:"#"}),t]})}function _({q:s,children:t}){return e.jsxs("div",{className:"qa",children:[e.jsx("div",{className:"qa-q",children:s}),e.jsx("div",{className:"qa-a",children:t})]})}const ot={most:["Most likely","b-most"],high:["Likely","b-high"],mid:["Possible","b-mid"],low:["Unlikely","b-low"]};function De({level:s}){const[t,n]=ot[s];return e.jsx("span",{className:`badge ${n}`,children:t})}function B({kicker:s,title:t,likely:n,children:r}){return e.jsxs("header",{className:"page-head",children:[s&&e.jsx("div",{className:"page-kicker",children:s}),e.jsxs("h1",{children:[t," ",n&&e.jsx(De,{level:n})]}),r&&e.jsx("p",{className:"lead",children:r})]})}function q({rows:s}){return e.jsx(P,{className:"ifs",head:["If the task says…","Do this"],rows:s})}function v({id:s,title:t,children:n}){return e.jsxs("section",{className:"block-sec",id:"block-"+s,children:[e.jsx("h3",{className:"h3",children:t||Z[s].title}),n]})}const N=({to:s,sub:t,children:n})=>e.jsx("a",{href:D(s,t),children:n});function lt(){const s=ee.filter(t=>t.likely);return e.jsxs(e.Fragment,{children:[e.jsx(B,{kicker:"Physical Computing · code docs",title:"Start here",children:"Every homework turned into tested copy-paste code. Find the task, copy the full script, change the settings at the top, run."}),e.jsxs(V,{type:"info",title:"How to read this site",children:["Hover (or tap) any ",e.jsx(a,{k:"epoch",children:"dotted word"})," for a plain-English meaning. Press"," ",e.jsx("kbd",{children:"⌘"})," ",e.jsx("kbd",{children:"K"})," (Mac) or ",e.jsx("kbd",{children:"Ctrl"})," ",e.jsx("kbd",{children:"K"})," to search everything: pages, functions, settings, words."]}),e.jsxs(V,{type:"exam",title:"Final exam, Part B",children:["55 minutes on your laptop. Internet is allowed; ChatGPT and Copilot are not. The task resembles one of the past homeworks (any of HW01–HW12). Start Jupyter with ",e.jsx("code",{children:"conda activate pc-final"})," then"," ",e.jsx("code",{children:"jupyter notebook"}),", kernel ",e.jsx("b",{children:"Python (pc-final)"}),"."]}),e.jsx(m,{id:"plan",children:"55-minute game plan"}),e.jsxs("ol",{className:"steps",children:[e.jsxs("li",{children:[e.jsx("b",{children:"0–3 min · Match the task."}),' Use the table below or the "Most likely" list. Open that page.']}),e.jsxs("li",{children:[e.jsx("b",{children:"3–8 min · Get the code."})," Click ",e.jsx("i",{children:"Copy full script"})," (paste into one Jupyter cell) or"," ",e.jsx("i",{children:"Download .ipynb"})," (cells already split). Run once with ",e.jsx("code",{children:"EPOCHS = 1"})," to check it works."]}),e.jsxs("li",{children:[e.jsx("b",{children:"8–35 min · Change the SETTINGS block, then run for real."})," Only the lines between the dashed comment lines need edits: dataset, image, model, epochs, thresholds, etc."]}),e.jsxs("li",{children:[e.jsx("b",{children:"35–48 min · Results + answers."}),' Plots and metrics print automatically. Written questions? Each page ends with ready answers ("Theory answers").']}),e.jsxs("li",{children:[e.jsx("b",{children:"48–55 min · Save + submit."})," File → Save, then export as PDF/HTML if asked."]})]}),e.jsx(m,{id:"likely",children:"What will probably be asked"}),e.jsxs("p",{children:["The study guide lists the same install line as the midterm:"," ",e.jsx("code",{children:"numpy matplotlib pandas seaborn scikit-learn pillow opencv-python tqdm requests torch torchvision torchaudio tensorflow keras kaggle scikit-image albumentations"}),". The ranking is a guess: homeworks after the midterm (HW08–HW12) have not been tested yet, and code that runs with only that list ranks higher."]}),e.jsx("div",{className:"cards",children:s.map((t,n)=>e.jsxs("a",{className:"card",href:D(t.id),children:[e.jsxs("div",{className:"card-top",children:[e.jsx("span",{className:"card-rank",children:n+1}),e.jsx(De,{level:t.likely})]}),e.jsx("div",{className:"card-title",children:t.title}),e.jsx("div",{className:"card-hw",children:t.hw}),e.jsx("div",{className:"card-why",children:t.why})]},t.id))}),e.jsx(P,{head:["Library in the list","What it points to","Page"],rows:[[e.jsx("code",{children:"tensorflow, keras"}),"ViT from scratch vs CNN (HW09); filter visualization (HW05), Keras ResNet50 (HW06 A)",e.jsxs(e.Fragment,{children:[e.jsx(N,{to:"vit",children:"ViT"})," · ",e.jsx(N,{to:"keras",children:"Keras"})]})],[e.jsx("code",{children:"opencv-python"}),"YOLOv3 through cv2.dnn + NMS (HW08 A); reading video frames (HW11 B); image basics (HW01)",e.jsxs(e.Fragment,{children:[e.jsx(N,{to:"detect",children:"Detection"})," · ",e.jsx(N,{to:"images",children:"Images"})]})],[e.jsx("code",{children:"scikit-learn"}),"K-means and Mean Shift segmentation (HW11 A); metrics: confusion matrix, ROC/AUC (HW06)",e.jsxs(e.Fragment,{children:[e.jsx(N,{to:"segment",children:"Segmentation"})," · ",e.jsx(N,{to:"binary",children:"Metrics"})]})],[e.jsx("code",{children:"torch, torchvision"}),"Pretrained CNNs (HW03, HW04, HW06); DeepLabV3 / LR-ASPP segmentation (HW11 B)",e.jsxs(e.Fragment,{children:[e.jsx(N,{to:"transfer",children:"Transfer"})," · ",e.jsx(N,{to:"segment",sub:"block-seg_video",children:"Video"})]})],[e.jsx("code",{children:"kaggle"}),"Downloading a Kaggle dataset: horses vs camels again, or a new one",e.jsx(N,{to:"setup",sub:"kaggle",children:"Setup"})],[e.jsx("code",{children:"albumentations"}),"Data augmentation. No homework used it, so it is the most likely new twist",e.jsx(N,{to:"augment",children:"Augmentation"})],[e.jsx("code",{children:"scikit-image, pillow, seaborn"}),"Sample photos (coffee, chelsea, astronaut), loading images, heatmaps","—"],[e.jsx("code",{children:"pandas, tqdm, matplotlib"}),"Results tables, progress bars, plots (used everywhere)","—"],[e.jsx("code",{children:"requests"}),"Download a file/image from a URL, or call Ollama's web API without LangChain",e.jsx(N,{to:"llm",sub:"requests",children:"LLM"})],[e.jsx("code",{children:"torchaudio"}),"Part of the standard PyTorch install line; audio work is unlikely","—"],[e.jsx("span",{className:"muted",children:"not listed: transformers, segment-anything"}),"OWLv2 (HW08 B), BLIP (HW10), SAM (HW12): already in pc-final; pip install works (internet allowed)",e.jsxs(e.Fragment,{children:[e.jsx(N,{to:"blip",children:"BLIP"})," · ",e.jsx(N,{to:"segment",sub:"block-sam",children:"SAM"})]})],[e.jsx("span",{className:"muted",children:"not listed: langchain, ollama, faiss"}),"The LLM homeworks (HW02 B, Harness, HW07) are unlikely, but covered just in case",e.jsx(N,{to:"llm",children:"LLM"})]]}),e.jsx(m,{id:"quick",children:"If the task says… → do this"}),e.jsxs("p",{className:"muted",children:["Variables in ",e.jsx("code",{children:"CAPS"})," are in the SETTINGS block at the top of each script."]}),e.jsx(q,{rows:[["Detect objects / compare NMS thresholds",e.jsxs(e.Fragment,{children:[e.jsx(N,{to:"detect",children:"YOLO script"}),": ",e.jsx("code",{children:"IMAGE"}),", ",e.jsx("code",{children:"CONF"}),", ",e.jsx("code",{children:"NMS_TRY"})]})],["Find people (or anything) from text prompts",e.jsxs(e.Fragment,{children:[e.jsx(N,{to:"detect",sub:"block-owl_recipe",children:"OWLv2 script"}),": ",e.jsx("code",{children:"PROMPTS"}),", ",e.jsx("code",{children:"THRESHOLD"}),", ",e.jsx("code",{children:"PAD_RATIO"})]})],["Build a Vision Transformer / compare with a CNN",e.jsxs(e.Fragment,{children:[e.jsx(N,{to:"vit",children:"ViT script"}),": ",e.jsx("code",{children:"PATCH_SIZE"}),", ",e.jsx("code",{children:"TRANSFORMER_LAYERS"}),", ",e.jsx("code",{children:"MODELS"})]})],["Ask BLIP yes/no questions, ITM threshold",e.jsxs(e.Fragment,{children:[e.jsx(N,{to:"blip",children:"BLIP script"}),": ",e.jsx("code",{children:"QUESTION"}),", ",e.jsx("code",{children:"ITM_THRESHOLDS"})]})],["K-means / elbow / Mean Shift on an image",e.jsxs(e.Fragment,{children:[e.jsx(N,{to:"segment",children:"Segmentation"}),": ",e.jsx("code",{children:"IMAGE"}),", ",e.jsx("code",{children:"KS"}),", ",e.jsx("code",{children:"MS_QUANTILE"})]})],["Segment a video with DeepLabV3 vs LR-ASPP",e.jsxs(e.Fragment,{children:[e.jsx(N,{to:"segment",sub:"block-seg_video_recipe",children:"Video script"}),": ",e.jsx("code",{children:'VIDEO = "01.mp4"'})]})],["SAM with points / box, IoU against outlines",e.jsxs(e.Fragment,{children:[e.jsx(N,{to:"segment",sub:"block-sam_recipe",children:"SAM scripts"})," + the click and outline tools"]})],["Use another Kaggle dataset",e.jsxs(e.Fragment,{children:["Change ",e.jsx("code",{children:"KAGGLE_SLUG"})," (the ",e.jsx("code",{children:"owner/name"})," part of the URL). No test folder? It is split off automatically. ",e.jsx(N,{to:"transfer",sub:"settings",children:"→"})]})],["Use VGG16 / ResNet18 / MobileNet / EfficientNet",e.jsxs(e.Fragment,{children:[e.jsx("code",{children:'MODEL_NAME = "vgg16"'}),". Layer names differ per model: ",e.jsx(N,{to:"transfer",sub:"layers",children:"see the table"}),"."]})],["Freeze everything except the last layer",e.jsx(e.Fragment,{children:e.jsx("code",{children:"freeze=True, train_layers=()"})})],["Unfreeze / fine-tune the top block",e.jsxs(e.Fragment,{children:[e.jsx("code",{children:'train_layers=("layer4",)'})," (ResNet) or ",e.jsx("code",{children:'("features.28",)'})," (VGG16)"]})],["Train the full model",e.jsxs(e.Fragment,{children:[e.jsx("code",{children:"freeze=False"})," with a small ",e.jsx("code",{children:"LR = 1e-4"})]})],["Single output + sigmoid + binary cross-entropy",e.jsxs(e.Fragment,{children:[e.jsx("code",{children:'head="sigmoid"'})," ",e.jsx(N,{to:"binary",children:"→"})]})],["Two outputs + softmax + categorical cross-entropy (one-hot)",e.jsxs(e.Fragment,{children:[e.jsx("code",{children:'head="softmax"'})," ",e.jsx(N,{to:"binary",children:"→"})]})],["Report precision / recall / specificity / F1 / AUC",e.jsxs(e.Fragment,{children:[e.jsx("code",{children:"get_metrics(y_true, y_pred, y_prob)"})," ",e.jsx(N,{to:"binary",sub:"block-metrics",children:"→"})]})],["Plot confusion matrix / ROC curve",e.jsxs(e.Fragment,{children:[e.jsx("code",{children:"plot_confusion(...)"}),", ",e.jsx("code",{children:"plot_roc(...)"})]})],["Learning curve + say if over/underfitted",e.jsxs(e.Fragment,{children:[e.jsx("code",{children:"plot_history(history)"}),", then ",e.jsx(N,{to:"binary",sub:"curves",children:"read it like this"})]})],["Validation = 20 images per class / 10% / 20%",e.jsxs(e.Fragment,{children:[e.jsx("code",{children:"VAL_SPLIT = 20"})," (int = per class) or ",e.jsx("code",{children:"0.1"})," / ",e.jsx("code",{children:"0.2"})," (fraction)"]})],["Add data augmentation",e.jsxs(e.Fragment,{children:[e.jsx("code",{children:"AUGMENT = True"})," (quick) or the albumentations block ",e.jsx(N,{to:"augment",children:"→"})]})],["Change batch size / epochs / learning rate / optimizer",e.jsxs(e.Fragment,{children:[e.jsx("code",{children:"BATCH_SIZE"}),", ",e.jsx("code",{children:"EPOCHS"}),", ",e.jsx("code",{children:"LR"}),", ",e.jsx("code",{children:'OPTIMIZER = "sgd"'})]})],["Add more conv layers",e.jsxs(e.Fragment,{children:[e.jsx("code",{children:"CHANNELS = (16, 32, 64)"})," ",e.jsx(N,{to:"cnn",children:"→"})]})],["Try other activation functions",e.jsxs(e.Fragment,{children:[e.jsx("code",{children:'ACTIVATION = "tanh"'})," (or leaky_relu, elu, gelu, sigmoid)"]})],["Use Fashion-MNIST or CIFAR-10",e.jsxs(e.Fragment,{children:[e.jsx("code",{children:'DATASET = "FashionMNIST"'})," / ",e.jsx("code",{children:'"CIFAR10"'})," (CIFAR downloads slowly: ",e.jsx(N,{to:"setup",sub:"warmup",children:"pre-download"}),")"]})],["Stop early when validation stops improving",e.jsx(e.Fragment,{children:e.jsx("code",{children:"train_model(..., patience=3)"})})],["Save / load the model",e.jsxs(e.Fragment,{children:[e.jsx("code",{children:'torch.save(model.state_dict(), "m.pt")'})," · ",e.jsx("code",{children:'model.load_state_dict(torch.load("m.pt"))'})]})],["Predict one image file",e.jsx(e.Fragment,{children:e.jsx("code",{children:'predict_image(model, "photo.jpg", eval_tf, classes)'})})],["Visualize filters of another layer/model",e.jsxs(e.Fragment,{children:[e.jsx("code",{children:"LAYERS"}),", ",e.jsx("code",{children:"MODEL_NAME"})," in the Keras filter block ",e.jsx(N,{to:"keras",children:"→"})]})],["Do it in Keras instead of PyTorch",e.jsx(N,{to:"keras",children:"Keras page"})],["Histogram / grayscale / threshold / Otsu",e.jsx(N,{to:"images",children:"Image basics"})],["More than 2 classes","Nothing to change: the class count comes from the folders; metrics switch to per-class averages"],["Compare models in a table",e.jsx(e.Fragment,{children:e.jsx("code",{children:"results_table(results)"})})],["It is too slow",e.jsxs(e.Fragment,{children:[e.jsx("code",{children:'MODEL_NAME = "resnet18"'}),", ",e.jsx("code",{children:"EPOCHS = 3"}),", ",e.jsx("code",{children:"IMG_SIZE = 160"}),"; check Device says ",e.jsx("code",{children:"mps"})]})]]}),e.jsx(m,{id:"pages",children:"All pages"}),e.jsx("div",{className:"cards cards-small",children:ee.filter(t=>t.id!=="home").map(t=>e.jsxs("a",{className:"card",href:D(t.id),children:[e.jsx("div",{className:"card-title",children:t.title}),e.jsx("div",{className:"card-hw",children:t.hw||t.group})]},t.id))})]})}const ct=`conda create -n pc-final python=3.12 -y
conda activate pc-final
# keep OpenCV on 4.x forever (OpenCV 5 removed cv2.dnn.readNetFromDarknet, used for YOLOv3)
printf 'opencv-python<5\\nopencv-python-headless<5\\n' > "$CONDA_PREFIX/pip-constraints.txt"
printf '[install]\\nconstraint = %s/pip-constraints.txt\\n' "$CONDA_PREFIX" > "$CONDA_PREFIX/pip.conf"
pip install numpy matplotlib pandas seaborn scikit-learn pillow opencv-python tqdm requests torch torchvision torchaudio tensorflow keras kaggle scikit-image albumentations
pip install jupyter ipykernel kagglehub transformers huggingface_hub timm scipy segment-anything
pip install langchain-core langchain-ollama langchain-community langchain-classic langchain-huggingface sentence-transformers faiss-cpu ddgs openai
python -m ipykernel install --user --name pc-final --display-name "Python (pc-final)"
jupyter notebook`,dt=`conda activate pc-final
jupyter notebook`;function ht(){return e.jsxs(e.Fragment,{children:[e.jsxs(B,{kicker:"Do this before the exam",title:"Setup & downloads",children:["Your Mac already has the ",e.jsx("code",{children:"pc-final"})," environment with every library (all 25 course notebooks run in it). Run the warm-up cell once so nothing big downloads during the 55 minutes."]}),e.jsxs(V,{type:"tip",title:"Already done on this Mac",children:["Open a terminal and run the two lines below, then in Jupyter pick ",e.jsx("b",{children:"Kernel → Change kernel → Python (pc-final)"}),". Do not use ",e.jsx("code",{children:"base"}),": in ",e.jsx("code",{children:"/opt/anaconda3"})," NumPy 2 breaks TensorFlow, pandas and scikit-learn."]}),e.jsx(Y,{code:dt,lang:"bash",title:"terminal"}),e.jsx(m,{id:"checklist",children:"Checklist"}),e.jsxs("ol",{className:"steps",children:[e.jsxs("li",{children:[e.jsx("b",{children:"Use pc-final"})," (above). Only if it is ever lost, rebuild it with the commands below (~10 min)."]}),e.jsxs("li",{children:[e.jsx("b",{children:"Run the check cell."})," Every line should say OK and the Device should be ",e.jsx("code",{children:"mps"}),"."]}),e.jsxs("li",{children:[e.jsx("b",{children:"Run the warm-up cell"})," once, the day before (about 4 GB: datasets, ImageNet weights, YOLOv3, SAM, OWLv2, BLIP, DeepLabV3)."]}),e.jsxs("li",{children:[e.jsx("b",{children:"Start Ollama"})," only if you want the LLM page to work (",e.jsx("code",{children:"ollama pull mistral"}),", ",e.jsx("code",{children:"ollama pull llava"}),")."]}),e.jsx("li",{children:e.jsx("b",{children:"Bookmark this site."})})]}),e.jsx(m,{id:"env",children:"Rebuild the environment (only if needed)"}),e.jsxs("p",{children:["The first ",e.jsx("code",{children:"pip install"})," line is the professor's list; the next two add what the homeworks also import. The two ",e.jsx("code",{children:"printf"})," lines stop any later ",e.jsx("code",{children:"pip install -U opencv-python"})," (HW7's first cell has one) from upgrading to OpenCV 5."]}),e.jsx(Y,{code:ct,lang:"bash",title:"terminal"}),e.jsxs(V,{type:"tip",children:[e.jsx("code",{children:"kagglehub"}),", ",e.jsx("code",{children:"transformers"})," (OWLv2, BLIP), ",e.jsx("code",{children:"segment-anything"})," (SAM) and the LangChain packages are not in the professor's list but the homeworks need them. Inside a notebook you can always install a missing package with ",e.jsx("code",{children:"%pip install name"}),", then restart the kernel."]}),e.jsxs(v,{id:"setup_check",children:[e.jsxs("p",{children:["Run first. It prints every library version and picks the fastest ",e.jsx(a,{k:"cuda",children:"device"}),"."]}),e.jsx(w,{id:"setup_check"})]}),e.jsxs(v,{id:"warmup",children:[e.jsxs("p",{children:["Pre-downloads everything into ",e.jsx("code",{children:"~/datasets"}),", ",e.jsx("code",{children:"~/.cache/torch"}),", ",e.jsx("code",{children:"~/.cache/huggingface"})," ","and ",e.jsx("code",{children:"~/.keras"}),": datasets, ImageNet weights, and the HW08–HW12 models (YOLOv3 files and the SAM checkpoint go to ",e.jsx("code",{children:"~/datasets"}),", where the Detection and Segmentation scripts look first). Safe to re-run."]}),e.jsx(w,{id:"warmup"})]}),e.jsx(m,{id:"kaggle",children:"Kaggle datasets"}),e.jsxs("p",{children:["Public datasets download with no login. The ",e.jsx(a,{k:"kaggle",children:"slug"})," is the"," ",e.jsx("code",{children:"owner/name"})," part of the URL: kaggle.com/datasets/",e.jsx("b",{children:"akrsnv/horses-and-camels"}),"."]}),e.jsx(v,{id:"kaggle_download",children:e.jsx(w,{id:"kaggle_download"})}),e.jsx(P,{head:["Way","Command","Notes"],rows:[["kagglehub (Python)",e.jsx("code",{children:'kagglehub.dataset_download(slug, output_dir="dataset")'}),"Used in HW03 and HW06. Needs pip install kagglehub."],["kaggle (terminal)",e.jsx("code",{children:"!kaggle datasets download owner/name -p dataset --unzip"}),"In the exam list. Works without login for public data (tested)."],["Browser","Download button on the dataset page","Unzip into a folder named dataset next to the notebook."],["Private dataset / competition",e.jsx("code",{children:"kaggle auth login"}),"Only then is a login needed."]]}),e.jsx(m,{id:"jupyter",children:"Jupyter in 30 seconds"}),e.jsx(P,{head:["Action","How"],rows:[["Run a cell",e.jsxs(e.Fragment,{children:[e.jsx("kbd",{children:"Shift"})," + ",e.jsx("kbd",{children:"Enter"})]})],["New cell below",e.jsxs(e.Fragment,{children:[e.jsx("kbd",{children:"Esc"})," then ",e.jsx("kbd",{children:"B"})]})],["Split a big cell",e.jsxs(e.Fragment,{children:[e.jsx("kbd",{children:"Ctrl"})," + ",e.jsx("kbd",{children:"Shift"})," + ",e.jsx("kbd",{children:"-"})," at the cursor (JupyterLab)"]})],["Install a package",e.jsx("code",{children:"%pip install albumentations"})],["Run a terminal command",e.jsx("code",{children:"!ls dataset"})],["Something is weird","Kernel → Restart & Run All"],["Pick the exam environment","Kernel → Change kernel → Python (pc-final)"],["Export","File → Save and Export Notebook As → HTML / PDF"]]})]})}const mt="modulepreload",pt=function(s){return"/portfolio/"+s},Ie={},C=function(t,n,r){let d=Promise.resolve();if(n&&n.length>0){let y=function(S){return Promise.all(S.map(R=>Promise.resolve(R).then(k=>({status:"fulfilled",value:k}),k=>({status:"rejected",reason:k}))))};document.getElementsByTagName("link");const g=document.querySelector("meta[property=csp-nonce]"),i=g?.nonce||g?.getAttribute("nonce");d=y(n.map(S=>{if(S=pt(S),S in Ie)return;Ie[S]=!0;const R=S.endsWith(".css"),k=R?'[rel="stylesheet"]':"";if(document.querySelector(`link[href="${S}"]${k}`))return;const j=document.createElement("link");if(j.rel=R?"stylesheet":mt,R||(j.as="script"),j.crossOrigin="",j.href=S,i&&j.setAttribute("nonce",i),document.head.appendChild(j),R)return new Promise((F,T)=>{j.addEventListener("load",F),j.addEventListener("error",()=>T(new Error(`Unable to preload CSS for ${S}`)))})}))}function c(g){const i=new Event("vite:preloadError",{cancelable:!0});if(i.payload=g,window.dispatchEvent(i),!i.defaultPrevented)throw g}return d.then(g=>{for(const i of g||[])i.status==="rejected"&&c(i.reason);return t().catch(c)})},ut=Object.assign({"../data/notebooks/harness.json":()=>C(()=>import("./harness-D2gDt8Nh.js"),[]),"../data/notebooks/hw01a.json":()=>C(()=>import("./hw01a-vM1CjDCO.js"),[]),"../data/notebooks/hw01b.json":()=>C(()=>import("./hw01b-Bv18WpZm.js"),[]),"../data/notebooks/hw02a.json":()=>C(()=>import("./hw02a-BIS-GA3n.js"),[]),"../data/notebooks/hw02b.json":()=>C(()=>import("./hw02b-Cj_ax6vy.js"),[]),"../data/notebooks/hw03a.json":()=>C(()=>import("./hw03a-COmTnCdM.js"),[]),"../data/notebooks/hw03b.json":()=>C(()=>import("./hw03b-B9C1oGjZ.js"),[]),"../data/notebooks/hw04a.json":()=>C(()=>import("./hw04a-CfS8n25x.js"),[]),"../data/notebooks/hw04b.json":()=>C(()=>import("./hw04b-COhEXOpI.js"),[]),"../data/notebooks/hw05b.json":()=>C(()=>import("./hw05b-CkSZVcZl.js"),[]),"../data/notebooks/hw06a.json":()=>C(()=>import("./hw06a-CWDvrDCg.js"),[]),"../data/notebooks/hw06b.json":()=>C(()=>import("./hw06b-C9bgzcJK.js"),[]),"../data/notebooks/hw07.json":()=>C(()=>import("./hw07-DP88za8k.js"),[]),"../data/notebooks/hw08a.json":()=>C(()=>import("./hw08a-Ck6Hl07l.js"),[]),"../data/notebooks/hw08b.json":()=>C(()=>import("./hw08b-nlnAtbTa.js"),[]),"../data/notebooks/hw09a.json":()=>C(()=>import("./hw09a-CmNqwp_T.js"),[]),"../data/notebooks/hw09b.json":()=>C(()=>import("./hw09b-DmlQAsmh.js"),[]),"../data/notebooks/hw10a.json":()=>C(()=>import("./hw10a-pJOAj6AV.js"),[]),"../data/notebooks/hw10b.json":()=>C(()=>import("./hw10b-0zw3DqKY.js"),[]),"../data/notebooks/hw11a.json":()=>C(()=>import("./hw11a-i0axL2IV.js"),[]),"../data/notebooks/hw11b.json":()=>C(()=>import("./hw11b-DUMfzLeR.js"),[]),"../data/notebooks/hw12a.json":()=>C(()=>import("./hw12a-DP6YZwH5.js"),[]),"../data/notebooks/hw12b.json":()=>C(()=>import("./hw12b-ClwACT8b.js"),[]),"../data/notebooks/index.json":()=>C(()=>Promise.resolve().then(()=>Un),void 0)}),gt=s=>s===ae.id?st():ut[`../data/notebooks/${s}.json`]().then(t=>t.default),Pe=te.findIndex(s=>s.id==="hw02b")+1,ye=()=>nt()?[...te.slice(0,Pe),ae,...te.slice(Pe)]:te,ze=s=>s.id===ae.id?"AI chat":`${s.n} cells`,Le={image:"images",llm:"llm",transfer:"transfer",cnn:"cnn",keras:"keras",binary:"binary",detect:"detect",vit:"vit",blip:"blip",segment:"segment"};function ge(s){return s.split(/(`[^`]+`|\*\*[^*]+\*\*)/g).map((n,r)=>n.startsWith("`")&&n.endsWith("`")?e.jsx("code",{children:n.slice(1,-1)},r):n.startsWith("**")&&n.endsWith("**")?e.jsx("strong",{children:n.slice(2,-2)},r):e.jsx(E.Fragment,{children:n},r))}function ft({text:s}){const t=[];let n=[];const r=()=>{n.length&&t.push(e.jsx("ul",{children:n.map((d,c)=>e.jsx("li",{children:ge(d)},c))},t.length)),n=[]};return s.split(`
`).forEach(d=>{const c=d.trim(),g=c.match(/^(#{1,6})\s+(.*)$/);if(g){r();const i=`h${Math.min(g[1].length+2,6)}`;t.push(e.jsx(i,{className:"md-h",children:ge(g[2])},t.length))}else/^[-*•]\s+/.test(c)?n.push(c.replace(/^[-*•]\s+/,"")):c?(r(),t.push(e.jsx("p",{children:ge(c)},t.length))):r()}),r(),e.jsx("div",{className:"md",children:t})}function Q({topic:s}){const t=ye().filter(n=>n.topic===s);return t.length?e.jsxs(e.Fragment,{children:[e.jsx(m,{id:"originals",children:"Your original notebooks"}),e.jsx("p",{className:"muted",children:"Exactly as submitted, every cell copyable, downloadable as a clean .ipynb."}),e.jsx("div",{className:"cards cards-small",children:t.map(n=>e.jsxs("a",{className:"card",href:D("notebooks",n.id),children:[e.jsx("div",{className:"card-title",children:n.title}),e.jsx("div",{className:"card-why",children:n.desc}),e.jsxs("div",{className:"card-hw",children:[ze(n)," · ",n.file]})]},n.id))})]}):null}function _t({id:s}){const t=ye().find(k=>k.id===s),[n,r]=E.useState(null),[d,c]=E.useState(""),g=!!t;if(E.useEffect(()=>{const k=()=>{c(""),gt(s).then(r).catch(j=>c(j.message))};if(r(null),!!g)return k(),window.addEventListener("try2-updated",k),()=>window.removeEventListener("try2-updated",k)},[s,g]),!t)return e.jsxs("p",{children:["Notebook not found. ",e.jsx("a",{href:D("notebooks"),children:"All notebooks"})]});const i=n?n.cells.filter(k=>k.t==="code"):[],y=()=>i.map(k=>k.s).join(`

`),S=()=>Me(s===ae.id?"HW2_try_2.ipynb":t.file.replace(/\s+/g,"_"),n.cells.map(k=>({type:k.t==="md"?"md":"code",text:k.s})));let R=0;return e.jsxs(e.Fragment,{children:[e.jsx(B,{kicker:e.jsx("a",{href:D("notebooks"),children:"← All notebooks"}),title:t.title,children:t.desc}),e.jsxs("div",{className:"nb-bar",children:[e.jsxs("span",{className:"muted",children:[t.file," · ",n?n.cells.length:t.n," cells",Le[t.topic]&&e.jsxs(e.Fragment,{children:[" · cleaned-up version on the ",e.jsx("a",{href:D(Le[t.topic]),children:"topic page"})]})]}),e.jsxs("span",{className:"nb-actions",children:[n&&e.jsx(xe,{text:y,label:`Copy all ${i.length} code cells`,className:"btn-primary"}),n&&e.jsx("button",{type:"button",className:"btn",onClick:S,children:"Download .ipynb"})]})]}),!n&&e.jsx("p",{className:"muted",children:d||"Loading…"}),n&&!n.cells.length&&e.jsx("p",{className:"muted",children:"Empty so far: open search, type a question ending in &, press Enter."}),n&&n.cells.map((k,j)=>k.t==="md"?e.jsxs("div",{className:k.ai?"is-ai":void 0,children:[k.ai&&e.jsx("span",{className:"ai-tag",children:"AI"}),e.jsx(ft,{text:k.s})]},j):e.jsxs("div",{className:"nb-cell",children:[e.jsx(Y,{code:k.s,title:`In [${++R}]${k.ai?" · AI":""}`,maxLines:40}),(k.o||k.fig)&&e.jsxs("div",{className:"nb-out",children:[k.o&&e.jsx("pre",{children:k.o}),k.fig&&e.jsx("div",{className:"nb-fig",children:"[plot / image output]"})]})]},j))]})}function bt({sub:s}){const[,t]=E.useState(0);return E.useEffect(()=>{const n=()=>t(r=>r+1);return window.addEventListener("try2-updated",n),()=>window.removeEventListener("try2-updated",n)},[]),s?e.jsx(_t,{id:s}):e.jsxs(e.Fragment,{children:[e.jsx(B,{kicker:"Reference",title:"Original notebooks",children:"Your homework notebooks exactly as submitted (outputs shortened, plots marked). Use these when you want the original code line for line; use the topic pages for the cleaned-up, plug-and-play versions."}),e.jsxs(V,{type:"tip",children:["Each notebook can be downloaded as a clean ",e.jsx("code",{children:".ipynb"})," (no outputs) and run again."]}),e.jsx("div",{className:"nb-list",children:ye().map(n=>e.jsxs("a",{className:"nb-row",href:D("notebooks",n.id),children:[e.jsx("span",{className:"nb-title",children:n.title}),e.jsx("span",{className:"nb-desc",children:n.desc}),e.jsx("span",{className:"nb-n",children:ze(n)})]},n.id))})]})}function xt(){return e.jsxs(e.Fragment,{children:[e.jsxs(B,{kicker:"HW03 · horses vs camels",title:"Transfer learning",likely:"high",children:["Take a ",e.jsx(a,{k:"pretrained",children:"pretrained"})," ResNet50, swap its last layer for your classes,"," ",e.jsx(a,{k:"freeze",children:"freeze"})," most of it, and train the rest on a Kaggle folder dataset."]}),e.jsx(O,{id:"transfer"}),e.jsx(m,{id:"settings",children:"Settings (top of the last block)"}),e.jsx(U,{rows:[["KAGGLE_SLUG",e.jsxs(e.Fragment,{children:["Which Kaggle dataset to download (",e.jsx("code",{children:"owner/name"})," from the URL)."]}),e.jsx("code",{children:'"akrsnv/horses-and-camels"'})],["DATA_DIR","Folder the data goes into. If it already exists, nothing is downloaded.",e.jsx("code",{children:'"dataset"'})],["MODEL_NAME",e.jsxs(e.Fragment,{children:["Which pretrained ",e.jsx(a,{k:"backbone",children:"base model"}),". Smaller = faster."]}),e.jsxs(e.Fragment,{children:[e.jsx("code",{children:'"resnet18"'})," (fast), ",e.jsx("code",{children:'"resnet50"'}),", ",e.jsx("code",{children:'"vgg16"'})]})],["IMG_SIZE","Images are resized to this square. ImageNet models were trained at 224.","224 (160 if slow)"],["BATCH_SIZE",e.jsxs(e.Fragment,{children:["Images per weight update (",e.jsx(a,{k:"batch",children:"batch"}),")."]}),"16, 32"],["EPOCHS",e.jsxs(e.Fragment,{children:["Full passes over the training images (",e.jsx(a,{k:"epoch",children:"epochs"}),")."]}),"1 to test, 5–15 for real"],["LR",e.jsxs(e.Fragment,{children:[e.jsx(a,{k:"lr",children:"Learning rate"}),". Small, because pretrained weights are already good."]}),"1e-4 (fine-tune), 1e-3 (head only)"],["VAL_SPLIT",e.jsxs(e.Fragment,{children:["How much of train becomes the ",e.jsx(a,{k:"validation",children:"validation set"}),". A fraction, or an int = images per class."]}),"0.2, 0.1, 20"],["AUGMENT",e.jsxs(e.Fragment,{children:["Random flips/rotations/colors on training images (",e.jsx(a,{k:"augmentation",children:"augmentation"}),")."]}),"False / True"],["CONFIGS","Name → which blocks learn. Everything else stays frozen. One model is trained per entry.",e.jsx("code",{children:'{"A": ("layer4",)}'})]]}),e.jsxs(V,{type:"tip",title:"Dataset without train/test folders?",children:["Many Kaggle sets are just ",e.jsx("code",{children:"class_a/"}),", ",e.jsx("code",{children:"class_b/"}),". Then ",e.jsx("code",{children:"find_dir"})," returns ",e.jsx("code",{children:"None"}),", the whole folder is used, and ",e.jsx("code",{children:"test_split=0.2"})," carves out a ",e.jsx(a,{k:"stratified",children:"stratified"})," test set. Look inside first: ",e.jsx("code",{children:"!ls dataset"}),"."]}),e.jsx(m,{id:"layers",children:"What can be frozen (layer names)"}),e.jsxs("p",{children:[e.jsx("code",{children:"train_layers"})," takes block names. Everything not listed stays frozen; the new head always learns."]}),e.jsx(P,{head:["Model","Blocks (input → output)","Fine-tune the top"],rows:[[e.jsx("code",{children:"resnet18/50"}),e.jsx(e.Fragment,{children:e.jsx("code",{children:"conv1 bn1 layer1 layer2 layer3 layer4 fc"})}),e.jsx("code",{children:'("layer4",)'})],[e.jsx("code",{children:"vgg16"}),e.jsxs(e.Fragment,{children:[e.jsx("code",{children:"features.0 … features.28"})," (13 conv layers), ",e.jsx("code",{children:"classifier"})]}),e.jsx("code",{children:'("features.24", "features.26", "features.28")'})],[e.jsx("code",{children:"mobilenet_v2"}),e.jsxs(e.Fragment,{children:[e.jsx("code",{children:"features.0 … features.18"}),", ",e.jsx("code",{children:"classifier"})]}),e.jsx("code",{children:'("features.17", "features.18")'})],[e.jsx("code",{children:"efficientnet_b0"}),e.jsxs(e.Fragment,{children:[e.jsx("code",{children:"features.0 … features.8"}),", ",e.jsx("code",{children:"classifier"})]}),e.jsx("code",{children:'("features.7", "features.8")'})]]}),e.jsxs("p",{className:"muted",children:[e.jsx("code",{children:"show_layers(model)"})," prints every block as Frozen / Trainable / Partly; ",e.jsx("code",{children:"count_params(model)"})," prints how many weights learn."]}),e.jsx(m,{id:"blocks",children:"Building blocks"}),e.jsxs(v,{id:"folder_data",children:[e.jsx(z,{rows:[['find_dir(root, "train")',"Finds a sub-folder by name anywhere inside (Kaggle zips nest folders).","path or None"],["get_transforms(size, imagenet, augment)",e.jsxs(e.Fragment,{children:["Resize → tensor → ImageNet ",e.jsx(a,{k:"normalize",children:"normalization"})," (+ augmentation for train)."]}),"(train_tf, eval_tf)"],["load_folder_data(train_dir, test_dir, size, batch_size, val_split, test_split, augment)","Loads the folders, makes balanced train/val/test splits, prints counts per class.","train, val, test loaders, class_names"],["show_batch(loader, class_names)","Shows 8 images with their labels (sanity check).","—"]]}),e.jsx(w,{id:"folder_data"})]}),e.jsxs(v,{id:"pretrained",children:[e.jsx(z,{rows:[["pretrained_model(name, num_classes, freeze, train_layers, head)",e.jsxs(e.Fragment,{children:["ImageNet weights + new ",e.jsx(a,{k:"classifier",children:"head"}),'. head = "logits", "sigmoid" or "softmax".']}),"model"],["show_layers(model)","Which blocks are Frozen / Trainable / Partly.","—"]]}),e.jsx(w,{id:"pretrained"})]}),e.jsx(v,{id:"train_eval",children:e.jsxs("p",{children:["Same training block as the ",e.jsx("a",{href:D("cnn","block-train_eval"),children:"CNN page"})," (one loop for every PyTorch model)."]})}),e.jsx(v,{id:"transfer_recipe",children:e.jsx(w,{id:"transfer_recipe"})}),e.jsx(m,{id:"ifs",children:"Variations"}),e.jsx(q,{rows:[["Only train the new last layer (feature extraction)",e.jsxs("code",{children:["CONFIGS = ",'{"head only": ()}']})],["Compare 3 configurations",e.jsx(e.Fragment,{children:e.jsx("code",{children:'{"head": (), "layer4": ("layer4",), "layer3+4": ("layer3", "layer4")}'})})],["Full fine-tuning",e.jsxs(e.Fragment,{children:[e.jsx("code",{children:"pretrained_model(MODEL_NAME, len(classes), freeze=False)"})," and ",e.jsx("code",{children:"LR = 1e-5"})," to ",e.jsx("code",{children:"1e-4"})]})],["3+ classes","Nothing changes: num_classes = len(classes) from the folder names"],["Use the model's own preprocessing (as in HW03)",e.jsxs(e.Fragment,{children:[e.jsx("code",{children:"tf = models.ResNet50_Weights.DEFAULT.transforms()"}),", pass ",e.jsx("code",{children:"train_transform=tf, eval_transform=tf"})]})],["Test on a photo from the internet",e.jsxs(e.Fragment,{children:[e.jsx("code",{children:"requests.get(url).content"})," → save as ",e.jsx("code",{children:"x.jpg"})," → ",e.jsx("code",{children:'predict_image(model, "x.jpg", get_transforms()[1], classes)'})]})]]}),e.jsx(m,{id:"theory",children:"Theory answers"}),e.jsx(_,{q:"What is transfer learning?",children:"Reusing a network trained on a huge dataset (ImageNet: 1.28 M images, 1,000 classes) for a new, smaller task. Its early layers already detect edges, textures and shapes, so we only replace and train the last layer(s). It needs far less data and time than training from scratch."}),e.jsxs(_,{q:"What is fine-tuning, and how is it different from feature extraction?",children:["Feature extraction: the whole base is frozen and only the new classifier learns. Fine-tuning: also unfreeze the top blocks (e.g. ",e.jsx("code",{children:"layer4"}),") and train them together with the new head using a small learning rate, so the high-level features adapt to horses/camels."]}),e.jsx(_,{q:"Why a small learning rate?",children:"The pretrained weights are already good. Big steps would destroy what they learned on ImageNet."}),e.jsxs(_,{q:"Why freeze the early layers?",children:["Early layers learn general things (edges, colors) that are useful for any image. Freezing them keeps that knowledge, trains faster, and reduces ",e.jsx(a,{k:"overfit",children:"overfitting"})," when there are few images (here 288)."]}),e.jsx(_,{q:"How do you choose the best configuration?",children:"By validation accuracy (then validation loss, then fewer trainable parameters), never by the test set. The test set is only used once at the end for the final number. In HW03, configuration B (layer3 + layer4 + fc) won: 98.61% validation, 95.00% test."}),e.jsx(_,{q:"How do you check for overfitting?",children:"Training accuracy much higher than validation accuracy (a growing gap in the learning curve), or validation loss rising while training loss keeps falling."}),e.jsx(Q,{topic:"transfer"})]})}function yt(){return e.jsxs(e.Fragment,{children:[e.jsxs(B,{kicker:"HW06 Part B · horses vs camels",title:"Binary metrics: BCE vs CCE",likely:"high",children:["Train ResNet50 four ways (",e.jsx(a,{k:"sigmoid",children:"sigmoid"})," + ",e.jsx(a,{k:"bce",children:"BCE"})," or"," ",e.jsx(a,{k:"softmax",children:"softmax"})," + ",e.jsx(a,{k:"cce",children:"CCE"}),", frozen or full) and report every metric."]}),e.jsx(O,{id:"binary"}),e.jsx(m,{id:"settings",children:"Settings"}),e.jsx(U,{rows:[["MODEL_NAME","Pretrained base model.",e.jsxs(e.Fragment,{children:[e.jsx("code",{children:'"resnet50"'}),", ",e.jsx("code",{children:'"resnet18"'})," (3x faster)"]})],["BATCH_SIZE","Images per update.","32"],["EPOCHS","Same for every model, so the comparison is fair. ~4 min total for 15 epochs on your Mac.","15 (3 to test)"],["LR","Learning rate, same for all models.","3e-4"],["VAL_PER_CLASS","Images per class moved from train to validation (HW06 says 20).","20"],["MODELS",e.jsxs(e.Fragment,{children:["Name → (",e.jsx("code",{children:"head"}),", ",e.jsx("code",{children:"freeze"}),'). head "sigmoid" = 1 output, "softmax" = 2 outputs with ',e.jsx(a,{k:"onehot",children:"one-hot"})," labels. freeze True = only the head learns."]}),e.jsx("code",{children:'("sigmoid", True)'})]]}),e.jsxs(V,{type:"info",title:"How the loss is chosen",children:[e.jsx("code",{children:'pretrained_model(..., head="sigmoid")'})," puts ",e.jsx("code",{children:"Linear(2048, 1) + Sigmoid"})," on top and"," ",e.jsx("code",{children:"train_model"})," uses binary cross-entropy. ",e.jsx("code",{children:'head="softmax"'})," puts"," ",e.jsx("code",{children:"Linear(2048, 2) + Softmax"})," and uses categorical cross-entropy with one-hot labels, exactly like the homework asks. Each model starts from fresh ImageNet weights."]}),e.jsxs(v,{id:"metrics",children:[e.jsx(z,{rows:[["get_metrics(y_true, y_pred, y_prob)","Prints TP/TN/FP/FN, accuracy, precision, sensitivity, specificity, F1, AUC. 3+ classes: macro averages + per-class report.","dict"],["plot_confusion(y_true, y_pred, class_names)",e.jsxs(e.Fragment,{children:[e.jsx(a,{k:"confusion",children:"Confusion matrix"})," heatmap (seaborn)."]}),"matrix"],["plot_roc(y_true, y_prob)",e.jsxs(e.Fragment,{children:[e.jsx(a,{k:"roc",children:"ROC curve"})," with the ",e.jsx(a,{k:"auc",children:"AUC"})," in the legend."]}),"AUC"],["show_mistakes(y_true, y_pred, class_names)",'"camel predicted as horse: 3"',"—"],["show_predictions(model, loader, class_names)","Test images with predicted vs actual label (red = wrong).","—"],["results_table(results)","{model name: metrics} → one table, best first.","DataFrame"]]}),e.jsxs("p",{children:["The inputs come from ",e.jsx("code",{children:"r = evaluate(model, test_loader)"}),": ",e.jsx("code",{children:'r["y_true"]'}),", ",e.jsx("code",{children:'r["y_pred"]'}),","," ",e.jsx("code",{children:'r["y_prob"]'})," (probability of class 1)."]}),e.jsx(w,{id:"metrics"})]}),e.jsx(v,{id:"binary_recipe",children:e.jsx(w,{id:"binary_recipe"})}),e.jsx(m,{id:"formulas",children:"Metric cheat sheet"}),e.jsxs("p",{children:["Folders are sorted alphabetically: ",e.jsx("b",{children:"camel = 0 (negative)"}),", ",e.jsx("b",{children:"horse = 1 (positive)"}),"."]}),e.jsx(P,{head:["","Predicted camel","Predicted horse"],rows:[[e.jsx("b",{children:"Actual camel"}),"TN (true negative)","FP (false positive, false alarm)"],[e.jsx("b",{children:"Actual horse"}),"FN (false negative, a miss)","TP (true positive)"]]}),e.jsx(P,{head:["Metric","Formula","Plain English"],rows:[[e.jsx(a,{k:"accuracy",children:"Accuracy"}),e.jsx("code",{children:"(TP + TN) / all"}),"How many predictions were right."],[e.jsx(a,{k:"precision",children:"Precision"}),e.jsx("code",{children:"TP / (TP + FP)"}),"When it says horse, how often is it a horse?"],[e.jsx(a,{k:"recall",children:"Sensitivity (recall)"}),e.jsx("code",{children:"TP / (TP + FN)"}),"Of all horses, how many did it find?"],[e.jsx(a,{k:"specificity",children:"Specificity"}),e.jsx("code",{children:"TN / (TN + FP)"}),"Of all camels, how many did it call camel?"],[e.jsx(a,{k:"f1",children:"F1"}),e.jsx("code",{children:"2·TP / (2·TP + FP + FN)"}),"Balance of precision and recall."],[e.jsx(a,{k:"auc",children:"AUC"}),"area under ROC","1 = perfect ranking, 0.5 = guessing."]]}),e.jsx(m,{id:"curves",children:"Reading a learning curve"}),e.jsx(P,{head:["What you see","Verdict","Say this"],rows:[["Train and validation loss both still falling at the last epoch",e.jsx(a,{k:"underfit",children:"Underfitted"}),"Not converged yet; more epochs (or a higher learning rate) would help."],["Train loss near 0, validation loss rising or jumping",e.jsx(a,{k:"overfit",children:"Overfitted"}),"It memorizes the training images; use augmentation, fewer epochs, freeze more, or early stopping."],["Both flatten out low and close together","Well-trained",e.jsxs(e.Fragment,{children:[e.jsx(a,{k:"convergence",children:"Converged"})," with a small train-validation gap."]})],["Validation curve zig-zags","Unstable","Learning rate too high or too few validation images (each image = 2.5% of 40)."]]}),e.jsx(m,{id:"compare",children:"Comparison paragraph (your HW06 results)"}),e.jsx(P,{head:["Model","Accuracy","Precision","Sensitivity","Specificity","AUC"],rows:[["BCE frozen","0.950","0.909","1.000","0.900","1.000"],["CCE frozen","0.975","0.952","1.000","0.950","1.000"],["BCE full","0.900","0.833","1.000","0.800","0.983"],["CCE full","0.950","0.950","0.950","0.950","0.997"]]}),e.jsx(_,{q:"BCE vs CCE (frozen, only the classifier trains)",children:"Both trained smoothly and stayed close (stable, no overfitting). CCE converged faster: its loss was lower at every epoch (validation 0.15 vs 0.32 at epoch 15) and it was slightly better on test (0.975 vs 0.95). For two classes the math is almost the same; with softmax both output weights update together, so with the same learning rate the prediction moves about twice as fast. BCE mostly needed more epochs."}),e.jsx(_,{q:"BCE vs CCE (full fine-tuning)",children:"Both reached almost zero training loss in 2–3 epochs (fast convergence), but validation loss jumped around (less stable) because 23.5 M weights were trained on 320 images. BCE overfitted more (0.90 accuracy, 4 camels called horses); CCE did better (0.95, AUC 0.997). A smaller learning rate or early stopping would help."}),e.jsx(_,{q:"Overall",children:"Frozen training was slower but smooth and gave the best model (CCE frozen, 0.975). Full fine-tuning was fast but unstable and overfits with little data. The test set has 40 images, so one image = 2.5%."}),e.jsx(m,{id:"ifs",children:"Variations"}),e.jsx(q,{rows:[["Change the decision threshold (e.g. 0.3)",e.jsxs(e.Fragment,{children:[e.jsx("code",{children:'y_pred = (r["y_prob"] >= 0.3).astype(int)'})," then ",e.jsx("code",{children:'get_metrics(r["y_true"], y_pred, r["y_prob"])'})]})],["Make horse the negative class","Rename the folders so horse sorts first, or swap: y = 1 - y"],["Only two of the four models","Delete lines from MODELS"],["Report the metrics as a table",e.jsxs(e.Fragment,{children:[e.jsx("code",{children:"print(results_table(results))"})," (already at the end)"]})],["Metrics by hand with sklearn",e.jsxs(e.Fragment,{children:[e.jsx("code",{children:"precision_score, recall_score, f1_score, roc_auc_score"})," (imported in the block)"]})],["Do it in Keras",e.jsx("a",{href:"#/keras/block-keras_transfer",children:"Keras transfer block"})]]}),e.jsx(m,{id:"theory",children:"Theory answers"}),e.jsx(_,{q:"What is a confusion matrix?",children:"A table comparing true labels (rows) with predicted labels (columns). For 2 classes it holds TP, TN, FP and FN, so it shows which kind of mistakes the model makes, not just how many."}),e.jsx(_,{q:"What is accuracy and how is it measured?",children:"The fraction of all predictions that are correct: (TP + TN) / (TP + TN + FP + FN)."}),e.jsx(_,{q:"What is precision and how is it measured?",children:"Of everything predicted positive, the fraction that really is positive: TP / (TP + FP)."}),e.jsx(_,{q:"What is sensitivity and how is it measured?",children:"Also called recall or true positive rate. Of all actual positives, the fraction the model found: TP / (TP + FN)."}),e.jsx(_,{q:"What is specificity and how is it measured?",children:"Of all actual negatives, the fraction correctly predicted negative: TN / (TN + FP)."}),e.jsx(_,{q:"What is an ROC curve and how is it computed?",children:"It plots the true positive rate (sensitivity) against the false positive rate (1 − specificity). Take the predicted probabilities, try every threshold from 1 down to 0, and compute TPR and FPR at each one; every threshold is one point. The area under it (AUC) is 1 for a perfect model and 0.5 for random guessing."}),e.jsx(_,{q:"When to use softmax vs sigmoid in the last layer?",children:"Softmax when each input belongs to exactly one of several classes (outputs add up to 1). Sigmoid for binary problems with one output, or multi-label problems where an input can have several classes at once. For two classes both give the same answer; one sigmoid output is simpler."}),e.jsx(Q,{topic:"binary"})]})}function vt(){return e.jsxs(e.Fragment,{children:[e.jsxs(B,{kicker:"HW04 · MNIST",title:"CNN from scratch",likely:"high",children:["Build a small ",e.jsx(a,{k:"cnn",children:"CNN"})," in PyTorch, train it on ",e.jsx(a,{k:"mnist",children:"MNIST"})," (or Fashion-MNIST / CIFAR-10), then compare more layers, batch sizes and activations."]}),e.jsx(O,{id:"cnn"}),e.jsx(O,{id:"cnn_exp"}),e.jsx(m,{id:"settings",children:"Settings"}),e.jsx(U,{rows:[["DATASET","Which built-in dataset. Downloads automatically into ~/datasets.",e.jsxs(e.Fragment,{children:[e.jsx("code",{children:'"MNIST"'}),", ",e.jsx("code",{children:'"FashionMNIST"'}),", ",e.jsx("code",{children:'"CIFAR10"'})]})],["VAL_FRACTION",e.jsxs(e.Fragment,{children:["Part of the 60,000 training images held out as ",e.jsx(a,{k:"validation",children:"validation"}),". HW04 B: 10%."]}),"0.1"],["BATCH_SIZE",e.jsxs(e.Fragment,{children:["Images per weight update (",e.jsx(a,{k:"batch",children:"batch"}),"). HW04 B: 32."]}),"32, 64, 128, 256"],["EPOCHS",e.jsxs(e.Fragment,{children:["Full passes over the training data (",e.jsx(a,{k:"epoch",children:"epochs"}),"). HW04 B: 10."]}),"10 (1 to test)"],["LR",e.jsxs(e.Fragment,{children:[e.jsx(a,{k:"lr",children:"Learning rate"}),"."]}),"0.001"],["OPTIMIZER",e.jsxs(e.Fragment,{children:["Weight-update rule (",e.jsx(a,{k:"optimizer",children:"optimizer"}),"). HW04 B: Adam."]}),e.jsxs(e.Fragment,{children:[e.jsx("code",{children:'"adam"'}),", ",e.jsx("code",{children:'"sgd"'})]})],["DROPOUT",e.jsxs(e.Fragment,{children:["Fraction of neurons switched off while training (",e.jsx(a,{k:"dropout",children:"dropout"}),"). HW04 B: 0.5."]}),"0.25, 0.5"],["ACTIVATION",e.jsxs(e.Fragment,{children:[e.jsx(a,{k:"activation",children:"Activation function"})," after each conv layer. HW04 B: relu."]}),e.jsxs(e.Fragment,{children:[e.jsx("code",{children:'"relu"'}),", ",e.jsx("code",{children:'"tanh"'}),", ",e.jsx("code",{children:'"leaky_relu"'}),", ",e.jsx("code",{children:'"elu"'}),", ",e.jsx("code",{children:'"gelu"'}),", ",e.jsx("code",{children:'"sigmoid"'})]})],["CHANNELS",e.jsxs(e.Fragment,{children:["One number per ",e.jsx(a,{k:"conv",children:"conv layer"})," = how many ",e.jsx(a,{k:"filter",children:"filters"})," it has."]}),e.jsxs(e.Fragment,{children:[e.jsx("code",{children:"(16,)"})," 1 layer, ",e.jsx("code",{children:"(16, 32)"})," 2, ",e.jsx("code",{children:"(16, 32, 64)"})," 3"]})]]}),e.jsxs(V,{type:"tip",title:"Want the exact homework model?",children:["Swap the ",e.jsx("code",{children:"make_cnn(...)"})," line for ",e.jsx("code",{children:"BaseCNN(...)"})," (Part A: Conv → MaxPool → Flatten → Dropout → FC) or"," ",e.jsx("code",{children:"DeepCNN(...)"})," (Part B: two conv layers). Both are in the CNN models block."]}),e.jsx(m,{id:"shapes",children:"Shape math (why 16 × 13 × 13)"}),e.jsxs("p",{children:["Conv output size = ",e.jsx("code",{children:"(input − kernel + 2·padding) / stride + 1"}),". A 2×2"," ",e.jsx(a,{k:"maxpool",children:"max pool"})," halves it (rounding down)."]}),e.jsx(P,{head:["Layer","BaseCNN (no padding)","DeepCNN / make_cnn (padding=1)"],rows:[["Input","1 × 28 × 28","1 × 28 × 28"],["Conv 3×3, 16 filters","16 × 26 × 26","16 × 28 × 28"],["MaxPool 2×2","16 × 13 × 13","16 × 14 × 14"],["Conv 3×3, 32 filters","—","32 × 14 × 14"],["MaxPool 2×2","—","32 × 7 × 7"],[e.jsx(a,{k:"flatten",children:"Flatten"}),"2,704 numbers","1,568 numbers"],[e.jsx(a,{k:"dense",children:"Linear"}),"2704 → 10","1568 → 10"]]}),e.jsxs("p",{className:"muted",children:[e.jsx("code",{children:"make_cnn"}),' computes the flatten size itself, so the error "mat1 and mat2 shapes cannot be multiplied" cannot happen.']}),e.jsx(m,{id:"blocks",children:"Building blocks"}),e.jsxs(v,{id:"train_eval",children:[e.jsx(z,{rows:[["set_seed(42)",e.jsxs(e.Fragment,{children:["Same ",e.jsx(a,{k:"seed",children:"randomness"})," every run."]}),"—"],["train_model(model, train_loader, val_loader, epochs, lr, optimizer, patience)","Trains, checks validation every epoch, keeps the best epoch's weights. patience = early stopping.","history dict"],["evaluate(model, loader)","Loss + accuracy + all predictions, no learning.","dict: loss, accuracy, y_true, y_pred, y_prob"],["plot_history(history, title)",e.jsxs(e.Fragment,{children:[e.jsx(a,{k:"curve",children:"Learning curves"}),": loss and accuracy, train vs validation."]}),"—"],["predict_image(model, path, transform, class_names)","Classifies one image file.","(label, confidence)"],["count_params(model)",e.jsxs(e.Fragment,{children:["Total and trainable ",e.jsx(a,{k:"params",children:"parameters"}),"."]}),"(total, trainable)"]]}),e.jsxs("p",{children:["The loss is picked automatically: 1 output → binary cross-entropy, several outputs → cross-entropy. Runs on the"," ",e.jsx(a,{k:"cuda",children:"Apple GPU (mps)"})," when available."]}),e.jsx(w,{id:"train_eval"})]}),e.jsxs(v,{id:"data_builtin",children:[e.jsx(z,{rows:[["load_builtin(name, val_fraction, batch_size)","Downloads MNIST / FashionMNIST / CIFAR10, splits off validation.","train, val, test loaders, class_names, shape (C, H, W)"]]}),e.jsx(w,{id:"data_builtin"})]}),e.jsxs(v,{id:"cnn_models",children:[e.jsx(z,{rows:[["BaseCNN(in_channels, num_classes, img_size)","HW04 Part A model exactly.","model"],["DeepCNN(in_channels, num_classes, img_size)","HW04 Part B deeper model exactly.","model"],["make_cnn(in_channels, num_classes, img_size, channels, activation, dropout, hidden, batchnorm)",e.jsxs(e.Fragment,{children:["Any depth from settings. ",e.jsx("code",{children:"batchnorm=True"})," adds ",e.jsx(a,{k:"batchnorm",children:"batch normalization"}),"."]}),"model"]]}),e.jsx(w,{id:"cnn_models"})]}),e.jsx(v,{id:"cnn_recipe",children:e.jsx(w,{id:"cnn_recipe"})}),e.jsxs(v,{id:"cnn_experiments",children:[e.jsxs("p",{children:["Trains one fresh model per row and prints a comparison table. Add or delete rows in ",e.jsx("code",{children:"EXPERIMENTS"}),"."]}),e.jsx(w,{id:"cnn_experiments"}),e.jsx("p",{children:"Results from a test run (MNIST, 1 epoch each, Apple GPU):"}),e.jsx(P,{head:["Experiment","Test accuracy","Seconds / epoch"],rows:[["base (1 conv, batch 32, relu)","95.5%","6.3"],["2 conv layers","97.7%","6.3"],["3 conv layers","98.0%","7.0"],["batch 64","94.4%","3.3"],["batch 128","93.3%","2.6"],["batch 256","92.1%","2.1"],["tanh","93.6%","4.8"],["leaky_relu","95.3%","4.6"],["sigmoid","89.7%","4.6"]]}),e.jsx("p",{className:"muted",children:"Your full 10-epoch homework runs: base CNN 98.13%, deep CNN 99.06%."})]}),e.jsx(m,{id:"ifs",children:"Variations"}),e.jsx(q,{rows:[["Train for 10 epochs with 10% validation, batch 32, Adam, dropout 0.5, relu","These are already the defaults"],["Report confusion matrix + test accuracy","Already printed at the end of the CNN script"],["Add a hidden fully connected layer",e.jsx("code",{children:"make_cnn(..., hidden=128)"})],["Add batch normalization",e.jsx("code",{children:"make_cnn(..., batchnorm=True)"})],["Use 5×5 filters",e.jsx("code",{children:"make_cnn(..., kernel_size=5, padding=2)"})],["Augment MNIST",e.jsxs(e.Fragment,{children:[e.jsx("code",{children:"load_builtin(..., train_transform=transforms.Compose([transforms.RandomRotation(10), transforms.ToTensor()]))"})," (no flips: a flipped 6 is not a 6)"]})],["Plot accuracy vs batch size",e.jsx("code",{children:'table["Test accuracy"].plot.bar()'})]]}),e.jsx(m,{id:"theory",children:"Theory answers"}),e.jsx(_,{q:"What is the difference between an epoch and a batch?",children:"A batch is a small group of images (e.g. 32) used for one weight update. An epoch is one full pass over all training images, i.e. many batches: 54,000 / 32 ≈ 1,688 updates per epoch."}),e.jsx(_,{q:"How does batch size affect training time and performance?",children:"Bigger batches use the GPU better, so each epoch is faster (2.1 s at 256 vs 6.3 s at 32 above), but there are fewer weight updates per epoch, so after the same number of epochs accuracy is lower (92.1% vs 95.5%) and more epochs or a higher learning rate are needed. Small batches give noisier updates, which often generalize a bit better, but they are slower and use less memory per step."}),e.jsx(_,{q:"What is the purpose of the max pooling layer?",children:"It shrinks each feature map by keeping the strongest value in each 2×2 window. That cuts computation and parameters, keeps the most important signal, and makes the network less sensitive to small shifts of the digit."}),e.jsx(_,{q:"What is the purpose of a validation set?",children:"To check the model on images it never trained on after every epoch, so you can pick the best epoch/settings and spot overfitting, without touching the test set (which must stay unseen until the final evaluation)."}),e.jsx(_,{q:"Observations: more layers, activations",children:"More conv layers increased accuracy (95.5% → 98.0% after 1 epoch; 98.13% → 99.06% after 10) because deeper layers combine edges into strokes and shapes. ReLU and Leaky ReLU learned fastest; tanh was slower; sigmoid was worst because its gradients become very small (vanishing gradients), so learning is slow."}),e.jsxs(_,{q:"What does dropout do?",children:["It randomly switches off a fraction of neurons in each training step, so the network cannot rely on any single neuron. That reduces overfitting. It is automatically turned off by ",e.jsx("code",{children:"model.eval()"})," when testing."]}),e.jsx(Q,{topic:"cnn"})]})}const wt=`# In ANY folder-dataset script (transfer / binary), replace the load_folder_data(...) call with:
train_loader, val_loader, test_loader, classes = load_folder_data(
    train_dir, test_dir, size=224,
    train_transform=Albu(albu_train(224, "medium")),   # random changes, training only
    eval_transform=Albu(albu_eval(224)))               # validation/test: resize + normalize only`,kt=`# torchvision only (no albumentations): just switch it on
train_loader, val_loader, test_loader, classes = load_folder_data(train_dir, test_dir, augment=True)

# or write your own list:
from torchvision import transforms
train_tf = transforms.Compose([
    transforms.RandomResizedCrop(224, scale=(0.8, 1.0)),   # random zoom/crop
    transforms.RandomHorizontalFlip(),                     # mirror left-right (p=0.5)
    transforms.RandomRotation(15),                         # rotate up to +-15 degrees
    transforms.ColorJitter(brightness=0.2, contrast=0.2),  # lighting changes
    transforms.ToTensor(),
    transforms.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225]),
])`,jt=`# Keras: layers that only act during model.fit()
augment = keras.Sequential([
    keras.layers.RandomFlip("horizontal"),
    keras.layers.RandomRotation(0.1),      # 0.1 = up to 10% of a full turn (36 degrees)
    keras.layers.RandomZoom(0.1),
    keras.layers.RandomContrast(0.2),
])
x = augment(inputs)                        # put right after keras.Input(...)`;function Tt(){return e.jsxs(e.Fragment,{children:[e.jsxs(B,{kicker:"albumentations · not in any homework yet",title:"Data augmentation",likely:"mid",children:[e.jsx(a,{k:"augmentation",children:"Augmentation"})," randomly changes each training image every epoch (flip, rotate, brighten…), so a small dataset looks bigger and the model ",e.jsx(a,{k:"overfit",children:"overfits"})," less."]}),e.jsxs(V,{type:"exam",title:"Why this page exists",children:[e.jsx(a,{k:"albumentations",children:"albumentations"}),` is in the professor's install list, but none of the homeworks used it. The likely twist: "train the horses vs camels model with augmentation and compare."`]}),e.jsx(O,{id:"augment"}),e.jsx(m,{id:"rules",children:"Three rules"}),e.jsxs("ol",{className:"steps",children:[e.jsxs("li",{children:[e.jsx("b",{children:"Only training images."})," Validation and test images are just resized + normalized, otherwise the scores are not comparable."]}),e.jsxs("li",{children:[e.jsx("b",{children:"Changes must keep the label true."}),' A flipped horse is still a horse. A flipped "6" can look like a "9": no flips for digits.']}),e.jsxs("li",{children:[e.jsx("b",{children:"Normalize and ToTensorV2 go last"})," in an albumentations pipeline."]})]}),e.jsx(m,{id:"settings",children:"Settings"}),e.jsx(U,{rows:[["STRENGTH","How aggressive the random changes are.",e.jsxs(e.Fragment,{children:[e.jsx("code",{children:'"light"'})," flip only · ",e.jsx("code",{children:'"medium"'})," + move/zoom/rotate/brightness · ",e.jsx("code",{children:'"strong"'})," + color, blur, cut-out holes"]})],["MODEL_NAME","Pretrained model (layer4 must exist, so a ResNet).",e.jsxs(e.Fragment,{children:[e.jsx("code",{children:'"resnet18"'}),", ",e.jsx("code",{children:'"resnet50"'})]})],["EPOCHS","Augmented models usually need a few more epochs.","5–10"],["p (in each transform)","Probability that this change is applied to an image.","0.2–0.7"],["rotate=(-15, 15)","Random rotation range in degrees.","(-10, 10) to (-30, 30)"],["brightness_limit=0.2","Up to ±20% brighter/darker.","0.1–0.3"]]}),e.jsx(m,{id:"blocks",children:"Building blocks"}),e.jsxs(v,{id:"augment",children:[e.jsx(z,{rows:[["albu_train(size, strength)","Training pipeline: resize + random changes + normalize + tensor.","A.Compose"],["albu_eval(size)","Validation/test pipeline: resize + normalize + tensor.","A.Compose"],["Albu(pipeline)","Wrapper so an albumentations pipeline works in ImageFolder / load_folder_data / predict_image.","transform"],["show_augmented(image_path, pipeline)","One photo, 8 random versions (check they still look real).","—"]]}),e.jsx(w,{id:"augment"})]}),e.jsxs(v,{id:"augment_recipe",children:[e.jsx(w,{id:"augment_recipe"}),e.jsx("p",{className:"muted",children:"Test run (resnet18, 2 epochs): augmentation OFF 92.5% test accuracy, ON (strong) 95.0%, and the train-validation gap shrank. Expect small differences with 40 test images."})]}),e.jsx(m,{id:"plug",children:"Plug augmentation into other scripts"}),e.jsx(Y,{code:wt,title:"albumentations in the transfer / binary scripts"}),e.jsx(Y,{code:kt,title:"torchvision version"}),e.jsx(Y,{code:jt,title:"Keras version"}),e.jsx(m,{id:"cheatsheet",children:"albumentations cheat sheet (version 2.x names)"}),e.jsx(P,{head:["Transform","What it does","Example"],rows:[[e.jsx("code",{children:"A.HorizontalFlip(p=0.5)"}),"Mirror left-right","almost always safe for photos"],[e.jsx("code",{children:"A.VerticalFlip(p=0.5)"}),"Upside down","only for top-down images (cells, satellite)"],[e.jsx("code",{children:"A.Rotate(limit=15)"}),"Rotate up to ±15°",""],[e.jsx("code",{children:"A.Affine(scale=(0.9, 1.1), translate_percent=(-0.05, 0.05), rotate=(-15, 15))"}),"Zoom, shift and rotate in one","replaces the old ShiftScaleRotate"],[e.jsx("code",{children:"A.RandomResizedCrop(size=(224, 224), scale=(0.8, 1.0))"}),"Random crop then resize",e.jsxs(e.Fragment,{children:["v2 uses ",e.jsx("code",{children:"size="}),", not height/width"]})],[e.jsx("code",{children:"A.RandomBrightnessContrast(0.2, 0.2)"}),"Lighting changes",""],[e.jsx("code",{children:"A.HueSaturationValue()"}),"Color shifts",""],[e.jsx("code",{children:"A.GaussianBlur(blur_limit=(3, 5))"}),"Blur",""],[e.jsx("code",{children:"A.GaussNoise(std_range=(0.02, 0.1))"}),"Grainy noise",e.jsxs(e.Fragment,{children:["v2 uses ",e.jsx("code",{children:"std_range"})]})],[e.jsx("code",{children:"A.CoarseDropout(num_holes_range=(1, 6), hole_height_range=(0.05, 0.15), hole_width_range=(0.05, 0.15))"}),"Black rectangles (forces looking at the whole object)","v2 argument names"],[e.jsx("code",{children:"A.Resize(224, 224)"}),"Fixed size","always first"],[e.jsx("code",{children:"A.Normalize()"}),"ImageNet mean/std scaling","second to last"],[e.jsx("code",{children:"ToTensorV2()"}),"numpy H×W×C → torch C×H×W","always last"]]}),e.jsx(m,{id:"ifs",children:"Variations"}),e.jsx(q,{rows:[["Use albumentations on MNIST",e.jsxs(e.Fragment,{children:["Gray images: ",e.jsx("code",{children:"A.Compose([A.Rotate(limit=10), A.Normalize(mean=0, std=1), ToTensorV2()])"})," and convert with ",e.jsx("code",{children:"np.array(img)"})," (no ",e.jsx("code",{children:'.convert("RGB")'}),")"]})],["Show augmented images in a grid",e.jsx("code",{children:'show_augmented("dataset/train/horse/xxx.jpg", albu_train(224, "strong"))'})],["Different augmentations per experiment",e.jsxs(e.Fragment,{children:["Loop over ",e.jsx("code",{children:'["light", "medium", "strong"]'})," and call ",e.jsx("code",{children:"albu_train(224, s)"})]})]]}),e.jsx(m,{id:"theory",children:"Theory answers"}),e.jsx(_,{q:"What is data augmentation and why use it?",children:"Creating new training examples by applying random, label-preserving changes (flips, rotations, crops, color changes) to the existing images. The model sees more variety, so it learns the object instead of memorizing exact pixels: less overfitting and better accuracy on new images, especially with small datasets."}),e.jsx(_,{q:"Why not augment the validation and test sets?",children:"They must measure performance on real, unchanged images, and stay the same every epoch so results are comparable."}),e.jsx(_,{q:"What is the effect on the learning curve?",children:"Training accuracy rises more slowly (the task is harder) and the gap between training and validation shrinks. It may need a few more epochs to converge."})]})}function St(){return e.jsxs(e.Fragment,{children:[e.jsxs(B,{kicker:"HW05 · HW06 Part A",title:"Keras: filters & transfer",likely:"mid",children:[e.jsx(a,{k:"keras",children:"TensorFlow/Keras"})," versions: see what ",e.jsx(a,{k:"vgg",children:"VGG16"}),"'s"," ",e.jsx(a,{k:"filter",children:"filters"})," look for, plus Keras transfer learning and a Keras CNN."]}),e.jsx(O,{id:"keras_filters"}),e.jsx(m,{id:"filters",children:"Filter visualization (HW05)"}),e.jsxs("p",{children:["Start from a gray noise image, then repeatedly change its ",e.jsx("b",{children:"pixels"})," in the direction that makes one filter fire more (",e.jsx(a,{k:"ascent",children:"gradient ascent"}),"). The final image shows the pattern that filter detects. The model's weights never change."]}),e.jsx(U,{rows:[["MODEL_NAME","Any keras.applications model.",e.jsxs(e.Fragment,{children:[e.jsx("code",{children:'"VGG16"'}),", ",e.jsx("code",{children:'"ResNet50V2"'})," (the in-class ICA), ",e.jsx("code",{children:'"VGG19"'})]})],["LAYERS","Layers to visualize. The block prints every conv layer name.",e.jsx("code",{children:'["block1_conv1", …, "block5_conv1"]'})],["N_FILTERS","Filters per layer (the first N).","8"],["IMG_SIZE","Size of the generated image.","128"],["STEPS","Gradient-ascent steps. More = clearer, slower.","30"],["STEP_SIZE",'How far the pixels move per step (the "learning rate" here).',"10.0"]]}),e.jsx(P,{head:["Homework name","Keras layer name"],rows:[["conv1_1","block1_conv1"],["conv2_1","block2_conv1"],["conv3_1","block3_conv1"],["conv4_1","block4_conv1"],["conv5_1","block5_conv1"]]}),e.jsx(v,{id:"keras_filters",children:e.jsx(w,{id:"keras_filters"})}),e.jsxs(V,{type:"tip",title:"The in-class ICA version (ResNet50V2, middle layer)",children:[e.jsx("code",{children:'MODEL_NAME = "ResNet50V2"'}),", ",e.jsx("code",{children:'LAYERS = ["conv3_block4_out"]'}),". Tested."]}),e.jsxs(v,{id:"keras_feature_maps",children:[e.jsxs("p",{children:["The other view: feed a real photo and show each filter's output (",e.jsx(a,{k:"featuremap",children:"feature map"}),"). Run after the filter block (it reuses ",e.jsx("code",{children:"model"}),")."]}),e.jsx(w,{id:"keras_feature_maps"})]}),e.jsx(m,{id:"transfer",children:"Keras transfer learning (HW06 in Keras)"}),e.jsx(O,{id:"keras_transfer"}),e.jsx(U,{rows:[["TRAIN_DIR / TEST_DIR","Folders with one sub-folder per class.",e.jsx("code",{children:'"dataset/train"'})],["BASE","Pretrained base.",e.jsxs(e.Fragment,{children:[e.jsx("code",{children:'"ResNet50"'}),", ",e.jsx("code",{children:'"VGG16"'}),", ",e.jsx("code",{children:'"MobileNetV2"'}),", ",e.jsx("code",{children:'"EfficientNetB0"'})]})],["HEAD",e.jsxs(e.Fragment,{children:[e.jsx("code",{children:'"sigmoid"'})," = Dense(1) + ",e.jsx(a,{k:"bce",children:"BCE"}),"; ",e.jsx("code",{children:'"softmax"'})," = Dense(N) + ",e.jsx(a,{k:"cce",children:"CCE"})," with one-hot labels."]}),""],["FINE_TUNE","False: base frozen. True: everything learns (learning rate is divided by 10 automatically).","False / True"],["AUGMENT","Random flip + rotation layers (training only).","True"],["EPOCHS","Early stopping (patience 3) keeps the best epoch.","10"]]}),e.jsxs(v,{id:"keras_transfer",children:[e.jsxs("p",{children:["Needs the ",e.jsx("a",{href:"#/binary/block-metrics",children:"Metrics block"})," first (for get_metrics, plot_confusion, plot_roc)."]}),e.jsx(w,{id:"keras_transfer"})]}),e.jsx(m,{id:"cnn",children:"Keras CNN from scratch (HW04 in Keras)"}),e.jsx(O,{id:"keras_cnn"}),e.jsx(v,{id:"keras_cnn",children:e.jsx(w,{id:"keras_cnn"})}),e.jsx(m,{id:"translate",children:"PyTorch ↔ Keras"}),e.jsx(P,{head:["Idea","PyTorch","Keras"],rows:[["Fully connected layer",e.jsx("code",{children:"nn.Linear(2048, 1)"}),e.jsx("code",{children:"layers.Dense(1)"})],["Freeze",e.jsx("code",{children:"p.requires_grad = False"}),e.jsx("code",{children:"base.trainable = False"})],["Train","write the loop (train_model)",e.jsx("code",{children:"model.fit(train_ds, validation_data=val_ds, epochs=10)"})],["Test",e.jsx("code",{children:"evaluate(model, loader)"}),e.jsx("code",{children:"model.evaluate(test_ds)"})],["Predict",e.jsx("code",{children:"model(x)"}),e.jsx("code",{children:"model.predict(x)"})],["Image shape","[batch, channels, height, width]","[batch, height, width, channels]"],["Load folders",e.jsx("code",{children:"datasets.ImageFolder"}),e.jsx("code",{children:"keras.utils.image_dataset_from_directory"})],["Pretrained model",e.jsx("code",{children:'models.resnet50(weights="DEFAULT")'}),e.jsx("code",{children:'keras.applications.ResNet50(weights="imagenet", include_top=False)'})],["Save",e.jsx("code",{children:'torch.save(model.state_dict(), "m.pt")'}),e.jsx("code",{children:'model.save("m.keras")'})]]}),e.jsx(m,{id:"ifs",children:"Variations"}),e.jsx(q,{rows:[["Visualize the LAST conv of each block",e.jsx("code",{children:'LAYERS = ["block1_conv2", "block2_conv2", "block3_conv3", "block4_conv3", "block5_conv3"]'})],["16 filters instead of 8",e.jsx("code",{children:"N_FILTERS = 16"})],["Show the whole model / output shapes",e.jsx("code",{children:"model.summary()"})],["Keras ResNet50 base only (HW06 A)",e.jsx("code",{children:'keras.applications.ResNet50(weights="imagenet", include_top=False, input_shape=(224, 224, 3))'})],["Unfreeze only the last N layers",e.jsxs(e.Fragment,{children:[e.jsx("code",{children:"base.trainable = True"})," then ",e.jsx("code",{children:"for l in base.layers[:-20]: l.trainable = False"}),", recompile"]})]]}),e.jsx(m,{id:"theory",children:"Theory answers"}),e.jsx(_,{q:"What do you notice in the different filters? (HW05)",children:"Filters become more complex the deeper the layer. block1 filters are plain colors and simple edges at different angles; block2–3 combine them into textures and repeated lines; block4–5 show complicated, abstract patterns that look like parts of objects."}),e.jsx(_,{q:"What kind of information does each filter learn?",children:"Early layers: edges, colors, lines (general for any image). Middle layers: textures, curves, simple shapes. Deep layers: combinations of those, close to object parts. The network builds a hierarchy: edges/colors → textures/shapes → complex abstract features."}),e.jsx(_,{q:"How does the visualization algorithm work? (the ICA steps)",children:`1) Load a pretrained CNN without its classification top. 2) Pick a layer and build a feature extractor that outputs it. 3) Pick a filter. 4) Start from a random noise image. 5) Feed it through and take the filter's mean activation as the "loss". 6) Compute the gradient of that activation with respect to the input pixels. 7) Normalize it and add it to the image (gradient ascent). 8) Repeat ~30 times. 9) Show the image: it is the pattern that filter responds to most.`}),e.jsx(Q,{topic:"keras"})]})}function At(){return e.jsxs(e.Fragment,{children:[e.jsxs(B,{kicker:"HW01 · HW02 Part A",title:"Image basics (OpenCV)",likely:"mid",children:["Load an image, count ",e.jsx(a,{k:"pixel",children:"pixels"}),", split color ",e.jsx(a,{k:"channel",children:"channels"}),", plot"," ",e.jsx(a,{k:"histogram",children:"histograms"}),", convert to ",e.jsx(a,{k:"grayscale",children:"grayscale"}),", and"," ",e.jsx(a,{k:"threshold",children:"threshold"}),"."]}),e.jsx(O,{id:"image"}),e.jsxs(V,{type:"warn",title:"The one trap",children:[e.jsx("code",{children:"cv2.imread"})," gives ",e.jsx(a,{k:"bgr",children:"BGR"}),", not RGB. Always convert before plotting (",e.jsx("code",{children:"load_image"})," does it for you), otherwise the cat looks blue."]}),e.jsx(m,{id:"settings",children:"Settings"}),e.jsx(U,{rows:[["IMAGE_PATH","Image file next to the notebook.",e.jsx("code",{children:'"cat.png"'})],["T","Threshold: pixels above T turn white (255), the rest black (0).",'127; or threshold(gray, mode="otsu") to pick it automatically']]}),e.jsxs(v,{id:"image_basics",children:[e.jsx(z,{rows:[["load_image(path)","Reads the file and converts BGR → RGB.","H × W × 3 array"],["show(img, title) / show_grid(images, titles)","Display one / several images (gray detected automatically).","—"],["image_info(img)","Height, width, channels, pixel count.","dict"],["split_channels(img)","Separate R, G, B (each a 2-D gray image).","R, G, B"],["to_gray(img)","RGB → grayscale (0.299 R + 0.587 G + 0.114 B).","H × W array"],["histogram(channel) / plot_histogram(img)","Unnormalized counts for values 0..255 (one line per channel for RGB).","256 counts"],["threshold(gray, T, mode)",e.jsx(e.Fragment,{children:'mode: "binary", "inverse", "otsu" (auto T), "adaptive" (per area).'}),"0/255 image"],["resize, blur, equalize, canny_edges","Resize, Gaussian blur (odd k), histogram equalization (more contrast), edge map.","image"]]}),e.jsx(w,{id:"image_basics"})]}),e.jsxs(v,{id:"image_recipe",children:[e.jsx("p",{children:"Every HW01 task (a–g, then Part B a–b) in order, with the numbers needed for the written answers."}),e.jsx(w,{id:"image_recipe"})]}),e.jsxs(v,{id:"image_skimage",children:[e.jsx("p",{children:"scikit-image is in the install list. It reads RGB directly (no BGR problem) and works with values 0–1."}),e.jsx(w,{id:"image_skimage"})]}),e.jsx(m,{id:"ifs",children:"Variations"}),e.jsx(q,{rows:[["Normalized histogram (percentages)",e.jsx("code",{children:"h = histogram(gray); h = h / h.sum()"})],["All 3 channel histograms in one plot",e.jsx("code",{children:"plot_histogram(img)"})],["Inverse threshold",e.jsx("code",{children:'threshold(gray, 127, mode="inverse")'})],["Automatic threshold",e.jsx("code",{children:'threshold(gray, mode="otsu")'})],["Load an image from a URL",e.jsxs(e.Fragment,{children:[e.jsx("code",{children:'import requests; open("x.jpg", "wb").write(requests.get(url).content)'})," then ",e.jsx("code",{children:'load_image("x.jpg")'})]})],["Save a result",e.jsx("code",{children:'cv2.imwrite("out.png", cv2.cvtColor(img, cv2.COLOR_RGB2BGR))'})],["Crop",e.jsx("code",{children:"img[y1:y2, x1:x2]"})]]}),e.jsx(m,{id:"theory",children:"Theory answers (HW01 Part B)"}),e.jsx(_,{q:"What differences do you see in the histograms of the color channels?",children:"The three shapes are similar (same scene), but blue is shifted toward darker values (mean 86.5 vs ~94 for red and green). Red and green are brighter, so the image has a warm tone. All three peak in the dark range (~20–24)."}),e.jsx(_,{q:"Is converting to grayscale the same as isolating a color channel? Why?",children:"No. One channel keeps only red, green or blue. Grayscale combines all three with weights that match human brightness perception (0.299 R + 0.587 G + 0.114 B). Both give a 1-channel image, but with different values."}),e.jsx(_,{q:"Differences between the grayscale and thresholded histograms?",children:"The grayscale histogram is spread over all 256 values (many shades). The thresholded one has only two spikes, at 0 and 255, because every pixel became black or white. The total pixel count is the same (651,420): gray bins 0–127 add up to the black pixels (469,430) and bins 128–255 to the white ones (181,990). Thresholding throws away the shading detail."}),e.jsx(Q,{topic:"image"})]})}const Nt=`pip install langchain-core langchain-ollama                     # HW02 B, Harness
pip install langchain-community langchain-huggingface sentence-transformers faiss-cpu ddgs   # + HW07
ollama pull mistral
ollama pull llava`;function Et(){return e.jsxs(e.Fragment,{children:[e.jsxs(B,{kicker:"HW02 Part B · HW-Harness · HW07",title:"LLM & LangChain",likely:"low",children:["Local ",e.jsx(a,{k:"llm",children:"LLMs"})," through ",e.jsx(a,{k:"ollama",children:"Ollama"}),": ask questions, give the model"," ",e.jsx(a,{k:"tool",children:"tools"}),", route by ",e.jsx(a,{k:"intent",children:"intent"}),", add memory, web search and vision."]}),e.jsxs(V,{type:"info",title:"Why this is marked unlikely",children:["LangChain, Ollama and FAISS are not in the exam install list. ",e.jsx("code",{children:"requests"})," is, and it can talk to Ollama directly, so that version comes first."]}),e.jsx(m,{id:"install",children:"Install + start"}),e.jsx(Y,{code:Nt,lang:"bash",title:"terminal"}),e.jsxs("p",{className:"muted",children:["Ollama must be running (open the app, or ",e.jsx("code",{children:"ollama serve"}),"). Check: ",e.jsx("code",{children:"ollama list"}),"."]}),e.jsx(m,{id:"requests",children:"No LangChain: only requests"}),e.jsxs(v,{id:"llm_requests",children:[e.jsx(z,{rows:[["ask(prompt, system, model, history)","One question → answer text.","string"],["ask_json(prompt)","Forces JSON output and returns a Python dict.","dict / list"],["ask_image(path, question)",e.jsxs(e.Fragment,{children:["Image + question to ",e.jsx(a,{k:"llava",children:"LLaVA"}),"."]}),"string"],["system_prompt()",e.jsxs(e.Fragment,{children:["A ",e.jsx(a,{k:"systemprompt",children:"system prompt"})," with today's date and time."]}),"string"]]}),e.jsx(w,{id:"llm_requests"})]}),e.jsx(m,{id:"langchain",children:"LangChain versions"}),e.jsxs(v,{id:"llm_langchain",children:[e.jsx(z,{rows:[["get_llm(model, temperature)",e.jsxs(e.Fragment,{children:["ChatOllama client. ",e.jsx(a,{k:"temperature",children:"temperature"})," 0 = repeatable."]}),"LLM"],["ask(llm, question, system, history)","Question → answer (system prompt includes the time).","string"],["parse_json(text) / ask_json(llm, prompt)","Pull JSON out of a reply.","dict / list"]]}),e.jsx(w,{id:"llm_langchain"})]}),e.jsxs(v,{id:"llm_tools",children:[e.jsxs("p",{children:["HW02 B: Mistral can't know the time. Fix: a tool. ",e.jsx("code",{children:"@tool"})," + a docstring is all it takes."]}),e.jsx(w,{id:"llm_tools"})]}),e.jsx(O,{id:"llm_harness"}),e.jsxs(v,{id:"llm_intents",children:[e.jsx("p",{children:`The original Harness notebook scored 20% because Mistral's replies ("Intent: ask_time.") never matched exactly, so everything fell back to chat. This version searches the reply for an intent name and handles "remember…" and images by rule first: 91.7% on the same test set.`}),e.jsx(w,{id:"llm_intents"})]}),e.jsx(O,{id:"llm_chatbot"}),e.jsxs(v,{id:"llm_chatbot",children:[e.jsx(z,{rows:[["ShortMemory(turns=5)","Last 5 question/answer turns (forgotten on restart).",".add, .messages, .clear"],["LongMemory(path)",e.jsxs(e.Fragment,{children:[e.jsx(a,{k:"faiss",children:"FAISS"})," vector store on disk, searched by meaning (",e.jsx(a,{k:"embedding",children:"embeddings"}),")."]}),".add, .search, .clear"],["web_search(query)","DuckDuckGo results, no API key.","[{title, url, snippet}]"],["capture_camera()","One webcam photo (macOS asks for permission).","path or None"],["chatbot(question, image_path)","Intent → tool/memory/web → answer → remember.","string"]]}),e.jsx(w,{id:"llm_chatbot"})]}),e.jsx(m,{id:"bugs",children:"Bugs in the original notebooks"}),e.jsx(P,{head:["Notebook","Problem","Fix"],rows:[["HW02 Part B, cell 9",e.jsxs(e.Fragment,{children:[e.jsx("code",{children:"llm_with_tools"})," was used but never defined in the submitted notebook (restored in your copy on Dec 13)."]}),e.jsx("code",{children:'llm_with_tools = ChatOllama(model="mistral").bind_tools([get_current_time])'})],["HW-Harness, Basic Tools",e.jsxs(e.Fragment,{children:[e.jsxs("code",{children:["memory = ",'{""}']})," is a set, so ",e.jsx("code",{children:"memory[key] = value"})," crashes."]}),e.jsxs("code",{children:["memory = ","{}"]})],["HW-Harness, classify_intent",'Exact-match check: any extra word → "chat" (20% accuracy).',"Use the Intent router block"]]}),e.jsx(m,{id:"ifs",children:"Variations"}),e.jsx(q,{rows:[["Use a different model",e.jsxs(e.Fragment,{children:[e.jsx("code",{children:'get_llm("qwen2.5:14b")'})," or ",e.jsx("code",{children:'MODEL = "llama3.2:1b"'})," (anything in ",e.jsx("code",{children:"ollama list"}),")"]})],["Add a new intent","Add a line to INTENTS, then an elif branch in chatbot()"],["Add a new tool",e.jsxs(e.Fragment,{children:["Write a function with ",e.jsx("code",{children:"@tool"})," and a docstring; pass it in the tools list"]})],["Remember more turns",e.jsx("code",{children:"ShortMemory(turns=10)"})],["More memories per answer",e.jsx("code",{children:"long_memory.search(question, k=5)"})]]}),e.jsx(m,{id:"theory",children:"Theory answers"}),e.jsxs(_,{q:"Why did Mistral give a wrong answer about the time? How do you fix it?",children:["An LLM only knows its training data; it has no clock or internet. Fix: give it the information. Either put the current date/time into the system prompt, or provide a tool (a function with a description of what it does, its arguments and what it returns) that the model can ask to call, e.g. ",e.jsx("code",{children:"get_current_time()"})," via LangChain tools or MCP."]}),e.jsx(_,{q:"What is intent classification and why use it?",children:"Deciding what the user wants (chat, time, save/read memory, web search, camera, image) before answering, so a router can call the right tool. Measure it like any classifier: accuracy and a confusion matrix on labeled test messages."}),e.jsx(_,{q:"Short-term vs long-term memory?",children:"Short-term: the last few turns, sent with every request, lost on restart. Long-term: facts stored as embeddings in a vector store (FAISS) on disk, searched by meaning and reloaded after a restart."}),e.jsx(_,{q:"When should the chatbot search the web?",children:`When the question needs current or changing information beyond the model's knowledge cutoff (news, prices, weather, "latest", years after the cutoff), and saved memory cannot answer it.`}),e.jsx(Q,{topic:"llm"})]})}const f=({children:s})=>e.jsx("code",{children:s});function It(){return e.jsxs(e.Fragment,{children:[e.jsx(B,{kicker:"Reference",title:"Fix errors fast",children:"Find the error text on the left (⌘F / Ctrl+F), apply the fix on the right."}),e.jsx(m,{id:"python",children:"Python / Jupyter"}),e.jsx(P,{head:["Error","Fix"],rows:[[e.jsx(f,{children:"ModuleNotFoundError: No module named 'x'"}),e.jsxs(e.Fragment,{children:[e.jsx(f,{children:"%pip install x"})," then Kernel → Restart. Names differ: cv2 → opencv-python, sklearn → scikit-learn, skimage → scikit-image, PIL → pillow"]})],[e.jsx(f,{children:"NameError: name 'train_model' is not defined"}),"A block was not run. Run the cells top to bottom (or paste the full script)."],[e.jsx(f,{children:"numpy.core.multiarray failed to import / _ARRAY_API not found"}),"Mixed NumPy versions (your old base env). Use the new exam environment."],[e.jsx(f,{children:"FileNotFoundError"}),e.jsxs(e.Fragment,{children:["Wrong folder. Check with ",e.jsx(f,{children:"!ls"})," / ",e.jsx(f,{children:"!ls dataset"}),"; paths are relative to the notebook"]})],["Kernel dies / restarts","Out of memory: smaller BATCH_SIZE, IMG_SIZE 160, resnet18."]]}),e.jsx(m,{id:"torch",children:"PyTorch"}),e.jsx(P,{head:["Error","Fix"],rows:[[e.jsx(f,{children:"mat1 and mat2 shapes cannot be multiplied (64x3136 and 2704x10)"}),e.jsxs(e.Fragment,{children:["The Linear layer size is wrong. Use ",e.jsx(f,{children:"make_cnn"})," (computes it) or set Linear input = channels × H × W after the last pool (the first number in the message)"]})],[e.jsx(f,{children:"Expected 4-dimensional input ... got 3-dimensional"}),e.jsxs(e.Fragment,{children:["Single image: add a batch dimension with ",e.jsx(f,{children:"x.unsqueeze(0)"})]})],[e.jsx(f,{children:"Given groups=1, weight of size [16, 1, 3, 3], expected input to have 1 channels, but got 3"}),e.jsxs(e.Fragment,{children:["in_channels mismatch: use ",e.jsx(f,{children:"shape[0]"})," from load_builtin (CIFAR10 = 3, MNIST = 1)"]})],[e.jsx(f,{children:"Expected all tensors to be on the same device"}),e.jsxs(e.Fragment,{children:["Move both: ",e.jsx(f,{children:"x, y = x.to(DEVICE), y.to(DEVICE)"})," and ",e.jsx(f,{children:"model.to(DEVICE)"})]})],[e.jsx(f,{children:"Target 2 is out of bounds"}),"num_classes too small: use num_classes=len(classes)."],[e.jsx(f,{children:"Using a target size that is different to the input size"}),e.jsxs(e.Fragment,{children:["BCE with 1 output needs ",e.jsx(f,{children:"out.squeeze(1)"})," and float labels (train_model handles this)"]})],[e.jsx(f,{children:"The operator ... is not currently implemented for the MPS device"}),e.jsxs(e.Fragment,{children:["Run this first: ",e.jsx(f,{children:'import os; os.environ["PYTORCH_ENABLE_MPS_FALLBACK"] = "1"'}),", or use ",e.jsx(f,{children:'DEVICE = "cpu"'})]})],["Accuracy stuck at 50% (2 classes)","Learning rate too high (try 1e-4) or labels wrong; check show_batch."],["Loss is nan","Learning rate too high; lower it 10x."],["Everything is trainable when it should be frozen",e.jsxs(e.Fragment,{children:["Check ",e.jsx(f,{children:"show_layers(model)"})," and ",e.jsx(f,{children:"count_params(model)"}),"; use freeze=True"]})],["Very slow",e.jsxs(e.Fragment,{children:["Device should print ",e.jsx(f,{children:"mps"}),"; use resnet18, fewer epochs, smaller IMG_SIZE"]})]]}),e.jsx(m,{id:"keras",children:"TensorFlow / Keras"}),e.jsx(P,{head:["Error","Fix"],rows:[[e.jsx(f,{children:"Input 0 of layer ... is incompatible: expected shape=(None, 224, 224, 3), found (None, 256, 256, 3)"}),e.jsxs(e.Fragment,{children:["Use the same IMG_SIZE in ",e.jsx(f,{children:"image_dataset_from_directory(image_size=...)"})," and the model"]})],[e.jsx(f,{children:"No such layer: conv1_1"}),e.jsxs(e.Fragment,{children:["Keras names are ",e.jsx(f,{children:"block1_conv1"}),"; print ",e.jsx(f,{children:"[l.name for l in model.layers]"})]})],[e.jsx(f,{children:"logits and labels must have the same shape ((None, 1) vs (None, 2))"}),e.jsxs(e.Fragment,{children:["sigmoid head needs ",e.jsx(f,{children:'label_mode="binary"'}),"; softmax head needs ",e.jsx(f,{children:'label_mode="categorical"'})]})],["Accuracy stays ~0.5 with a frozen base",e.jsxs(e.Fragment,{children:["Wrong preprocessing: use the model's own ",e.jsx(f,{children:"preprocess_input"})," (the block does)"]})]]}),e.jsx(m,{id:"data",children:"Data, Kaggle, images"}),e.jsx(P,{head:["Error","Fix"],rows:[[e.jsx(f,{children:"Couldn't find any class folder in ..."}),e.jsxs(e.Fragment,{children:["ImageFolder needs ",e.jsx(f,{children:"folder/class_name/image.jpg"}),". Point it one level deeper (use ",e.jsx(f,{children:"find_dir"}),")"]})],[e.jsx(f,{children:"AssertionError: train/test class folders differ"}),"Train and test have different class folder names; fix or merge."],["Kaggle asks to log in",e.jsxs(e.Fragment,{children:["Public data: use kagglehub or ",e.jsx(f,{children:"kaggle datasets download owner/name"}),". Private: ",e.jsx(f,{children:"kaggle auth login"})]})],["CIFAR-10 download takes forever","Its server is very slow (30+ min in testing). Run the warm-up cell before the exam, or use MNIST / FashionMNIST."],["Image looks blue",e.jsxs(e.Fragment,{children:["OpenCV is BGR: ",e.jsx(f,{children:"cv2.cvtColor(img, cv2.COLOR_BGR2RGB)"})]})],[e.jsx(f,{children:"cv2.imread returned None"}),"Wrong file name/path (OpenCV doesn't raise an error itself)."],["albumentations: unexpected keyword argument",e.jsxs(e.Fragment,{children:["Version 2 renamed things: ",e.jsx(f,{children:"RandomResizedCrop(size=(224, 224))"}),", ",e.jsx(f,{children:"GaussNoise(std_range=...)"}),", ",e.jsx(f,{children:"Affine"})," instead of ShiftScaleRotate"]})]]}),e.jsx(m,{id:"hw08-12",children:"Detection, ViT, BLIP, segmentation (HW08–HW12)"}),e.jsx(P,{head:["Error","Fix"],rows:[[e.jsx(f,{children:"module 'cv2.dnn' has no attribute 'readNetFromDarknet'"}),e.jsxs(e.Fragment,{children:["OpenCV 5 got installed: ",e.jsx(f,{children:'%pip install "opencv-python<5" "opencv-python-headless<5"'}),", then Kernel → Restart"]})],[e.jsxs(e.Fragment,{children:[e.jsx(f,{children:"Failed to parse NetParameter file: yolov3.cfg"})," / weights error"]}),e.jsxs(e.Fragment,{children:["A download was cut off: delete ",e.jsx(f,{children:"~/datasets/yolov3"})," and run ",e.jsx(f,{children:"get_yolo_files()"})," again"]})],[e.jsxs(e.Fragment,{children:[e.jsx(f,{children:"No module named 'transformers'"})," / ",e.jsx(f,{children:"'segment_anything'"})]}),e.jsxs(e.Fragment,{children:[e.jsx(f,{children:"%pip install transformers"})," / ",e.jsx(f,{children:"%pip install segment-anything"}),", then restart (both are already in pc-final)"]})],["OWLv2 finds nothing","Threshold too high: OWLv2 scores are often only 0.2–0.4. Try 0.1–0.2."],[e.jsxs(e.Fragment,{children:[e.jsx(f,{children:"403 Forbidden"})," / ",e.jsx(f,{children:"cannot identify image file"})," when loading a URL"]}),e.jsx(e.Fragment,{children:"The site blocks scripts: use another image URL, or download it in the browser and use the file name"})],[e.jsx(f,{children:"OpenCV cannot open the video"}),e.jsxs(e.Fragment,{children:["Wrong path or codec: check ",e.jsx(f,{children:"!ls"}),"; convert to .mp4 or use the default sample URL"]})],["Output .mp4 does not play in QuickTime",e.jsxs(e.Fragment,{children:["Open it in VLC or the browser, or change ",e.jsx(f,{children:'"mp4v"'})," to ",e.jsx(f,{children:'"avc1"'})]})],["ViT error in extract_patches / reshape","IMG_SIZE must be a multiple of PATCH_SIZE (224 with 16 or 32)."],["ViT accuracy stuck near 50%","Normal with ~300 images: ViTs need lots of data. Train longer, or report it and compare with the CNN."],["BLIP warning about max_length","Harmless (only a generation-length notice)."],[e.jsx(f,{children:"FileNotFoundError: sam_vit_b_01ec64.pth"}),e.jsxs(e.Fragment,{children:["Use ",e.jsx(f,{children:"load_sam()"}),": it downloads the checkpoint (375 MB) to ",e.jsx(f,{children:"~/datasets"})]})],["SAM script ran but made no masks",e.jsxs(e.Fragment,{children:[e.jsx(f,{children:"prompts.json"})," is empty (click tool closed early): delete it or run the tool again and press Enter after each image"]})],["Click / outline tool window never opens",e.jsxs(e.Fragment,{children:["Run it in Terminal with ",e.jsx(f,{children:"python prompt_tool.py"}),", not inside Jupyter"]})],[e.jsx(f,{children:"Mask sizes differ"}),"The reference was drawn on a different-size image: outline the same files that are in images/."]]}),e.jsx(m,{id:"llm",children:"Ollama / LangChain"}),e.jsx(P,{head:["Error","Fix"],rows:[[e.jsx(f,{children:"Connection refused localhost:11434"}),e.jsxs(e.Fragment,{children:["Ollama is not running: open the app or ",e.jsx(f,{children:"ollama serve"})]})],[e.jsx(f,{children:'model "mistral" not found'}),e.jsx(f,{children:"ollama pull mistral"})],[e.jsx(f,{children:"does not support tools"}),"Use a tool-capable model: mistral, llama3.1, qwen2.5."],["Camera unavailable","macOS: System Settings → Privacy → Camera → allow your terminal/Jupyter app, then restart it."]]})]})}function Pt({sub:s}){const[t,n]=E.useState(""),r=Object.entries(_e).sort((c,g)=>c[1][0].localeCompare(g[1][0])),d=r.filter(([,[c,g]])=>(c+" "+g).toLowerCase().includes(t.toLowerCase()));return E.useEffect(()=>{s&&document.getElementById("g-"+s)?.classList.add("is-flash")},[s]),e.jsxs(e.Fragment,{children:[e.jsx(B,{kicker:"Reference",title:"Glossary",children:"Every technical word on this site in plain English. The same text appears when you hover a dotted word."}),e.jsx("input",{className:"filter",type:"search",placeholder:`Filter ${r.length} words…`,value:t,onChange:c=>n(c.target.value),"aria-label":"Filter glossary"}),e.jsx("dl",{className:"glossary",children:d.map(([c,[g,i]])=>e.jsxs("div",{id:"g-"+c,className:"g-item",children:[e.jsx("dt",{children:g}),e.jsx("dd",{children:i})]},c))}),!d.length&&e.jsx("p",{className:"muted",children:"No match."})]})}function Lt(){return e.jsxs(e.Fragment,{children:[e.jsxs(B,{kicker:"HW08 · YOLOv3 + OWLv2",title:"Object detection",likely:"most",children:["Part A: ",e.jsx(a,{k:"yolo",children:"YOLOv3"})," through OpenCV, then compare raw boxes, a"," ",e.jsx(a,{k:"confidence",children:"confidence"})," filter and ",e.jsx(a,{k:"nms",children:"NMS"})," (removes duplicate boxes). Part B:"," ",e.jsx(a,{k:"owlv2",children:"OWLv2"})," finds people from text prompts (",e.jsx(a,{k:"openvocab",children:"open-vocabulary"}),") and saves padded crops."]}),e.jsx(O,{id:"yolo"}),e.jsx(O,{id:"owl"}),e.jsxs(V,{type:"warn",title:"YOLOv3 needs OpenCV 4.x",children:["OpenCV 5 removed ",e.jsx("code",{children:"cv2.dnn.readNetFromDarknet"}),". The ",e.jsx("code",{children:"pc-final"})," environment is pinned to 4.14 (a pip constraint stops upgrades). If you ever see ",e.jsx("code",{children:"AttributeError: module 'cv2.dnn' has no attribute 'readNetFromDarknet'"}),", run ",e.jsx("code",{children:'%pip install "opencv-python<5" "opencv-python-headless<5"'})," and restart the kernel."]}),e.jsx(m,{id:"settings",children:"Settings"}),e.jsx("p",{className:"muted",children:"YOLO script (Part A):"}),e.jsx(U,{rows:[["IMAGE","Photo to detect in: a URL or a file next to the notebook.",e.jsxs(e.Fragment,{children:[e.jsx("code",{children:'"test.jpg"'}),", any URL"]})],["CONF",e.jsxs(e.Fragment,{children:["Minimum ",e.jsx(a,{k:"confidence",children:"confidence"})," (",e.jsx(a,{k:"objectness",children:"objectness"})," × best class score) to keep a box."]}),"0.5, 0.3, 0.8"],["NMS",e.jsxs(e.Fragment,{children:["Overlap (",e.jsx(a,{k:"iou",children:"IoU"}),") above which two boxes count as duplicates; the weaker one is removed."]}),"0.5"],["NMS_TRY","NMS thresholds to compare side by side.",e.jsx("code",{children:"[0.3, 0.5, 0.8]"})],["INPUT_SIZE","YOLO resizes the photo to this square. Bigger finds smaller objects but is slower.","320, 416, 608"]]}),e.jsx("p",{className:"muted",children:"OWLv2 script (Part B):"}),e.jsx(U,{rows:[["IMAGE","URL (the homework said: an image from online) or a file.","any URL"],["PROMPTS","Words to search for. One box gets the best-matching word.",e.jsx("code",{children:'["person", "man", "woman", …]'})],["THRESHOLD","Minimum score. OWLv2 scores are low (0.2–0.4 for clear people).","0.20 (0.05 = junk, 0.4 = maybe nothing)"],["MAX_DETECTIONS","Keep at most this many boxes, best first.","15"],["PAD_RATIO","Extra space around each crop, as a fraction of the box size.","0, 0.10, 0.25"],["OUT_DIR","Folder for the crops.",e.jsx("code",{children:'"person_crops"'})]]}),e.jsx(m,{id:"ifs",children:"If the task says…"}),e.jsx(q,{rows:[["Use your own photo",e.jsxs(e.Fragment,{children:[e.jsx("code",{children:'IMAGE = "test.jpg"'})," (file next to the notebook) or a URL"]})],["Show boxes before and after NMS","Already in the YOLO script: 3 panels (no threshold / confidence / NMS)"],["Try different NMS thresholds",e.jsx(e.Fragment,{children:e.jsx("code",{children:"NMS_TRY = [0.3, 0.5, 0.8]"})})],["Change the confidence threshold",e.jsxs(e.Fragment,{children:[e.jsx("code",{children:"CONF = 0.3"})," (more boxes) or ",e.jsx("code",{children:"0.8"})," (fewer, surer)"]})],["Only show one class (e.g. person)",e.jsx(e.Fragment,{children:e.jsx("code",{children:'keep = [i for i in keep if classes[ids[i]] == "person"]'})})],["Count objects per class",e.jsx(e.Fragment,{children:e.jsx("code",{children:"from collections import Counter; Counter(classes[ids[i]] for i in keep)"})})],["Compute IoU of two boxes",e.jsx(e.Fragment,{children:e.jsx("code",{children:"iou_xywh(boxes[a], boxes[b])"})})],["Detect something else with OWLv2",e.jsxs(e.Fragment,{children:[e.jsx("code",{children:'PROMPTS = ["car", "bus", "truck"]'})," (any words, no training)"]})],["Faces instead of people",e.jsxs(e.Fragment,{children:[e.jsx("code",{children:'PROMPTS = ["face", "human face"]'}),", maybe ",e.jsx("code",{children:"THRESHOLD = 0.15"})]})],["OWLv2 finds nothing",e.jsxs(e.Fragment,{children:["Lower ",e.jsx("code",{children:"THRESHOLD"}),': check the printed "threshold 0.xx: N boxes" list']})],["Discuss threshold / padding",e.jsxs(e.Fragment,{children:["See the ",e.jsx("a",{href:"#/detect/theory",children:"theory answers"})]})]]}),e.jsx(m,{id:"blocks",children:"Building blocks"}),e.jsxs(v,{id:"yolo",children:[e.jsx(z,{rows:[["get_yolo_files()","Downloads yolov3.cfg, coco.names and yolov3.weights (236 MB) into ~/datasets/yolov3 once.","—"],["load_yolo()",e.jsxs(e.Fragment,{children:["Loads the Darknet network with cv2.dnn and the 80 ",e.jsx(a,{k:"coco",children:"COCO"})," class names."]}),"net, out_layers, classes"],["load_image_bgr(source)",e.jsxs(e.Fragment,{children:["File or URL → OpenCV ",e.jsx(a,{k:"bgr",children:"BGR"})," image."]}),"image"],["yolo_forward(net, out_layers, image, size)",e.jsxs(e.Fragment,{children:[e.jsx(a,{k:"blob",children:"Blob"})," (1/255, resize, BGR→RGB) → forward pass through the 3 output layers."]}),"3 arrays of rows (cx, cy, w, h, obj, 80 scores)"],["decode(outputs, image, conf_threshold)","Candidates → pixel boxes, keeping confidence above the threshold (-1 = keep all).","boxes, confs, ids"],["nms(boxes, confs, conf, nms_threshold)","cv2.dnn.NMSBoxes: removes overlapping duplicates.","indices kept"],["iou_xywh(a, b)","Intersection over union of two [x, y, w, h] boxes.","0..1"],["draw(image, boxes, …, keep, color)","Copy with rectangles + labels.","image"],["show_bgr(images, titles)","Side-by-side plot (converts BGR → RGB).","—"]]}),e.jsx(w,{id:"yolo"})]}),e.jsx(v,{id:"yolo_recipe",children:e.jsx(w,{id:"yolo_recipe"})}),e.jsxs(v,{id:"owl",children:[e.jsx(z,{rows:[["load_owlv2()",e.jsxs(e.Fragment,{children:["google/owlv2-base-patch16-ensemble on the Mac GPU (",e.jsx(a,{k:"mps",children:"mps"}),")."]}),"processor, model"],["load_pil(source)","URL (with a browser User-Agent) or file → RGB image.","PIL image"],["owl_detect(processor, model, image, prompts, threshold, max_det)","Text-prompt detection; boxes scaled to the padded square.","[(word, score, [x1, y1, x2, y2])]"],["save_crops(image, dets, pad_ratio, folder)","Pads every box, crops, saves PNGs.","padded dets, paths"],["draw_dets(image, dets)","Green numbered boxes with labels.","PIL image"],["show_crops(paths)","Grid of the saved crops.","—"]]}),e.jsx(w,{id:"owl"})]}),e.jsx(v,{id:"owl_recipe",children:e.jsx(w,{id:"owl_recipe"})}),e.jsx(m,{id:"numbers",children:"Numbers worth knowing"}),e.jsx(P,{head:["What","Value","Why"],rows:[["YOLOv3 raw predictions at 416","10,647",e.jsxs(e.Fragment,{children:["(13² + 26² + 52²) grid cells × 3 ",e.jsx(a,{k:"anchor",children:"anchor boxes"})," = 3,549 × 3"]})],["Values per prediction (COCO)","85",e.jsxs(e.Fragment,{children:["4 box numbers + 1 ",e.jsx(a,{k:"objectness",children:"objectness"})," + 80 class scores"]})],["Your HW08 A image","10,647 → 20 → 6","all → confidence > 0.5 → after NMS 0.5"],["NMS 0.3 / 0.5 / 0.8","6 / 6 / 11 boxes","higher threshold = more overlap allowed = more boxes survive"],["Your HW08 B image (OWLv2)","13 people at 0.20, 0 at 0.40","top score was only 0.36"],["OWLv2 boxes per image","3,600","a 60 × 60 grid of patches, one box each"]]}),e.jsx(m,{id:"theory",children:"Theory answers"}),e.jsx(_,{q:"What is the purpose of non-maximum suppression (NMS)?",children:"A detector predicts many overlapping boxes for the same object. NMS sorts boxes by confidence, keeps the best one, and removes every other box whose IoU with it is above the NMS threshold; then repeats with the next box left. Result: one box per object."}),e.jsx(_,{q:"What is IoU?",children:"Intersection over union = area where two boxes (or masks) overlap ÷ area they cover together. 1 = identical, 0 = no overlap. NMS uses it to find duplicates; evaluation uses it to check whether a prediction matches the truth (e.g. IoU ≥ 0.5 counts as a hit)."}),e.jsx(_,{q:"What happens when you change the NMS threshold?",children:"Low threshold (0.3): even boxes that overlap a little are treated as duplicates → fewer boxes, but two real objects standing close together can be merged. High threshold (0.8): only near-identical boxes are removed → duplicates survive (6 → 11 boxes in your HW)."}),e.jsx(_,{q:"Confidence threshold vs NMS threshold?",children:"The confidence threshold removes weak guesses (is there really an object here?). The NMS threshold removes duplicates among the strong guesses (is this the same object again?). Confidence first, then NMS."}),e.jsx(_,{q:"How do the OWLv2 confidence threshold and padding ratio affect quality?",children:"Threshold too high → real people are missed (at 0.40 your image had zero detections because the best score was 0.36). Too low (0.05) → extra weak and overlapping boxes. Padding: 0 can cut off hair or feet when a box is tight; a small padding (0.10) leaves margin; large padding pulls in background and neighbours when people stand close."}),e.jsxs(_,{q:"YOLO vs OWLv2?",children:["YOLO is a closed-set detector: it only knows the 80 ",e.jsx(a,{k:"coco",children:"COCO"})," classes it was trained on, but it is fast. OWLv2 is ",e.jsx(a,{k:"openvocab",children:"open-vocabulary"}),": it matches image regions to any text prompt using a vision-language (CLIP-style) model, so new classes need no training (",e.jsx(a,{k:"zeroshot",children:"zero-shot"}),"), but scores are lower and it is slower."]}),e.jsx(_,{q:"One-stage vs two-stage detectors?",children:"Two-stage (R-CNN, Fast/Faster R-CNN): first propose regions, then classify each. Accurate, slower. One-stage (YOLO, SSD): predict boxes and classes in one pass over a grid. Fast, good for real time."}),e.jsx(Q,{topic:"detect"})]})}function Rt(){return e.jsxs(e.Fragment,{children:[e.jsxs(B,{kicker:"HW09 · horses vs camels · Keras",title:"ViT vs CNN",likely:"most",children:["Build a ",e.jsx(a,{k:"vit",children:"Vision Transformer"})," from scratch, train it, then train a ",e.jsx(a,{k:"cnn",children:"CNN"})," on the same data with the same settings and compare accuracy, loss, mistakes, time and"," ",e.jsx(a,{k:"params",children:"parameter"})," count."]}),e.jsxs(O,{id:"vit",children:["Set ",e.jsx("code",{children:'MODELS = ["ViT"]'})," for Part A only. Your HW result: ViT 68.33% (394,818 parameters), CNN 75.00% (9,826,370)."]}),e.jsx(m,{id:"settings",children:"Settings"}),e.jsx(U,{rows:[["KAGGLE_SLUG / DATA_DIR","Dataset to download, or a folder you already have (class = folder name).",e.jsx("code",{children:'"horses_camels"'})],["IMG_SIZE","Images are resized to this square. Must be a multiple of PATCH_SIZE.","224 (try 128 if slow)"],["PATCH_SIZE",e.jsxs(e.Fragment,{children:["Side of each square ",e.jsx(a,{k:"patch",children:"patch"}),". Patches = (IMG_SIZE / PATCH_SIZE)²."]}),"16 → 196 patches, 32 → 49"],["PROJECTION_DIM",e.jsxs(e.Fragment,{children:["Length of each patch ",e.jsx(a,{k:"token",children:"token"})," (a list of numbers) after the Dense layer."]}),"64"],["NUM_HEADS",e.jsxs(e.Fragment,{children:[e.jsx(a,{k:"attention",children:"Attention"})," heads per transformer block."]}),"4"],["TRANSFORMER_LAYERS","How many transformer blocks are stacked.","4 (2 = faster)"],["BATCH_SIZE / EPOCHS / LR","Same for both models (the homework rule).","32 / 20 / 1e-3"],["SPLIT","Train and validation fractions; the rest is test.","(0.70, 0.15)"],["MODELS","Which models to train.",e.jsx("code",{children:'["ViT", "CNN"]'})]]}),e.jsx(m,{id:"ifs",children:"If the task says…"}),e.jsx(q,{rows:[["Change the patch size",e.jsxs(e.Fragment,{children:[e.jsx("code",{children:"PATCH_SIZE = 32"})," (49 patches: faster, coarser)"]})],["Change depth / heads / embedding size",e.jsxs(e.Fragment,{children:[e.jsx("code",{children:"TRANSFORMER_LAYERS"}),", ",e.jsx("code",{children:"NUM_HEADS"}),", ",e.jsx("code",{children:"PROJECTION_DIM"})]})],["Record training time",e.jsxs(e.Fragment,{children:["Printed by ",e.jsx("code",{children:"train_and_time"})," and in the final table"]})],["Same hyperparameters for both","Already: one BATCH_SIZE / EPOCHS / LR for both models"],["Confusion matrix / precision / recall",e.jsxs(e.Fragment,{children:[e.jsx("code",{children:"get_metrics(labels[te], y_pred, class_names=class_names)"})," after a model is trained"]})],["Add augmentation",e.jsxs(e.Fragment,{children:["In ",e.jsx("code",{children:"build_vit"}),": ",e.jsx("code",{children:'x = layers.RandomFlip("horizontal")(inputs)'})," then ",e.jsx("code",{children:"x = Patches(patch_size)(x)"}),"; in ",e.jsx("code",{children:"build_cnn"}),": ",e.jsx("code",{children:'model.add(layers.RandomFlip("horizontal"))'})," first"]})],["Show the image as patches",e.jsx(e.Fragment,{children:e.jsx("code",{children:"show_patches(path, PATCH_SIZE, IMG_SIZE)"})})],["Count parameters",e.jsxs(e.Fragment,{children:[e.jsx("code",{children:"model.count_params()"})," or ",e.jsx("code",{children:"model.summary()"})]})]]}),e.jsx(m,{id:"blocks",children:"Building blocks"}),e.jsxs(v,{id:"vit_data",children:[e.jsx(z,{rows:[["list_images(root)","Finds every image; the label is the folder name.","paths, labels, class_names"],["split_indices(n, train, val)","Shuffled 70 / 15 / 15 index split (seed 42).","train, val, test indices"],["make_ds(paths, labels, img_size, batch_size, shuffle)","tf.data: read → decode → resize → /255 → batch.","tf.data.Dataset"]]}),e.jsx(w,{id:"vit_data"})]}),e.jsxs(v,{id:"vit_model",children:[e.jsx(z,{rows:[["Patches(patch_size)","Keras layer: image → sequence of flattened patches.","[batch, patches, p·p·3]"],["PatchEncoder(num_patches, dim)",e.jsxs(e.Fragment,{children:["Dense projection + learned ",e.jsx(a,{k:"posembed",children:"position embedding"}),"."]}),"[batch, patches, dim]"],["transformer_block(x, heads, key_dim, mlp_units)",e.jsxs(e.Fragment,{children:[e.jsx(a,{k:"layernorm",children:"LayerNorm"})," → multi-head ",e.jsx(a,{k:"attention",children:"attention"})," → ",e.jsx(a,{k:"skip",children:"skip"}),"; LayerNorm → ",e.jsx(a,{k:"mlp",children:"MLP"})," (GELU) → skip."]}),"tensor"],["build_vit(img_size, patch_size, dim, heads, layers, classes)","The HW09 ViT, softmax output.","keras.Model"],["build_cnn(img_size, classes, filters)","4 × (Conv 3×3 + MaxPool) → Dense 256 → Dropout → softmax.","keras.Sequential"],["train_and_time(model, train, val, epochs, lr)",e.jsxs(e.Fragment,{children:[e.jsx(a,{k:"adam",children:"Adam"})," + sparse ",e.jsx(a,{k:"cce",children:"categorical cross-entropy"})," (labels as 0, 1 instead of one-hot), timed."]}),"history, seconds"],["plot_keras_history(history)","Loss and accuracy curves.","—"],["predict_labels(model, ds)","argmax of the softmax output.","array of class ids"],["show_patches(path, patch, size)","The image drawn as its patch grid.","—"]]}),e.jsx(w,{id:"vit_model"})]}),e.jsx(v,{id:"vit_recipe",children:e.jsx(w,{id:"vit_recipe"})}),e.jsxs(V,{type:"info",children:["Confusion matrices and metrics come from the ",e.jsx("a",{href:D("binary","block-metrics"),children:"Metrics block"})," (same one the PyTorch pages use)."]}),e.jsx(m,{id:"numbers",children:"Numbers worth knowing"}),e.jsx(P,{head:["What","Value"],rows:[["Patches for 224 × 224, patch 16","(224/16)² = 14² = 196"],["Values per patch (RGB, 16 × 16)","16 × 16 × 3 = 768"],["Your ViT (64-dim, 4 heads, 4 layers)","394,818 parameters, test 68.33%, ~67 s"],["Your CNN (32-64-128-256)","9,826,370 parameters, test 75.00%, ~69 s"],["Split of 400 images","280 train / 60 validation / 60 test"]]}),e.jsx(m,{id:"theory",children:"Theory answers"}),e.jsxs(_,{q:"How does a Vision Transformer work?",children:["It cuts the image into fixed-size ",e.jsx(a,{k:"patch",children:"patches"}),", flattens each patch and projects it to a vector (a ",e.jsx(a,{k:"token",children:"token"}),"), adds a ",e.jsx(a,{k:"posembed",children:"position embedding"})," so the model knows where each patch was, then runs transformer blocks: multi-head ",e.jsx(a,{k:"attention",children:"self-attention"}),"lets every patch look at every other patch, followed by an MLP. The tokens are pooled (or a class token is used) and a dense softmax layer classifies."]}),e.jsxs(_,{q:"Why did the CNN beat the ViT here?",children:["Only 280 training images. CNNs have built-in assumptions (",e.jsx(a,{k:"inductivebias",children:"inductive bias"}),"): local filters and weight sharing, so nearby pixels matter and a pattern is recognized anywhere. A ViT must learn those relations from data through attention, so it needs much more data (or pretraining) to do well."]}),e.jsx(_,{q:"ViT vs CNN: main differences?",children:"CNN: local receptive field that grows with depth, convolution + pooling, strong inductive bias, good with little data. ViT: global attention from the first layer (any patch to any patch), weak inductive bias, scales better with large datasets and pretraining; cost grows with the square of the number of patches."}),e.jsx(_,{q:"Why is a position embedding needed?",children:'Attention treats its input as a set: shuffling the patches gives the same result. The position embedding adds "where was this patch" to every token so spatial layout is not lost.'}),e.jsx(_,{q:"What does multi-head attention add?",children:'Several attention "heads" run in parallel, each with its own projections, so different heads can focus on different relations (e.g. shape vs texture) at the same time. Their outputs are concatenated.'}),e.jsx(_,{q:"Fewer parameters but slower: how?",children:"The ViT had 25× fewer parameters but similar training time: attention compares every patch with every other patch (196² pairs per head per layer), which is a lot of computation even with few weights. The CNN's parameters sit mostly in one big Dense layer after Flatten."}),e.jsx(Q,{topic:"vit"})]})}const Ct=`# Make label.json for a folder of images (1 = car, 0 = not a car). Edit the list, run once.
import json

labels = {"01.jpg": 1, "02.jpg": 1, "03.jpg": 1, "04.jpg": 0, "05.jpg": 0}
items = [{"file": f, "answer": "yes" if v else "no"} for f, v in labels.items()]
with open("car_dataset/label.json", "w") as f:
    json.dump(items, f, indent=1)
print(len(items), "labels saved")`;function Ft(){return e.jsxs(e.Fragment,{children:[e.jsxs(B,{kicker:"HW10 · car or not",title:"BLIP: VQA & ITM",likely:"mid",children:["Use ",e.jsx(a,{k:"blip",children:"BLIP"})," as a ",e.jsx(a,{k:"zeroshot",children:"zero-shot"})," classifier (no training): ask a yes/no question (",e.jsx(a,{k:"vqa",children:"VQA"}),') or score "a photo of a car" against the image (',e.jsx(a,{k:"itm",children:"ITM"}),"), then compare with your labels."]}),e.jsx(O,{id:"blip",children:"Your HW result: VQA long question 80%, short question 100%, ITM 0.5 → 70%, ITM 0.1 → 90%."}),e.jsxs(V,{type:"info",title:"Not in the professor's install list",children:["BLIP needs ",e.jsx("code",{children:"transformers"})," (already in ",e.jsx("code",{children:"pc-final"}),"). Each model downloads once (~1 GB): run the"," ",e.jsx("a",{href:D("setup","block-warmup"),children:"warm-up cell"})," before the exam."]}),e.jsx(m,{id:"data",children:"Your dataset"}),e.jsxs("p",{children:["A folder of images plus answers: either ",e.jsx("code",{children:"car_dataset/label.json"})," (what your HW used) or two sub-folders"," ",e.jsx("code",{children:"car_dataset/yes/"})," and ",e.jsx("code",{children:"car_dataset/no/"}),". To write the labels quickly:"]}),e.jsx(Y,{code:Ct,title:"label.json helper"}),e.jsx(m,{id:"settings",children:"Settings"}),e.jsx(U,{rows:[["DATA_DIR","Folder with the images and label.json (or yes/ and no/).",e.jsx("code",{children:'"car_dataset"'})],["QUESTION","The forced-choice question from the handout.",e.jsx("code",{children:'"Is this an image of a car? Restrict the answer to yes or no."'})],["SHORT_QUESTION","Same question without the extra instruction (wording matters).",e.jsx("code",{children:'"Is this an image of a car?"'})],["ITM_TEXT","Text compared with every image.",e.jsx("code",{children:'"a photo of a car"'})],["ITM_THRESHOLDS","Match probability above this → yes.",e.jsx("code",{children:"[0.5, 0.1]"})],["OPEN_QUESTION","Open question for the 'what kind of task' answer.",e.jsx("code",{children:'"What is in this image?"'})]]}),e.jsx(m,{id:"ifs",children:"If the task says…"}),e.jsx(q,{rows:[["Another object (dog, person…)",e.jsxs(e.Fragment,{children:["Change ",e.jsx("code",{children:"QUESTION"}),", ",e.jsx("code",{children:"SHORT_QUESTION"}),", ",e.jsx("code",{children:"ITM_TEXT"})," and the labels"]})],[e.jsx(a,{k:"caption",children:"Caption the images"}),e.jsxs(e.Fragment,{children:[e.jsx("code",{children:"caption(img)"})," (separate captioning model)"]})],["Free answer to any question",e.jsx(e.Fragment,{children:e.jsx("code",{children:'vqa_answer(img, "What color is the car?")'})})],["ROC / AUC for ITM",e.jsx(e.Fragment,{children:e.jsx("code",{children:"plot_roc(truth, match)"})})],["Pick the best ITM threshold",e.jsxs(e.Fragment,{children:["Try several: ",e.jsx("code",{children:"ITM_THRESHOLDS = [0.05, 0.1, 0.2, 0.5]"})]})],["Precision / recall / specificity","Printed by get_metrics for every method"]]}),e.jsx(m,{id:"blocks",children:"Building blocks"}),e.jsxs(v,{id:"blip",children:[e.jsx(z,{rows:[["blip(kind)","Loads 'vqa', 'itm' or 'caption' once and caches it.","processor, model"],["vqa_answer(image, question)","Free-text answer.","str"],["vqa_yes_no(image, question)",e.jsxs(e.Fragment,{children:["Forced choice: ",e.jsx(a,{k:"softmax",children:"softmax"})," over only the 'yes' and 'no' ",e.jsx(a,{k:"token",children:"token"})," scores, so the answer can only be yes or no."]}),"('yes'/'no', P(yes))"],["itm_score(image, text)","ITM head: probability the text matches the image.","0..1"],["caption(image)","Image description.","str"],["load_yes_no_dataset(folder)","label.json or yes/ + no/ folders.","[(path, answer)]"]]}),e.jsx(w,{id:"blip"})]}),e.jsx(v,{id:"blip_recipe",children:e.jsx(w,{id:"blip_recipe"})}),e.jsx(m,{id:"numbers",children:"Your HW10 results"}),e.jsx(P,{head:["Method","Accuracy","Notes"],rows:[["VQA, long question","80%",'"Restrict the answer to yes or no" made 2 cars say no'],["VQA, short question","100%","Directly asks whether a car is there"],["ITM, threshold 0.5","70%","Car scores were only 0.00–0.16: all cars missed"],["ITM, threshold 0.1","90%","Missed the photo where the car was tiny"]]}),e.jsx(m,{id:"theory",children:"Theory answers"}),e.jsx(_,{q:"Which approach classified better, and why?",children:'VQA. It directly checks whether a car is in the image. ITM measures whether "a photo of a car" describes the whole image, so a small car in a busy scene gets a low match score; it also depends heavily on the threshold. Question wording mattered too: the long "restrict the answer" version dropped VQA from 100% to 80%.'}),e.jsxs(_,{q:"Advantages and disadvantages of BLIP as a classifier vs a fine-tuned CNN / ViT?",children:["Advantages: no training and no labeled training data (zero-shot); a new class is just a new question; it can also explain or caption. Disadvantages: large and slow, sensitive to wording and thresholds, its scores are not tuned to your classes (your real cars scored at most 0.16 on ITM), and usually less accurate than a model"," ",e.jsx(a,{k:"finetune",children:"fine-tuned"})," on enough labeled data for one specific task."]}),e.jsx(_,{q:'"What is contained in this image?" vs "Is this an image of a car? yes or no" — what task is each?',children:'The first is open-ended VQA, close to captioning/recognition: BLIP generates any answer ("blue car", "dog"). The second is closed (binary) VQA used as classification: the answer is forced to yes or no, which can be scored against labels with accuracy and a confusion matrix.'}),e.jsxs(_,{q:"What are VQA, ITM and ITC?",children:["VQA: visual question answering, image + question → generated answer. ITM: image-text matching, a binary head that says match / no match (used here as a probability). ITC: image-text contrastive, compares image and text"," ",e.jsx(a,{k:"embedding",children:"embeddings"})," with a similarity score (CLIP-style), used for retrieval."]}),e.jsxs(_,{q:"How is BLIP built?",children:["A ",e.jsx(a,{k:"vit",children:"ViT"})," image encoder plus a BERT-style text transformer; image and text are aligned in a shared embedding space and fused with cross-attention (text tokens look at image patches), so one model can do captioning, VQA, retrieval and matching."]}),e.jsx(Q,{topic:"blip"})]})}const Mt=`conda activate pc-final
cd folder/with/the/notebook        # the folder that has images/
python prompt_tool.py              # HW12 A: click + point, shift/right-click - point, drag a box, Enter = next
python outline_tool.py images      # HW12 B: click around the edge, click the first point to close, x = cut, z = undo`;function Ot(){return e.jsxs(e.Fragment,{children:[e.jsxs(B,{kicker:"HW11 · HW12",title:"Segmentation",likely:"most",children:["Give every pixel a group or a class (",e.jsx(a,{k:"segmentation",children:"segmentation"}),"). Unsupervised (no labels):"," ",e.jsx(a,{k:"kmeans",children:"K-means"})," and ",e.jsx(a,{k:"meanshift",children:"Mean Shift"})," on colors (HW11 A). Semantic (a class name per pixel): ",e.jsx(a,{k:"deeplab",children:"DeepLabV3"})," vs ",e.jsx(a,{k:"lraspp",children:"LR-ASPP"})," on a video (HW11 B). Promptable: ",e.jsx(a,{k:"sam",children:"SAM"})," ",e.jsx(a,{k:"mask",children:"masks"})," from points and boxes, scored with"," ",e.jsx(a,{k:"iou",children:"IoU"})," against your own outlines (HW12)."]}),e.jsx(O,{id:"seg_cluster"}),e.jsx(O,{id:"seg_video"}),e.jsx(O,{id:"sam"}),e.jsx(O,{id:"sam_iou"}),e.jsxs(V,{type:"info",title:"What each part needs",children:["K-means / Mean Shift: scikit-learn (in the exam list). DeepLabV3 / LR-ASPP: torchvision + OpenCV (in the list). SAM: ",e.jsx("code",{children:"segment-anything"})," + a 375 MB checkpoint (not in the list; already in ",e.jsx("code",{children:"pc-final"}),", and the checkpoint downloads on first use or with the warm-up cell)."]}),e.jsx(m,{id:"settings",children:"Settings"}),e.jsx("p",{className:"muted",children:"K-means / Mean Shift (HW11 A):"}),e.jsx(U,{rows:[["IMAGE","File, URL, or a built-in photo name.",e.jsxs(e.Fragment,{children:[e.jsx("code",{children:'"01.jpeg"'}),", ",e.jsx("code",{children:'"coffee"'}),", ",e.jsx("code",{children:'"chelsea"'})]})],["KS","K values shown side by side.",e.jsx("code",{children:"[2, 3, 5, 8]"})],["ELBOW_KS",e.jsxs(e.Fragment,{children:["K values for the ",e.jsx(a,{k:"elbow",children:"elbow"})," plot."]}),e.jsx("code",{children:"range(1, 11)"})],["GROUPS_K","Show each group of this K on its own.","5 or 6"],["MS_QUANTILE",e.jsxs(e.Fragment,{children:["Mean Shift ",e.jsx(a,{k:"bandwidth",children:"bandwidth"})," setting: smaller → more groups."]}),"0.1 (0.2 = fewer groups)"],["MS_SAMPLE","Pixels Mean Shift learns from (it is slow).","10000"]]}),e.jsx("p",{className:"muted",children:"Video (HW11 B):"}),e.jsx(U,{rows:[["VIDEO","Short low-resolution video: file or URL (the default is OpenCV's sample of people walking).",e.jsx("code",{children:'"01.mp4"'})],["OUT_W","Frames are resized to this width.","480 (the handout says 240 × 480)"],["MAX_SECONDS","Only the first N seconds.","5–10"],["SAMPLE_EVERY","Every Nth frame goes into the comparison figure.","18"]]}),e.jsx("p",{className:"muted",children:"SAM (HW12):"}),e.jsx(U,{rows:[["SAMPLES","scikit-image photos saved into images/ (HW12 B uses coffee, chelsea, astronaut).",e.jsx("code",{children:'["coffee", "chelsea", "astronaut"]'})],["PROMPTS_FILE / PROMPTS","Click-tool output; if the file is missing, the PROMPTS dict is used.",e.jsx("code",{children:'{"positive": [x, y], "negative": [[x, y]], "box": [x1, y1, x2, y2]}'})],["OUTLINES_FILE / REF_DIR","Outline-tool output for Part B.",e.jsxs(e.Fragment,{children:[e.jsx("code",{children:"outlines_images.json"}),", ",e.jsx("code",{children:"ref_masks/"})]})]]}),e.jsx(m,{id:"ifs",children:"If the task says…"}),e.jsx(q,{rows:[["Use your own image",e.jsxs(e.Fragment,{children:[e.jsx("code",{children:'IMAGE = "01.jpeg"'})," (next to the notebook)"]})],["Find the best K",e.jsxs(e.Fragment,{children:[e.jsx(a,{k:"elbow",children:"Elbow"})," plot: pick the K where ",e.jsx(a,{k:"inertia",children:"inertia"})," stops dropping fast (your HW: about 5)"]})],["Mean Shift finds too many / too few groups",e.jsxs(e.Fragment,{children:[e.jsx("code",{children:"MS_QUANTILE"})," up → fewer groups, down → more"]})],["Is thresholding unsupervised segmentation?",e.jsxs(e.Fragment,{children:["Yes: ",e.jsx("code",{children:"otsu_segment(img)"})," is in the script; see theory"]})],["Use your own video",e.jsxs(e.Fragment,{children:[e.jsx("code",{children:'VIDEO = "01.mp4"'})," (5–10 s, low resolution; cite the source, e.g. pexels.com)"]})],["Only one model",e.jsxs(e.Fragment,{children:[e.jsxs("code",{children:["models = ",'{"DeepLabV3": models["DeepLabV3"]}']})," before ",e.jsx("code",{children:"segment_video"})]})],["Segment a single photo",e.jsx(e.Fragment,{children:e.jsx("code",{children:'mask = segment(models["DeepLabV3"], cv2.imread("photo.jpg"), preprocess)'})})],["Pick SAM prompts by clicking",e.jsxs(e.Fragment,{children:["Save the click tool below as ",e.jsx("code",{children:"prompt_tool.py"})," and run it in Terminal"]})],["Draw reference outlines",e.jsxs(e.Fragment,{children:["Save the outline tool as ",e.jsx("code",{children:"outline_tool.py"}),"; ",e.jsx("code",{children:"python outline_tool.py images"})]})],["IoU of two masks",e.jsx(e.Fragment,{children:e.jsx("code",{children:"iou(pred, ref)"})})],["Several negative points",e.jsx(e.Fragment,{children:e.jsx("code",{children:'"negative": [[x1, y1], [x2, y2]]'})})]]}),e.jsx(m,{id:"blocks",children:"Building blocks"}),e.jsxs(v,{id:"seg_cluster",children:[e.jsx(z,{rows:[["load_rgb(source)","File, URL or skimage sample → RGB array.","H×W×3"],["kmeans_segment(img, k)","Each pixel → its group's center color.","image, labels, inertia"],["elbow(img, ks)","Inertia for every K + plot.","list"],["meanshift_segment(img, quantile, sample)","Bandwidth estimated, fit on a sample, every pixel labeled.","image, labels, groups, bandwidth"],["otsu_segment(img)",e.jsxs(e.Fragment,{children:["2 groups by brightness, threshold picked automatically (",e.jsx(a,{k:"otsu",children:"Otsu"}),")."]}),"mask, t"],["show_row / show_groups","Side-by-side images; each group alone with its % of pixels.","—"]]}),e.jsx(w,{id:"seg_cluster"})]}),e.jsx(v,{id:"seg_cluster_recipe",children:e.jsx(w,{id:"seg_cluster_recipe"})}),e.jsxs(v,{id:"seg_video",children:[e.jsx(z,{rows:[["load_seg_models()",e.jsxs(e.Fragment,{children:["deeplabv3_mobilenet_v3_large + lraspp_mobilenet_v3_large, ",e.jsx(a,{k:"pretrained",children:"pretrained"})," (",e.jsx(a,{k:"mobilenet",children:"MobileNetV3"})," backbone)."]}),"models, classes (21), preprocess"],["get_video(source)","File or URL (downloaded) → prints size, FPS, frames.","path"],["segment(model, frame, preprocess)","One BGR frame → class id per pixel.","H×W uint8"],["colorize(frame, mask)","Blends a color per class over the frame.","image"],["segment_video(video, models, preprocess, …)","Side-by-side .mp4 + timing + sample frames.","samples, ms per frame, frames"],["show_samples(samples, classes)","Sample frames with the classes each model found.","—"]]}),e.jsx(w,{id:"seg_video"})]}),e.jsx(v,{id:"seg_video_recipe",children:e.jsx(w,{id:"seg_video_recipe"})}),e.jsxs(v,{id:"sam",children:[e.jsx(z,{rows:[["load_sam()",e.jsxs(e.Fragment,{children:["SAM ViT-B; uses the ",e.jsx(a,{k:"checkpoint",children:"checkpoint"})," sam_vit_b_01ec64.pth next to the notebook or in ~/datasets (downloads once)."]}),"SamPredictor"],["run_sam(predictor, points, labels, box)","3 candidate masks, keeps the best by SAM's own score.","mask, scores, best score"],["overlay / draw_prompts","Mask in blue; green star +, red star −, yellow box.","—"],["iou(pred, ref)","Overlap / union; checks sizes; empty union → nan.","0..1"],["error_map(ax, image, pred, ref)",e.jsxs(e.Fragment,{children:["Green both, red extra, blue missed (compared with the ",e.jsx(a,{k:"groundtruth",children:"ground truth"}),")."]}),"—"],["outlines_to_mask(outlines, w, h)","Rebuild a mask from saved outline points (add / cut).","bool mask"]]}),e.jsx(w,{id:"sam"})]}),e.jsx(v,{id:"sam_recipe",children:e.jsx(w,{id:"sam_recipe"})}),e.jsx(v,{id:"sam_iou_recipe",children:e.jsx(w,{id:"sam_iou_recipe"})}),e.jsx(m,{id:"tools",children:"Click and outline tools (run in Terminal)"}),e.jsxs("p",{children:["Mouse clicks need a real window, so these run as scripts, not in Jupyter. Copy each into a file with that exact name, in the folder that has ",e.jsx("code",{children:"images/"}),":"]}),e.jsx(Y,{code:Mt,lang:"bash",title:"terminal"}),e.jsx(v,{id:"prompt_tool",children:e.jsx(w,{id:"prompt_tool"})}),e.jsx(v,{id:"outline_tool",children:e.jsx(w,{id:"outline_tool"})}),e.jsx(m,{id:"numbers",children:"Your results"}),e.jsx(P,{head:["HW","Result"],rows:[["HW11 A elbow","Inertia drops fast until K ≈ 5, then flattens → K = 5"],["HW11 A Mean Shift","Bandwidth 53.1 → 9 groups (fit on 10,000 sampled pixels)"],["HW11 B speed (CPU)",e.jsxs(e.Fragment,{children:["DeepLabV3 225 ms/frame (4.4 ",e.jsx(a,{k:"fps",children:"FPS"}),") vs LR-ASPP 190 ms/frame (5.3 FPS)"]})],["HW12 A SAM scores","0.935–0.994 for every prompt (SAM rates itself high)"],["HW12 B mean IoU","Point 0.851 · Pos + neg 0.861 (best) · Box 0.737; cup box only 0.462"]]}),e.jsx(m,{id:"theory",children:"Theory answers"}),e.jsxs(_,{q:"Supervised vs unsupervised segmentation (with examples)?",children:["Supervised: trained on images where every pixel is labeled, so it can name regions (road, person). Needs lots of labeled data. Examples: ",e.jsx(a,{k:"unet",children:"U-Net"}),", Mask R-CNN, DeepLabV3. Unsupervised: no labels or training; pixels are grouped by similarity (color, brightness, position), so groups have no names. Examples: K-means, Mean Shift, thresholding, region growing."]}),e.jsx(_,{q:"Is thresholding a form of unsupervised segmentation?",children:"Yes. It splits pixels into groups (foreground / background) using only a brightness cut-off, with no labels or training. Otsu's method even picks the cut-off automatically. It is the simplest clustering: 2 groups, 1 feature."}),e.jsx(_,{q:"K-means vs Mean Shift?",children:"K-means needs K chosen in advance, makes round, similar-sized groups, and is fast. Mean Shift finds the number of groups itself by moving each point toward the densest area within a bandwidth; groups can have any shape, but it is slow and depends heavily on the bandwidth (too big → everything merges, too small → many tiny groups)."}),e.jsx(_,{q:"Limitations of K-means and Mean Shift for segmentation?",children:"Both use only color here, so two different objects with similar colors merge and one object with two colors splits; neither knows what the regions are. K-means: K must be guessed (the elbow is not always clear) and results depend on the random start. Mean Shift: slow on large images and sensitive to the bandwidth."}),e.jsx(_,{q:'Are segmentation models multi-task? What does "multi-task" mean?',children:"Multi-task = one network solving several tasks with shared layers (e.g. Mask R-CNN predicts classes, boxes and masks with separate heads). Semantic segmentation does classification (what) and localization (where) for every pixel at once, so it is often described as combining tasks, but DeepLabV3 and LR-ASPP have a single output: one class map."}),e.jsxs(_,{q:"Main difference between DeepLabV3 and LR-ASPP?",children:["Both use a ",e.jsx(a,{k:"mobilenet",children:"MobileNetV3"})," ",e.jsx(a,{k:"backbone",children:"backbone"}),". DeepLabV3 uses"," ",e.jsx(a,{k:"aspp",children:"ASPP"})," (atrous spatial pyramid pooling): several parallel dilated convolutions with different rates plus image pooling, seeing small and large context. More accurate, more compute. LR-ASPP (Lite Reduced ASPP) is a lightweight head for phones: one branch with a global-pooling attention gate, plus low-level features for detail. Faster, usually a little less accurate."]}),e.jsxs(_,{q:"Which model performed better on your video?",children:["Without ",e.jsx(a,{k:"groundtruth",children:"ground truth"}),", compare visually: DeepLabV3 usually gives smoother, more complete masks with fewer flickers; LR-ASPP is faster (190 vs 225 ms per frame on your CPU). So DeepLabV3 for quality, LR-ASPP for speed."]}),e.jsx(_,{q:"SAM's score vs IoU: what does each measure?",children:"SAM's score is SAM's own prediction of its mask quality, made without knowing what you wanted. IoU measures the real overlap with your reference outline. They can disagree: your cup box mask scored 0.935 but had IoU 0.462. Never pick a mask by IoU; that uses the answer."}),e.jsx(_,{q:"How do prompts, boundaries and your outlines affect IoU?",children:"One point is ambiguous (part vs whole object), so SAM may return only part of it; a negative point removes a wrong area; a box limits SAM to what is inside the box, which hurt when the box did not cover the whole object. Fuzzy boundaries (fur, cliffs) and your own definition of the object (cup with or without coffee) change the reference, and with it the IoU."}),e.jsx(_,{q:"Why can three images not show which method is best in general?",children:"Three images is too small and not random: results depend on the objects, backgrounds, prompt placement and your outlines. A different set could rank the methods differently. You would need many images and several annotators."}),e.jsx(Q,{topic:"segment"})]})}const He={home:lt,setup:ht,vit:Rt,detect:Lt,segment:Ot,blip:Ft,transfer:xt,binary:yt,cnn:vt,augment:Tt,keras:St,images:At,llm:Et,notebooks:bt,fixes:It,glossary:Pt};function Re(){const[s,...t]=location.hash.replace(/^#\/?/,"").split("/");return{page:He[s]?s:"home",sub:decodeURIComponent(t.join("/"))||""}}function Dt(s){try{return localStorage.getItem(s)}catch{return null}}function zt(s,t){try{localStorage.setItem(s,t)}catch{}}function Ht(){const s=()=>window.matchMedia?.("(prefers-color-scheme: dark)").matches,[t,n]=E.useState(()=>Dt("doc-theme")||(s()?"dark":"light"));return E.useEffect(()=>{document.documentElement.dataset.theme=t},[t]),[t,()=>{const d=t==="dark"?"light":"dark";zt("doc-theme",d),n(d)}]}function Bt({open:s,onClose:t}){return s?e.jsx(Wt,{onClose:t}):null}function Wt({onClose:s}){const[t,n]=E.useState(""),[r,d]=E.useState(0),[c,g]=E.useState(""),i=t.trim().endsWith("&&"),y=!i&&t.trim().endsWith("&")?t.trim().slice(0,-1).trim():null,S=y===null&&!i?Yn(t):[],R=T=>{location.hash=D(T.to[0],T.to[1]),s()},k=async()=>{if(!(!y||c==="busy")){g("busy");try{await et(y),location.hash=D("notebooks","hw2-try-2"),window.dispatchEvent(new Event("try2-updated")),s()}catch(T){g(T.message)}}},j=()=>{tt(),location.hash.includes("hw2-try-2")&&(location.hash=D("notebooks")),window.dispatchEvent(new Event("try2-updated")),s()},F=T=>{T.key==="Enter"&&i?(T.preventDefault(),j()):T.key==="Enter"&&y!==null?(T.preventDefault(),k()):T.key==="ArrowDown"?(T.preventDefault(),d(I=>Math.min(I+1,S.length-1))):T.key==="ArrowUp"?(T.preventDefault(),d(I=>Math.max(I-1,0))):T.key==="Enter"&&S[r]?R(S[r]):T.key==="Escape"&&s()};return e.jsx("div",{className:"search-backdrop",onMouseDown:s,children:e.jsxs("div",{className:"search",onMouseDown:T=>T.stopPropagation(),role:"dialog","aria-label":"Search",children:[e.jsx("input",{autoFocus:!0,value:t,onChange:T=>{n(T.target.value),d(0)},onKeyDown:F,placeholder:"Search tasks, functions, settings, words…  (try: confusion, freeze, batch size)","aria-label":"Search"}),e.jsxs("div",{className:"search-results",children:[y!==null&&e.jsxs("button",{type:"button",className:"search-item is-active",onClick:k,disabled:c==="busy",children:[e.jsx("span",{className:"search-type",children:"Ask AI"}),e.jsx("span",{className:"search-title",children:c==="busy"?"Thinking… (answer goes to HW2 try 2)":y||"Type a question before the &"}),e.jsx("span",{className:"search-sub",children:c&&c!=="busy"?c:"Enter = ask · same chat every time · answer becomes cells in HW2 try 2"})]}),i&&e.jsxs("button",{type:"button",className:"search-item is-active",onClick:j,children:[e.jsx("span",{className:"search-type",children:"Clear"}),e.jsx("span",{className:"search-title",children:"Delete the HW2 try 2 session"}),e.jsx("span",{className:"search-sub",children:'Enter = clear the whole chat · the next "&" starts a new one'})]}),t&&y===null&&!i&&!S.length&&e.jsxs("div",{className:"search-empty",children:['No results for "',t,'"']}),!t&&e.jsx("div",{className:"search-empty",children:'Type a task ("roc curve"), a function ("train_model"), a setting ("EPOCHS") or a word ("dropout").'}),S.map((T,I)=>e.jsxs("button",{type:"button",className:`search-item ${I===r?"is-active":""}`,onMouseMove:()=>I!==r&&d(I),onClick:()=>R(T),children:[e.jsx("span",{className:"search-type",children:T.type}),e.jsx("span",{className:"search-title",children:T.title}),e.jsx("span",{className:"search-sub",children:T.sub})]},I))]}),e.jsxs("div",{className:"search-foot",children:[e.jsxs("span",{children:[e.jsx("kbd",{children:"↑"})," ",e.jsx("kbd",{children:"↓"})," move"]}),e.jsxs("span",{children:[e.jsx("kbd",{children:"Enter"})," open"]}),e.jsxs("span",{children:[e.jsx("kbd",{children:"Esc"})," close"]})]})]})})}function Gt({route:s}){const[t,n]=E.useState([]),[r,d]=E.useState("");return E.useEffect(()=>{const c=setTimeout(()=>{const g=[...document.querySelectorAll(".content h2[id]")];n(g.map(i=>({id:i.id,text:i.textContent.replace(/^#/,"")})))},50);return()=>clearTimeout(c)},[s.page,s.sub]),E.useEffect(()=>{if(!t.length)return;const c=()=>{let g=t[0]?.id;for(const i of t){const y=document.getElementById(i.id);y&&y.getBoundingClientRect().top<120&&(g=i.id)}d(g)};return c(),window.addEventListener("scroll",c,{passive:!0}),()=>window.removeEventListener("scroll",c)},[t]),t.length<2?e.jsx("aside",{className:"toc"}):e.jsxs("aside",{className:"toc",children:[e.jsx("div",{className:"toc-label",children:"On this page"}),t.map(c=>e.jsx("a",{href:D(s.page,c.id),className:c.id===r?"is-current":"",children:c.text},c.id))]})}function Vt(){const[s,t]=E.useState(Re),[n,r]=E.useState(!1),[d,c]=E.useState(!1),[g,i]=Ht();E.useEffect(()=>{const j=()=>t(Re());return window.addEventListener("hashchange",j),()=>window.removeEventListener("hashchange",j)},[]),E.useEffect(()=>{c(!1);const j=ee.find(T=>T.id===s.page);document.title=`${j?.title||"Docs"} · Code Docs`;const F=setTimeout(()=>{const T=s.sub,I=T&&(document.getElementById(T)||document.getElementById("block-"+T)||document.getElementById("g-"+T));I?I.scrollIntoView({block:"start"}):window.scrollTo(0,0)},30);return()=>clearTimeout(F)},[s.page,s.sub]);const y=E.useCallback(j=>{const F=/INPUT|TEXTAREA/.test(document.activeElement?.tagName);(j.metaKey||j.ctrlKey)&&j.key.toLowerCase()==="k"?(j.preventDefault(),r(T=>!T)):j.key==="/"&&!F&&(j.preventDefault(),r(!0))},[]);E.useEffect(()=>(window.addEventListener("keydown",y),()=>window.removeEventListener("keydown",y)),[y]);const S=He[s.page],R=[...new Set(ee.map(j=>j.group))],k=/Mac|iPhone|iPad/.test(navigator.platform||navigator.userAgent);return e.jsxs("div",{className:`doc ${d?"nav-open":""}`,children:[e.jsxs("header",{className:"topbar",children:[e.jsx("button",{type:"button",className:"icon-btn nav-toggle",onClick:()=>c(!d),"aria-label":"Menu",children:e.jsx("svg",{width:"18",height:"18",viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:"2",strokeLinecap:"round",children:e.jsx("path",{d:"M4 7h16M4 12h16M4 17h16"})})}),e.jsxs("a",{className:"brand",href:D("home"),children:[e.jsx("span",{className:"brand-mark","aria-hidden":"true",children:"{ }"}),e.jsx("span",{className:"brand-name",children:"Code Docs"}),e.jsx("span",{className:"brand-sub",children:"Physical Computing"})]}),e.jsxs("button",{type:"button",className:"search-btn",onClick:()=>r(!0),children:[e.jsxs("svg",{width:"15",height:"15",viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:"2.2",strokeLinecap:"round",children:[e.jsx("circle",{cx:"11",cy:"11",r:"7"}),e.jsx("path",{d:"m20 20-3.5-3.5"})]}),e.jsx("span",{children:"Search"}),e.jsxs("kbd",{children:[k?"⌘":"Ctrl"," K"]})]}),e.jsx("button",{type:"button",className:"icon-btn",onClick:i,"aria-label":"Toggle dark mode",title:"Toggle dark mode",children:g==="dark"?e.jsxs("svg",{width:"17",height:"17",viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:"2",strokeLinecap:"round",children:[e.jsx("circle",{cx:"12",cy:"12",r:"4.5"}),e.jsx("path",{d:"M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"})]}):e.jsx("svg",{width:"17",height:"17",viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:"2",strokeLinecap:"round",strokeLinejoin:"round",children:e.jsx("path",{d:"M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z"})})})]}),e.jsxs("nav",{className:"sidebar","aria-label":"Pages",children:[R.map(j=>e.jsxs("div",{className:"nav-group",children:[e.jsx("div",{className:"nav-label",children:j==="Topics"?"Topics · most likely first":j}),ee.filter(F=>F.group===j).map(F=>e.jsxs("a",{href:D(F.id),className:`nav-item ${s.page===F.id?"is-active":""}`,children:[F.likely&&e.jsx("span",{className:`dot d-${F.likely}`,"aria-hidden":"true"}),e.jsx("span",{className:"nav-title",children:F.nav||F.title}),F.tag&&e.jsx("span",{className:"nav-hw",children:F.tag})]},F.id))]},j)),e.jsxs("div",{className:"nav-legend",children:[e.jsxs("span",{children:[e.jsx("i",{className:"dot d-most"})," most likely"]}),e.jsxs("span",{children:[e.jsx("i",{className:"dot d-high"})," likely"]}),e.jsxs("span",{children:[e.jsx("i",{className:"dot d-mid"})," possible"]}),e.jsxs("span",{children:[e.jsx("i",{className:"dot d-low"})," unlikely"]})]})]}),e.jsx("div",{className:"scrim",onClick:()=>c(!1)}),e.jsxs("main",{className:"content",children:[e.jsx(Ce.Provider,{value:s.page,children:e.jsx(S,{sub:s.sub},s.page+(s.page==="notebooks"?s.sub:""))}),e.jsx("footer",{className:"foot",children:"Code from the course notebooks · every script tested in the pc-final environment (Python 3.12, torch 2.15, TF 2.22, OpenCV 4.14, transformers 5.27)"})]}),e.jsx(Gt,{route:s}),e.jsx(Bt,{open:n,onClose:()=>r(!1)})]})}qe.createRoot(document.getElementById("root")).render(e.jsx(Ke.StrictMode,{children:e.jsx(Vt,{})}));
