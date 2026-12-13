#!/usr/bin/env python3
"""Draw the README graphics with Cairo. Styles come from apps/web/src/app/globals.css.

Needs: pip install pycairo, and Work Sans known to fontconfig:
  cp packages/reel-template/public/fonts/WorkSans-Variable.ttf ~/.local/share/fonts/ && fc-cache -f
Run:   python3 scripts/readme-graphics.py      (writes docs/img/*.png)
"""
import math
import os

import cairo

OUT = os.path.join(os.path.dirname(__file__), '..', 'docs', 'img')
SCALE = 2  # retina PNGs

# Tokens from globals.css
BG = '#000000'
PANEL = '#0b0d12'
LINE = '#1d222c'
INK = '#f1f3f5'
MUTED = '#9aa4b2'
BLUE = '#6c86ff'
VIOLET = '#9a7cff'
ORANGE = '#ff914d'
OK = '#4ade80'
BAD = '#ff6b6b'
FONT = 'Work Sans'
MONO = 'DejaVu Sans Mono'


def rgb(h, a=1.0):
    h = h.lstrip('#')
    return tuple(int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)) + (a,)


def canvas(w, h):
    s = cairo.ImageSurface(cairo.FORMAT_ARGB32, w * SCALE, h * SCALE)
    c = cairo.Context(s)
    c.scale(SCALE, SCALE)
    c.set_source_rgba(*rgb(BG))
    c.paint()
    return s, c


def glow(c, x, y, r, color, a=0.2):
    g = cairo.RadialGradient(x, y, 0, x, y, r)
    g.add_color_stop_rgba(0, *rgb(color, a))
    g.add_color_stop_rgba(1, *rgb(color, 0))
    c.set_source(g)
    c.arc(x, y, r, 0, 2 * math.pi)
    c.fill()


def grad(x0, x1, stops=(BLUE, VIOLET, ORANGE), y0=0, y1=0):
    g = cairo.LinearGradient(x0, y0, x1, y1)
    for i, col in enumerate(stops):
        g.add_color_stop_rgba(i / (len(stops) - 1), *rgb(col))
    return g


def rrect(c, x, y, w, h, r):
    c.new_sub_path()
    c.arc(x + w - r, y + r, r, -math.pi / 2, 0)
    c.arc(x + w - r, y + h - r, r, 0, math.pi / 2)
    c.arc(x + r, y + h - r, r, math.pi / 2, math.pi)
    c.arc(x + r, y + r, r, math.pi, 3 * math.pi / 2)
    c.close_path()


def panel(c, x, y, w, h, r=16, fill=PANEL, stroke=LINE, width=1):
    rrect(c, x, y, w, h, r)
    c.set_source_rgba(*rgb(fill))
    c.fill_preserve()
    if isinstance(stroke, str):
        c.set_source_rgba(*rgb(stroke))
    elif isinstance(stroke, tuple):
        c.set_source_rgba(*stroke)
    else:
        c.set_source(stroke)
    c.set_line_width(width)
    c.stroke()


def font(c, size, bold=False, mono=False):
    c.select_font_face(MONO if mono else FONT, cairo.FONT_SLANT_NORMAL,
                       cairo.FONT_WEIGHT_BOLD if bold else cairo.FONT_WEIGHT_NORMAL)
    c.set_font_size(size)


def text(c, s, x, y, size, color=INK, bold=False, mono=False, align='left', track=0.0, src=None):
    """Draw text. track = letter spacing in px. Returns the width."""
    font(c, size, bold, mono)
    w = width(c, s, track)
    if align == 'center':
        x -= w / 2
    elif align == 'right':
        x -= w
    if src is not None:
        c.set_source(src)
    else:
        c.set_source_rgba(*rgb(color) if isinstance(color, str) else color)
    if track:
        for ch in s:
            c.move_to(x, y)
            c.show_text(ch)
            x += c.text_extents(ch).x_advance + track
    else:
        c.move_to(x, y)
        c.show_text(s)
    return w


