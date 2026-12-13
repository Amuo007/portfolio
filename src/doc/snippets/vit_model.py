# HW09: Vision Transformer (ViT) from scratch + the Part B CNN, both in Keras, plus training helpers.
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
