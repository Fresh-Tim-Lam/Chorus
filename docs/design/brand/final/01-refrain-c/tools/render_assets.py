#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""D6 最终资产生成器：01 回环 C（Refrain C）图标 —— 矢量母版 + 全尺寸 PNG + ICO + 预览。

注意：本脚本是**资产生成工具**（设计小组自绘矢量几何），不是产品代码；只写本目录及子目录。
几何：基于用户选定 `artifacts/brand/api/01-v1.png` 的构图比例重新矢量定义（不是描摹位图）。
输出目录：
  master/   SVG 母版（深色 tile / 亮色 tile / 透明 mark / 单色 / 16px 光学版）
  exports/  PNG 全尺寸（深 tile / 亮 tile / 透明 mark / 单色）+ app.ico + tray.ico
  preview/  预览图（尺寸、DSH 并排对照；DSH 图标仅本地只读对照，不随产品分发）
  preview.png（根目录，含 16/32/64 与 DSH 并排）
  icon-master-1024.png（根目录）
"""
import io
import math
import os
import struct

from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))          # .../01-refrain-c/tools
BASE = os.path.dirname(HERE)                                # .../01-refrain-c
MASTER, EXPORTS, PREVIEW = (os.path.join(BASE, x) for x in ("master", "exports", "preview"))
ROOT = os.path.abspath(os.path.join(HERE, *([".."] * 6)))   # 仓库根
DSH_OUT = os.path.join(ROOT, "artifacts", "brand", "final",
                       "01-refrain-c-dsh-compare.png")      # F4：含 DSH 位图，只放 artifacts（gitignored）
DSH_ICON = r"D:\DeepSeek Harness\resources\icon.png"
FONTS = r"C:\Windows\Fonts"

PINE, PINE2, CREAM = "#10201D", "#1B2E2A", "#F6EDE1"
VERM, AMBER, PAPER, MUTED = "#E4572E", "#F2A93B", "#F7F4EE", "#55625D"
CANVAS, TILE_R = 1024, 230  # 满版画布 / tile 圆角 22.5%

# ---------------------------------------------------------------- 几何参数（1024 画布）
CX, CY = 500.0, 510.0          # C 环中心
R_START, R_END = 300.0, 252.0  # 螺旋中线半径（起笔大 → 收笔收紧，更接近参考构图）
W_START, W_END = 158.0, 118.0  # 主弧笔画宽度：起笔厚 → 收笔渐细
ARC_A0, ARC_A1 = -42.0, -300.0 # 主弧角度（递减方向；开口朝右）
RED = (622.0, 446.0, 74.0)     # 朱砂大点（主声部）
AMBER_DOT = (546.0, 610.0, 46.0)  # 琥珀小点（次声部）
ARC_A1_EXT = -318.0   # 主弧延伸（v1 厚短钩：钩弧缩短）
W_TIP = 43.0          # 收笔宽度（起笔 158 → 钩尾 43，平面径向端）
# 16px 光学版：单独绘制（16 单位网格 ×64 映射到 1024 画布）
OPT_CX, OPT_CY = 499.2, 505.6
OPT_RX, OPT_RY, OPT_W = 275.2, 281.6, 153.6
OPT_A0, OPT_A1 = -60.0, -300.0
OPT_DOT = (652.8, 441.6, 96.0)

_fc = {}


def F(size, weight="regular"):
    key = (size, weight)
    if key not in _fc:
        name = {"regular": "msyh.ttc", "semibold": "msyhbd.ttc",
                "latin": "segoeui.ttf", "latin-bold": "segoeuib.ttf"}[weight]
        _fc[key] = ImageFont.truetype(os.path.join(FONTS, name), size)
    return _fc[key]


def cjk(ch):
    return "\u4e00" <= ch <= "\u9fff" or ch in "，。：；、！？（）——·「」『』"


def dt(d, xy, s, size, color, weight="regular", anchor="left"):
    if anchor != "left":
        w = sum(d.textlength(run, font=F(size, weight if cjk(run[0]) else
                                          ("latin-bold" if weight == "semibold" else "latin")))
                for run in _runs(s))
        xy = (xy[0] - (w / 2 if anchor == "center" else w), xy[1])
    x, y = xy
    for run in _runs(s):
        f = F(size, "semibold" if weight == "semibold" else "regular") if cjk(run[0]) else \
            F(size, "latin-bold" if weight == "semibold" else "latin")
        d.text((x, y), run, font=f, fill=color)
        x += d.textlength(run, font=f)


def _runs(s):
    out, cur, flag = [], "", None
    for ch in s:
        c = cjk(ch)
        if flag is None or c == flag:
            cur += ch
        else:
            out.append(cur)
            cur = ch
        flag = c
    if cur:
        out.append(cur)
    return out


# ---------------------------------------------------------------- 曲线工具
def ellipse_arc(cx, cy, rx, ry, a0, a1, n, w0, w1):
    pts, ws = [], []
    for i in range(n + 1):
        t = i / n
        a = math.radians(a0 + (a1 - a0) * t)
        pts.append((cx + rx * math.cos(a), cy + ry * math.sin(a)))
        ws.append(w0 + (w1 - w0) * t)
    return pts, ws


def ribbon(pts, ws):
    left, right, n = [], [], len(pts)
    for i, (p, w) in enumerate(zip(pts, ws)):
        if i == 0:
            dx, dy = pts[1][0] - p[0], pts[1][1] - p[1]
        elif i == n - 1:
            dx, dy = p[0] - pts[-2][0], p[1] - pts[-2][1]
        else:
            dx, dy = pts[i + 1][0] - pts[i - 1][0], pts[i + 1][1] - pts[i - 1][1]
        L = math.hypot(dx, dy) or 1.0
        nx, ny = -dy / L, dx / L
        left.append((p[0] + nx * w / 2, p[1] + ny * w / 2))
        right.append((p[0] - nx * w / 2, p[1] - ny * w / 2))
    return left + right[::-1]


def catmull(points, per_seg=24):
    p = [points[0]] + list(points) + [points[-1]]
    out = []
    for i in range(1, len(p) - 2):
        p0, p1, p2, p3 = p[i - 1], p[i], p[i + 1], p[i + 2]
        for j in range(per_seg):
            t = j / per_seg
            t2, t3 = t * t, t * t * t
            out.append(tuple(0.5 * ((2 * p1[k]) + (-p0[k] + p2[k]) * t +
                                    (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 +
                                    (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3) for k in (0, 1)))
    out.append(points[-1])
    return out


def cubic_pts(p0, p1, p2, p3, n, w0, w1):
    pts, ws = [], []
    for i in range(n + 1):
        t = i / n
        pts.append(((1 - t) ** 3 * p0[0] + 3 * (1 - t) ** 2 * t * p1[0] +
                    3 * (1 - t) * t * t * p2[0] + t ** 3 * p3[0],
                    (1 - t) ** 3 * p0[1] + 3 * (1 - t) ** 2 * t * p1[1] +
                    3 * (1 - t) * t * t * p2[1] + t ** 3 * p3[1]))
        ws.append(w0 + (w1 - w0) * t)
    return pts, ws


def arc_pts(cx, cy, r, a0, a1, n, w0, w1):
    return ellipse_arc(cx, cy, r, r, a0, a1, n, w0, w1)


def main_stroke(w_tip=W_TIP, a1_ext=ARC_A1_EXT):
    """单条连续 C 笔画：螺旋中线（起笔大 → 收笔收紧），起笔厚 → 收笔渐细，端部平面径向。"""
    pts, ws, n = [], [], 260
    for i in range(n + 1):
        t = i / n
        a = ARC_A0 + (a1_ext - ARC_A0) * t
        R = R_START + (R_END - R_START) * t
        pts.append((CX + R * math.cos(math.radians(a)), CY + R * math.sin(math.radians(a))))
        if a >= ARC_A1:   # 主弧段：158 → 118
            k = (a - ARC_A0) / (ARC_A1 - ARC_A0)
            ws.append(W_START + (W_END - W_START) * k)
        else:             # 钩尾段：118 → w_tip（渐细内卷）
            k = (a - ARC_A1) / (a1_ext - ARC_A1)
            ws.append(W_END + (w_tip - W_END) * k)
    return ribbon(pts, ws)


def build_geometry():
    """返回 levels: full / reduced / optical，每种是一组 (kind, data, role)。"""
    c_full = main_stroke(43.0, -318.0)     # F1：v1 厚短钩（W_TIP=43，钩弧 -300→-318°）
    c_reduced = main_stroke(64.0, -318.0)  # 32/40px：收笔保持可辨厚度（保持不变）
    red = RED
    amber = AMBER_DOT
    opt_c = ribbon(*ellipse_arc(OPT_CX, OPT_CY, OPT_RX, OPT_RY, OPT_A0, OPT_A1, 160, OPT_W, OPT_W))
    opt_dot = OPT_DOT
    return {
        "full": [("poly", c_full, "struct"), ("circle", red, "a1"), ("circle", amber, "a2")],
        "reduced": [("poly", c_reduced, "struct"), ("circle", red, "a1")],
        "optical": [("poly", opt_c, "struct"), ("circle", opt_dot, "a1")],
    }


GEOM = build_geometry()
LEVEL_SIZES = {"optical": (16, 20, 24), "reduced": (32, 40), "full": None}


def level_for(size):
    if size <= 24:
        return "optical"
    if size < 48:
        return "reduced"
    return "full"


def palette(theme):
    return {
        "dark": {"tile": PINE, "struct": CREAM, "a1": VERM, "a2": AMBER},
        "light": {"tile": CREAM, "struct": PINE, "a1": VERM, "a2": PINE2},
        "mark-dark": {"tile": None, "struct": CREAM, "a1": VERM, "a2": AMBER},
        "mark-light": {"tile": None, "struct": PINE, "a1": VERM, "a2": PINE2},
        "mono-white": {"tile": None, "struct": "#FFFFFF", "a1": "#FFFFFF", "a2": "#FFFFFF"},
        "mono-black": {"tile": None, "struct": "#000000", "a1": "#000000", "a2": "#000000"},
    }[theme]


def render(size, theme, level=None, tile=None):
    """独立渲染指定尺寸（每档从矢量重绘，不是位图缩放）。"""
    theme_cols = palette(theme)
    if tile is None:
        tile = theme_cols["tile"] is not None
    level = level or level_for(size)
    ss = 16 if size <= 24 else 8 if size <= 64 else 4 if size <= 256 else 2 if size <= 512 else 1
    S = size * ss
    img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    if tile:
        d.rounded_rectangle((0, 0, S - 1, S - 1), radius=S * TILE_R / CANVAS, fill=theme_cols["tile"])
    k = S / CANVAS
    for kind, data, role in GEOM[level]:
        col = theme_cols[role]
        if kind == "poly":
            d.polygon([(p[0] * k, p[1] * k) for p in data], fill=col)
        else:
            cx, cy, r = data
            d.ellipse(((cx - r) * k, (cy - r) * k, (cx + r) * k, (cy + r) * k), fill=col)
    return img.resize((size, size), Image.LANCZOS)


# ---------------------------------------------------------------- SVG
def svg_doc(theme, level="full", tile=True, view=1024):
    cols = palette(theme)
    unit = CANVAS / view
    body = []
    if tile:
        body.append(f'<rect width="{view}" height="{view}" rx="{TILE_R/unit:.2f}" fill="{cols["tile"]}"/>')
    for kind, data, role in GEOM[level]:
        col = cols[role]
        if kind == "poly":
            path = "M" + " L".join(f"{p[0]/unit:.2f},{p[1]/unit:.2f}" for p in data) + " Z"
            body.append(f'<path d="{path}" fill="{col}"/>')
        else:
            cx, cy, r = data
            body.append(f'<circle cx="{cx/unit:.2f}" cy="{cy/unit:.2f}" r="{r/unit:.2f}" fill="{col}"/>')
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {view} {view}" '
            f'width="{view}" height="{view}">\n' + "\n".join(body) + "\n</svg>\n")


def write_masters():
    files = {
        "icon-master.svg": svg_doc("dark", "full", True),
        "icon-master-light.svg": svg_doc("light", "full", True),
        "icon-mark-dark.svg": svg_doc("mark-dark", "full", False),
        "icon-mark-light.svg": svg_doc("mark-light", "full", False),
        "icon-mono-white.svg": svg_doc("mono-white", "full", False),
        "icon-mono-black.svg": svg_doc("mono-black", "full", False),
        "icon-16-optical.svg": svg_doc("dark", "optical", True, view=16),
    }
    for name, content in files.items():
        with open(os.path.join(MASTER, name), "w", encoding="utf-8") as f:
            f.write(content)
    # 根目录主 SVG（task-15 明确要求 icon-master.svg 在交付目录根部）
    with open(os.path.join(BASE, "icon-master.svg"), "w", encoding="utf-8") as f:
        f.write(files["icon-master.svg"])


# ---------------------------------------------------------------- ICO
def png_bytes(im):
    buf = io.BytesIO()
    im.save(buf, "PNG")
    return buf.getvalue()


def write_ico(path, frames):
    blobs = [(size, png_bytes(im)) for size, im in frames]
    header = struct.pack("<HHH", 0, 1, len(blobs))
    offset = 6 + 16 * len(blobs)
    dirs = b""
    for size, data in blobs:
        b = 0 if size >= 256 else size
        dirs += struct.pack("<BBBBHHII", b, b, 0, 0, 1, 32, len(data), offset)
        offset += len(data)
    with open(path, "wb") as f:
        f.write(header + dirs + b"".join(d for _, d in blobs))


def write_exports():
    sizes = [1024, 512, 256, 128, 64, 48, 32, 24, 20, 16]
    for s in sizes:
        render(s, "dark").save(os.path.join(EXPORTS, f"01-refrain-c-dark-{s}.png"))
        render(s, "light").save(os.path.join(EXPORTS, f"01-refrain-c-light-{s}.png"))
    for s in (512, 256, 128, 64, 48, 32, 24, 20, 16):
        render(s, "mark-dark").save(os.path.join(EXPORTS, f"01-refrain-c-mark-dark-{s}.png"))
        render(s, "mark-light").save(os.path.join(EXPORTS, f"01-refrain-c-mark-light-{s}.png"))
    for s in (256, 128, 64, 48, 32, 24, 20, 16):
        render(s, "mono-white").save(os.path.join(EXPORTS, f"01-refrain-c-mono-white-{s}.png"))
        render(s, "mono-black").save(os.path.join(EXPORTS, f"01-refrain-c-mono-black-{s}.png"))
    # 主图（1024 根目录副本）
    render(1024, "dark").save(os.path.join(BASE, "icon-master-1024.png"))
    # Windows .ico：每档独立渲染（含 20/40 高 DPI）
    app_sizes = (16, 20, 24, 32, 40, 48, 64, 128, 256)
    write_ico(os.path.join(EXPORTS, "01-refrain-c-app.ico"),
              [(s, render(s, "dark")) for s in app_sizes])
    write_ico(os.path.join(EXPORTS, "01-refrain-c-tray.ico"),
              [(s, render(s, "dark")) for s in (16, 20, 24, 32)])


# ---------------------------------------------------------------- 预览
def tile_paste(canvas, im, xy):
    canvas.paste(im, xy, im)


def preview_sizes(theme="dark", sizes=(16, 24, 32, 48, 64, 128), scale=4):
    bg = PINE if theme == "dark" else PAPER
    fg = CREAM if theme == "dark" else PINE
    W = 60 + sum(s + 24 for s in sizes) * 2
    H = 60 + max(sizes) * scale + 40
    img = Image.new("RGB", (W, H), bg)
    d = ImageDraw.Draw(img)
    dt(d, (30, 20), f"01 回环 C · {theme} 任务栏真实像素（未放大）与 ×{scale} 观察", 16, fg, "semibold")
    x = 30
    for s in sizes:
        ic = render(s, theme)
        tile_paste(img, ic, (x, 60))
        real = render(s, theme).resize((s * scale, s * scale), Image.NEAREST)
        tile_paste(img, real, (x + (180 if theme == "dark" else 0), 60))
        dt(d, (x, 30), f"{s}px", 12, fg)
        x += s + 24
        if theme == "dark":
            x += 204
    return img


def dsh_compare_preview():
    """DSH 并排对照：**只写 artifacts/（gitignored）**，不进入 docs 交付（F4）。"""
    dsh = Image.open(DSH_ICON).convert("RGBA") if os.path.exists(DSH_ICON) else None
    W, H = 1600, 620
    img = Image.new("RGB", (W, H), "#EFEAE0")
    d = ImageDraw.Draw(img)
    dt(d, (40, 26), "01 回环 C · 与 DSH 并排区分检查（DSH 图标仅本地对照，不随产品分发）", 24, PINE, "semibold")
    dt(d, (40, 66), "16 / 32 / 48 / 64px：深色任务栏（模拟）与浅色任务栏（模拟）；Chorus 为满版深松墨 tile，DSH 为白底黑鲸。",
       14, MUTED)
    for row, (bg, label, y) in enumerate(((PINE, "深色任务栏", 120), ("#FFFFFF", "浅色任务栏", 340))):
        d.rectangle((40, y, W - 40, y + 160), fill=bg)
        dt(d, (56, y + 10), label, 12, CREAM if row == 0 else MUTED)
        dt(d, (56, y + 28), "DSH", 13, CREAM if row == 0 else MUTED)
        dt(d, (604, y + 28), "Chorus（候选）", 13, CREAM if row == 0 else MUTED)
        x = 60
        for s in (16, 32, 48, 64):
            if dsh is not None:
                ic = dsh.resize((s, s), Image.LANCZOS)
                img.paste(ic, (x, y + 110 - s // 2), ic)
            x += s + 40
        x = 604
        for s in (16, 32, 48, 64):
            ic = render(s, "dark")
            img.paste(ic, (x, y + 110 - s // 2), ic)
            x += s + 40
    dt(d, (40, 540), "5 维差异：主体（几何字母/轨迹 vs 动物剪影）· 明度（深底亮形 vs 白底黑主体）· 轮廓（多断口/开口 vs 闭合团块）· 色彩（深松墨+朱砂+琥珀 vs 近单色）· 名称（Chorus vs DeepSeek Harness）",
       13, PINE)
    return img


def draw_preview():
    """docs 交付用总览：不含任何 DSH 位图（F4），只保留五维文字对照表。"""
    W, H = 1800, 1400
    img = Image.new("RGB", (W, H), "#EFEAE0")
    d = ImageDraw.Draw(img)
    dt(d, (60, 40), "CHORUS · 01 回环 C / Refrain C · 最终图标资产预览", 32, PINE, "semibold")
    dt(d, (60, 84), "主图标（深松墨 tile）/ 亮底 tile / 透明 mark（暗底、亮底配对展示）/ 全尺寸真实像素 / 五维文字对照", 15, MUTED)
    dt(d, (60, 108), "所有尺寸由矢量几何独立渲染；16px 为单独光学版（非等比缩小）；本图不含第三方商标资产（DSH 对照图见 artifacts/，gitignored）。", 14, VERM)
    # 主图
    tile_paste(img, render(1024, "dark").resize((480, 480), Image.LANCZOS), (60, 150))
    dt(d, (60, 636), "icon-master-1024.png（深色 tile）", 14, PINE)
    # 亮底 tile
    tile_paste(img, render(1024, "light").resize((220, 220), Image.LANCZOS), (570, 150))
    dt(d, (570, 376), "亮底版（深松墨 + 朱砂；琥珀→墨绿灰）", 13, PINE)
    # F2：mark 与背景配对展示
    d.rounded_rectangle((810, 150, 1060, 390), radius=24, fill=PINE)
    tile_paste(img, render(512, "mark-dark").resize((200, 200), Image.LANCZOS), (835, 170))
    dt(d, (810, 404), "mark-dark → 深色背景（正确配对）", 13, PINE)
    d.rounded_rectangle((1080, 150, 1330, 390), radius=24, fill=PAPER, outline="#D8D1C4")
    tile_paste(img, render(512, "mark-light").resize((200, 200), Image.LANCZOS), (1105, 170))
    dt(d, (1080, 404), "mark-light → 浅色背景（正确配对）", 13, PINE)
    # 色值与几何（两列文字区）
    dt(d, (570, 452), "色值（brief §4.1，无新增色）", 17, PINE, "semibold")
    for i, (n, c) in enumerate((("深松墨 tile", PINE), ("暖米白 主结构", CREAM), ("朱砂 主声部", VERM), ("琥珀 次声部", AMBER))):
        y = 490 + i * 38
        d.rounded_rectangle((570, y, 596, y + 26), radius=6, fill=c, outline="#D8D1C4")
        dt(d, (606, y), f"{n}  {c}", 14, MUTED)
    x = 900
    dt(d, (x, 452), "几何参数（1024 画布；F1 修复后为厚短钩）", 17, PINE, "semibold")
    spec = ["tile：满版 1024 / 圆角 230（22.5%）/ 圆角外透明",
            "C 中线：螺旋 中心 (500,510)，半径 300 → 252",
            "笔画：起笔 158 → 收笔 118 → 钩尾 43；钩弧 -300°→-318°",
            "端部平面径向端（平切）；开口约 64°",
            "朱砂点 (622,446) r=74；琥珀点 (546,610) r=46",
            "32/40px reduced：钩尾 64、去琥珀点；48px+ full 含双点",
            "16px 光学版：笔画 2.4px、开口约 120°、单点、无钩尾"]
    for i, s in enumerate(spec):
        dt(d, (x, 490 + i * 24), s, 12, MUTED)
    # 尺寸条
    dt(d, (60, 700), "真实像素（深色任务栏）", 16, PINE, "semibold")
    x = 60
    for s in (16, 20, 24, 32, 48, 64, 128):
        ic = render(s, "dark")
        img.paste(ic, (x, 736), ic)
        d.rectangle((x, 736, x + s, 736 + s), outline="#C9C2B6")
        dt(d, (x, 736 + s + 4), f"{s}", 11, MUTED)
        x += s + 40
    dt(d, (900, 700), "真实像素（浅色任务栏）", 16, PINE, "semibold")
    x = 900
    for s in (16, 20, 24, 32, 48, 64, 128):
        ic = render(s, "light")
        img.paste(ic, (x, 736), ic)
        d.rectangle((x, 736, x + s, 736 + s), outline="#C9C2B6")
        dt(d, (x, 736 + s + 4), f"{s}", 11, MUTED)
        x += s + 40
    # 五维文字对照表（只文字，不含 DSH 位图）
    dt(d, (60, 920), "与 DSH 的五维文字对照（不含第三方位图；DSH 实测见 refs/competitor-audit.md）", 16, PINE, "semibold")
    rows = [("主体", "鲸类动物剪影", "几何字母/轨迹 + 声部点"),
            ("明度", "近白底 + 深色主体", "深松墨底 + 亮色主体（反向）"),
            ("轮廓/负空间", "单一闭合团块", "大开口 + 断口 + 厚短钩"),
            ("色彩", "近单色", "深底 + 米白 + 朱砂 + 琥珀（≤3 主色）"),
            ("名称", "DeepSeek Harness", "Chorus")]
    y = 962
    dt(d, (60, y), "维度", 13, PINE, "semibold")
    dt(d, (300, y), "DSH（实测）", 13, PINE, "semibold")
    dt(d, (820, y), "Chorus 01 回环 C", 13, PINE, "semibold")
    d.line((60, y + 22, W - 60, y + 22), fill="#D8D1C4", width=1)
    for i, (a, b, c) in enumerate(rows):
        yy = y + 34 + i * 28
        dt(d, (60, yy), a, 13, MUTED)
        dt(d, (300, yy), b, 13, MUTED)
        dt(d, (820, yy), c, 13, PINE)
    d.line((60, y + 34 + len(rows) * 28, W - 60, y + 34 + len(rows) * 28), fill="#D8D1C4", width=1)
    dt(d, (60, y + 34 + len(rows) * 28 + 12), "最终资产索引：master/（SVG 母版）· exports/（PNG 全尺寸 + app.ico/tray.ico）· preview/ · README.md",
       13, MUTED)
    img.save(os.path.join(BASE, "preview.png"))
    img.save(os.path.join(PREVIEW, "preview-overview.png"))


def write_previews():
    """F4：docs 内只写不含 DSH 位图的预览；DSH 对照图只写 artifacts/（gitignored）。"""
    stale = os.path.join(PREVIEW, "preview-dsh-compare.png")
    if os.path.exists(stale):
        os.remove(stale)
    os.makedirs(os.path.dirname(DSH_OUT), exist_ok=True)
    dsh_compare_preview().save(DSH_OUT)
    for theme, name in (("dark", "preview-sizes-dark.png"), ("light", "preview-sizes-light.png")):
        bg = PINE if theme == "dark" else PAPER
        fg = CREAM if theme == "dark" else PINE
        W, H = 1000, 340
        img = Image.new("RGB", (W, H), bg)
        d = ImageDraw.Draw(img)
        dt(d, (30, 20), f"01 回环 C · {theme} 任务栏真实像素（16/20/24/32/48/64/128，未放大）", 16, fg, "semibold")
        x = 30
        for s in (16, 20, 24, 32, 48, 64, 128):
            ic = render(s, theme)
            img.paste(ic, (x, 120 - s // 2), ic)
            d.rectangle((x, 120 - s // 2, x + s, 120 - s // 2 + s), outline="#7F7F7F")
            dt(d, (x, 225), str(s), 12, fg, "latin")
            x += s + 40
        dt(d, (30, 285), "16px 为单独光学版；80% 缩放查看", 12, fg)
        img.save(os.path.join(PREVIEW, name))


def main():
    for p in (MASTER, EXPORTS, PREVIEW):
        os.makedirs(p, exist_ok=True)
    write_masters()
    write_exports()
    draw_preview()
    write_previews()
    print("done: masters", len(os.listdir(MASTER)), "| exports", len(os.listdir(EXPORTS)), "| previews", len(os.listdir(PREVIEW)))


if __name__ == "__main__":
    main()
