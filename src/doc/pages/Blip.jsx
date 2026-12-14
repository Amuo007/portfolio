import { Block, BlockSection, Callout, Code, Fns, H2, Ifs, PageHead, QA, RecipeBar, Settings, Table, Term } from "../components";
import { href } from "../util";
import { OriginalLinks } from "./Notebooks";

const LABELS = `# Make label.json for a folder of images (1 = car, 0 = not a car). Edit the list, run once.
import json

labels = {"01.jpg": 1, "02.jpg": 1, "03.jpg": 1, "04.jpg": 0, "05.jpg": 0}
items = [{"file": f, "answer": "yes" if v else "no"} for f, v in labels.items()]
with open("car_dataset/label.json", "w") as f:
    json.dump(items, f, indent=1)
print(len(items), "labels saved")`;

export default function Blip() {
  return (
    <>
      <PageHead kicker="HW10 · car or not" title="BLIP: VQA & ITM" likely="mid">
        Use <Term k="blip">BLIP</Term> as a <Term k="zeroshot">zero-shot</Term> classifier (no training): ask a yes/no
        question (<Term k="vqa">VQA</Term>) or score
        "a photo of a car" against the image (<Term k="itm">ITM</Term>), then compare with your labels.
      </PageHead>

      <RecipeBar id="blip">
        Your HW result: VQA long question 80%, short question 100%, ITM 0.5 → 70%, ITM 0.1 → 90%.
      </RecipeBar>

      <Callout type="info" title="Not in the professor's install list">
        BLIP needs <code>transformers</code> (already in <code>pc-final</code>). Each model downloads once (~1 GB): run the{" "}
        <a href={href("setup", "block-warmup")}>warm-up cell</a> before the exam.
      </Callout>

      <H2 id="data">Your dataset</H2>
      <p>
        A folder of images plus answers: either <code>car_dataset/label.json</code> (what your HW used) or two sub-folders{" "}
        <code>car_dataset/yes/</code> and <code>car_dataset/no/</code>. To write the labels quickly:
      </p>
      <Code code={LABELS} title="label.json helper" />

      <H2 id="settings">Settings</H2>
      <Settings
        rows={[
          ["DATA_DIR", "Folder with the images and label.json (or yes/ and no/).", <code>"car_dataset"</code>],
          ["QUESTION", "The forced-choice question from the handout.", <code>"Is this an image of a car? Restrict the answer to yes or no."</code>],
          ["SHORT_QUESTION", "Same question without the extra instruction (wording matters).", <code>"Is this an image of a car?"</code>],
          ["ITM_TEXT", "Text compared with every image.", <code>"a photo of a car"</code>],
          ["ITM_THRESHOLDS", "Match probability above this → yes.", <code>[0.5, 0.1]</code>],
          ["OPEN_QUESTION", "Open question for the 'what kind of task' answer.", <code>"What is in this image?"</code>],
        ]}
      />

      <H2 id="ifs">If the task says…</H2>
      <Ifs
        rows={[
          ["Another object (dog, person…)", <>Change <code>QUESTION</code>, <code>SHORT_QUESTION</code>, <code>ITM_TEXT</code> and the labels</>],
          [<Term k="caption">Caption the images</Term>, <><code>caption(img)</code> (separate captioning model)</>],
          ["Free answer to any question", <><code>vqa_answer(img, "What color is the car?")</code></>],
          ["ROC / AUC for ITM", <><code>plot_roc(truth, match)</code></>],
          ["Pick the best ITM threshold", <>Try several: <code>ITM_THRESHOLDS = [0.05, 0.1, 0.2, 0.5]</code></>],
          ["Precision / recall / specificity", "Printed by get_metrics for every method"],
        ]}
      />

      <H2 id="blocks">Building blocks</H2>
      <BlockSection id="blip">
        <Fns
          rows={[
            ["blip(kind)", "Loads 'vqa', 'itm' or 'caption' once and caches it.", "processor, model"],
            ["vqa_answer(image, question)", "Free-text answer.", "str"],
            ["vqa_yes_no(image, question)", <>Forced choice: <Term k="softmax">softmax</Term> over only the 'yes' and 'no' <Term k="token">token</Term> scores, so the answer can only be yes or no.</>, "('yes'/'no', P(yes))"],
            ["itm_score(image, text)", "ITM head: probability the text matches the image.", "0..1"],
            ["caption(image)", "Image description.", "str"],
            ["load_yes_no_dataset(folder)", "label.json or yes/ + no/ folders.", "[(path, answer)]"],
          ]}
        />
        <Block id="blip" />
      </BlockSection>
      <BlockSection id="blip_recipe">
        <Block id="blip_recipe" />
      </BlockSection>

      <H2 id="numbers">Your HW10 results</H2>
      <Table
        head={["Method", "Accuracy", "Notes"]}
        rows={[
          ["VQA, long question", "80%", "\"Restrict the answer to yes or no\" made 2 cars say no"],
          ["VQA, short question", "100%", "Directly asks whether a car is there"],
          ["ITM, threshold 0.5", "70%", "Car scores were only 0.00–0.16: all cars missed"],
          ["ITM, threshold 0.1", "90%", "Missed the photo where the car was tiny"],
        ]}
      />

      <H2 id="theory">Theory answers</H2>
      <QA q="Which approach classified better, and why?">
        VQA. It directly checks whether a car is in the image. ITM measures whether "a photo of a car" describes the
        whole image, so a small car in a busy scene gets a low match score; it also depends heavily on the threshold.
        Question wording mattered too: the long "restrict the answer" version dropped VQA from 100% to 80%.
      </QA>
      <QA q="Advantages and disadvantages of BLIP as a classifier vs a fine-tuned CNN / ViT?">
        Advantages: no training and no labeled training data (zero-shot); a new class is just a new question; it can
        also explain or caption. Disadvantages: large and slow, sensitive to wording and thresholds, its scores are not
        tuned to your classes (your real cars scored at most 0.16 on ITM), and usually less accurate than a model{" "}
        <Term k="finetune">fine-tuned</Term> on enough labeled data for one specific task.
      </QA>
      <QA q='"What is contained in this image?" vs "Is this an image of a car? yes or no" — what task is each?'>
        The first is open-ended VQA, close to captioning/recognition: BLIP generates any answer ("blue car", "dog").
        The second is closed (binary) VQA used as classification: the answer is forced to yes or no, which can be scored
        against labels with accuracy and a confusion matrix.
      </QA>
      <QA q="What are VQA, ITM and ITC?">
        VQA: visual question answering, image + question → generated answer. ITM: image-text matching, a binary head
        that says match / no match (used here as a probability). ITC: image-text contrastive, compares image and text{" "}
        <Term k="embedding">embeddings</Term> with a similarity score (CLIP-style), used for retrieval.
      </QA>
      <QA q="How is BLIP built?">
        A <Term k="vit">ViT</Term> image encoder plus a BERT-style text transformer; image and text are aligned in a shared
        embedding space and fused with cross-attention (text tokens look at image patches), so one model can do
        captioning, VQA, retrieval and matching.
      </QA>

      <OriginalLinks topic="blip" />
    </>
  );
}