def width(c, s, track=0.0):
    return c.text_extents(s).x_advance + track * max(0, len(s) - 1)


def label(c, s, x, y, color=MUTED, align='left', size=11):
    """Small uppercase label with wide tracking, as `th` and `dt` on the site."""
    return text(c, s.upper(), x, y, size, color, align=align, track=size * 0.14)


def tag(c, s, x, y, color=MUTED, border=None, size=12):
    font(c, size)
    w = width(c, s) + 20
    rrect(c, x, y, w, size + 10, (size + 10) / 2)
    c.set_source_rgba(*rgb(border or color, 0.4))
    c.set_line_width(1)
    c.stroke()
    text(c, s, x + 10, y + size + 2, size, color)
    return w


def arrow(c, x0, y0, x1, y1, color=LINE, w=1.5, head=7, dash=None, src=None):
    if src is not None:
        c.set_source(src)
    else:
        c.set_source_rgba(*rgb(color))
    c.set_line_width(w)
    c.set_dash(dash or [])
    c.move_to(x0, y0)
    c.line_to(x1, y1)
    c.stroke()
    c.set_dash([])
    a = math.atan2(y1 - y0, x1 - x0)
    c.move_to(x1, y1)
    c.line_to(x1 - head * math.cos(a - 0.45), y1 - head * math.sin(a - 0.45))
    c.line_to(x1 - head * math.cos(a + 0.45), y1 - head * math.sin(a + 0.45))
    c.close_path()
    c.fill()


def brand(c, x, y, size=20):
    w = text(c, 'launch', x, y, size, INK, track=-size * 0.03)
    font(c, size, bold=True)
    rw = width(c, 'reel')
    text(c, 'reel', x + w + 1, y, size, bold=True, src=grad(x + w, x + w + rw, (BLUE, ORANGE)))


def save(s, name):
    os.makedirs(OUT, exist_ok=True)
    p = os.path.join(OUT, name)
    s.write_to_png(p)
    print('wrote', os.path.normpath(p))


# ---------------------------------------------------------------- hero
def hero():
    W, H = 1200, 480
    s, c = canvas(W, H)
    glow(c, 330, 120, 420, BLUE, 0.22)
    glow(c, 960, 360, 360, ORANGE, 0.12)

    brand(c, 64, 72, 22)
    text(c, 'URL in.', 64, 190, 72, INK, track=-3.6)
    text(c, 'Launch reel out.', 64, 268, 72, src=grad(64, 620), track=-3.6)
    text(c, 'Paste a site. Get a 20 s vertical reel,', 66, 322, 20, MUTED)
    text(c, 'keynote style. No Blender. No editor.', 66, 350, 20, MUTED)

    x = 66
    for t, col in (('1080 × 1920', INK), ('30 fps', INK), ('20 s', INK), ('h264 + aac', INK)):
        x += tag(c, t, x, 388, MUTED, LINE, 13) + 8

    # URL pill
    px, py = 596, 120
    panel(c, px, py, 220, 48, 24, fill='#06080c')
    text(c, 'https://your-site.com', px + 20, py + 30, 15, MUTED)
    arrow(c, px + 228, py + 24, 866, py + 24, src=grad(px + 228, 866, (BLUE, ORANGE)), w=2, head=9)

    # Phone with a reel frame
    fx, fy, fw, fh = 880, 64, 200, 356
    rrect(c, fx - 6, fy - 6, fw + 12, fh + 12, 34)
    c.set_source(grad(fx, fx + fw, (BLUE, VIOLET, ORANGE), fy, fy + fh))
    c.set_line_width(1.5)
    c.stroke()
    panel(c, fx, fy, fw, fh, 28, fill='#05070b')
    rrect(c, fx, fy, fw, fh, 28)
    c.save()
    c.clip()
    glow(c, fx + fw / 2, fy + 150, 170, BLUE, 0.35)
    glow(c, fx + fw / 2, fy + 260, 140, ORANGE, 0.2)
    # mock screenshot card inside the reel
    panel(c, fx + 30, fy + 150, fw - 60, 120, 12, fill='#0f131b')
    for i, ww in enumerate((90, 120, 70)):
        rrect(c, fx + 44, fy + 172 + i * 20, ww, 8, 4)
        c.set_source_rgba(*rgb(INK if i == 0 else MUTED, 0.6 if i else 0.9))
        c.fill()
    rrect(c, fx + 44, fy + 236, 60, 20, 10)
    c.set_source(grad(fx + 44, fx + 104, (BLUE, ORANGE)))
    c.fill()
    text(c, 'Ship faster.', fx + fw / 2, fy + 100, 24, INK, align='center', track=-1)
    text(c, 'Your product, on stage', fx + fw / 2, fy + 124, 11, MUTED, align='center')
    # progress bar
    rrect(c, fx + 24, fy + fh - 30, fw - 48, 3, 1.5)
    c.set_source_rgba(*rgb(LINE))
    c.fill()
    rrect(c, fx + 24, fy + fh - 30, (fw - 48) * 0.62, 3, 1.5)
    c.set_source(grad(fx + 24, fx + fw - 24, (BLUE, ORANGE)))
    c.fill()
    c.restore()
    label(c, '0:12 / 0:20', fx + fw / 2, fy + fh + 30, align='center')
    save(s, 'hero.png')


