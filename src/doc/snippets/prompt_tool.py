# HW12 Part A click tool. Save as prompt_tool.py next to the images/ folder, then in Terminal:
#   conda activate pc-final && python prompt_tool.py      -> writes prompts.json
import json, os
import matplotlib.pyplot as plt
from matplotlib.patches import Rectangle
from PIL import Image

IMG_DIR = "images"
OUT = "prompts.json"

files = sorted(f for f in os.listdir(IMG_DIR) if f.lower().endswith((".jpg", ".jpeg", ".png")))
prompts = {}

for f in files:
    img = Image.open(os.path.join(IMG_DIR, f)).convert("RGB")
    p = {"positive": None, "negative": [], "box": None}
    press = {}
    artists = []
    fig, ax = plt.subplots(figsize=(10, 7))
    ax.imshow(img)

    def redraw():
        for a in artists:
            a.remove()
        artists.clear()
        if p["box"]:
            x1, y1, x2, y2 = p["box"]
            artists.append(ax.add_patch(Rectangle((x1, y1), x2 - x1, y2 - y1,
                                                  fill=False, edgecolor="yellow", linewidth=2)))
        if p["positive"]:
            artists.append(ax.plot(*p["positive"], marker="*", color="lime",
                                   markersize=18, markeredgecolor="black")[0])
        for n in p["negative"]:
            artists.append(ax.plot(*n, marker="*", color="red",
                                   markersize=18, markeredgecolor="white")[0])
        ax.set_title(f"{f} | positive={p['positive']} negative={p['negative']} box={p['box']}\n"
                     "click: +point | shift-click or right-click: -point | drag: box | c: clear | Enter: next",
                     fontsize=9)
        fig.canvas.draw_idle()

    def on_press(e):
        tb = fig.canvas.toolbar
        if e.inaxes != ax or (tb is not None and tb.mode):
            return
        press.update(xy=(e.xdata, e.ydata), button=e.button, key=e.key)

    def on_release(e):
        if "xy" not in press or e.inaxes != ax:
            press.clear()
            return
        x0, y0 = press["xy"]
        x1, y1 = e.xdata, e.ydata
        if abs(x1 - x0) < 5 and abs(y1 - y0) < 5:
            pt = [int(round(x0)), int(round(y0))]
            if press["button"] == 3 or press["key"] == "shift":
                p["negative"] = [pt]
            else:
                p["positive"] = pt
        else:
            p["box"] = [int(round(min(x0, x1))), int(round(min(y0, y1))),
                        int(round(max(x0, x1))), int(round(max(y0, y1)))]
        press.clear()
        redraw()

    def on_key(e):
        if e.key == "c":
            p.update(positive=None, negative=[], box=None)
            redraw()
        elif e.key == "enter":
            if p["positive"] and p["negative"] and p["box"]:
                plt.close(fig)
            else:
                print("Need 1 positive point, 1 negative point, and 1 box first.")

    fig.canvas.mpl_connect("button_press_event", on_press)
    fig.canvas.mpl_connect("button_release_event", on_release)
    fig.canvas.mpl_connect("key_press_event", on_key)
    redraw()
    plt.show()

    if p["positive"] and p["negative"] and p["box"]:
        prompts[f] = p
        print(f, p)
    else:
        print(f, "skipped (window closed before all prompts were entered)")

with open(OUT, "w") as fp:
    json.dump(prompts, fp, indent=2)
print("Saved", OUT)