# Run ONCE before the exam (internet needed; CIFAR10 alone can take 30+ min). Everything is saved on disk,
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
