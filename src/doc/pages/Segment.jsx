import { Block, BlockSection, Callout, Code, Fns, H2, Ifs, PageHead, QA, RecipeBar, Settings, Table, Term } from "../components";
import { OriginalLinks } from "./Notebooks";

const TOOLS = `conda activate pc-final
cd folder/with/the/notebook        # the folder that has images/
python prompt_tool.py              # HW12 A: click + point, shift/right-click - point, drag a box, Enter = next
python outline_tool.py images      # HW12 B: click around the edge, click the first point to close, x = cut, z = undo`;

export default function Segment() {
  return (
    <>
      <PageHead kicker="HW11 · HW12" title="Segmentation" likely="most">
        Give every pixel a group or a class (<Term k="segmentation">segmentation</Term>). Unsupervised (no labels):{" "}
        <Term k="kmeans">K-means</Term> and <Term k="meanshift">Mean Shift</Term> on colors (HW11 A). Semantic (a class
        name per pixel): <Term k="deeplab">DeepLabV3</Term> vs <Term k="lraspp">LR-ASPP</Term> on a video (HW11 B).
        Promptable: <Term k="sam">SAM</Term> <Term k="mask">masks</Term> from points and boxes, scored with{" "}
        <Term k="iou">IoU</Term> against your own outlines (HW12).
      </PageHead>

      <RecipeBar id="seg_cluster" />
      <RecipeBar id="seg_video" />
      <RecipeBar id="sam" />
      <RecipeBar id="sam_iou" />

      <Callout type="info" title="What each part needs">
        K-means / Mean Shift: scikit-learn (in the exam list). DeepLabV3 / LR-ASPP: torchvision + OpenCV (in the list).
        SAM: <code>segment-anything</code> + a 375 MB checkpoint (not in the list; already in <code>pc-final</code>, and the
        checkpoint downloads on first use or with the warm-up cell).
      </Callout>

      <H2 id="settings">Settings</H2>
      <p className="muted">K-means / Mean Shift (HW11 A):</p>
      <Settings
        rows={[
          ["IMAGE", "File, URL, or a built-in photo name.", <><code>"01.jpeg"</code>, <code>"coffee"</code>, <code>"chelsea"</code></>],
          ["KS", "K values shown side by side.", <code>[2, 3, 5, 8]</code>],
          ["ELBOW_KS", <>K values for the <Term k="elbow">elbow</Term> plot.</>, <code>range(1, 11)</code>],
          ["GROUPS_K", "Show each group of this K on its own.", "5 or 6"],
          ["MS_QUANTILE", <>Mean Shift <Term k="bandwidth">bandwidth</Term> setting: smaller → more groups.</>, "0.1 (0.2 = fewer groups)"],
          ["MS_SAMPLE", "Pixels Mean Shift learns from (it is slow).", "10000"],
        ]}
      />
      <p className="muted">Video (HW11 B):</p>
      <Settings
        rows={[
          ["VIDEO", "Short low-resolution video: file or URL (the default is OpenCV's sample of people walking).", <code>"01.mp4"</code>],
          ["OUT_W", "Frames are resized to this width.", "480 (the handout says 240 × 480)"],
          ["MAX_SECONDS", "Only the first N seconds.", "5–10"],
          ["SAMPLE_EVERY", "Every Nth frame goes into the comparison figure.", "18"],
        ]}
      />
      <p className="muted">SAM (HW12):</p>
      <Settings
        rows={[
          ["SAMPLES", "scikit-image photos saved into images/ (HW12 B uses coffee, chelsea, astronaut).", <code>["coffee", "chelsea", "astronaut"]</code>],
          ["PROMPTS_FILE / PROMPTS", "Click-tool output; if the file is missing, the PROMPTS dict is used.", <code>{'{"positive": [x, y], "negative": [[x, y]], "box": [x1, y1, x2, y2]}'}</code>],
          ["OUTLINES_FILE / REF_DIR", "Outline-tool output for Part B.", <><code>outlines_images.json</code>, <code>ref_masks/</code></>],
        ]}
      />

      <H2 id="ifs">If the task says…</H2>
      <Ifs
        rows={[
          ["Use your own image", <><code>IMAGE = "01.jpeg"</code> (next to the notebook)</>],
          ["Find the best K", <><Term k="elbow">Elbow</Term> plot: pick the K where <Term k="inertia">inertia</Term> stops dropping fast (your HW: about 5)</>],
          ["Mean Shift finds too many / too few groups", <><code>MS_QUANTILE</code> up → fewer groups, down → more</>],
          ["Is thresholding unsupervised segmentation?", <>Yes: <code>otsu_segment(img)</code> is in the script; see theory</>],
          ["Use your own video", <><code>VIDEO = "01.mp4"</code> (5–10 s, low resolution; cite the source, e.g. pexels.com)</>],
          ["Only one model", <><code>models = {'{"DeepLabV3": models["DeepLabV3"]}'}</code> before <code>segment_video</code></>],
          ["Segment a single photo", <><code>mask = segment(models["DeepLabV3"], cv2.imread("photo.jpg"), preprocess)</code></>],
          ["Pick SAM prompts by clicking", <>Save the click tool below as <code>prompt_tool.py</code> and run it in Terminal</>],
          ["Draw reference outlines", <>Save the outline tool as <code>outline_tool.py</code>; <code>python outline_tool.py images</code></>],
          ["IoU of two masks", <><code>iou(pred, ref)</code></>],
          ["Several negative points", <><code>"negative": [[x1, y1], [x2, y2]]</code></>],
        ]}
      />

      <H2 id="blocks">Building blocks</H2>
      <BlockSection id="seg_cluster">
        <Fns
          rows={[
            ["load_rgb(source)", "File, URL or skimage sample → RGB array.", "H×W×3"],
            ["kmeans_segment(img, k)", "Each pixel → its group's center color.", "image, labels, inertia"],
            ["elbow(img, ks)", "Inertia for every K + plot.", "list"],
            ["meanshift_segment(img, quantile, sample)", "Bandwidth estimated, fit on a sample, every pixel labeled.", "image, labels, groups, bandwidth"],
            ["otsu_segment(img)", <>2 groups by brightness, threshold picked automatically (<Term k="otsu">Otsu</Term>).</>, "mask, t"],
            ["show_row / show_groups", "Side-by-side images; each group alone with its % of pixels.", "—"],
          ]}
        />
        <Block id="seg_cluster" />
      </BlockSection>
      <BlockSection id="seg_cluster_recipe">
        <Block id="seg_cluster_recipe" />
      </BlockSection>

      <BlockSection id="seg_video">
        <Fns
          rows={[
            ["load_seg_models()", <>deeplabv3_mobilenet_v3_large + lraspp_mobilenet_v3_large, <Term k="pretrained">pretrained</Term> (<Term k="mobilenet">MobileNetV3</Term> backbone).</>, "models, classes (21), preprocess"],
            ["get_video(source)", "File or URL (downloaded) → prints size, FPS, frames.", "path"],
            ["segment(model, frame, preprocess)", "One BGR frame → class id per pixel.", "H×W uint8"],
            ["colorize(frame, mask)", "Blends a color per class over the frame.", "image"],
            ["segment_video(video, models, preprocess, …)", "Side-by-side .mp4 + timing + sample frames.", "samples, ms per frame, frames"],
            ["show_samples(samples, classes)", "Sample frames with the classes each model found.", "—"],
          ]}
        />
        <Block id="seg_video" />
      </BlockSection>
      <BlockSection id="seg_video_recipe">
        <Block id="seg_video_recipe" />
      </BlockSection>

      <BlockSection id="sam">
        <Fns
          rows={[
            ["load_sam()", <>SAM ViT-B; uses the <Term k="checkpoint">checkpoint</Term> sam_vit_b_01ec64.pth next to the notebook or in ~/datasets (downloads once).</>, "SamPredictor"],
            ["run_sam(predictor, points, labels, box)", "3 candidate masks, keeps the best by SAM's own score.", "mask, scores, best score"],
            ["overlay / draw_prompts", "Mask in blue; green star +, red star −, yellow box.", "—"],
            ["iou(pred, ref)", "Overlap / union; checks sizes; empty union → nan.", "0..1"],
            ["error_map(ax, image, pred, ref)", <>Green both, red extra, blue missed (compared with the <Term k="groundtruth">ground truth</Term>).</>, "—"],
            ["outlines_to_mask(outlines, w, h)", "Rebuild a mask from saved outline points (add / cut).", "bool mask"],
          ]}
        />
        <Block id="sam" />
      </BlockSection>
      <BlockSection id="sam_recipe">
        <Block id="sam_recipe" />
      </BlockSection>
      <BlockSection id="sam_iou_recipe">
        <Block id="sam_iou_recipe" />
      </BlockSection>

      <H2 id="tools">Click and outline tools (run in Terminal)</H2>
      <p>
        Mouse clicks need a real window, so these run as scripts, not in Jupyter. Copy each into a file with that exact
        name, in the folder that has <code>images/</code>:
      </p>
      <Code code={TOOLS} lang="bash" title="terminal" />
      <BlockSection id="prompt_tool">
        <Block id="prompt_tool" />
      </BlockSection>
      <BlockSection id="outline_tool">
        <Block id="outline_tool" />
      </BlockSection>

      <H2 id="numbers">Your results</H2>
      <Table
        head={["HW", "Result"]}
        rows={[
          ["HW11 A elbow", "Inertia drops fast until K ≈ 5, then flattens → K = 5"],
          ["HW11 A Mean Shift", "Bandwidth 53.1 → 9 groups (fit on 10,000 sampled pixels)"],
          ["HW11 B speed (CPU)", <>DeepLabV3 225 ms/frame (4.4 <Term k="fps">FPS</Term>) vs LR-ASPP 190 ms/frame (5.3 FPS)</>],
          ["HW12 A SAM scores", "0.935–0.994 for every prompt (SAM rates itself high)"],
          ["HW12 B mean IoU", "Point 0.851 · Pos + neg 0.861 (best) · Box 0.737; cup box only 0.462"],
        ]}
      />

      <H2 id="theory">Theory answers</H2>
      <QA q="Supervised vs unsupervised segmentation (with examples)?">
        Supervised: trained on images where every pixel is labeled, so it can name regions (road, person). Needs lots of
        labeled data. Examples: <Term k="unet">U-Net</Term>, Mask R-CNN, DeepLabV3. Unsupervised: no labels or training;
        pixels are grouped by
        similarity (color, brightness, position), so groups have no names. Examples: K-means, Mean Shift, thresholding,
        region growing.
      </QA>
      <QA q="Is thresholding a form of unsupervised segmentation?">
        Yes. It splits pixels into groups (foreground / background) using only a brightness cut-off, with no labels or
        training. Otsu's method even picks the cut-off automatically. It is the simplest clustering: 2 groups, 1 feature.
      </QA>
      <QA q="K-means vs Mean Shift?">
        K-means needs K chosen in advance, makes round, similar-sized groups, and is fast. Mean Shift finds the number of
        groups itself by moving each point toward the densest area within a bandwidth; groups can have any shape, but it is
        slow and depends heavily on the bandwidth (too big → everything merges, too small → many tiny groups).
      </QA>
      <QA q="Limitations of K-means and Mean Shift for segmentation?">
        Both use only color here, so two different objects with similar colors merge and one object with two colors
        splits; neither knows what the regions are. K-means: K must be guessed (the elbow is not always clear) and results
        depend on the random start. Mean Shift: slow on large images and sensitive to the bandwidth.
      </QA>
      <QA q='Are segmentation models multi-task? What does "multi-task" mean?'>
        Multi-task = one network solving several tasks with shared layers (e.g. Mask R-CNN predicts classes, boxes and
        masks with separate heads). Semantic segmentation does classification (what) and localization (where) for every
        pixel at once, so it is often described as combining tasks, but DeepLabV3 and LR-ASPP have a single output: one
        class map.
      </QA>
      <QA q="Main difference between DeepLabV3 and LR-ASPP?">
        Both use a <Term k="mobilenet">MobileNetV3</Term> <Term k="backbone">backbone</Term>. DeepLabV3 uses{" "}
        <Term k="aspp">ASPP</Term> (atrous spatial pyramid pooling): several parallel dilated
        convolutions with different rates plus image pooling, seeing small and large context. More accurate, more
        compute. LR-ASPP (Lite Reduced ASPP) is a lightweight head for phones: one branch with a global-pooling attention
        gate, plus low-level features for detail. Faster, usually a little less accurate.
      </QA>
      <QA q="Which model performed better on your video?">
        Without <Term k="groundtruth">ground truth</Term>, compare visually: DeepLabV3 usually gives smoother, more
        complete masks with fewer flickers;
        LR-ASPP is faster (190 vs 225 ms per frame on your CPU). So DeepLabV3 for quality, LR-ASPP for speed.
      </QA>
      <QA q="SAM's score vs IoU: what does each measure?">
        SAM's score is SAM's own prediction of its mask quality, made without knowing what you wanted. IoU measures the
        real overlap with your reference outline. They can disagree: your cup box mask scored 0.935 but had IoU 0.462.
        Never pick a mask by IoU; that uses the answer.
      </QA>
      <QA q="How do prompts, boundaries and your outlines affect IoU?">
        One point is ambiguous (part vs whole object), so SAM may return only part of it; a negative point removes a
        wrong area; a box limits SAM to what is inside the box, which hurt when the box did not cover the whole object.
        Fuzzy boundaries (fur, cliffs) and your own definition of the object (cup with or without coffee) change the
        reference, and with it the IoU.
      </QA>
      <QA q="Why can three images not show which method is best in general?">
        Three images is too small and not random: results depend on the objects, backgrounds, prompt placement and your
        outlines. A different set could rank the methods differently. You would need many images and several annotators.
      </QA>

      <OriginalLinks topic="segment" />
    </>
  );
}
