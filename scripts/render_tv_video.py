import json
import math
import os
import random
import subprocess
import sys
import tempfile
from PIL import Image, ImageChops, ImageDraw, ImageEnhance, ImageFilter, ImageFont

WIDTH = 1920
HEIGHT = 1080
FPS = 25

FONT_SANS_BOLD = "/usr/share/fonts/truetype/noto/NotoSansDisplay-Bold.ttf"
FONT_SANS_REG = "/usr/share/fonts/truetype/noto/NotoSans-Regular.ttf"
FONT_SANS_BODY_BOLD = "/usr/share/fonts/truetype/noto/NotoSans-Bold.ttf"
FONT_SERIF_BOLD = "/usr/share/fonts/truetype/noto/NotoSerifDisplay-Bold.ttf"
FONT_SERIF_ITALIC = "/usr/share/fonts/truetype/noto/NotoSerifDisplay-Italic.ttf"
FONT_SCRIPT = "/usr/share/fonts/opentype/urw-base35/Z003-MediumItalic.otf"

MARGIN_X = 48
MARGIN_TOP = 34
MARGIN_BOTTOM = 44
GAP = 28

GRID_W = WIDTH - 2 * MARGIN_X
GRID_H = HEIGHT - MARGIN_TOP - MARGIN_BOTTOM
CARD_W = (GRID_W - 2 * GAP) // 3
CARD_H = (GRID_H - 2 * GAP) // 3

PAGE_SECONDS = 7.4
TRANSITION_SECONDS = 2.4
HOLD_SECONDS = PAGE_SECONDS - TRANSITION_SECONDS
FESTIVE_SECONDS = 10.0


def hex_to_rgb(hex_color):
    h = hex_color.lstrip("#")
    return tuple(int(h[i : i + 2], 16) for i in (0, 2, 4))


def lerp_rgb(c1, c2, t):
    t = max(0.0, min(1.0, t))
    return tuple(int(round(c1[i] + (c2[i] - c1[i]) * t)) for i in range(3))


def cubic_bezier(t, x1, y1, x2, y2):
    """Evaluates a CSS cubic-bezier easing curve at progress t in [0, 1]."""
    t = max(0.0, min(1.0, t))
    if t <= 0.0:
        return 0.0
    if t >= 1.0:
        return 1.0

    lo, hi = 0.0, 1.0
    u = t
    for _ in range(14):
        inv = 1.0 - u
        x = 3.0 * inv * inv * u * x1 + 3.0 * inv * u * u * x2 + u * u * u
        if abs(x - t) < 1e-4:
            break
        if x < t:
            lo = u
        else:
            hi = u
        u = 0.5 * (lo + hi)

    inv = 1.0 - u
    return 3.0 * inv * inv * u * y1 + 3.0 * inv * u * u * y2 + u * u * u


def ease_expo_out(t):
    return cubic_bezier(t, 0.16, 1.0, 0.3, 1.0)


def ease_exit(t):
    return cubic_bezier(t, 0.4, 0.0, 0.2, 1.0)


def wrap_lines(draw, text, font, max_width, max_lines=2):
    words = text.split()
    if not words:
        return []
    lines = []
    current = words[0]
    for w in words[1:]:
        candidate = f"{current} {w}"
        bbox = draw.textbbox((0, 0), candidate, font=font)
        if bbox[2] - bbox[0] <= max_width:
            current = candidate
        else:
            lines.append(current)
            current = w
            if len(lines) == max_lines:
                break
    else:
        lines.append(current)

    if len(lines) > max_lines:
        lines = lines[:max_lines]

    if len(lines) == max_lines:
        joined_used = " ".join(lines)
        if len(joined_used) < len(text):
            last = lines[-1]
            while last and draw.textbbox((0, 0), last + "…", font=font)[2] > max_width:
                last = last[:-1].rstrip()
            lines[-1] = last + "…"
    return lines


def load_circular_photo(image_path, diameter=216, rim=6):
    """Creates a crisp anti-aliased circular dish photo with pure white porcelain rim."""
    total_d = diameter
    inner_d = diameter - 2 * rim
    ss = 3
    canvas = Image.new("RGBA", (total_d * ss, total_d * ss), (0, 0, 0, 0))
    draw = ImageDraw.Draw(canvas)

    draw.ellipse((0, 0, total_d * ss - 1, total_d * ss - 1), fill=(255, 255, 255, 255))

    loaded = False
    if image_path and os.path.exists(image_path):
        try:
            src = Image.open(image_path).convert("RGB")
            sw, sh = src.size
            side = min(sw, sh)
            left = (sw - side) // 2
            top = (sh - side) // 2
            cropped = src.crop((left, top, left + side, top + side)).resize(
                (inner_d * ss, inner_d * ss), Image.Resampling.LANCZOS
            )
            mask = Image.new("L", (inner_d * ss, inner_d * ss), 0)
            ImageDraw.Draw(mask).ellipse((0, 0, inner_d * ss - 1, inner_d * ss - 1), fill=255)
            offset = rim * ss
            canvas.paste(cropped.convert("RGBA"), (offset, offset), mask)
            loaded = True
        except Exception:
            loaded = False

    if not loaded:
        offset = rim * ss
        draw.ellipse(
            (offset, offset, total_d * ss - offset - 1, total_d * ss - offset - 1),
            fill=(42, 17, 14, 255),
        )
        cx = cy = (total_d * ss) // 2
        arm = int(inner_d * ss * 0.22)
        sw = max(10, int(inner_d * ss * 0.036))
        gold = (245, 196, 81, 230)
        draw.line((cx - arm, cy - arm, cx + arm, cy + arm), fill=gold, width=sw)
        draw.line((cx - arm, cy + arm, cx + arm, cy - arm), fill=gold, width=sw)

    return canvas.resize((total_d, total_d), Image.Resampling.LANCZOS)