# ---------------------------------------------------------------- pipeline
STATES = [
    ('capturing', 'Capture', 'Playwright + SSRF filter', 'packages/capture', 'auto'),
    ('drafting_cards', 'Ideas', "Agent writes 2 Director's cards", 'packages/agent', 'agent'),
    ('awaiting_choice', 'Choice', 'Customer clicks 1 card', 'apps/web', 'human'),
    ('scripting', 'Script', 'Gate + shot list + ReelSpec + music', 'stages.ts', 'agent'),
    ('critiquing', 'Critique', 'Previz + measures + 1 round', 'stages.ts', 'agent'),
    ('rendering', 'Render', 'Remotion → MP4 → checks', 'packages/render', 'auto'),
    ('done', 'Done', 'Email with the link', 'handlers.ts', 'auto'),
]
KIND = {'auto': (MUTED, 'no LLM'), 'agent': (BLUE, 'agent'), 'human': (ORANGE, 'customer')}


def pipeline():
    W, H = 1200, 440
    s, c = canvas(W, H)
    glow(c, 600, 0, 520, BLUE, 0.12)
    label(c, 'The pipeline · 7 states · pg-boss queue', 48, 52, size=12)
    text(c, 'One URL becomes one reel', 48, 92, 34, INK, track=-1.2)

    n = len(STATES)
    gap = 12
    cw = (W - 96 - gap * (n - 1)) / n
    y = 140
    for i, (state, title, what, code, kind) in enumerate(STATES):
        x = 48 + i * (cw + gap)
        col, kname = KIND[kind]
        # top bar, as the step list on the job page
        rrect(c, x, y, cw, 3, 1.5)
        if kind == 'human':
            c.set_source_rgba(*rgb(ORANGE))
        else:
            c.set_source(grad(48, W - 48, (BLUE, VIOLET, ORANGE)))
        c.fill()
        text(c, f'{i + 1:02d}', x, y + 34, 13, MUTED, mono=True)
        text(c, title, x, y + 64, 22, INK, track=-0.6)
        hl = kind == 'human'
        panel(c, x, y + 82, cw, 120, 12, fill='#1a120c' if hl else PANEL, stroke=ORANGE if hl else LINE)
        # wrap `what` in 2 lines
        font(c, 13)
        words, lines, cur = what.split(), [], ''
        for w_ in words:
            t = (cur + ' ' + w_).strip()
            if width(c, t) > cw - 24 and cur:
                lines.append(cur)
                cur = w_
            else:
                cur = t
        lines.append(cur)
        for j, ln in enumerate(lines[:3]):
            text(c, ln, x + 12, y + 106 + j * 18, 13, INK if hl else '#cfd5dd')
        text(c, code, x + 12, y + 188, 10.5, MUTED, mono=True)
        tag(c, kname, x, y + 216, col, col, 11)
        text(c, state, x, y + 262, 10.5, '#5b6472', mono=True)
    save(s, 'pipeline.png')


