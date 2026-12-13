"""Outline tool: trace reference outlines (add + cut) and save mask PNG + points JSON.
Save as outline_tool.py next to the images/ folder, then in Terminal:
    conda activate pc-final && python outline_tool.py images
-> ref_masks/<name>_ref.png and outlines_images.json"""
import json, os, sys
import numpy as np
import matplotlib.pyplot as plt
from PIL import Image, ImageDraw

for k in ("keymap.back", "keymap.quit", "keymap.home", "keymap.copy"):
    if k in plt.rcParams:
        plt.rcParams[k] = []


def outlines_to_mask(outlines, width, height):
    """Rebuild the mask from saved points: 'add' outlines fill in, 'cut' outlines remove, in order."""
    m = Image.new("L", (width, height), 0)
    d = ImageDraw.Draw(m)
    for o in outlines:
        d.polygon([tuple(p) for p in o["points"]], fill=255 if o["mode"] == "add" else 0)
    return np.array(m) > 0


def run(img_dir="images", only=None):
    out_json = f"outlines_{os.path.basename(os.path.normpath(img_dir))}.json"
    mask_dir = "ref_masks"
    os.makedirs(mask_dir, exist_ok=True)
    saved = json.load(open(out_json)) if os.path.exists(out_json) else {}

    files = sorted(f for f in os.listdir(img_dir) if f.lower().endswith((".jpg", ".jpeg", ".png")))
    if only:
        files = [f for f in files if f == only]
    print("Controls: click = add point | click first point or 'c' = close outline | "
          "'x' = cut mode | 'a' = add mode | 'z' = undo | Enter = save & next", flush=True)

    for f in files:
        stem = os.path.splitext(f)[0]
        img = np.array(Image.open(os.path.join(img_dir, f)).convert("RGB"))
        H, W = img.shape[:2]
        st = {"outlines": list(saved.get(f, {}).get("outlines", [])),
              "current": [], "mode": "add", "done": False}

        fig, ax = plt.subplots(figsize=(11, 8))
        ax.imshow(img)
        fill = ax.imshow(np.zeros((H, W, 4), np.uint8), interpolation="nearest")
        line, = ax.plot([], [], "-o", color="cyan", markersize=4, linewidth=1.5)
        drawn = []

        def refresh_title():
            area = outlines_to_mask(st["outlines"], W, H).mean()
            n_add = sum(o["mode"] == "add" for o in st["outlines"])
            n_cut = len(st["outlines"]) - n_add
            nxt = "adds" if st["mode"] == "add" else "CUTS"
            ax.set_title(f"{f} | outlines: {n_add} adding, {n_cut} cutting | area: {100 * area:.1f}% of image | "
                         f"next outline {nxt}\nclick: add point | click first point or c: close | "
                         "a: add mode | x: cut mode | z: undo | Enter: save & next", fontsize=9)

        def refresh_fill():
            m = outlines_to_mask(st["outlines"], W, H)
            rgba = np.zeros((H, W, 4), np.uint8)
            rgba[m] = [255, 230, 0, 115]
            fill.set_data(rgba)
            for l in drawn:
                l.remove()
            drawn.clear()
            for o in st["outlines"]:
                pts = np.array(o["points"] + [o["points"][0]])
                drawn.append(ax.plot(pts[:, 0], pts[:, 1], linewidth=1.5,
                                     color="cyan" if o["mode"] == "add" else "magenta")[0])

        def refresh_line():
            cur = np.array(st["current"]) if st["current"] else np.empty((0, 2))
            line.set_data(cur[:, 0], cur[:, 1])
            line.set_color("cyan" if st["mode"] == "add" else "magenta")
            refresh_title()
            fig.canvas.draw_idle()

        def close_outline():
            if len(st["current"]) < 3:
                print("An outline needs at least 3 points.", flush=True)
                return
            st["outlines"].append({"mode": st["mode"],
                                   "points": [[round(px, 1), round(py, 1)] for px, py in st["current"]]})
            st["current"] = []
            refresh_fill()
            refresh_line()
            print(f"Outline closed ({st['outlines'][-1]['mode']}). Total outlines: {len(st['outlines'])}", flush=True)

        def on_click(e):
            tb = fig.canvas.toolbar
            if e.inaxes != ax or e.button != 1 or (tb is not None and tb.mode):
                return
            cur = st["current"]
            if len(cur) >= 3:
                fx, fy = ax.transData.transform(cur[0])
                if np.hypot(e.x - fx, e.y - fy) < 15:
                    close_outline()
                    return
            cur.append([float(e.xdata), float(e.ydata)])
            refresh_line()

        def on_key(e):
            if e.key == "a":
                st["mode"] = "add"
            elif e.key == "x":
                st["mode"] = "cut"
            elif e.key == "c":
                close_outline()
                return
            elif e.key == "z":
                if st["current"]:
                    st["current"].pop()
                elif st["outlines"]:
                    st["outlines"].pop()
                    refresh_fill()
            elif e.key in ("enter", "return"):
                if st["current"]:
                    print("Close the current outline first (click its first point or press c).", flush=True)
                    return
                if not any(o["mode"] == "add" for o in st["outlines"]):
                    print("Draw at least one adding outline first.", flush=True)
                    return
                st["done"] = True
                plt.close(fig)
                return
            refresh_line()

        fig.canvas.mpl_connect("button_press_event", on_click)
        fig.canvas.mpl_connect("key_press_event", on_key)
        refresh_fill()
        refresh_line()
        plt.show()

        if not st["done"]:
            print(f, "skipped (window closed without pressing Enter)", flush=True)
            continue
        m = outlines_to_mask(st["outlines"], W, H)
        Image.fromarray((m * 255).astype(np.uint8)).save(os.path.join(mask_dir, f"{stem}_ref.png"))
        saved[f] = {"width": W, "height": H, "outlines": st["outlines"]}
        with open(out_json, "w") as fp:
            json.dump(saved, fp, indent=2)
        print(f"{f}: {len(st['outlines'])} outlines, area {100 * m.mean():.1f}% -> "
              f"{mask_dir}/{stem}_ref.png, points in {out_json}", flush=True)


if __name__ == "__main__":
    run(sys.argv[1] if len(sys.argv) > 1 else "images",
        sys.argv[2] if len(sys.argv) > 2 else None)