def render_card_sprite(item, page_palette):
    """Pre-renders a single 589x315 RGBA menu card sprite."""
    card = Image.new("RGBA", (CARD_W, CARD_H), (0, 0, 0, 0))
    draw = ImageDraw.Draw(card)

    is_prato_dia = bool(item.get("prato_do_dia"))
    bg_alpha = 95 if is_prato_dia else 64
    border_alpha = 255 if is_prato_dia else 82
    border_w = 3 if is_prato_dia else 2

    draw.rounded_rectangle(
        (0, 0, CARD_W - 1, CARD_H - 1),
        radius=36,
        fill=(0, 0, 0, bg_alpha),
        outline=(255, 255, 255, border_alpha),
        width=border_w,
    )

    photo_d = 214
    photo_x = 28
    photo_y = (CARD_H - photo_d) // 2

    shadow = Image.new("RGBA", (photo_d + 24, photo_d + 24), (0, 0, 0, 0))
    ImageDraw.Draw(shadow).ellipse((12, 16, photo_d + 12, photo_d + 16), fill=(0, 0, 0, 115))
    shadow = shadow.filter(ImageFilter.GaussianBlur(7))
    card.alpha_composite(shadow, (photo_x - 12, photo_y - 8))

    photo_rgba = load_circular_photo(item.get("imagePath"), diameter=photo_d, rim=6)
    card.alpha_composite(photo_rgba, (photo_x, photo_y))

    text_x = photo_x + photo_d + 24
    text_max_w = CARD_W - text_x - 24

    if is_prato_dia:
        font_cat = ImageFont.truetype(FONT_SANS_BOLD, 18)
        badge_bg = hex_to_rgb(page_palette["sticker"])
        badge_fg = hex_to_rgb(page_palette["stickerText"])
        label = "PRATO DO DIA"
        tb = draw.textbbox((0, 0), label, font=font_cat)
        bw = (tb[2] - tb[0]) + 28
        bh = 34
        draw.rounded_rectangle((text_x, 34, text_x + bw, 34 + bh), radius=17, fill=(*badge_bg, 255))
        draw.text((text_x + 14, 34 + 6), label, font=font_cat, fill=(*badge_fg, 255))

    title_text = item.get("nome", "")
    title_font_size = 38
    lines = []
    for sz in (38, 34, 30):
        f_try = ImageFont.truetype(FONT_SANS_BOLD, sz)
        wrapped = wrap_lines(draw, title_text, f_try, text_max_w, max_lines=2)
        if not wrapped[-1].endswith("…") or sz == 30:
            title_font_size = sz
            lines = wrapped
            break

    font_title = ImageFont.truetype(FONT_SANS_BOLD, title_font_size)
    line_step = title_font_size + 6
    title_block_h = title_font_size + max(0, len(lines) - 1) * line_step
    pill_h = 74
    pill_gap = 24

    if is_prato_dia:
        title_y = 82 if len(lines) == 2 else 98
        pill_y = CARD_H - 34 - pill_h
    else:
        total_block_h = title_block_h + pill_gap + pill_h
        title_y = (CARD_H - total_block_h) // 2 - 4
        pill_y = title_y + title_block_h + pill_gap

    for i, line in enumerate(lines):
        draw.text((text_x, title_y + i * line_step), line, font=font_title, fill=(255, 255, 255, 255))

    price_parts = item["priceParts"]
    pill_bg = hex_to_rgb(page_palette["sticker"] if is_prato_dia else page_palette["pill"])
    pill_fg = hex_to_rgb(page_palette["stickerText"] if is_prato_dia else page_palette["pillText"])

    f_int = ImageFont.truetype(FONT_SANS_BOLD, 42)
    f_dec = ImageFont.truetype(FONT_SANS_BOLD, 20)
    f_cur = ImageFont.truetype(FONT_SANS_BOLD, 17)

    int_txt = price_parts["integer"]
    dec_txt = price_parts["decimal"]
    cur_txt = price_parts["currency"]

    w_int = draw.textbbox((0, 0), int_txt, font=f_int)[2]
    w_dec = draw.textbbox((0, 0), dec_txt, font=f_dec)[2]
    w_cur = draw.textbbox((0, 0), cur_txt, font=f_cur)[2]
    right_col_w = max(w_dec, w_cur)

    pill_pad_x = 24
    pill_w = min(text_max_w, pill_pad_x * 2 + w_int + 8 + right_col_w)

    draw.rounded_rectangle(
        (text_x, pill_y, text_x + pill_w, pill_y + pill_h),
        radius=20,
        fill=(*pill_bg, 255),
        outline=(255, 255, 255, 255),
        width=3,
    )

    draw.text((text_x + pill_pad_x, pill_y + 13), int_txt, font=f_int, fill=(*pill_fg, 255))
    sub_x = text_x + pill_pad_x + w_int + 8
    draw.text((sub_x, pill_y + 14), dec_txt, font=f_dec, fill=(*pill_fg, 240))
    draw.text((sub_x, pill_y + 39), cur_txt, font=f_cur, fill=(*pill_fg, 245))

    return card


def make_wave_order(count, rng):
    """Organic wave order: column 0 -> 1 -> 2 with shuffled per-row timing."""
    rows = [0, 1, 2]
    rng.shuffle(rows)
    order = []
    for idx in range(count):
        row = idx // 3
        col = idx % 3
        jitter = rng.uniform(-0.25, 0.25)
        order.append(col * 2.3 + rows[row % 3] * 0.9 + jitter)
    return order


def get_grid_slot(idx):
    row = idx // 3
    col = idx % 3
    x = MARGIN_X + col * (CARD_W + GAP)
    y = MARGIN_TOP + row * (CARD_H + GAP)
    return x, y, col


def paste_card_with_opacity(base_rgb, card_rgba, card_alpha, x, y, opacity=1.0):
    if opacity <= 0.01:
        return
    if x >= WIDTH or x + CARD_W <= 0 or y >= HEIGHT or y + CARD_H <= 0:
        return
    if opacity >= 0.99:
        base_rgb.paste(card_rgba, (int(round(x)), int(round(y))), card_alpha)
    else:
        scaled_alpha = ImageEnhance.Brightness(card_alpha).enhance(opacity)
        base_rgb.paste(card_rgba, (int(round(x)), int(round(y))), scaled_alpha)


