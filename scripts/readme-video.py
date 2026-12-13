#!/usr/bin/env python3
"""Animate the README graphics with Cairo and encode them with ffmpeg.

Uses the drawing helpers and tokens of scripts/readme-graphics.py (same needs, plus ffmpeg).
Run:   python3 scripts/readme-video.py
Writes docs/video/launchreel.mp4 (1920 × 1080, 30 fps) and docs/img/launchreel.gif (README preview).
"""
import importlib.util
import math
import os
import subprocess

import cairo

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('g', os.path.join(HERE, 'readme-graphics.py'))
g = importlib.util.module_from_spec(spec)
spec.loader.exec_module(g)

ROOT = os.path.normpath(os.path.join(HERE, '..'))
MP4 = os.path.join(ROOT, 'docs', 'video', 'launchreel.mp4')
GIF = os.path.join(ROOT, 'docs', 'img', 'launchreel.gif')

W, H = 1200, 675          # design units
SCALE = 1.6               # 1920 × 1080 pixels
FPS = 30

# Scene times in seconds
T_HERO = (0.0, 3.6)
T_PIPE = (3.6, 11.6)
T_REEL = (11.6, 15.0)
T_END = (15.0, 17.5)
DURATION = T_END[1]


# ---------------------------------------------------------------- easing and time
def clamp(x, a=0.0, b=1.0):
    return max(a, min(b, x))


def ease(x):
    """Ease-out (expo-like), as easeOut in the reel template."""
    x = clamp(x)
    return 1 - (1 - x) ** 4


def ease_io(x):
    x = clamp(x)
    return 4 * x ** 3 if x < 0.5 else 1 - (-2 * x + 2) ** 3 / 2


def prog(t, start, dur):
    return clamp((t - start) / dur)


def scene_alpha(t, span, fade=0.35):
    a, b = span
    return clamp(min((t - a) / fade, (b - t) / fade))


def faded(c, alpha, draw):
    """Draw into a group and paint it with alpha."""
    if alpha <= 0:
        return
    c.push_group()
    draw()
    c.pop_group_to_source()
    c.paint_with_alpha(alpha)


def rise(c, alpha, dy, draw):
    """Fade in and move up by dy."""
    c.save()
    c.translate(0, dy * (1 - alpha))
    faded(c, alpha, draw)
    c.restore()


# ---------------------------------------------------------------- scenes
def scene_hero(c, t):
    t0 = t - T_HERO[0]
    g.glow(c, 360, 200, 520, g.BLUE, 0.22 * ease(t0 / 0.8))
    rise(c, ease(prog(t0, 0.0, 0.6)), 10, lambda: g.brand(c, 72, 84, 24))
    rise(c, ease(prog(t0, 0.15, 0.7)), 24, lambda: g.text(c, 'URL in.', 70, 300, 96, g.INK, track=-4.8))
    rise(c, ease(prog(t0, 0.35, 0.7)), 24,
         lambda: g.text(c, 'Launch reel out.', 70, 400, 96, src=g.grad(70, 830), track=-4.8))

    # URL pill types the address
    a = ease(prog(t0, 0.9, 0.5))
    url = 'https://your-site.com'
    n = int(len(url) * prog(t0, 1.1, 1.2))

    def pill():
        g.panel(c, 72, 470, 420, 64, 32, fill='#06080c')
        g.text(c, url[:n], 102, 511, 22, g.INK)
        if (t0 * 2) % 1 < 0.6:   # caret
            c.set_font_size(22)
            x = 102 + g.width(c, url[:n]) + 2
            c.rectangle(x, 490, 2, 26)
            c.set_source_rgba(*g.rgb(g.BLUE))
            c.fill()
        # button
        g.rrect(c, 380, 478, 104, 48, 24)
        c.set_source_rgba(*g.rgb(g.INK))
        c.fill()
        g.text(c, 'Make reel', 432, 509, 16, '#000000', bold=True, align='center')
    rise(c, a, 16, pill)

    # click pulse on the button
    p = prog(t0, 2.6, 0.6)
    if 0 < p < 1:
        c.new_path()
        c.arc(432, 502, 20 + 40 * ease(p), 0, 2 * math.pi)
        c.set_source_rgba(*g.rgb(g.ORANGE, 0.8 * (1 - p)))
        c.set_line_width(2)
        c.stroke()


