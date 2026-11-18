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
ARC_A1_EXT = -324.0   # 主弧延伸（v1.4：钩弧略延 + 端部加厚，保证全圆头）
W_TIP = 90.0          # 收笔宽度（v1.4：起笔 158 → 钩尾 90，端帽 r=45 全圆头）
RED_TIP = 100.0       # 32/40px reduced 几何的收笔宽度（端帽 r=50，小尺寸仍圆润）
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


# ---------------------------------------------------------------- 轮廓与端帽（v1.3）

def smoothstep(x):
    x = 0.0 if x < 0 else (1.0 if x > 1 else x)
    return x * x * (3.0 - 2.0 * x)


# ---- 旧版折线几何（仅用于「修复前后对比」预览，不用于正式资产）----
def _legacy_ribbon(pts, ws):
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


def legacy_stroke_polygon(w_tip):
    """v1.1 旧版：260 段折线 + 线性宽度（用于对比折面/顿挫）。"""
    pts, ws, n = [], [], 260
    a1_ext = -318.0
    for i in range(n + 1):
        t = i / n
        a = ARC_A0 + (a1_ext - ARC_A0) * t
        R = R_START + (R_END - R_START) * t
        pts.append((CX + R * math.cos(math.radians(a)), CY + R * math.sin(math.radians(a))))
        if a >= ARC_A1:
            k = (a - ARC_A0) / (ARC_A1 - ARC_A0)
            ws.append(W_START + (W_END - W_START) * k)
        else:
            k = (a - ARC_A1) / (a1_ext - ARC_A1)
            ws.append(W_END + (w_tip - W_END) * k)
    return _legacy_ribbon(pts, ws)


CAP_ROUND, CAP_FILLET, CAP_FLAT = "round", "fillet", "flat"
CAP_STEPS = 36


def _cap_arc(P, T, N, w, a, outer_first=True):
    """圆头/小圆角端帽：椭圆弧（半轴 w/2 沿法线 N，a 沿切线 T），与主弧 G1 连续。
    outer_first=True：收笔端（外→内，沿 +T 方向凸出）；False：起笔端（内→外，沿 -T 方向凸出）。"""
    pts = []
    sign = 1.0 if outer_first else -1.0
    for k in range(CAP_STEPS + 1):
        u = k / CAP_STEPS
        ps = math.pi * u if outer_first else math.pi * (1.0 - u)
        c, s = math.cos(ps), math.sin(ps)
        pts.append((P[0] + N[0] * (w / 2) * c + sign * T[0] * a * s,
                    P[1] + N[1] * (w / 2) * c + sign * T[1] * a * s))
    return pts


def _spiral_core(w_tip, a1_ext, n):
    a0, a1 = ARC_A0, a1_ext
    da = math.radians(a1 - a0)
    dR = R_END - R_START
    t_split = (ARC_A1 - a0) / (a1 - a0)
    outer, inner = [], []
    ends = []
    for i in range(n + 1):
        t = i / n
        a = math.radians(a0) + da * t
        R = R_START + dR * t
        ca, sa = math.cos(a), math.sin(a)
        x, y = CX + R * ca, CY + R * sa
        dx = dR * ca - R * sa * da
        dy = dR * sa + R * ca * da
        L = math.hypot(dx, dy) or 1.0
        nx, ny = -dy / L, dx / L
        if t <= t_split:
            w = W_START + (W_END - W_START) * smoothstep(t / t_split)
        else:
            w = W_END + (w_tip - W_END) * smoothstep((t - t_split) / (1.0 - t_split))
        outer.append((x + nx * w / 2, y + ny * w / 2))
        inner.append((x - nx * w / 2, y - ny * w / 2))
        if i in (0, n):
            ends.append(((x, y), (dx / L, dy / L), (nx, ny), w))
    return outer, inner, ends[0], ends[1]