# ---------------------------------------------------------------------------
# Festive Christmas & Boas Festas scene builder (matches live web component)
# ---------------------------------------------------------------------------

AMBIENT_TWINKLE_LIGHTS = [
    (0.07, 0.12, 62, "blink", 2.9, -0.2, "warm", 0.72, False),
    (0.15, 0.08, 44, "pulse", 3.4, -1.8, "gold", 0.65, False),
    (0.27, 0.14, 54, "blink", 2.6, -1.3, "gold", 0.70, False),
    (0.38, 0.10, 48, "flicker", 3.5, -0.7, "amber", 0.68, False),
    (0.49, 0.19, 52, "blink", 3.1, -2.1, "warm", 0.74, False),
    (0.41, 0.44, 52, "pulse", 2.8, -1.0, "amber", 0.85, False),
    (0.46, 0.43, 60, "blink", 2.4, -1.6, "gold", 0.92, True),
    (0.51, 0.48, 56, "flicker", 3.2, -0.5, "warm", 0.88, False),
    (0.08, 0.88, 64, "pulse", 3.9, -2.4, "amber", 0.58, False),
    (0.34, 0.89, 52, "blink", 3.0, -1.1, "gold", 0.62, False),
]

TREE_FAIRY_LIGHTS = [
    (0.75, 0.08, 66, "blink", 2.3, -0.3, "gold", 0.98, True),
    (0.82, 0.12, 54, "flicker", 3.1, -1.7, "warm", 0.94, False),
    (0.69, 0.17, 58, "pulse", 2.6, -2.1, "gold", 0.98, True),
    (0.77, 0.21, 70, "blink", 2.9, -0.9, "amber", 1.0, True),
    (0.87, 0.20, 54, "flicker", 2.4, -1.4, "warm", 0.94, False),
    (0.65, 0.28, 66, "blink", 2.7, -2.3, "gold", 0.98, True),
    (0.72, 0.30, 54, "pulse", 3.2, -0.6, "warm", 0.92, False),
    (0.80, 0.33, 70, "flicker", 3.4, -1.9, "amber", 1.0, True),
    (0.89, 0.31, 58, "blink", 2.5, -2.2, "gold", 0.94, False),
    (0.62, 0.40, 66, "flicker", 3.1, -1.1, "warm", 0.98, True),
    (0.69, 0.38, 54, "blink", 2.2, -0.2, "gold", 0.94, False),
    (0.76, 0.44, 72, "pulse", 2.9, -1.8, "amber", 1.0, True),
    (0.84, 0.42, 58, "blink", 2.6, -1.3, "warm", 0.94, False),
    (0.93, 0.43, 62, "flicker", 3.0, -0.5, "gold", 0.98, True),
    (0.59, 0.52, 62, "blink", 2.8, -2.0, "warm", 0.94, False),
    (0.67, 0.51, 70, "flicker", 3.3, -1.5, "gold", 1.0, True),
    (0.76, 0.55, 58, "pulse", 2.4, -0.8, "amber", 0.92, False),
    (0.88, 0.53, 66, "blink", 2.9, -2.5, "warm", 0.98, True),
    (0.57, 0.65, 66, "blink", 2.5, -1.6, "gold", 0.98, True),
    (0.64, 0.68, 58, "flicker", 3.2, -0.4, "warm", 0.94, False),
    (0.71, 0.62, 62, "pulse", 2.7, -1.9, "amber", 0.98, True),
    (0.94, 0.61, 54, "blink", 2.6, -1.0, "gold", 0.92, False),
]

CANDLE_HALOS = [
    (0.738, 0.705, 160, 3.1, -0.6),
    (0.801, 0.655, 185, 3.7, -1.9),
    (0.781, 0.762, 168, 2.8, -1.1),
    (0.869, 0.705, 178, 3.4, -2.4),
    (0.920, 0.745, 148, 2.9, -0.3),
]

HEADLINE_GLYPH_PRESETS = [
    (-110, -80, 2.85, -26, 1.08, 0.03),   # F
    (42, 68, 0.16, 32, 0.80, 0.32),       # e
    (-22, -128, 1.95, -16, 0.94, 0.13),   # l
    (16, 56, 0.14, 38, 0.78, 0.47),       # i
    (125, -34, 2.25, 24, 0.92, 0.22),     # z
    None,                                 # espaço
    (-52, 108, 2.95, 22, 1.14, 0.15),     # N
    (68, -92, 0.22, -28, 0.84, 0.415),    # a
    (106, -96, 2.05, 24, 0.88, 0.28),     # t
    (-44, 84, 2.30, -22, 0.90, 0.53),     # a
    (146, 40, 2.55, 28, 0.98, 0.36),      # l
]

SUB_GLYPH_PRESETS = [
    (-78, 62, 2.55, -30, 0.96, 0.30),     # &
    None,                                 # espaço
    (64, -78, 0.20, 24, 0.82, 0.57),      # B
    (-30, 84, 2.15, -18, 0.90, 0.42),     # O
    (88, -54, 0.26, 30, 0.80, 0.685),     # A
    (22, -104, 1.90, -24, 0.88, 0.50),    # S
    None,                                 # espaço
    (-72, -64, 2.45, 22, 0.95, 0.445),    # F
    (46, 78, 0.18, -28, 0.82, 0.745),     # E
    (112, -48, 2.05, 26, 0.86, 0.60),     # S
    (-36, 92, 0.24, -20, 0.84, 0.815),    # T
    (78, -82, 2.20, 28, 0.92, 0.65),      # A
    (132, 56, 1.85, -22, 0.88, 0.875),    # S
]


