# HW09: image folder -> tf.data pipelines for Keras (train / validation / test split).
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
