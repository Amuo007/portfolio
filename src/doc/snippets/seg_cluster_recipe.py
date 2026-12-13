# HW11 Part A: K-means with several K, elbow method, Mean Shift, each group alone, Otsu threshold.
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