def scene_pipeline(c, t):
    t0 = t - T_PIPE[0]
    g.glow(c, 600, 40, 620, g.BLUE, 0.12)
    rise(c, ease(prog(t0, 0, 0.6)), 12, lambda: g.label(c, 'The pipeline · 7 states · pg-boss queue', 60, 92, size=14))
    rise(c, ease(prog(t0, 0.1, 0.6)), 16, lambda: g.text(c, 'One URL becomes one reel', 60, 146, 48, g.INK, track=-1.8))

    n = len(g.STATES)
    gap = 14
    cw = (W - 120 - gap * (n - 1)) / n
    y = 220
    step_t = 1.0                  # seconds per state
    start = 0.7
    cur = (t0 - start) / step_t   # float index of the active state

    for i, (state, title, what, code, kind) in enumerate(g.STATES):
        x = 60 + i * (cw + gap)
        col, kname = g.KIND[kind]
        appear = ease(prog(t0, 0.2 + i * 0.06, 0.5))

        def card(i=i, x=x, state=state, title=title, what=what, code=code, kind=kind, col=col, kname=kname):
            active = i <= cur < i + 1
            done = cur >= i + 1
            # track + fill
            g.rrect(c, x, y, cw, 4, 2)
            c.set_source_rgba(*g.rgb(g.LINE))
            c.fill()
            f = clamp(cur - i)
            if f > 0:
                g.rrect(c, x, y, cw * f, 4, 2)
                if kind == 'human':
                    c.set_source_rgba(*g.rgb(g.ORANGE))
                else:
                    c.set_source(g.grad(60, W - 60))
                c.fill()
            g.text(c, f'{i + 1:02d}', x, y + 38, 14, g.MUTED, mono=True)
            g.text(c, title, x, y + 72, 24, g.INK if (active or done) else g.MUTED, track=-0.7)
            hl = active
            stroke = g.ORANGE if (hl and kind == 'human') else (g.BLUE if hl else g.LINE)
            if hl:
                g.glow(c, x + cw / 2, y + 160, 120, g.ORANGE if kind == 'human' else g.BLUE, 0.25)
            g.panel(c, x, y + 92, cw, 150, 12, fill='#1a120c' if (hl and kind == 'human') else g.PANEL,
                    stroke=stroke, width=1.4 if hl else 1)
            g.font(c, 14)
            words, lines, line = what.split(), [], ''
            for w_ in words:
                tt = (line + ' ' + w_).strip()
                if g.width(c, tt) > cw - 26 and line:
                    lines.append(line)
                    line = w_
                else:
                    line = tt
            lines.append(line)
            for j, ln in enumerate(lines[:3]):
                g.text(c, ln, x + 13, y + 120 + j * 20, 14, g.INK if (active or done) else '#6b7482')
            g.text(c, code, x + 13, y + 228, 11, g.MUTED, mono=True)
            g.tag(c, kname, x, y + 258, col, col, 12)
            # check mark when done
            if done:
                c.set_source_rgba(*g.rgb(g.OK))
                c.set_line_width(2.2)
                c.move_to(x + cw - 30, y + 30)
                c.line_to(x + cw - 24, y + 36)
                c.line_to(x + cw - 12, y + 22)
                c.stroke()
            # customer click
            if kind == 'human' and active:
                p = clamp((cur - i) * 1.6)
                c.new_path()
                c.arc(x + cw / 2, y + 170, 12 + 34 * ease(p), 0, 2 * math.pi)
                c.set_source_rgba(*g.rgb(g.ORANGE, 0.9 * (1 - p)))
                c.set_line_width(2)
                c.stroke()
        rise(c, appear, 20, card)

    # live state line, as the job page log
    k = int(clamp(cur, 0, n - 0.001))
    state = g.STATES[k][0] if cur >= 0 else 'queued'
    rise(c, ease(prog(t0, 0.5, 0.5)), 8, lambda: (
        g.label(c, 'job state', 60, 600, size=12),
        g.text(c, state, 60, 630, 22, g.ORANGE if state == 'awaiting_choice' else g.INK, mono=True),
    ))