def spiral_stroke_shape(w_tip, a1_ext, cap=CAP_ROUND, n=1600):
    outer, inner, s0, s1 = _spiral_core(w_tip, a1_ext, n)
    shape = {"kind": "stroke", "outer": outer, "inner": inner, "cap_start": [], "cap_end": [],
             "cap_round": cap == CAP_ROUND}
    if cap != CAP_FLAT:
        P0, T0, N0, W0 = s0
        P1, T1, N1, W1 = s1
        a0 = W0 / 2 if cap == CAP_ROUND else min(W0 / 2, 18.0)
        a1 = W1 / 2 if cap == CAP_ROUND else min(W1 / 2, 18.0)
        shape["cap_end"] = _cap_arc(P1, T1, N1, W1, a1, True)
        shape["cap_start"] = _cap_arc(P0, T0, N0, W0, a0, False)
        shape["cap_end_r"] = W1 / 2
        shape["cap_start_r"] = W0 / 2
        shape["cap_end_bulge"] = (P1[0] + T1[0] * a1, P1[1] + T1[1] * a1)
        shape["cap_start_bulge"] = (P0[0] - T0[0] * a0, P0[1] - T0[1] * a0)
    return shape


def _ellipse_core(cx, cy, rx, ry, a0, a1, w, n):
    da = math.radians(a1 - a0)
    outer, inner = [], []
    ends = []
    for i in range(n + 1):
        t = i / n
        a = math.radians(a0) + da * t
        ca, sa = math.cos(a), math.sin(a)
        x, y = cx + rx * ca, cy + ry * sa
        dx, dy = -rx * sa, ry * ca
        L = math.hypot(dx, dy) or 1.0
        nx, ny = -dy / L, dx / L
        outer.append((x + nx * w / 2, y + ny * w / 2))
        inner.append((x - nx * w / 2, y - ny * w / 2))
        if i in (0, n):
            ends.append(((x, y), (dx / L, dy / L), (nx, ny), w))
    return outer, inner, ends[0], ends[1]


def optical_stroke_shape(cap=CAP_ROUND, n=900):
    outer, inner, s0, s1 = _ellipse_core(OPT_CX, OPT_CY, OPT_RX, OPT_RY, OPT_A0, OPT_A1, OPT_W, n)
    shape = {"kind": "stroke", "outer": outer, "inner": inner, "cap_start": [], "cap_end": [],
             "cap_round": cap == CAP_ROUND}
    if cap != CAP_FLAT:
        P0, T0, N0, W0 = s0
        P1, T1, N1, W1 = s1
        a0 = W0 / 2 if cap == CAP_ROUND else min(W0 / 2, 18.0)
        a1 = W1 / 2 if cap == CAP_ROUND else min(W1 / 2, 18.0)
        shape["cap_end"] = _cap_arc(P1, T1, N1, W1, a1, True)
        shape["cap_start"] = _cap_arc(P0, T0, N0, W0, a0, False)
        shape["cap_end_r"] = W1 / 2
        shape["cap_start_r"] = W0 / 2
        shape["cap_end_bulge"] = (P1[0] + T1[0] * a1, P1[1] + T1[1] * a1)
        shape["cap_start_bulge"] = (P0[0] - T0[0] * a0, P0[1] - T0[1] * a0)
    return shape


def shape_polygon(shape):
    """把 stroke 形状（外轮廓+端帽+内轮廓反向+端帽）组成多边形点列。"""
    pts = list(shape["outer"])
    if shape["cap_end"]:
        pts += shape["cap_end"][1:]
    pts += list(reversed(shape["inner"]))
    if shape["cap_start"] and len(shape["cap_start"]) > 2:
        pts += shape["cap_start"][1:-1]
    return pts


def build_geometry(cap=CAP_ROUND, full_tip=None, full_ext=None, red_tip=None, red_ext=None):
    """levels: full / reduced / optical；stroke 保存外/内轮廓 + 起笔/收笔端帽点列。
    参数可覆盖收笔宽/钩弧，用于「修复前后对比」重建旧版几何。"""
    ft = W_TIP if full_tip is None else full_tip
    fe = ARC_A1_EXT if full_ext is None else full_ext
    rt = RED_TIP if red_tip is None else red_tip
    re_ = ARC_A1_EXT if red_ext is None else red_ext
    return {
        "full": [
            dict(spiral_stroke_shape(ft, fe, cap), role="struct"),
            {"kind": "circle", "data": RED, "role": "a1"},
            {"kind": "circle", "data": AMBER_DOT, "role": "a2"},
        ],
        "reduced": [
            dict(spiral_stroke_shape(rt, re_, cap), role="struct"),
            {"kind": "circle", "data": RED, "role": "a1"},
        ],
        "optical": [
            dict(optical_stroke_shape(cap), role="struct"),
            {"kind": "circle", "data": OPT_DOT, "role": "a1"},
        ],
    }


