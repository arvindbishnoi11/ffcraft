import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import matplotlib.patches as mpatches
from matplotlib.patches import FancyArrowPatch
import matplotlib.patheffects as pe

fig, ax = plt.subplots(figsize=(13, 19))
fig.patch.set_facecolor("#141414")
ax.set_facecolor("#1d1d1f")

# Grid
ax.set_xlim(-22, 22); ax.set_ylim(-31, 31)
ax.set_xticks(range(-20, 21, 4)); ax.set_yticks(range(-28, 29, 4))
ax.grid(True, color="#3a3a3f", linestyle=":", linewidth=0.6)

# Arena bounds 36 x 56  (x -18..18, z -28..28)
ax.add_patch(mpatches.Rectangle((-18, -28), 36, 56, fill=False,
             edgecolor="#e0e0e0", linewidth=3.5))
ax.add_patch(mpatches.Rectangle((-17.2, -27.2), 34.4, 54.4, fill=False,
             edgecolor="#7b5cff", linewidth=1.2, linestyle="--", alpha=0.65))

# Center octagonal cursed dais
import math
oct = [(4.6*math.cos(math.pi/8 + i*math.pi/4), 4.6*math.sin(math.pi/8 + i*math.pi/4)) for i in range(8)]
ax.add_patch(mpatches.Polygon(oct, closed=True, facecolor="#3a2d63", edgecolor="#a06bff", linewidth=2))
ax.text(0, -2.6, "CURSED\nSHRINE\nDAIS", color="#cbb6ff", fontsize=8.5, ha="center", va="center", fontweight="bold")

# Mid torii gate
for tx in (-4.6, 3.4):
    ax.add_patch(mpatches.Rectangle((tx, -0.7), 1.2, 1.4, facecolor="#8d1f1f", edgecolor="#d43a3a", linewidth=1.5))
ax.add_patch(mpatches.Rectangle((-5.4, 0.7), 10.8, 0.55, facecolor="#8d1f1f", edgecolor="#d43a3a", linewidth=1.2))
ax.text(0, 2.15, "TORII GATE (MID)", color="#ff8a8a", fontsize=7.5, ha="center")

# Long side walls with central gaps (x = -12 and +12), two segments each
for sx in (-1, 1):
    x = sx * 12
    ax.add_patch(mpatches.Rectangle((x - 0.6, -15.5), 1.2, 10.5, facecolor="#4d4d52", edgecolor="#8a8a90"))   # south segment
    ax.add_patch(mpatches.Rectangle((x - 0.6,   5.0), 1.2, 10.5, facecolor="#4d4d52", edgecolor="#8a8a90"))   # north segment

# Mirrored cursed pillars / lanterns pairs
covers = [
    (-6,   8, 1.6, 1.6, "#2f2f35", "CURSED PILLAR"),
    ( 6,   8, 1.6, 1.6, "#2f2f35", "CURSED PILLAR"),
    (-6,  -8, 1.6, 1.6, "#2f2f35", "CURSED PILLAR"),
    ( 6,  -8, 1.6, 1.6, "#2f2f35", "CURSED PILLAR"),
    (-10,  0, 2.4, 1.2, "#5a4a2f", "SAND BAG LINE"),
    ( 10,  0, 2.4, 1.2, "#5a4a2f", "SAND BAG LINE"),
    (-15, 17, 1.2, 3.0, "#4d4d52", "RUBBLE WALL"),
    ( 15, 17, 1.2, 3.0, "#4d4d52", "RUBBLE WALL"),
    (-15,-17, 1.2, 3.0, "#4d4d52", "RUBBLE WALL"),
    ( 15,-17, 1.2, 3.0, "#4d4d52", "RUBBLE WALL"),
    ( 0,  12, 3.2, 0.9, "#31435a", "WATER SHRINE (N)"),
    ( 0, -12, 3.2, 0.9, "#31435a", "WATER SHRINE (S)"),
]
for (x, y, w, h, c, label) in covers:
    ax.add_patch(mpatches.Rectangle((x - w/2, y - h/2), w, h, facecolor=c, edgecolor="#909098", linewidth=1.2, alpha=0.95))

# Spawn pads
ax.add_patch(mpatches.Rectangle((-2.5, -24.5), 5, 4.2, facecolor="#0e2a52", edgecolor="#3fa9ff", linewidth=2.5))
ax.text(0, -22.4, "TEAM 1 SPAWN\n(SOUTH)", color="#7ec8ff", fontsize=10, ha="center", va="center", fontweight="bold")
ax.add_patch(mpatches.Rectangle((-2.5, 20.3), 5, 4.2, facecolor="#3a0d0d", edgecolor="#ff5f5f", linewidth=2.5))
ax.text(0, 22.4, "TEAM 2 SPAWN\n(NORTH)", color="#ff9d9d", fontsize=10, ha="center", va="center", fontweight="bold")

# Lane arrows
for sgn, col, lbl in ((1, "#ff8a8a", "NORTH LANE"), (-1, "#7ec8ff", "SOUTH LANE")):
    ax.add_patch(FancyArrowPatch((0, sgn*6), (0, sgn*19.5), arrowstyle="-|>", mutation_scale=22,
                 color=col, linewidth=1.6, linestyle="--", alpha=0.85))

# Dimension annotations
ax.annotate("36 m", xy=(0, -29.6), ha="center", color="#e0e0e0", fontsize=10, fontweight="bold")
ax.annotate("", xy=(-18, -29.0), xytext=(18, -29.0), arrowprops=dict(arrowstyle="<->", color="#e0e0e0"))
ax.annotate("56 m", xy=(20.6, 0), ha="center", va="center", color="#e0e0e0", fontsize=10, fontweight="bold", rotation=90)
ax.annotate("", xy=(19.4, -28), xytext=(19.4, 28), arrowprops=dict(arrowstyle="<->", color="#e0e0e0"))

ax.set_title("JUJUTSU CURSED DUEL — 1v1 ARENA  (top view, symmetric, 36 m × 56 m)",
             color="#f2f2f2", fontsize=13, fontweight="bold", pad=14)
ax.set_xlabel("X (m)", color="#bbbbbb"); ax.set_ylabel("Z (m)", color="#bbbbbb")
ax.tick_params(colors="#888888")
for s in ax.spines.values(): s.set_color("#444444")
ax.set_aspect("equal")
plt.tight_layout()
plt.savefig("Docs/arena-blueprint.png", dpi=150, facecolor=fig.get_facecolor())
print("saved Docs/arena-blueprint.png")