def phone(c, fx, fy, fw, fh, t):
    g.rrect(c, fx - 6, fy - 6, fw + 12, fh + 12, 36)
    c.set_source(g.grad(fx, fx + fw, (g.BLUE, g.VIOLET, g.ORANGE), fy, fy + fh))
    c.set_line_width(1.6)
    c.stroke()
    g.panel(c, fx, fy, fw, fh, 30, fill='#05070b')
    g.rrect(c, fx, fy, fw, fh, 30)
    c.save()
    c.clip()
    drift = math.sin(t * 1.4) * 20
    g.glow(c, fx + fw / 2 + drift, fy + fh * 0.42, 200, g.BLUE, 0.38)
    g.glow(c, fx + fw / 2 - drift, fy + fh * 0.7, 160, g.ORANGE, 0.22)
    # headline slides in, then the card zooms
    a = ease(prog(t, 0.2, 0.6))
    rise(c, a, 20, lambda: (
        g.text(c, 'Ship faster.', fx + fw / 2, fy + 110, 28, g.INK, align='center', track=-1.2),
        g.text(c, 'Your product, on stage', fx + fw / 2, fy + 136, 12, g.MUTED, align='center'),
    ))
    s = 0.86 + 0.14 * ease(prog(t, 0.5, 1.2))
    c.save()
    cx, cy = fx + fw / 2, fy + fh * 0.55
    c.translate(cx, cy)
    c.scale(s, s)
    c.translate(-cx, -cy)

    def card():
        g.panel(c, fx + 30, fy + 170, fw - 60, 140, 14, fill='#0f131b')
        for i, ww in enumerate((100, 140, 80)):
            g.rrect(c, fx + 46, fy + 196 + i * 22, ww, 9, 4.5)
            c.set_source_rgba(*g.rgb(g.INK if i == 0 else g.MUTED, 0.9 if i == 0 else 0.6))
            c.fill()
        g.rrect(c, fx + 46, fy + 268, 72, 24, 12)
        c.set_source(g.grad(fx + 46, fx + 118, (g.BLUE, g.ORANGE)))
        c.fill()
    faded(c, ease(prog(t, 0.5, 0.6)), card)
    c.restore()
    # progress bar of the 20 s reel
    p = clamp(t / 3.4)
    g.rrect(c, fx + 26, fy + fh - 32, fw - 52, 3, 1.5)
    c.set_source_rgba(*g.rgb(g.LINE))
    c.fill()
    g.rrect(c, fx + 26, fy + fh - 32, (fw - 52) * p, 3, 1.5)
    c.set_source(g.grad(fx + 26, fx + fw - 26, (g.BLUE, g.ORANGE)))
    c.fill()
    c.restore()


def scene_reel(c, t):
    t0 = t - T_REEL[0]
    g.glow(c, 860, 340, 440, g.ORANGE, 0.10)
    rise(c, ease(prog(t0, 0, 0.6)), 12, lambda: g.label(c, 'state · done', 70, 230, g.OK, size=14))
    rise(c, ease(prog(t0, 0.1, 0.6)), 18, lambda: g.text(c, 'Your reel is ready.', 66, 300, 64, g.INK, track=-2.8))
    rise(c, ease(prog(t0, 0.25, 0.6)), 18, lambda: (
        g.text(c, 'An email with the link. Files stay 30 days.', 70, 350, 22, g.MUTED),
    ))

    def chips():
        x = 70
        for s_ in ('1080 × 1920', '30 fps', '20 s', 'h264 + aac', '−14 LUFS'):
            x += g.tag(c, s_, x, 392, g.INK, g.LINE, 15) + 10
    rise(c, ease(prog(t0, 0.45, 0.6)), 12, chips)

    # mail toast
    def toast():
        g.panel(c, 70, 470, 420, 76, 16, fill='#0d1017', stroke=g.rgb(g.OK, 0.5))
        c.new_path()
        c.arc(106, 508, 16, 0, 2 * math.pi)
        c.set_source_rgba(*g.rgb(g.OK, 0.18))
        c.fill()
        c.set_source_rgba(*g.rgb(g.OK))
        c.set_line_width(2)
        c.move_to(98, 508)
        c.line_to(104, 514)
        c.line_to(115, 501)
        c.stroke()
        g.text(c, 'launchreel', 136, 500, 14, g.MUTED)
        g.text(c, 'Your launch reel is ready', 136, 524, 18, g.INK)
    rise(c, ease(prog(t0, 0.8, 0.6)), 20, toast)

    s = ease(prog(t0, 0.1, 0.9))
    c.save()
    c.translate(0, 40 * (1 - s))
    faded(c, s, lambda: phone(c, 760, 70, 290, 515, t0))
    c.restore()


