# HW09: ViT from scratch vs a CNN on horses vs camels: same data, same training settings.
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
    print(f"\n========== {name}")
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