GEOM = build_geometry(CAP_ROUND)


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


def render(size, theme, level=None, tile=None, ss=None, geom=None):
    """独立渲染指定尺寸（每档从矢量重绘）。v1.3：圆头端帽 + 高倍超采样。"""
    theme_cols = palette(theme)
    geom = geom or GEOM
    if tile is None:
        tile = theme_cols["tile"] is not None
    level = level or level_for(size)
    if ss is None:
        ss = 24 if size <= 24 else 12 if size <= 64 else 8 if size <= 256 else 4
    S = size * ss
    img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    if tile:
        d.rounded_rectangle((0, 0, S - 1, S - 1), radius=S * TILE_R / CANVAS, fill=theme_cols["tile"])
    k = S / CANVAS
    for shape in geom[level]:
        col = theme_cols[shape["role"]]
        if shape["kind"] == "stroke":
            d.polygon([(p[0] * k, p[1] * k) for p in shape_polygon(shape)], fill=col)
        else:
            cx, cy, r = shape["data"]
            d.ellipse(((cx - r) * k, (cy - r) * k, (cx + r) * k, (cy + r) * k), fill=col)
    return img.resize((size, size), Image.LANCZOS)

# ---------------------------------------------------------------- SVG
def _c_chain(pts):
    """点列 → 连续三次 Bézier（Catmull-Rom 转换的 C 命令），保证切线/曲率连续。"""
    m = len(pts)
    cmds = []
    for i in range(m - 1):
        p0 = pts[i - 1] if i > 0 else pts[i]
        p1, p2 = pts[i], pts[i + 1]
        p3 = pts[i + 2] if i + 2 < m else p2
        c1 = (p1[0] + (p2[0] - p0[0]) / 6.0, p1[1] + (p2[1] - p0[1]) / 6.0)
        c2 = (p2[0] - (p3[0] - p1[0]) / 6.0, p2[1] - (p3[1] - p1[1]) / 6.0)
        cmds.append((c1, c2, p2))
    return cmds


def _stroke_loop(shape, step=10):
    """外轮廓（抽稀）→ 收笔端帽 → 内轮廓反向（抽稀）→ 起笔端帽，构成闭合 C 曲线环。"""
    def sub(seq):
        pts = seq[::step]
        if pts[-1] != seq[-1]:
            pts.append(seq[-1])
        return pts
    o = sub(shape["outer"])
    i = sub(list(reversed(shape["inner"])))
    pts = list(o)
    if shape["cap_end"]:
        pts += shape["cap_end"][1:]
    pts += i[1:]
    if shape["cap_start"] and len(shape["cap_start"]) > 2:
        pts += shape["cap_start"][1:-1]
    return pts


def _arc_cmd(S, E, r, bulge, f):
    """半圆端帽的 SVG 圆弧命令：在两种 sweep 中选凸出方向与 bulge 一致者。"""
    def mid(sweep):
        cx, cy = (S[0] + E[0]) / 2.0, (S[1] + E[1]) / 2.0
        a1 = math.atan2(S[1] - cy, S[0] - cx)
        ma = a1 + (math.pi if sweep == 1 else -math.pi) / 2.0
        return (cx + r * math.cos(ma), cy + r * math.sin(ma))
    m1, m0 = mid(1), mid(0)
    d1 = (m1[0] - bulge[0]) ** 2 + (m1[1] - bulge[1]) ** 2
    d0 = (m0[0] - bulge[0]) ** 2 + (m0[1] - bulge[1]) ** 2
    sweep = 1 if d1 <= d0 else 0
    return f"A{f(r)},{f(r)} 0 0 {sweep} {f(E[0])},{f(E[1])}"