def scene_end(c, t):
    t0 = t - T_END[0]
    g.glow(c, W / 2, H / 2, 520, g.BLUE, 0.2 * ease(t0 / 0.8))
    g.glow(c, W / 2 + 160, H / 2 + 80, 360, g.ORANGE, 0.1 * ease(t0 / 0.8))

    def logo():
        c.save()
        size = 76
        g.font(c, size)
        w1 = g.width(c, 'launch', -size * 0.03)
        g.font(c, size, bold=True)
        w2 = g.width(c, 'reel')
        g.brand(c, W / 2 - (w1 + w2 + 1) / 2, H / 2 + 10, size)
        c.restore()
    rise(c, ease(prog(t0, 0.1, 0.7)), 20, logo)
    rise(c, ease(prog(t0, 0.4, 0.7)), 12,
         lambda: g.text(c, 'URL in. Launch reel out.', W / 2, H / 2 + 64, 24, g.MUTED, align='center'))
    rise(c, ease(prog(t0, 0.7, 0.7)), 8,
         lambda: g.label(c, 'Next.js · Effect · pg-boss · Remotion · Claude Agent SDK', W / 2, H / 2 + 120, align='center', size=12))


def frame(t):
    s = cairo.ImageSurface(cairo.FORMAT_ARGB32, int(W * SCALE), int(H * SCALE))
    c = cairo.Context(s)
    c.scale(SCALE, SCALE)
    c.set_source_rgba(*g.rgb(g.BG))
    c.paint()
    for span, draw in ((T_HERO, scene_hero), (T_PIPE, scene_pipeline), (T_REEL, scene_reel), (T_END, scene_end)):
        a = scene_alpha(t, span) if span != T_END else clamp((t - span[0]) / 0.35)
        if span == T_HERO:
            a = clamp((span[1] - t) / 0.35)
        if a > 0:
            faded(c, a, lambda: draw(c, t))
    s.flush()
    return s


def main():
    os.makedirs(os.path.dirname(MP4), exist_ok=True)
    w, h = int(W * SCALE), int(H * SCALE)
    enc = subprocess.Popen(
        ['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'bgra', '-s', f'{w}x{h}',
         '-r', str(FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'slow', '-crf', '20',
         '-pix_fmt', 'yuv420p', '-movflags', '+faststart', MP4],
        stdin=subprocess.PIPE)
    frames = int(DURATION * FPS)
    for i in range(frames):
        enc.stdin.write(bytes(frame(i / FPS).get_data()))
    enc.stdin.close()
    enc.wait()
    print('wrote', os.path.relpath(MP4, ROOT))
    # README preview: 900 px wide, 15 fps, 1 palette
    subprocess.run(
        ['ffmpeg', '-y', '-loglevel', 'error', '-i', MP4, '-vf',
         'fps=12,scale=800:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=96:stats_mode=diff[p];'
         '[b][p]paletteuse=dither=sierra2_4a:diff_mode=rectangle', '-loop', '0', GIF], check=True)
    print('wrote', os.path.relpath(GIF, ROOT))


if __name__ == '__main__':
    main()