def make_bulb_stamp(tint="gold", flare=False, base_size=96):
    """Pre-renders a crisp incandescent bulb core + wide glowing halo stamp."""
    img = Image.new("RGBA", (base_size, base_size), (0, 0, 0, 0))
    c = base_size // 2
    tints = {
        "gold": ((255, 244, 194), (255, 206, 84)),
        "warm": ((255, 250, 226), (255, 224, 140)),
        "amber": ((255, 240, 184), (245, 158, 11)),
    }
    core_rgb, halo_rgb = tints.get(tint, tints["gold"])

    # Soft wide halo
    halo = Image.new("RGBA", (base_size, base_size), (0, 0, 0, 0))
    hd = ImageDraw.Draw(halo)
    hd.ellipse((14, 14, base_size - 14, base_size - 14), fill=(*halo_rgb, 145))
    halo = halo.filter(ImageFilter.GaussianBlur(12))
    img = Image.alpha_composite(img, halo)

    # Bright inner incandescent dot
    core = Image.new("RGBA", (base_size, base_size), (0, 0, 0, 0))
    cd = ImageDraw.Draw(core)
    r_mid = max(5, base_size // 9)
    r_hot = max(3, base_size // 16)
    cd.ellipse((c - r_mid, c - r_mid, c + r_mid, c + r_mid), fill=(*core_rgb, 210))
    cd.ellipse((c - r_hot, c - r_hot, c + r_hot, c + r_hot), fill=(255, 255, 245, 255))
    core = core.filter(ImageFilter.GaussianBlur(1.5))
    img = Image.alpha_composite(img, core)

    if flare:
        fl = Image.new("RGBA", (base_size, base_size), (0, 0, 0, 0))
        fd = ImageDraw.Draw(fl)
        span = int(base_size * 0.36)
        fd.line((c, c - span, c, c + span), fill=(255, 248, 218, 190), width=2)
        fd.line((c - span, c, c + span, c), fill=(255, 248, 218, 190), width=2)
        fl = fl.filter(ImageFilter.GaussianBlur(0.8))
        img = Image.alpha_composite(img, fl)

    return img


def eval_light_cycle(t, mode, dur, delay):
    p = ((t - delay) % dur) / dur
    if mode == "blink":
        if p < 0.24 or p > 0.82:
            return 0.0, 0.45
        if p < 0.34:
            u = (p - 0.24) / 0.10
            return u, 0.45 + 0.9 * u
        if p <= 0.66:
            mid = 1.0 + 0.08 * math.sin((p - 0.34) / 0.32 * math.pi)
            return 1.0, 1.35 * mid
        u = 1.0 - (p - 0.66) / 0.16
        return u, 0.45 + 0.9 * u
    if mode == "flicker":
        if p < 0.20:
            u = p / 0.20
            return u, 0.5 + 0.85 * u
        if p < 0.38:
            u = 1.0 - (p - 0.20) / 0.18
            return 0.04 + 0.96 * u, 0.55 + 0.8 * u
        if p < 0.56:
            u = (p - 0.38) / 0.18
            return 0.04 + 0.96 * u, 0.55 + 0.88 * u
        if p <= 0.72:
            return 1.0, 1.43
        u = max(0.0, 1.0 - (p - 0.72) / 0.16)
        return u, 0.5 + 0.9 * u
    # pulse
    if p < 0.18:
        return 0.0, 0.45
    if p < 0.44:
        u = (p - 0.18) / 0.26
        return u, 0.45 + 0.88 * u
    if p <= 0.60:
        return 1.0, 1.33
    u = 1.0 - (p - 0.60) / 0.40
    return u, 0.45 + 0.88 * u


def build_festive_assets():
    """Pre-renders warm candlelight vignette, settled typography layers, and glyph sprites."""
    # Warm mahogany depth & soft candlelight halo behind left typography
    scrim = Image.new("RGBA", (WIDTH, HEIGHT), (0, 0, 0, 0))
    sd = ImageDraw.Draw(scrim)
    for x in range(0, int(WIDTH * 0.68), 4):
        frac = x / (WIDTH * 0.68)
        alpha = int(round(162 * ((1.0 - frac) ** 1.4)))
        sd.line((x, 0, x, HEIGHT), fill=(16, 3, 5, alpha), width=4)
    halo = Image.new("RGBA", (WIDTH, HEIGHT), (0, 0, 0, 0))
    ImageDraw.Draw(halo).ellipse((80, 160, 860, 840), fill=(196, 80, 20, 62))
    halo = halo.filter(ImageFilter.GaussianBlur(110))
    scrim = Image.alpha_composite(scrim, halo)

    x0 = 100
    f_natal = ImageFont.truetype(FONT_SCRIPT, 198)
    f_festas = ImageFont.truetype(FONT_SERIF_BOLD, 88)
    f_body = ImageFont.truetype(FONT_SANS_REG, 35)
    f_body_bold = ImageFont.truetype(FONT_SANS_BODY_BOLD, 35)
    f_sig = ImageFont.truetype(FONT_SERIF_ITALIC, 47)
    f_hours_reg = ImageFont.truetype(FONT_SANS_REG, 25)
    f_hours_bold = ImageFont.truetype(FONT_SANS_BODY_BOLD, 25)

    y_natal = 186
    y_festas = 408
    y_divider = 528
    y_body = 568
    y_sig = 762
    y_hours = 824

    # Settled "Feliz Natal" overlay (glow + shadow + bright ivory)
    natal_settled = Image.new("RGBA", (WIDTH, HEIGHT), (0, 0, 0, 0))
    nd_glow = Image.new("RGBA", (WIDTH, HEIGHT), (0, 0, 0, 0))
    ImageDraw.Draw(nd_glow).text((x0, y_natal), "Feliz Natal", font=f_natal, fill=(255, 204, 96, 115))
    nd_glow = nd_glow.filter(ImageFilter.GaussianBlur(16))
    natal_settled = Image.alpha_composite(natal_settled, nd_glow)
    nd = ImageDraw.Draw(natal_settled)
    nd.text((x0 + 4, y_natal + 8), "Feliz Natal", font=f_natal, fill=(0, 0, 0, 205))
    nd.text((x0, y_natal), "Feliz Natal", font=f_natal, fill=(255, 253, 247, 255))

    # Settled "& BOAS FESTAS" overlay
    sub_settled = Image.new("RGBA", (WIDTH, HEIGHT), (0, 0, 0, 0))
    sd_sub = ImageDraw.Draw(sub_settled)
    sd_sub.text((x0 + 4, y_festas + 6), "& BOAS FESTAS", font=f_festas, fill=(0, 0, 0, 210))
    sd_sub.text((x0, y_festas), "& BOAS FESTAS", font=f_festas, fill=(255, 214, 107, 255))

    # Per-letter animated glyph sprites
    def build_glyphs(text, font, base_y, presets, fill_rgba):
        tmp_draw = ImageDraw.Draw(Image.new("RGBA", (10, 10)))
        glyphs = []
        for idx, ch in enumerate(text):
            if ch == " ":
                continue
            prefix_w = int(round(tmp_draw.textlength(text[:idx], font=font)))
            bb = tmp_draw.textbbox((0, 0), ch, font=font)
            pad = 22
            gw = max(20, (bb[2] - bb[0]) + pad * 2)
            gh = max(20, (bb[3] - bb[1]) + pad * 2)
            sp = Image.new("RGBA", (gw, gh), (0, 0, 0, 0))
            g_draw = ImageDraw.Draw(sp)
            g_draw.text((pad - bb[0] + 4, pad - bb[1] + 6), ch, font=font, fill=(0, 0, 0, 185))
            g_draw.text((pad - bb[0], pad - bb[1]), ch, font=font, fill=fill_rgba)
            target_cx = x0 + prefix_w + (bb[0] + bb[2]) * 0.5
            target_cy = base_y + (bb[1] + bb[3]) * 0.5
            preset = presets[idx] if idx < len(presets) and presets[idx] else (-30, 50, 1.6, -15, 0.85, 0.25)
            glyphs.append({
                "sprite": sp,
                "cx": target_cx,
                "cy": target_cy,
                "preset": preset,
            })
        return glyphs

    natal_glyphs = build_glyphs("Feliz Natal", f_natal, y_natal, HEADLINE_GLYPH_PRESETS, (255, 253, 247, 255))
    sub_glyphs = build_glyphs("& BOAS FESTAS", f_festas, y_festas, SUB_GLYPH_PRESETS, (255, 214, 107, 255))

    # Single tapered golden divider bar under "& BOAS FESTAS"
    div_layer = Image.new("RGBA", (WIDTH, HEIGHT), (0, 0, 0, 0))
    dd = ImageDraw.Draw(div_layer)
    div_w = 620
    for dx in range(div_w):
        frac = dx / div_w
        alpha = int(round(255 * ((1.0 - frac) ** 1.65)))
        col = lerp_rgb((255, 209, 102), (255, 233, 166), min(1.0, frac * 2.0))
        dd.line((x0 + dx, y_divider, x0 + dx, y_divider + 2), fill=(*col, alpha))

    # Enlarged inviting body copy with "Próspero Ano Novo!" in luminous gold
    body_layer = Image.new("RGBA", (WIDTH, HEIGHT), (0, 0, 0, 0))
    bd = ImageDraw.Draw(body_layer)
    line1 = "A nossa mesa está posta com os melhores"
    line2 = "sabores para celebrar consigo. Venha partilhar"
    line3_pre = "a alegria, o aconchego e um brinde a um "
    line3_hl = "Próspero Ano Novo!"
    for li, txt in enumerate((line1, line2)):
        ly = y_body + li * 48
        bd.text((x0 + 2, ly + 3), txt, font=f_body, fill=(0, 0, 0, 205))
        bd.text((x0, ly), txt, font=f_body, fill=(255, 245, 232, 255))
    ly3 = y_body + 2 * 48
    bd.text((x0 + 2, ly3 + 3), line3_pre, font=f_body, fill=(0, 0, 0, 205))
    bd.text((x0, ly3), line3_pre, font=f_body, fill=(255, 245, 232, 255))
    hl_x = x0 + int(round(bd.textlength(line3_pre, font=f_body)))
    bd.text((hl_x + 2, ly3 + 3), line3_hl, font=f_body_bold, fill=(0, 0, 0, 205))
    bd.text((hl_x, ly3), line3_hl, font=f_body_bold, fill=(255, 226, 154, 255))

    # Signature & Restaurant Opening Hours
    sign_layer = Image.new("RGBA", (WIDTH, HEIGHT), (0, 0, 0, 0))
    s_draw = ImageDraw.Draw(sign_layer)
    s_draw.text((x0 + 2, y_sig + 3), "Com carinho, 4E&F, Lda", font=f_sig, fill=(0, 0, 0, 210))
    s_draw.text((x0, y_sig), "Com carinho, 4E&F, Lda", font=f_sig, fill=(255, 227, 153, 255))

    hrs_pre = "Esperamos por si todos os dias das "
    hrs_hl = "08h às 22h"
    s_draw.text((x0 + 2, y_hours + 2), hrs_pre, font=f_hours_reg, fill=(0, 0, 0, 210))
    s_draw.text((x0, y_hours), hrs_pre, font=f_hours_reg, fill=(255, 255, 255, 238))
    hx = x0 + int(round(s_draw.textlength(hrs_pre, font=f_hours_reg)))
    s_draw.text((hx + 2, y_hours + 2), hrs_hl, font=f_hours_bold, fill=(0, 0, 0, 210))
    s_draw.text((hx, y_hours), hrs_hl, font=f_hours_bold, fill=(255, 214, 107, 255))

    # Bulb stamps
    stamps = {}
    for tint in ("gold", "warm", "amber"):
        for fl in (False, True):
            stamps[(tint, fl)] = make_bulb_stamp(tint=tint, flare=fl, base_size=96)
    candle_stamp = make_bulb_stamp(tint="amber", flare=False, base_size=140)

    return {
        "scrim": scrim,
        "natal_settled": natal_settled,
        "sub_settled": sub_settled,
        "natal_glyphs": natal_glyphs,
        "sub_glyphs": sub_glyphs,
        "div_layer": div_layer,
        "body_layer": body_layer,
        "sign_layer": sign_layer,
        "stamps": stamps,
        "candle_stamp": candle_stamp,
    }


def paste_fade_layer(base_rgb, layer_rgba, t, delay, dur=0.72, y_shift=28):
    if t < delay:
        return
    u = min(1.0, (t - delay) / dur)
    e = ease_expo_out(u)
    dy = int(round((1.0 - e) * y_shift))
    alpha = layer_rgba.split()[3]
    if e < 0.99:
        alpha = ImageEnhance.Brightness(alpha).enhance(e)
    base_rgb.paste(layer_rgba, (0, dy), alpha)


def render_kinetic_glyphs(base_rgb, glyphs, settled_rgba, t):
    all_done = all(t >= g["preset"][5] + g["preset"][4] for g in glyphs)
    if all_done:
        base_rgb.paste(settled_rgba, (0, 0), settled_rgba.split()[3])
        return

    for g in glyphs:
        lx, ly, ls, lr, ldur, ldelay = g["preset"]
        if t < ldelay:
            continue
        u = min(1.0, (t - ldelay) / ldur)

        # Piecewise motion replicating CSS @keyframes festiveGlyphIn
        if u < 0.18:
            p = u / 0.18
            opacity = 0.94 * p
            dx = lx * (1.0 - 0.32 * p)
            dy = ly * (1.0 - 0.32 * p)
            scale = ls + (1.0 + (ls - 1.0) * 0.65 - ls) * p
            rot = lr * (1.0 - 0.35 * p)
        elif u < 0.58:
            p = ease_expo_out((u - 0.18) / 0.40)
            opacity = 0.94 + 0.06 * p
            dx = lx * 0.68 + (-lx * 0.08 - lx * 0.68) * p
            dy = ly * 0.68 + (-ly * 0.09 - ly * 0.68) * p
            s_start = 1.0 + (ls - 1.0) * 0.65
            scale = s_start + (1.09 - s_start) * p
            rot = lr * 0.65 + (-lr * 0.14 - lr * 0.65) * p
        elif u < 0.80:
            p = (u - 0.58) / 0.22
            opacity = 1.0
            dx = (-lx * 0.08) * (1.0 - p)
            dy = (-ly * 0.09) * (1.0 - p)
            scale = 1.09 + (0.96 - 1.09) * p
            rot = (-lr * 0.14) + (lr * 0.05 + lr * 0.14) * p
        else:
            p = (u - 0.80) / 0.20
            opacity = 1.0
            dx = dy = 0.0
            scale = 0.96 + 0.04 * p
            rot = lr * 0.05 * (1.0 - p)

        sp = g["sprite"]
        sw = max(2, int(round(sp.width * scale)))
        sh = max(2, int(round(sp.height * scale)))
        scaled = sp.resize((sw, sh), Image.Resampling.BILINEAR)
        if abs(rot) > 0.3:
            scaled = scaled.rotate(-rot, resample=Image.Resampling.BILINEAR, expand=True)
        alpha = scaled.split()[3]
        if opacity < 0.99:
            alpha = ImageEnhance.Brightness(alpha).enhance(opacity)
        px = int(round(g["cx"] + dx - scaled.width / 2.0))
        py = int(round(g["cy"] + dy - scaled.height / 2.0))
        if px + scaled.width > 0 and px < WIDTH and py + scaled.height > 0 and py < HEIGHT:
            base_rgb.paste(scaled, (px, py), alpha)


def draw_festive_lights_and_snow(frame_rgb, t, assets):
    """Draws twinkling ON/OFF tree fairy lights, candlelight halos, and falling snow."""
    light_canvas = Image.new("RGB", (WIDTH, HEIGHT), (0, 0, 0))

    # Candle flame gentle breathing halos
    c_stamp = assets["candle_stamp"]
    for cx_f, cy_f, size, dur, phase in CANDLE_HALOS:
        p = ((t - phase) % dur) / dur
        intensity = 0.42 + 0.36 * (0.5 - 0.5 * math.cos(2 * math.pi * p))
        scale = 0.94 + 0.12 * (0.5 - 0.5 * math.cos(2 * math.pi * p))
        sz = max(12, int(round(size * scale)))
        s_img = c_stamp.resize((sz, sz), Image.Resampling.BILINEAR)
        c_alpha = ImageEnhance.Brightness(s_img.split()[3]).enhance(intensity)
        px = int(round(cx_f * WIDTH - sz / 2))
        py = int(round(cy_f * HEIGHT - sz / 2))
        light_canvas.paste(s_img.convert("RGB"), (px, py), c_alpha)

    # Blinking & pulsing lights across tree and warm restaurant wall
    for lx_f, ly_f, size, mode, dur, delay, tint, max_op, flare in (
        AMBIENT_TWINKLE_LIGHTS + TREE_FAIRY_LIGHTS
    ):
        op, sc = eval_light_cycle(t, mode, dur, delay)
        op *= max_op
        if op <= 0.03:
            continue
        stamp = assets["stamps"][(tint, flare)]
        sz = max(10, int(round(size * sc)))
        s_img = stamp.resize((sz, sz), Image.Resampling.BILINEAR)
        l_alpha = ImageEnhance.Brightness(s_img.split()[3]).enhance(op)
        px = int(round(lx_f * WIDTH - sz / 2))
        py = int(round(ly_f * HEIGHT - sz / 2))
        light_canvas.paste(s_img.convert("RGB"), (px, py), l_alpha)

    lit = ImageChops.screen(frame_rgb, light_canvas)

    # Gentle snow motes
    snow_layer = Image.new("RGBA", (WIDTH, HEIGHT), (0, 0, 0, 0))
    draw = ImageDraw.Draw(snow_layer)
    flakes = [
        (0.04, 5, 10.5, -2.0, 20, 120),
        (0.11, 4, 9.2, -5.4, -16, 105),
        (0.18, 6, 11.8, -1.1, 26, 115),
        (0.26, 4, 8.9, -4.2, -18, 130),
        (0.34, 6, 12.4, -7.6, 22, 110),
        (0.43, 4, 9.6, -3.1, -14, 120),
        (0.52, 7, 11.0, -6.2, 24, 115),
        (0.61, 5, 12.0, -2.7, -22, 110),
        (0.70, 6, 9.8, -4.9, 18, 125),
        (0.79, 4, 12.6, -8.3, -16, 105),
        (0.88, 6, 10.3, -0.9, 24, 120),
        (0.95, 4, 9.1, -3.8, -14, 125),
    ]
    for fx, size, period, phase, drift, alpha in flakes:
        prog = ((t - phase) % period) / period
        x = fx * WIDTH + math.sin(prog * math.pi * 2) * drift
        y = -18 + prog * (HEIGHT + 36)
        fade = 1.0
        if prog < 0.12:
            fade = prog / 0.12
        elif prog > 0.88:
            fade = (1.0 - prog) / 0.12
        a = int(alpha * fade)
        draw.ellipse((x - size, y - size, x + size, y + size), fill=(255, 247, 230, a))

    lit.paste(snow_layer, (0, 0), snow_layer)
    return lit


def main():
    spec_path = sys.argv[1]
    with open(spec_path, "r", encoding="utf-8") as f:
        spec = json.load(f)

    pages = spec["pages"]
    include_festive = spec.get("includeFestive") and spec.get("festiveBgPath")
    mp4_path = spec["mp4Path"]
    gif_path = spec["gifPath"]

    rng = random.Random(202612)
    prepared_pages = []
    for page in pages:
        count = len(page["items"])
        enter_order = make_wave_order(count, rng)
        exit_order = make_wave_order(count, rng)

        sprites = []
        for item in page["items"]:
            card_rgba = render_card_sprite(item, page["palette"])
            card_alpha = card_rgba.split()[3]
            sprites.append((card_rgba, card_alpha))

        prepared_pages.append(
            {
                "palette": page["palette"],
                "bg_rgb": hex_to_rgb(page["palette"]["bg"]),
                "sprites": sprites,
                "enter_order": enter_order,
                "exit_order": exit_order,
            }
        )

    festive_bg_img = None
    festive_assets = None
    if include_festive:
        festive_bg_img = Image.open(spec["festiveBgPath"]).convert("RGB")
        festive_assets = build_festive_assets()

    temp_mp4 = mp4_path if spec.get("generateMp4", True) else tempfile.NamedTemporaryFile(
        suffix=".mp4", delete=False
    ).name

    ffmpeg_cmd = [
        "ffmpeg",
        "-y",
        "-f",
        "rawvideo",
        "-vcodec",
        "rawvideo",
        "-pix_fmt",
        "rgb24",
        "-s",
        f"{WIDTH}x{HEIGHT}",
        "-r",
        str(FPS),
        "-i",
        "-",
        "-c:v",
        "libx264",
        "-preset",
        "medium",
        "-crf",
        "18",
        "-pix_fmt",
        "yuv420p",
        "-movflags",
        "+faststart",
        temp_mp4,
    ]

    proc = subprocess.Popen(ffmpeg_cmd, stdin=subprocess.PIPE, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE)

    def write_frame(img_rgb):
        proc.stdin.write(img_rgb.tobytes())

    try:
        trans_frames = int(round(TRANSITION_SECONDS * FPS))
        hold_frames = int(round(HOLD_SECONDS * FPS))
        page_total_frames = trans_frames + hold_frames

        # Render each 3x3 grid page with sequential "um sai e outro entra" choreography
        for p_idx, curr in enumerate(prepared_pages):
            prev = prepared_pages[p_idx - 1] if p_idx > 0 else None
            prev_bg = prev["bg_rgb"] if prev else curr["bg_rgb"]
            curr_bg = curr["bg_rgb"]

            for f_idx in range(trans_frames):
                t = f_idx / FPS
                bg_t = ease_expo_out(min(1.0, (t - 0.15) / 0.85)) if prev and t > 0.15 else (0.0 if prev else 1.0)
                bg_color = lerp_rgb(prev_bg, curr_bg, bg_t)
                frame = Image.new("RGB", (WIDTH, HEIGHT), bg_color)

                # Fase 1: Página anterior sai limpa e uniforme para a esquerda (t = 0 .. ~0.70s)
                if prev:
                    for idx, (card_rgba, card_alpha) in enumerate(prev["sprites"]):
                        tx, ty, _ = get_grid_slot(idx)
                        rank = max(0.0, prev["exit_order"][idx])
                        delay = rank * 0.022
                        dur = 0.56
                        if t < delay:
                            paste_card_with_opacity(frame, card_rgba, card_alpha, tx, ty, 1.0)
                        elif t < delay + dur:
                            u = (t - delay) / dur
                            e = ease_exit(u)
                            x = tx - 2070 * e
                            if u <= 0.25:
                                op = 1.0 - 0.05 * (u / 0.25)
                            elif u <= 0.85:
                                op = 0.95 - 0.60 * ((u - 0.25) / 0.60)
                            else:
                                op = 0.35 * (1.0 - (u - 0.85) / 0.15)
                            paste_card_with_opacity(frame, card_rgba, card_alpha, x, ty, op)

                # Fase 2: Nova página entra pela parede direita após breve pausa (t >= 0.76s)
                base_delay = 0.04 if p_idx == 0 else 0.76
                for idx, (card_rgba, card_alpha) in enumerate(curr["sprites"]):
                    tx, ty, col = get_grid_slot(idx)
                    rank = max(0.0, curr["enter_order"][idx])
                    delay = base_delay + rank * 0.072
                    dur = [0.95, 0.80, 0.65][col]
                    if t >= delay:
                        u = min(1.0, (t - delay) / dur)
                        e = ease_expo_out(u)
                        start_x = WIDTH + 40
                        x = start_x + (tx - start_x) * e
                        opacity = min(1.0, u / 0.12)
                        paste_card_with_opacity(frame, card_rgba, card_alpha, x, ty, opacity)

                prog = f_idx / page_total_frames
                draw = ImageDraw.Draw(frame)
                draw.rectangle((0, HEIGHT - 6, WIDTH, HEIGHT), fill=(0, 0, 0))
                draw.rectangle((0, HEIGHT - 6, int(WIDTH * prog), HEIGHT), fill=(255, 255, 255))
                write_frame(frame)

            # Fase 3: Cartões em repouso para leitura
            hold_base = Image.new("RGB", (WIDTH, HEIGHT), curr_bg)
            for idx, (card_rgba, card_alpha) in enumerate(curr["sprites"]):
                tx, ty, _ = get_grid_slot(idx)
                hold_base.paste(card_rgba, (tx, ty), card_alpha)

            for h_idx in range(hold_frames):
                f_idx = trans_frames + h_idx
                prog = f_idx / page_total_frames
                frame = hold_base.copy()
                draw = ImageDraw.Draw(frame)
                draw.rectangle((0, HEIGHT - 6, WIDTH, HEIGHT), fill=(0, 0, 0))
                draw.rectangle((0, HEIGHT - 6, int(WIDTH * prog), HEIGHT), fill=(255, 255, 255))
                write_frame(frame)

        # Render Festive Christmas Finale with blinking lights & disproportionate kinetic typography
        if include_festive and festive_bg_img is not None and festive_assets is not None:
            festive_frames = int(round(FESTIVE_SECONDS * FPS))
            last_page = prepared_pages[-1]
            scrim = festive_assets["scrim"]
            scrim_alpha = scrim.split()[3]

            for f_idx in range(festive_frames):
                t = f_idx / FPS
                prog = f_idx / festive_frames

                zoom = 1.0 + 0.065 * (t / FESTIVE_SECONDS)
                sw, sh = festive_bg_img.size
                cw = int(sw / zoom)
                ch = int(sh / zoom)
                left = sw - cw
                top = (sh - ch) // 2
                bg_crop = festive_bg_img.crop((left, top, left + cw, top + ch)).resize(
                    (WIDTH, HEIGHT), Image.Resampling.BILINEAR
                )
                bg_crop.paste(scrim, (0, 0), scrim_alpha)

                if t < 0.45:
                    bg_blend = ease_expo_out(t / 0.45)
                    prev_solid = Image.new("RGB", (WIDTH, HEIGHT), last_page["bg_rgb"])
                    frame = Image.blend(prev_solid, bg_crop, bg_blend)
                else:
                    frame = bg_crop

                # Exit last grid cards cleanly before text peaks
                if t < 0.72:
                    for idx, (card_rgba, card_alpha) in enumerate(last_page["sprites"]):
                        tx, ty, _ = get_grid_slot(idx)
                        rank = max(0.0, last_page["exit_order"][idx])
                        delay = rank * 0.022
                        dur = 0.52
                        if t < delay:
                            paste_card_with_opacity(frame, card_rgba, card_alpha, tx, ty, 1.0)
                        elif t < delay + dur:
                            u = (t - delay) / dur
                            e = ease_exit(u)
                            x = tx - 2070 * e
                            opacity = max(0.0, 1.0 - max(0.0, (u - 0.15) / 0.85))
                            paste_card_with_opacity(frame, card_rgba, card_alpha, x, ty, opacity)

                # Blinking lights, candle glows, and snow
                frame = draw_festive_lights_and_snow(frame, t, festive_assets)

                # Disproportionate kinetic letters ("Feliz Natal" & "& BOAS FESTAS")
                render_kinetic_glyphs(
                    frame, festive_assets["natal_glyphs"], festive_assets["natal_settled"], t
                )
                render_kinetic_glyphs(
                    frame, festive_assets["sub_glyphs"], festive_assets["sub_settled"], t
                )

                # Divider, invitation text, and signature
                paste_fade_layer(frame, festive_assets["div_layer"], t, 0.68, dur=0.68, y_shift=18)
                paste_fade_layer(frame, festive_assets["body_layer"], t, 0.78, dur=0.72, y_shift=26)
                paste_fade_layer(frame, festive_assets["sign_layer"], t, 0.92, dur=0.72, y_shift=26)

                draw = ImageDraw.Draw(frame)
                draw.rectangle((0, HEIGHT - 6, WIDTH, HEIGHT), fill=(25, 6, 8))
                draw.rectangle((0, HEIGHT - 6, int(WIDTH * prog), HEIGHT), fill=(255, 209, 102))
                write_frame(frame)

        proc.stdin.close()
        stderr_out = proc.stderr.read().decode("utf-8", errors="replace")
        ret = proc.wait()
        if ret != 0:
            raise RuntimeError(f"FFmpeg MP4 falhou ({ret}): {stderr_out}")

        if spec.get("generateMp4", True):
            mp4_mb = os.path.getsize(mp4_path) / (1024 * 1024)
            print(f"✓ MP4 Full HD (1920x1080) gerado: {mp4_path} ({mp4_mb:.1f} MB)")

        if spec.get("generateGif", True):
            print("▶ A converter para GIF animado otimizado (1280x720)...")
            palette_path = tempfile.NamedTemporaryFile(suffix=".png", delete=False).name
            try:
                vf_base = "fps=10,scale=1280:-1:flags=lanczos"
                subprocess.run(
                    [
                        "ffmpeg",
                        "-y",
                        "-i",
                        temp_mp4,
                        "-vf",
                        f"{vf_base},palettegen=max_colors=256:stats_mode=diff",
                        palette_path,
                    ],
                    check=True,
                    stdout=subprocess.DEVNULL,
                    stderr=subprocess.PIPE,
                )
                subprocess.run(
                    [
                        "ffmpeg",
                        "-y",
                        "-i",
                        temp_mp4,
                        "-i",
                        palette_path,
                        "-lavfi",
                        f"{vf_base} [x]; [x][1:v] paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle",
                        "-loop",
                        "0",
                        gif_path,
                    ],
                    check=True,
                    stdout=subprocess.DEVNULL,
                    stderr=subprocess.PIPE,
                )
            finally:
                if os.path.exists(palette_path):
                    os.unlink(palette_path)

            gif_mb = os.path.getsize(gif_path) / (1024 * 1024)
            print(f"✓ GIF animado (1280x720) gerado: {gif_path} ({gif_mb:.1f} MB)")
    finally:
        if not spec.get("generateMp4", True) and os.path.exists(temp_mp4):
            os.unlink(temp_mp4)


if __name__ == "__main__":
    main()