def stroke_path_d(shape, unit=1.0, step=10):
    """闭合平滑轮廓：全圆头用 M + C（主弧）+ A（半圆端帽）+ C（内轮廓）+ A（半圆端帽）+ Z；
    其他端帽模式回退为单环 C 曲线。"""
    def sub(seq):
        pts = seq[::step]
        if pts[-1] != seq[-1]:
            pts.append(seq[-1])
        return [(p[0] / unit, p[1] / unit) for p in pts]

    def f(v):
        return f"{v:.2f}"

    o = sub(shape["outer"])
    i = sub(list(reversed(shape["inner"])))
    parts = [f"M{f(o[0][0])},{f(o[0][1])}"]
    if shape.get("cap_round") and shape["cap_end"] and shape["cap_start"]:
        for c1, c2, p2 in _c_chain(o):
            parts.append(f"C{f(c1[0])},{f(c1[1])} {f(c2[0])},{f(c2[1])} {f(p2[0])},{f(p2[1])}")
        r1 = shape["cap_end_r"] / unit
        b1 = (shape["cap_end_bulge"][0] / unit, shape["cap_end_bulge"][1] / unit)
        parts.append(_arc_cmd(o[-1], i[0], r1, b1, f))
        for c1, c2, p2 in _c_chain(i):
            parts.append(f"C{f(c1[0])},{f(c1[1])} {f(c2[0])},{f(c2[1])} {f(p2[0])},{f(p2[1])}")
        r0 = shape["cap_start_r"] / unit
        b0 = (shape["cap_start_bulge"][0] / unit, shape["cap_start_bulge"][1] / unit)
        parts.append(_arc_cmd(i[-1], o[0], r0, b0, f))
        parts.append("Z")
        return " ".join(parts)
    pts = [(p[0] / unit, p[1] / unit) for p in _stroke_loop(shape, step)]
    parts = [f"M{f(pts[0][0])},{f(pts[0][1])}"]
    for c1, c2, p2 in _c_chain(pts):
        parts.append(f"C{f(c1[0])},{f(c1[1])} {f(c2[0])},{f(c2[1])} {f(p2[0])},{f(p2[1])}")
    parts.append("Z")
    return " ".join(parts)


def svg_doc(theme, level="full", tile=True, view=1024, geom=None):
    geom = geom or GEOM
    cols = palette(theme)
    unit = CANVAS / view
    body = []
    if tile:
        body.append(f'<rect width="{view}" height="{view}" rx="{TILE_R/unit:.2f}" fill="{cols["tile"]}"/>')
    for shape in geom[level]:
        col = cols[shape["role"]]
        if shape["kind"] == "stroke":
            body.append(f'<path d="{stroke_path_d(shape, unit)}" fill="{col}"/>')
        else:
            cx, cy, r = shape["data"]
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
            "端部全圆头 r=79/45（v1.4）；轮廓解析法线 + C1 宽度（v1.2）",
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


def _legacy_render(size):
    """旧版渲染路径（260 段折线多边形 + 旧超采样表），仅用于修复前后对比。"""
    ss = 16 if size <= 24 else 8 if size <= 64 else 4 if size <= 256 else 2 if size <= 512 else 1
    S = size * ss
    img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.rounded_rectangle((0, 0, S - 1, S - 1), radius=S * TILE_R / CANVAS, fill=PINE)
    k = S / CANVAS
    d.polygon([(p[0] * k, p[1] * k) for p in legacy_stroke_polygon(43.0)], fill=CREAM)
    for data, col in ((RED, VERM), (AMBER_DOT, AMBER)):
        cx, cy, r = data
        d.ellipse(((cx - r) * k, (cy - r) * k, (cx + r) * k, (cy + r) * k), fill=col)
    return img.resize((size, size), Image.LANCZOS)


