# HW11 Part B: DeepLabV3 vs LR-ASPP on a short video -> side-by-side .mp4, sample frames, speed.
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
