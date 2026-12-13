// Page list (sidebar order). likely = how probable this topic is for the final's Part B (a guess:
// post-midterm homeworks not tested yet, and whether the code runs with the professor's install list).
export const PAGES = [
  { id: "home", title: "Start here", group: "Guide" },
  { id: "setup", title: "Setup & downloads", group: "Guide" },
  {
    id: "vit", nav: "ViT vs CNN", tag: "HW09", title: "ViT vs CNN", hw: "HW09", group: "Topics", likely: "most",
    why: "tensorflow + keras + kaggle: Vision Transformer from scratch vs a CNN on horses vs camels",
  },
  {
    id: "detect", nav: "Object detection", tag: "HW08", title: "Object detection", hw: "HW08 A · B", group: "Topics", likely: "most",
    why: "opencv-python: YOLOv3 + NMS thresholds (OWLv2 part needs transformers)",
  },
  {
    id: "segment", nav: "Segmentation", tag: "HW11–12", title: "Segmentation", hw: "HW11 A · B · HW12", group: "Topics", likely: "most",
    why: "scikit-learn + torchvision + opencv: K-means, Mean Shift, DeepLabV3 vs LR-ASPP (SAM needs segment-anything)",
  },
  {
    id: "transfer", nav: "Transfer learning", tag: "HW03", title: "Transfer learning", hw: "HW03", group: "Topics", likely: "high",
    why: "torch + torchvision + kaggle: pretrained ResNet50 on a Kaggle folder dataset",
  },
  {
    id: "binary", nav: "Binary metrics", tag: "HW06", title: "Binary metrics: BCE vs CCE", hw: "HW06 B", group: "Topics", likely: "high",
    why: "scikit-learn + seaborn: confusion matrix, precision, recall, specificity, ROC/AUC",
  },
  {
    id: "cnn", nav: "CNN from scratch", tag: "HW04", title: "CNN from scratch", hw: "HW04", group: "Topics", likely: "high",
    why: "torch: build a CNN for MNIST-style data, change layers / batch size / activation",
  },
  {
    id: "blip", nav: "BLIP VQA & ITM", tag: "HW10", title: "BLIP: VQA & ITM", hw: "HW10 A · B", group: "Topics", likely: "mid",
    why: "needs transformers (not in the list): BLIP as a zero-shot car classifier",
  },
  {
    id: "augment", nav: "Data augmentation", tag: "new", title: "Data augmentation", hw: "new: albumentations", group: "Topics", likely: "mid",
    why: "albumentations is in the list but no homework used it: a possible add-on",
  },
  {
    id: "keras", nav: "Keras", tag: "HW05", title: "Keras: filters & transfer", hw: "HW05 · HW06 A", group: "Topics", likely: "mid",
    why: "tensorflow + keras: VGG16 filter visualization, Keras transfer learning",
  },
  {
    id: "images", nav: "Image basics", tag: "HW01", title: "Image basics (OpenCV)", hw: "HW01 · HW02 A", group: "Topics", likely: "mid",
    why: "opencv + scikit-image: channels, histograms, grayscale, threshold",
  },
  {
    id: "llm", nav: "LLM & LangChain", tag: "HW07", title: "LLM & LangChain", hw: "HW02 B · Harness · HW07", group: "Topics", likely: "low",
    why: "LangChain/Ollama are not in the list (requests is): kept just in case",
  },
  { id: "notebooks", title: "Original notebooks", group: "Reference" },
  { id: "fixes", title: "Fix errors fast", group: "Reference" },
  { id: "glossary", title: "Glossary", group: "Reference" },
];
