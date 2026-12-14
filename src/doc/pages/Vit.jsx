import { Block, BlockSection, Callout, Fns, H2, Ifs, PageHead, QA, RecipeBar, Settings, Table, Term } from "../components";
import { href } from "../util";
import { OriginalLinks } from "./Notebooks";

export default function Vit() {
  return (
    <>
      <PageHead kicker="HW09 · horses vs camels · Keras" title="ViT vs CNN" likely="most">
        Build a <Term k="vit">Vision Transformer</Term> from scratch, train it, then train a <Term k="cnn">CNN</Term> on the
        same data with the same settings and compare accuracy, loss, mistakes, time and{" "}
        <Term k="params">parameter</Term> count.
      </PageHead>

      <RecipeBar id="vit">
        Set <code>MODELS = ["ViT"]</code> for Part A only. Your HW result: ViT 68.33% (394,818 parameters), CNN 75.00% (9,826,370).
      </RecipeBar>

      <H2 id="settings">Settings</H2>
      <Settings
        rows={[
          ["KAGGLE_SLUG / DATA_DIR", "Dataset to download, or a folder you already have (class = folder name).", <code>"horses_camels"</code>],
          ["IMG_SIZE", "Images are resized to this square. Must be a multiple of PATCH_SIZE.", "224 (try 128 if slow)"],
          ["PATCH_SIZE", <>Side of each square <Term k="patch">patch</Term>. Patches = (IMG_SIZE / PATCH_SIZE)².</>, "16 → 196 patches, 32 → 49"],
          ["PROJECTION_DIM", <>Length of each patch <Term k="token">token</Term> (a list of numbers) after the Dense layer.</>, "64"],
          ["NUM_HEADS", <><Term k="attention">Attention</Term> heads per transformer block.</>, "4"],
          ["TRANSFORMER_LAYERS", "How many transformer blocks are stacked.", "4 (2 = faster)"],
          ["BATCH_SIZE / EPOCHS / LR", "Same for both models (the homework rule).", "32 / 20 / 1e-3"],
          ["SPLIT", "Train and validation fractions; the rest is test.", "(0.70, 0.15)"],
          ["MODELS", "Which models to train.", <code>["ViT", "CNN"]</code>],
        ]}
      />

      <H2 id="ifs">If the task says…</H2>
      <Ifs
        rows={[
          ["Change the patch size", <><code>PATCH_SIZE = 32</code> (49 patches: faster, coarser)</>],
          ["Change depth / heads / embedding size", <><code>TRANSFORMER_LAYERS</code>, <code>NUM_HEADS</code>, <code>PROJECTION_DIM</code></>],
          ["Record training time", <>Printed by <code>train_and_time</code> and in the final table</>],
          ["Same hyperparameters for both", "Already: one BATCH_SIZE / EPOCHS / LR for both models"],
          ["Confusion matrix / precision / recall", <><code>get_metrics(labels[te], y_pred, class_names=class_names)</code> after a model is trained</>],
          ["Add augmentation", <>In <code>build_vit</code>: <code>x = layers.RandomFlip("horizontal")(inputs)</code> then <code>x = Patches(patch_size)(x)</code>; in <code>build_cnn</code>: <code>model.add(layers.RandomFlip("horizontal"))</code> first</>],
          ["Show the image as patches", <><code>show_patches(path, PATCH_SIZE, IMG_SIZE)</code></>],
          ["Count parameters", <><code>model.count_params()</code> or <code>model.summary()</code></>],
        ]}
      />

      <H2 id="blocks">Building blocks</H2>
      <BlockSection id="vit_data">
        <Fns
          rows={[
            ["list_images(root)", "Finds every image; the label is the folder name.", "paths, labels, class_names"],
            ["split_indices(n, train, val)", "Shuffled 70 / 15 / 15 index split (seed 42).", "train, val, test indices"],
            ["make_ds(paths, labels, img_size, batch_size, shuffle)", "tf.data: read → decode → resize → /255 → batch.", "tf.data.Dataset"],
          ]}
        />
        <Block id="vit_data" />
      </BlockSection>
      <BlockSection id="vit_model">
        <Fns
          rows={[
            ["Patches(patch_size)", "Keras layer: image → sequence of flattened patches.", "[batch, patches, p·p·3]"],
            ["PatchEncoder(num_patches, dim)", <>Dense projection + learned <Term k="posembed">position embedding</Term>.</>, "[batch, patches, dim]"],
            ["transformer_block(x, heads, key_dim, mlp_units)", <><Term k="layernorm">LayerNorm</Term> → multi-head <Term k="attention">attention</Term> → <Term k="skip">skip</Term>; LayerNorm → <Term k="mlp">MLP</Term> (GELU) → skip.</>, "tensor"],
            ["build_vit(img_size, patch_size, dim, heads, layers, classes)", "The HW09 ViT, softmax output.", "keras.Model"],
            ["build_cnn(img_size, classes, filters)", "4 × (Conv 3×3 + MaxPool) → Dense 256 → Dropout → softmax.", "keras.Sequential"],
            ["train_and_time(model, train, val, epochs, lr)", <><Term k="adam">Adam</Term> + sparse <Term k="cce">categorical cross-entropy</Term> (labels as 0, 1 instead of one-hot), timed.</>, "history, seconds"],
            ["plot_keras_history(history)", "Loss and accuracy curves.", "—"],
            ["predict_labels(model, ds)", "argmax of the softmax output.", "array of class ids"],
            ["show_patches(path, patch, size)", "The image drawn as its patch grid.", "—"],
          ]}
        />
        <Block id="vit_model" />
      </BlockSection>
      <BlockSection id="vit_recipe">
        <Block id="vit_recipe" />
      </BlockSection>
      <Callout type="info">
        Confusion matrices and metrics come from the <a href={href("binary", "block-metrics")}>Metrics block</a> (same one the PyTorch pages use).
      </Callout>

      <H2 id="numbers">Numbers worth knowing</H2>
      <Table
        head={["What", "Value"]}
        rows={[
          ["Patches for 224 × 224, patch 16", "(224/16)² = 14² = 196"],
          ["Values per patch (RGB, 16 × 16)", "16 × 16 × 3 = 768"],
          ["Your ViT (64-dim, 4 heads, 4 layers)", "394,818 parameters, test 68.33%, ~67 s"],
          ["Your CNN (32-64-128-256)", "9,826,370 parameters, test 75.00%, ~69 s"],
          ["Split of 400 images", "280 train / 60 validation / 60 test"],
        ]}
      />

      <H2 id="theory">Theory answers</H2>
      <QA q="How does a Vision Transformer work?">
        It cuts the image into fixed-size <Term k="patch">patches</Term>, flattens each patch and projects it to a vector
        (a <Term k="token">token</Term>), adds a <Term k="posembed">position embedding</Term> so the model knows where each
        patch was, then runs transformer blocks: multi-head <Term k="attention">self-attention</Term>
        lets every patch look at every other patch, followed by an MLP. The tokens are pooled (or a class token is used)
        and a dense softmax layer classifies.
      </QA>
      <QA q="Why did the CNN beat the ViT here?">
        Only 280 training images. CNNs have built-in assumptions (<Term k="inductivebias">inductive bias</Term>): local
        filters and weight sharing, so
        nearby pixels matter and a pattern is recognized anywhere. A ViT must learn those relations from data through
        attention, so it needs much more data (or pretraining) to do well.
      </QA>
      <QA q="ViT vs CNN: main differences?">
        CNN: local receptive field that grows with depth, convolution + pooling, strong inductive bias, good with little
        data. ViT: global attention from the first layer (any patch to any patch), weak inductive bias, scales better with
        large datasets and pretraining; cost grows with the square of the number of patches.
      </QA>
      <QA q="Why is a position embedding needed?">
        Attention treats its input as a set: shuffling the patches gives the same result. The position embedding adds
        "where was this patch" to every token so spatial layout is not lost.
      </QA>
      <QA q="What does multi-head attention add?">
        Several attention "heads" run in parallel, each with its own projections, so different heads can focus on
        different relations (e.g. shape vs texture) at the same time. Their outputs are concatenated.
      </QA>
      <QA q="Fewer parameters but slower: how?">
        The ViT had 25× fewer parameters but similar training time: attention compares every patch with every other patch
        (196² pairs per head per layer), which is a lot of computation even with few weights. The CNN's parameters sit
        mostly in one big Dense layer after Flatten.
      </QA>

      <OriginalLinks topic="vit" />
    </>
  );
}