def smoothness_compare_preview():
    """v1.2：修复前（折线多边形）vs 修复后（解析轮廓 + C 曲线）的 1024/512/256/128 目视对比。"""
    old = Image.new("RGBA", (1024, 1024), (0, 0, 0, 0))
    dd = ImageDraw.Draw(old)
    dd.rounded_rectangle((0, 0, 1023, 1023), radius=TILE_R, fill=PINE)
    dd.polygon(legacy_stroke_polygon(43.0), fill=CREAM)
    for data, col in ((RED, VERM), (AMBER_DOT, AMBER)):
        cx, cy, r = data
        dd.ellipse((cx - r, cy - r, cx + r, cy + r), fill=col)
    old = old.convert("RGB")
    new = render(1024, "dark").convert("RGB")
    W, H = 1500, 2000
    img = Image.new("RGB", (W, H), "#EFEAE0")
    d = ImageDraw.Draw(img)
    dt(d, (50, 24), "D6 v1.2 · 外环平滑度修复：修复前（折线多边形） vs 修复后（解析轮廓 + 超采样 + SVG C 曲线）", 23, PINE, "semibold")
    dt(d, (50, 60), "1024 外轮廓/钩部 2× 放大；下方 512/256/128 同区域对比（每对左=修复前，右=修复后）。16px 光学版仍单独绘制。", 13, MUTED)
    regions = [("A. 1024 外轮廓（左上弧带，2× 放大）", (140, 140, 480, 480)),
               ("B. 1024 钩部连接（右下，2× 放大）", (500, 440, 840, 780))]
    for row, (label, box) in enumerate(regions):
        y = 96 + row * 740
        dt(d, (50, y), label, 15, PINE, "semibold")
        for col, (cap, im) in enumerate((("修复前（v1.1 折线多边形）", old), ("修复后（v1.2 解析平滑）", new))):
            x = 50 + col * 720
            img.paste(im.crop(box).resize((680, 680), Image.LANCZOS), (x, y + 26))
            dt(d, (x, y + 712), cap, 12, MUTED)
    # C. 512 / 256 / 128 对比
    cy = 1610
    dt(d, (50, cy), "C. 512 / 256 / 128 px 外轮廓同区域（左=修复前，右=修复后；放大到 200px 观察）", 15, PINE, "semibold")
    for j, size in enumerate((512, 256, 128)):
        x = 50 + j * 480
        f = size / 1024.0
        box = (140 * f, 140 * f, 480 * f, 480 * f)
        before = _legacy_render(size).convert("RGB").crop(box).resize((200, 200), Image.LANCZOS)
        after = render(size, "dark").convert("RGB").crop(box).resize((200, 200), Image.LANCZOS)
        img.paste(before, (x, cy + 30))
        img.paste(after, (x + 220, cy + 30))
        dt(d, (x, cy + 240), f"{size}px 修复前", 11, MUTED)
        dt(d, (x + 220, cy + 240), f"{size}px 修复后", 11, MUTED)
    a0, a1 = ARC_A0, ARC_A1_EXT
    step = abs(a1 - a0) / 260.0
    chord = R_START * math.radians(step)
    dt(d, (50, 1900), f"折点检查：修复前外轮廓 260 段折线（每段≈{step:.2f}°、弧长≈{chord:.1f}px@1024，1024/512/256/128 可见折面）；修复后 1600 段解析法线采样（≈0.17°/段）+ 4× 超采样（小尺寸 8–24×）+ SVG 连续 C 曲线，外轮廓无可见棱角/顿挫。", 12, PINE)
    img.save(os.path.join(PREVIEW, "preview-smoothness-before-after.png"))

def corners_compare_preview():
    """v1.3：端部直角修复对比 —— 修复前（平切端） vs 方案A（全圆头，推荐） vs 方案B（小圆角端）。"""
    geoms = [("修复前（v1.2 平切端）", build_geometry(CAP_FLAT)),
             ("方案 A：全圆头（推荐）", build_geometry(CAP_ROUND)),
             ("方案 B：小圆角端", build_geometry(CAP_FILLET))]
    imgs = [(cap, render(1024, "dark", geom=g).convert("RGB")) for cap, g in geoms]
    regions = [("A. 起笔端（上端，2× 放大）", (600, 140, 800, 340)),
               ("B. 钩尾端（下端，2× 放大）", (600, 500, 800, 700))]
    W, H = 1500, 1180
    img = Image.new("RGB", (W, H), "#EFEAE0")
    d = ImageDraw.Draw(img)
    dt(d, (50, 24), "D6 v1.3 · 端部直角修复：平切端（90° 直角） → 圆头端 / 小圆角端", 24, PINE, "semibold")
    dt(d, (50, 60), "端帽与主弧 G1 连续（端点切线 ±T），无直角、无凹口；2× 放大对比。方案 A 为推荐交付版，方案 B 为备选。", 13, MUTED)
    for row, (label, box) in enumerate(regions):
        y = 96 + row * 520
        dt(d, (50, y), label, 15, PINE, "semibold")
        for col, (cap, im) in enumerate(imgs):
            x = 50 + col * 480
            img.paste(im.crop(box).resize((420, 420), Image.LANCZOS), (x, y + 26))
            dt(d, (x, y + 452), cap, 12, MUTED)
    dt(d, (50, 1090), "推荐方案 A（全圆头）：两端为半圆端帽（半径 = 笔画宽/2），起笔与钩尾均无直角；方案 B（小圆角，a=18）保留平切主体、仅端角小圆角，若复审要求更「平」可切 B。", 12, PINE)
    img.save(os.path.join(PREVIEW, "preview-corners-before-after.png"))

