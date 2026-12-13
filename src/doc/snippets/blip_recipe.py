# HW10: BLIP as a car classifier: VQA yes/no vs ITM match score -> accuracy, metrics, confusion matrices.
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
    print(f"\n===== {name}")
    results[name] = get_metrics(truth, preds, probs if len(set(truth)) == 2 else None, CLASSES)
    plot_confusion(truth, preds, CLASSES, name)


for name, q in [("VQA (long question)", QUESTION), ("VQA (short question)", SHORT_QUESTION)]:
    preds, probs = [], []
    print(f"\n{name}: {q}")
    for (path, answer), img in zip(data, images):
        pred, p_yes = vqa_yes_no(img, q)
        preds.append(int(pred == "yes"))
        probs.append(p_yes)
        print(f"  {os.path.basename(path):12} truth={answer:3}  pred={pred:3}  P(yes)={p_yes:.2f}  {'✅' if pred == answer else '❌'}")
    report(name, preds, probs)

print(f"\nITM: '{ITM_TEXT}'")
match = []
for (path, answer), img in zip(data, images):
    match.append(itm_score(img, ITM_TEXT))
    print(f"  {os.path.basename(path):12} truth={answer:3}  match={match[-1]:.2f}")
for t in ITM_THRESHOLDS:
    report(f"ITM (threshold {t})", [int(p > t) for p in match], match)

print(f"\nOpen question: '{OPEN_QUESTION}'")
for (path, answer), img in zip(data, images):
    print(f"  {os.path.basename(path):12} truth={answer:3}  BLIP says: {vqa_answer(img, OPEN_QUESTION)}")

print(results_table(results))