# ---------------------------------------------------------------- system
def box(c, x, y, w, h, title, sub, accent=None, items=()):
    stroke = LINE
    if accent:
        stroke = grad(x, x + w, accent) if isinstance(accent, tuple) else rgb(accent, 0.6)
    panel(c, x, y, w, h, 16, stroke=stroke if accent else LINE, width=1.2 if accent else 1)
    text(c, title, x + 18, y + 34, 19, INK, track=-0.5)
    text(c, sub, x + 18, y + 54, 12.5, MUTED)
    for i, it in enumerate(items):
        text(c, it, x + 18, y + 82 + i * 19, 11.5, '#c3cad4', mono=True)


def system():
    W, H = 1200, 620
    s, c = canvas(W, H)
    glow(c, 840, 300, 420, BLUE, 0.14)
    glow(c, 200, 560, 300, ORANGE, 0.08)
    label(c, 'Deployment · 1 DigitalOcean Droplet · Docker Compose', 48, 52, size=12)
    text(c, 'How the parts connect', 48, 92, 34, INK, track=-1.2)

    # Droplet frame
    rrect(c, 230, 130, 700, 440, 22)
    c.set_source_rgba(*rgb(LINE))
    c.set_line_width(1)
    c.set_dash([4, 5])
    c.stroke()
    c.set_dash([])
    label(c, 'droplet', 250, 156)

    # customer
    box(c, 48, 230, 150, 92, 'Customer', 'phone or desktop', ORANGE)
    # Caddy
    box(c, 260, 180, 170, 92, 'Caddy', 'TLS · reverse proxy', None)
    # Web
    box(c, 260, 330, 170, 180, 'Web', 'Next.js', (BLUE, VIOLET),
        ('landing', 'magic link', 'job page', 'dashboard', 'admin'))
    # Postgres
    box(c, 480, 330, 180, 180, 'Postgres 16', 'tables + pg-boss', None,
        ('jobs · users', 'emails outbox', 'pg-boss queue'))
    # Worker
    box(c, 710, 180, 200, 330, 'Worker', 'Effect 4 · 6 stages', (VIOLET, ORANGE),
        ('capture  Playwright', 'agent    Agent SDK', 'music    numpy synth', 'previz   critique', 'render   Remotion', 'checks   ffprobe', '         loudness'))

    # Outside
    box(c, 980, 180, 172, 92, 'Customer site', 'any public URL', None)
    box(c, 980, 300, 172, 92, 'Claude API', 'AGENT_MODE=sdk', BLUE)
    box(c, 980, 420, 172, 92, 'Spaces', 'MP4 + files, 30 days', None)
    box(c, 480, 180, 180, 92, 'Email', 'SMTP · login, choose, ready', None)

    def lbl(s_, x, y):
        text(c, s_, x, y, 10.5, MUTED, mono=True, align='center')

    arrow(c, 198, 262, 258, 230, ORANGE, 1.5)
    lbl('https', 228, 236)
    arrow(c, 345, 272, 345, 328, BLUE)
    arrow(c, 430, 420, 478, 420, BLUE)
    lbl('jobs', 454, 412)
    arrow(c, 708, 420, 662, 420, VIOLET)
    lbl('pg-boss', 685, 412)
    arrow(c, 708, 230, 662, 230, VIOLET)
    lbl('outbox', 685, 222)
    arrow(c, 910, 226, 978, 226, ORANGE, dash=[3, 3])
    lbl('SSRF', 944, 218)
    arrow(c, 910, 346, 978, 346, BLUE)
    lbl('JSON', 944, 338)
    arrow(c, 910, 466, 978, 466, OK)
    lbl('mp4', 944, 458)

    label(c, 'networks: internal (db) · edge (caddy, web) · egress (worker)', 250, 556, size=10)
    save(s, 'system.png')