def round_caps_compare_preview():
    """v1.4：两端全圆头修复对比（上端/钩尾端 3× 放大 + 小尺寸检查）。"""
    old = render(1024, "dark", geom=build_geometry(CAP_ROUND, 43.0, -318.0, 64.0, -318.0)).convert("RGB")
    new = render(1024, "dark", geom=build_geometry()).convert("RGB")
    regions = [("A. 上端（起笔端，3× 放大）", (590, 180, 830, 420)),
               ("B. 钩尾端（3× 放大）", (560, 550, 800, 790))]
    W, H = 1520, 2040
    img = Image.new("RGB", (W, H), "#EFEAE0")
    d = ImageDraw.Draw(img)
    dt(d, (50, 24), "D6 v1.4 · 两端全圆头修复：v1.3（钩尾小端帽/小凸点） → v1.4（真半圆端帽）", 23, PINE, "semibold")
    dt(d, (50, 60), "端帽 = 真半圆（半径 = 局部笔画宽/2：起笔 79、钩尾 45），与主弧/钩部 G1 连续；无平边、无凹口、无小凸点。", 13, MUTED)
    for row, (label, box) in enumerate(regions):
        y = 96 + row * 800
        dt(d, (50, y), label, 15, PINE, "semibold")
        for col, (cap, im) in enumerate((("修复前（v1.3 钩尾 r=21.5，有小凸点）", old),
                                         ("修复后（v1.4 两端全圆头）", new))):
            x = 50 + col * 740
            img.paste(im.crop(box).resize((720, 720), Image.LANCZOS), (x, y + 26))
            dt(d, (x, y + 752), cap, 12, MUTED)
    # C. 小尺寸端部检查（真实像素放大观察）
    y = 1700
    dt(d, (50, y), "C. 小尺寸端部检查（深色任务栏；16/20/24/32/48 真实像素再放大，端部均为圆头）", 14, PINE, "semibold")
    x = 50
    for s_ in (16, 20, 24, 32, 48):
        ic = render(s_, "dark")
        k = 10 if s_ <= 24 else 6 if s_ == 32 else 4
        z = ic.resize((s_ * k, s_ * k), Image.NEAREST)
        img.paste(z, (x, y + 28), z)
        dt(d, (x, y + 24 + s_ * k + 4), f"{s_}px ×{k}", 10, MUTED)
        x += s_ * k + 70
    dt(d, (50, 1996), "全圆头判定：端帽为 180° 圆弧（SVG 用 A 命令；Pillow 用圆弧点列），中点外凸 = 笔画半宽；与 01-v1 的圆润端一致。", 12, PINE)
    img.save(os.path.join(PREVIEW, "preview-round-caps-before-after.png"))

def write_previews():
    """F4：docs 内只写不含 DSH 位图的预览；DSH 对照图只写 artifacts/（gitignored）。"""
    stale = os.path.join(PREVIEW, "preview-dsh-compare.png")
    if os.path.exists(stale):
        os.remove(stale)
    os.makedirs(os.path.dirname(DSH_OUT), exist_ok=True)
    dsh_compare_preview().save(DSH_OUT)
    smoothness_compare_preview()
    corners_compare_preview()
    round_caps_compare_preview()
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
