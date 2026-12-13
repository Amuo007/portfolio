import { Block, BlockSection, Callout, Code, H2, PageHead, Table, Term } from "../components";

const CONDA = `conda create -n pc-final python=3.12 -y
conda activate pc-final
# keep OpenCV on 4.x forever (OpenCV 5 removed cv2.dnn.readNetFromDarknet, used for YOLOv3)
printf 'opencv-python<5\\nopencv-python-headless<5\\n' > "$CONDA_PREFIX/pip-constraints.txt"
printf '[install]\\nconstraint = %s/pip-constraints.txt\\n' "$CONDA_PREFIX" > "$CONDA_PREFIX/pip.conf"
pip install numpy matplotlib pandas seaborn scikit-learn pillow opencv-python tqdm requests torch torchvision torchaudio tensorflow keras kaggle scikit-image albumentations
pip install jupyter ipykernel kagglehub transformers huggingface_hub timm scipy segment-anything
pip install langchain-core langchain-ollama langchain-community langchain-classic langchain-huggingface sentence-transformers faiss-cpu ddgs openai
python -m ipykernel install --user --name pc-final --display-name "Python (pc-final)"
jupyter notebook`;

const USE = `conda activate pc-final
jupyter notebook`;

export default function Setup() {
  return (
    <>
      <PageHead kicker="Do this before the exam" title="Setup & downloads">
        Your Mac already has the <code>pc-final</code> environment with every library (all 25 course notebooks run
        in it). Run the warm-up cell once so nothing big downloads during the 55 minutes.
      </PageHead>

      <Callout type="tip" title="Already done on this Mac">
        Open a terminal and run the two lines below, then in Jupyter pick <b>Kernel → Change kernel → Python (pc-final)</b>.
        Do not use <code>base</code>: in <code>/opt/anaconda3</code> NumPy 2 breaks TensorFlow, pandas and scikit-learn.
      </Callout>
      <Code code={USE} lang="bash" title="terminal" />

      <H2 id="checklist">Checklist</H2>
      <ol className="steps">
        <li><b>Use pc-final</b> (above). Only if it is ever lost, rebuild it with the commands below (~10 min).</li>
        <li><b>Run the check cell.</b> Every line should say OK and the Device should be <code>mps</code>.</li>
        <li><b>Run the warm-up cell</b> once, the day before (about 4 GB: datasets, ImageNet weights, YOLOv3, SAM, OWLv2, BLIP, DeepLabV3).</li>
        <li><b>Start Ollama</b> only if you want the LLM page to work (<code>ollama pull mistral</code>, <code>ollama pull llava</code>).</li>
        <li><b>Bookmark this site.</b></li>
      </ol>

      <H2 id="env">Rebuild the environment (only if needed)</H2>
      <p>
        The first <code>pip install</code> line is the professor's list; the next two add what the homeworks also import.
        The two <code>printf</code> lines stop any later <code>pip install -U opencv-python</code> (HW7's first cell has
        one) from upgrading to OpenCV 5.
      </p>
      <Code code={CONDA} lang="bash" title="terminal" />
      <Callout type="tip">
        <code>kagglehub</code>, <code>transformers</code> (OWLv2, BLIP), <code>segment-anything</code> (SAM) and the LangChain
        packages are not in the professor's list but the homeworks need them. Inside a notebook you can always install a
        missing package with <code>%pip install name</code>, then restart the kernel.
      </Callout>

      <BlockSection id="setup_check">
        <p>Run first. It prints every library version and picks the fastest <Term k="cuda">device</Term>.</p>
        <Block id="setup_check" />
      </BlockSection>

      <BlockSection id="warmup">
        <p>
          Pre-downloads everything into <code>~/datasets</code>, <code>~/.cache/torch</code>, <code>~/.cache/huggingface</code>{" "}
          and <code>~/.keras</code>: datasets, ImageNet weights, and the HW08–HW12 models (YOLOv3 files and the SAM checkpoint
          go to <code>~/datasets</code>, where the Detection and Segmentation scripts look first). Safe to re-run.
        </p>
        <Block id="warmup" />
      </BlockSection>

      <H2 id="kaggle">Kaggle datasets</H2>
      <p>
        Public datasets download with no login. The <Term k="kaggle">slug</Term> is the{" "}
        <code>owner/name</code> part of the URL: kaggle.com/datasets/<b>akrsnv/horses-and-camels</b>.
      </p>
      <BlockSection id="kaggle_download">
        <Block id="kaggle_download" />
      </BlockSection>
      <Table
        head={["Way", "Command", "Notes"]}
        rows={[
          ["kagglehub (Python)", <code>kagglehub.dataset_download(slug, output_dir="dataset")</code>, "Used in HW03 and HW06. Needs pip install kagglehub."],
          ["kaggle (terminal)", <code>!kaggle datasets download owner/name -p dataset --unzip</code>, "In the exam list. Works without login for public data (tested)."],
          ["Browser", "Download button on the dataset page", "Unzip into a folder named dataset next to the notebook."],
          ["Private dataset / competition", <code>kaggle auth login</code>, "Only then is a login needed."],
        ]}
      />

      <H2 id="jupyter">Jupyter in 30 seconds</H2>
      <Table
        head={["Action", "How"]}
        rows={[
          ["Run a cell", <><kbd>Shift</kbd> + <kbd>Enter</kbd></>],
          ["New cell below", <><kbd>Esc</kbd> then <kbd>B</kbd></>],
          ["Split a big cell", <><kbd>Ctrl</kbd> + <kbd>Shift</kbd> + <kbd>-</kbd> at the cursor (JupyterLab)</>],
          ["Install a package", <code>%pip install albumentations</code>],
          ["Run a terminal command", <code>!ls dataset</code>],
          ["Something is weird", "Kernel → Restart & Run All"],
          ["Pick the exam environment", "Kernel → Change kernel → Python (pc-final)"],
          ["Export", "File → Save and Export Notebook As → HTML / PDF"],
        ]}
      />
    </>
  );
}