# ---------------------------------------------------------------- worker
def worker():
    W, H = 1200, 560
    s, c = canvas(W, H)
    glow(c, 300, 260, 380, VIOLET, 0.14)
    label(c, 'apps/worker · Effect 4', 48, 52, size=12)
    text(c, 'Stages ask. Layers supply.', 48, 92, 34, INK, track=-1.2)

    # Column 1: handler
    box(c, 48, 140, 260, 110, 'handlers.ts', 'pg-boss gives a job', BLUE,
        ('Effect.runPromise(stage)',))
    # Column 2: stages
    sx, sy = 360, 140
    panel(c, sx, sy, 300, 370, 16, stroke=grad(sx, sx + 300, (BLUE, VIOLET)), width=1.2)
    text(c, 'stages.ts', sx + 18, sy + 34, 19, INK, track=-0.5)
    text(c, 'Effect.fn programs · no database code', sx + 18, sy + 54, 12.5, MUTED)
    for i, st in enumerate(('stageCapture', 'stageCards', 'recordChoice', 'stageScript', 'stageCritique', 'stageRender')):
        yy = sy + 76 + i * 46
        panel(c, sx + 18, yy, 264, 36, 10, fill='#0f131b')
        text(c, f'{i + 1}', sx + 32, yy + 23, 12, MUTED, mono=True)
        text(c, st, sx + 54, yy + 23, 14, INK, mono=True)
        text(c, '→ E, R', sx + 270, yy + 23, 10.5, '#5b6472', mono=True, align='right')

    arrow(c, 308, 195, 358, 195, BLUE)

    # Column 3: services (Layers)
    lx = 712
    label(c, 'WorkerLive = Layer.mergeAll(…)', lx, 140 + 14)
    services = [
        ('Settings', 'env, limits'), ('Agent', 'SdkRunner | FixtureRunner'),
        ('Studio', 'capture, music, render, gates'), ('JobFiles', 'job folder, storage'),
        ('Jobs', 'database, queue, email'), ('JobLog', 'log lines'),
    ]
    for i, (n_, d) in enumerate(services):
        col, row = i % 2, i // 2
        x = lx + col * 222
        y = 172 + row * 82
        panel(c, x, y, 210, 70, 12)
        text(c, n_, x + 14, y + 28, 16, INK, track=-0.3)
        text(c, d, x + 14, y + 50, 11.5, MUTED)
    arrow(c, 660, 300, 710, 300, VIOLET)
    text(c, 'R', 685, 292, 11, VIOLET, mono=True, align='center')

    # Errors
    ey = 432
    label(c, 'Typed errors · E', lx, ey)
    x = lx
    for n_, ok in (('StepFailed', True), ('UrlRefused', False), ('GateFailed', False),
                   ('DeliveryFailed', False), ('JobNotReady', False)):
        w = tag(c, n_, x, ey + 14, OK if ok else BAD, None, 11.5)
        x += w + 8
        if x > W - 160:
            x = lx
            ey += 34
    text(c, 'green = retry in pg-boss · red = state error, customer sees why', lx, ey + 60, 11.5, MUTED)
    # Test note
    box(c, 48, 300, 260, 110, 'stages.test.ts', 'fake Layers', ORANGE,
        ('no browser', 'no render, no database'))
    arrow(c, 308, 355, 358, 355, ORANGE, dash=[3, 3])
    save(s, 'worker.png')


if __name__ == '__main__':
    hero()
    pipeline()
    system()
    worker()
