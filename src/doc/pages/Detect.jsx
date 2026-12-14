import { Block, BlockSection, Callout, Fns, H2, Ifs, PageHead, QA, RecipeBar, Settings, Table, Term } from "../components";
import { OriginalLinks } from "./Notebooks";

export default function Detect() {
  return (
    <>
      <PageHead kicker="HW08 · YOLOv3 + OWLv2" title="Object detection" likely="most">
        Part A: <Term k="yolo">YOLOv3</Term> through OpenCV, then compare raw boxes, a{" "}
        <Term k="confidence">confidence</Term> filter and <Term k="nms">NMS</Term> (removes duplicate boxes). Part B:{" "}
        <Term k="owlv2">OWLv2</Term> finds people from text prompts (<Term k="openvocab">open-vocabulary</Term>) and saves
        padded crops.
      </PageHead>

      <RecipeBar id="yolo" />
      <RecipeBar id="owl" />

      <Callout type="warn" title="YOLOv3 needs OpenCV 4.x">
        OpenCV 5 removed <code>cv2.dnn.readNetFromDarknet</code>. The <code>pc-final</code> environment is pinned to 4.14
        (a pip constraint stops upgrades). If you ever see <code>AttributeError: module 'cv2.dnn' has no attribute
        'readNetFromDarknet'</code>, run <code>%pip install "opencv-python&lt;5" "opencv-python-headless&lt;5"</code> and
        restart the kernel.
      </Callout>

      <H2 id="settings">Settings</H2>
      <p className="muted">YOLO script (Part A):</p>
      <Settings
        rows={[
          ["IMAGE", "Photo to detect in: a URL or a file next to the notebook.", <><code>"test.jpg"</code>, any URL</>],
          ["CONF", <>Minimum <Term k="confidence">confidence</Term> (<Term k="objectness">objectness</Term> × best class score) to keep a box.</>, "0.5, 0.3, 0.8"],
          ["NMS", <>Overlap (<Term k="iou">IoU</Term>) above which two boxes count as duplicates; the weaker one is removed.</>, "0.5"],
          ["NMS_TRY", "NMS thresholds to compare side by side.", <code>[0.3, 0.5, 0.8]</code>],
          ["INPUT_SIZE", "YOLO resizes the photo to this square. Bigger finds smaller objects but is slower.", "320, 416, 608"],
        ]}
      />
      <p className="muted">OWLv2 script (Part B):</p>
      <Settings
        rows={[
          ["IMAGE", "URL (the homework said: an image from online) or a file.", "any URL"],
          ["PROMPTS", "Words to search for. One box gets the best-matching word.", <code>["person", "man", "woman", …]</code>],
          ["THRESHOLD", "Minimum score. OWLv2 scores are low (0.2–0.4 for clear people).", "0.20 (0.05 = junk, 0.4 = maybe nothing)"],
          ["MAX_DETECTIONS", "Keep at most this many boxes, best first.", "15"],
          ["PAD_RATIO", "Extra space around each crop, as a fraction of the box size.", "0, 0.10, 0.25"],
          ["OUT_DIR", "Folder for the crops.", <code>"person_crops"</code>],
        ]}
      />

      <H2 id="ifs">If the task says…</H2>
      <Ifs
        rows={[
          ["Use your own photo", <><code>IMAGE = "test.jpg"</code> (file next to the notebook) or a URL</>],
          ["Show boxes before and after NMS", "Already in the YOLO script: 3 panels (no threshold / confidence / NMS)"],
          ["Try different NMS thresholds", <><code>NMS_TRY = [0.3, 0.5, 0.8]</code></>],
          ["Change the confidence threshold", <><code>CONF = 0.3</code> (more boxes) or <code>0.8</code> (fewer, surer)</>],
          ["Only show one class (e.g. person)", <><code>keep = [i for i in keep if classes[ids[i]] == "person"]</code></>],
          ["Count objects per class", <><code>from collections import Counter; Counter(classes[ids[i]] for i in keep)</code></>],
          ["Compute IoU of two boxes", <><code>iou_xywh(boxes[a], boxes[b])</code></>],
          ["Detect something else with OWLv2", <><code>PROMPTS = ["car", "bus", "truck"]</code> (any words, no training)</>],
          ["Faces instead of people", <><code>PROMPTS = ["face", "human face"]</code>, maybe <code>THRESHOLD = 0.15</code></>],
          ["OWLv2 finds nothing", <>Lower <code>THRESHOLD</code>: check the printed "threshold 0.xx: N boxes" list</>],
          ["Discuss threshold / padding", <>See the <a href="#/detect/theory">theory answers</a></>],
        ]}
      />

      <H2 id="blocks">Building blocks</H2>
      <BlockSection id="yolo">
        <Fns
          rows={[
            ["get_yolo_files()", "Downloads yolov3.cfg, coco.names and yolov3.weights (236 MB) into ~/datasets/yolov3 once.", "—"],
            ["load_yolo()", <>Loads the Darknet network with cv2.dnn and the 80 <Term k="coco">COCO</Term> class names.</>, "net, out_layers, classes"],
            ["load_image_bgr(source)", <>File or URL → OpenCV <Term k="bgr">BGR</Term> image.</>, "image"],
            ["yolo_forward(net, out_layers, image, size)", <><Term k="blob">Blob</Term> (1/255, resize, BGR→RGB) → forward pass through the 3 output layers.</>, "3 arrays of rows (cx, cy, w, h, obj, 80 scores)"],
            ["decode(outputs, image, conf_threshold)", "Candidates → pixel boxes, keeping confidence above the threshold (-1 = keep all).", "boxes, confs, ids"],
            ["nms(boxes, confs, conf, nms_threshold)", "cv2.dnn.NMSBoxes: removes overlapping duplicates.", "indices kept"],
            ["iou_xywh(a, b)", "Intersection over union of two [x, y, w, h] boxes.", "0..1"],
            ["draw(image, boxes, …, keep, color)", "Copy with rectangles + labels.", "image"],
            ["show_bgr(images, titles)", "Side-by-side plot (converts BGR → RGB).", "—"],
          ]}
        />
        <Block id="yolo" />
      </BlockSection>
      <BlockSection id="yolo_recipe">
        <Block id="yolo_recipe" />
      </BlockSection>

      <BlockSection id="owl">
        <Fns
          rows={[
            ["load_owlv2()", <>google/owlv2-base-patch16-ensemble on the Mac GPU (<Term k="mps">mps</Term>).</>, "processor, model"],
            ["load_pil(source)", "URL (with a browser User-Agent) or file → RGB image.", "PIL image"],
            ["owl_detect(processor, model, image, prompts, threshold, max_det)", "Text-prompt detection; boxes scaled to the padded square.", "[(word, score, [x1, y1, x2, y2])]"],
            ["save_crops(image, dets, pad_ratio, folder)", "Pads every box, crops, saves PNGs.", "padded dets, paths"],
            ["draw_dets(image, dets)", "Green numbered boxes with labels.", "PIL image"],
            ["show_crops(paths)", "Grid of the saved crops.", "—"],
          ]}
        />
        <Block id="owl" />
      </BlockSection>
      <BlockSection id="owl_recipe">
        <Block id="owl_recipe" />
      </BlockSection>

      <H2 id="numbers">Numbers worth knowing</H2>
      <Table
        head={["What", "Value", "Why"]}
        rows={[
          ["YOLOv3 raw predictions at 416", "10,647", <>(13² + 26² + 52²) grid cells × 3 <Term k="anchor">anchor boxes</Term> = 3,549 × 3</>],
          ["Values per prediction (COCO)", "85", <>4 box numbers + 1 <Term k="objectness">objectness</Term> + 80 class scores</>],
          ["Your HW08 A image", "10,647 → 20 → 6", "all → confidence > 0.5 → after NMS 0.5"],
          ["NMS 0.3 / 0.5 / 0.8", "6 / 6 / 11 boxes", "higher threshold = more overlap allowed = more boxes survive"],
          ["Your HW08 B image (OWLv2)", "13 people at 0.20, 0 at 0.40", "top score was only 0.36"],
          ["OWLv2 boxes per image", "3,600", "a 60 × 60 grid of patches, one box each"],
        ]}
      />

      <H2 id="theory">Theory answers</H2>
      <QA q="What is the purpose of non-maximum suppression (NMS)?">
        A detector predicts many overlapping boxes for the same object. NMS sorts boxes by confidence, keeps the best one,
        and removes every other box whose IoU with it is above the NMS threshold; then repeats with the next box left.
        Result: one box per object.
      </QA>
      <QA q="What is IoU?">
        Intersection over union = area where two boxes (or masks) overlap ÷ area they cover together. 1 = identical,
        0 = no overlap. NMS uses it to find duplicates; evaluation uses it to check whether a prediction matches the truth
        (e.g. IoU ≥ 0.5 counts as a hit).
      </QA>
      <QA q="What happens when you change the NMS threshold?">
        Low threshold (0.3): even boxes that overlap a little are treated as duplicates → fewer boxes, but two real objects
        standing close together can be merged. High threshold (0.8): only near-identical boxes are removed → duplicates
        survive (6 → 11 boxes in your HW).
      </QA>
      <QA q="Confidence threshold vs NMS threshold?">
        The confidence threshold removes weak guesses (is there really an object here?). The NMS threshold removes
        duplicates among the strong guesses (is this the same object again?). Confidence first, then NMS.
      </QA>
      <QA q="How do the OWLv2 confidence threshold and padding ratio affect quality?">
        Threshold too high → real people are missed (at 0.40 your image had zero detections because the best score was 0.36).
        Too low (0.05) → extra weak and overlapping boxes. Padding: 0 can cut off hair or feet when a box is tight; a small
        padding (0.10) leaves margin; large padding pulls in background and neighbours when people stand close.
      </QA>
      <QA q="YOLO vs OWLv2?">
        YOLO is a closed-set detector: it only knows the 80 <Term k="coco">COCO</Term> classes it was trained on, but it
        is fast. OWLv2 is <Term k="openvocab">open-vocabulary</Term>: it matches image regions to any text prompt using a
        vision-language (CLIP-style) model, so new classes need no training (<Term k="zeroshot">zero-shot</Term>), but
        scores are lower and it is slower.
      </QA>
      <QA q="One-stage vs two-stage detectors?">
        Two-stage (R-CNN, Fast/Faster R-CNN): first propose regions, then classify each. Accurate, slower. One-stage (YOLO,
        SSD): predict boxes and classes in one pass over a grid. Fast, good for real time.
      </QA>

      <OriginalLinks topic="detect" />
    </>
  );
}
