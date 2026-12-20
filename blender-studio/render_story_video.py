"""
Mender Procedural Motion-Graphics Story Video Renderer (numpy -> raw RGB24 -> ffmpeg H.264)
Renders a true 100% animated 4-act motion-graphics film (1280x720, 25fps, 7.2s = 180 frames)
with zero static photo slideshows:
  Act 1 (0.0-1.8s): Architectural blueprint grid & glowing Mender home assembles with spring motion
  Act 2 (1.8-3.6s): Verified specialist beacon travels along a Bezier dispatch arc with comet trail
  Act 3 (3.6-5.4s): Arrival shockwave locks keystone, windows ignite warm gold, emerald sparks rise
  Act 4 (5.4-7.2s): Calm orbital harmony rings revolve around the restored Mender home
"""

import math
import os
import sys
import numpy as np

W, H = 1280, 720
FPS = 25
DURATION = 7.2
TOTAL_FRAMES = int(FPS * DURATION)


def clamp(v, lo=0.0, hi=1.0):
    return max(lo, min(hi, v))


def ease_out_cubic(t):
    t = clamp(t)
    return 1.0 - (1.0 - t) ** 3


def ease_in_out_cubic(t):
    t = clamp(t)
    return 4 * t * t * t if t < 0.5 else 1 - ((-2 * t + 2) ** 3) / 2


def ease_out_back(t):
    t = clamp(t)
    c1 = 1.70158
    c3 = c1 + 1
    return 1 + c3 * ((t - 1) ** 3) + c1 * ((t - 1) ** 2)


def draw_segment(canvas, x0, y0, x1, y1, color, thickness=3.0, alpha=1.0, glow=0.0):
    pad = int(thickness + glow * 2.5 + 4)
    min_x = max(0, int(min(x0, x1)) - pad)
    max_x = min(W, int(max(x0, x1)) + pad + 1)
    min_y = max(0, int(min(y0, y1)) - pad)
    max_y = min(H, int(max(y0, y1)) + pad + 1)
    if min_x >= max_x or min_y >= max_y:
        return

    yy, xx = np.mgrid[min_y:max_y, min_x:max_x].astype(np.float32)
    dx, dy = x1 - x0, y1 - y0
    seg_len_sq = dx * dx + dy * dy + 1e-6
    t = np.clip(((xx - x0) * dx + (yy - y0) * dy) / seg_len_sq, 0.0, 1.0)
    px = x0 + t * dx
    py = y0 + t * dy
    dist = np.hypot(xx - px, yy - py)

    core = np.clip(1.0 - (dist - thickness * 0.5) / 1.4, 0.0, 1.0) * alpha
    if glow > 0.1:
        halo = np.exp(-0.5 * (dist / glow) ** 2) * 0.42 * alpha
        strength = np.clip(core + halo, 0.0, 1.0)[..., None]
    else:
        strength = core[..., None]

    col = np.array(color, dtype=np.float32)
    region = canvas[min_y:max_y, min_x:max_x]
    canvas[min_y:max_y, min_x:max_x] = region + (col - region) * strength


def draw_circle(canvas, cx, cy, r, color, alpha=1.0, fill=True, thickness=2.5, glow=0.0):
    pad = int(r + thickness + glow * 3.0 + 4)
    min_x = max(0, int(cx - pad))
    max_x = min(W, int(cx + pad) + 1)
    min_y = max(0, int(cy - pad))
    max_y = min(H, int(cy + pad) + 1)
    if min_x >= max_x or min_y >= max_y:
        return

    yy, xx = np.mgrid[min_y:max_y, min_x:max_x].astype(np.float32)
    dist = np.hypot(xx - cx, yy - cy)

    if fill:
        core = np.clip(1.0 - (dist - r) / 1.5, 0.0, 1.0) * alpha
        if glow > 0.1:
            halo = np.exp(-0.5 * (np.maximum(0.0, dist - r) / glow) ** 2) * 0.5 * alpha
            strength = np.clip(core + halo, 0.0, 1.0)[..., None]
        else:
            strength = core[..., None]
    else:
        d_ring = np.abs(dist - r)
        core = np.clip(1.0 - (d_ring - thickness * 0.5) / 1.4, 0.0, 1.0) * alpha
        if glow > 0.1:
            halo = np.exp(-0.5 * (d_ring / glow) ** 2) * 0.4 * alpha
            strength = np.clip(core + halo, 0.0, 1.0)[..., None]
        else:
            strength = core[..., None]

    col = np.array(color, dtype=np.float32)
    region = canvas[min_y:max_y, min_x:max_x]
    canvas[min_y:max_y, min_x:max_x] = region + (col - region) * strength


def draw_rect_fill(canvas, cx, cy, rw, rh, color, alpha=1.0, glow=0.0):
    pad = int(max(rw, rh) * 0.5 + glow * 2.5 + 4)
    min_x = max(0, int(cx - pad))
    max_x = min(W, int(cx + pad) + 1)
    min_y = max(0, int(cy - pad))
    max_y = min(H, int(cy + pad) + 1)
    if min_x >= max_x or min_y >= max_y:
        return

    yy, xx = np.mgrid[min_y:max_y, min_x:max_x].astype(np.float32)
    dx = np.maximum(np.abs(xx - cx) - rw * 0.5, 0.0)
    dy = np.maximum(np.abs(yy - cy) - rh * 0.5, 0.0)
    dist = np.hypot(dx, dy)

    core = np.clip(1.0 - dist / 1.4, 0.0, 1.0) * alpha
    if glow > 0.1:
        halo = np.exp(-0.5 * (dist / glow) ** 2) * 0.45 * alpha
        strength = np.clip(core + halo, 0.0, 1.0)[..., None]
    else:
        strength = core[..., None]

    col = np.array(color, dtype=np.float32)
    region = canvas[min_y:max_y, min_x:max_x]
    canvas[min_y:max_y, min_x:max_x] = region + (col - region) * strength


def bezier_point(p0, p1, p2, t):
    u = 1.0 - t
    x = u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0]
    y = u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1]
    return x, y


def render_video(raw_out_path: str) -> None:
    os.makedirs(os.path.dirname(raw_out_path), exist_ok=True)
    # Precompute normalized screen coordinate grid for smooth aurora background
    yy_full, xx_full = np.mgrid[0:H, 0:W].astype(np.float32)
    nx = xx_full / W
    ny = yy_full / H

    # Deterministic floating ambient dust particles
    rng = np.random.default_rng(2026)
    dust_x = rng.uniform(0.05, 0.95, 36) * W
    dust_y = rng.uniform(0.08, 0.92, 36) * H
    dust_sp = rng.uniform(12.0, 32.0, 36)
    dust_sz = rng.uniform(1.5, 3.8, 36)
    dust_ph = rng.uniform(0.0, math.tau, 36)

    # Celebratory rising emerald/gold sparks for Act 3
    spark_ang = rng.uniform(-math.pi * 0.85, -math.pi * 0.15, 22)
    spark_spd = rng.uniform(80.0, 210.0, 22)
    spark_col = [
        (16, 185, 129) if i % 2 == 0 else (245, 190, 59) for i in range(22)
    ]

    with open(raw_out_path, "wb") as f:
        for frame_idx in range(TOTAL_FRAMES):
            t = frame_idx / FPS

            # 1. Atmospheric Deep Aubergine -> Cobalt -> Gold drifting aurora canvas
            bg = np.zeros((H, W, 3), dtype=np.float32)
            bg[..., 0] = 16.0 + ny * 8.0
            bg[..., 1] = 8.0 + ny * 6.0
            bg[..., 2] = 22.0 + (1.0 - ny) * 18.0

            # Drifting soft luminous aurora blobs
            a1x = 0.25 + 0.08 * math.sin(t * 0.65)
            a1y = 0.34 + 0.06 * math.cos(t * 0.5)
            g1 = np.exp(-((nx - a1x) ** 2 + (ny - a1y) ** 2) / 0.095)
            bg[..., 0] += g1 * 24.0
            bg[..., 1] += g1 * 56.0
            bg[..., 2] += g1 * 185.0

            a2x = 0.74 + 0.07 * math.cos(t * 0.55)
            a2y = 0.44 + 0.07 * math.sin(t * 0.6)
            g2 = np.exp(-((nx - a2x) ** 2 + (ny - a2y) ** 2) / 0.11)
            bg[..., 0] += g2 * 138.0
            bg[..., 1] += g2 * 44.0
            bg[..., 2] += g2 * 108.0

            # Subtle horizon ground plane perspective glow
            horizon_y = 505.0
            ground_fade = np.clip((yy_full - horizon_y) / 190.0, 0.0, 1.0)
            bg[..., 0] += ground_fade * 14.0
            bg[..., 1] += ground_fade * 12.0
            bg[..., 2] += ground_fade * 26.0

            # Perspective blueprint lines receding softly
            grid_alpha = 0.18 * (0.65 + 0.35 * math.sin(t * 0.5))
            draw_segment(bg, 80, horizon_y, W - 80, horizon_y, (190, 180, 215), thickness=1.5, alpha=grid_alpha + 0.12)
            for gx in range(-5, 6):
                bx_top = W * 0.5 + gx * 95.0
                bx_bot = W * 0.5 + gx * 220.0
                draw_segment(bg, bx_top, horizon_y, bx_bot, H, (140, 165, 255), thickness=1.0, alpha=grid_alpha * 0.45)

            # Floating ambient luminous dust particles
            for i in range(36):
                py = (dust_y[i] - t * dust_sp[i]) % H
                px = dust_x[i] + math.sin(t * 1.1 + dust_ph[i]) * 18.0
                al = 0.25 + 0.25 * math.sin(t * 2.2 + dust_ph[i])
                col = (245, 190, 59) if i % 3 == 0 else (130, 165, 255)
                draw_circle(bg, px, py, dust_sz[i], col, alpha=al, fill=True, glow=dust_sz[i] * 2.2)

            # House center position shifts smoothly from right (Acts 1-3) to center (Act 4)
            shift_p = ease_in_out_cubic((t - 5.15) / 1.15)
            hx = 830.0 * (1.0 - shift_p) + 640.0 * shift_p
            hy_base = horizon_y

            # Act 1 (0.0-1.8s): Architectural Home assembles with spring scale
            build_p = ease_out_back(t / 1.25)
            h_scale = 0.85 + 0.15 * min(1.12, build_p)
            draw_p = ease_out_cubic(t / 1.15)
            hw = 108.0 * h_scale
            hh = 116.0 * h_scale
            roof_h = 84.0 * h_scale

            # Home vertices
            bl = (hx - hw, hy_base)
            br = (hx + hw, hy_base)
            tl = (hx - hw, hy_base - hh)
            tr = (hx + hw, hy_base - hh)
            apex = (hx, hy_base - hh - roof_h)

            # Ground shadow halo under house
            draw_circle(bg, hx, hy_base + 4, 128 * h_scale, (0, 0, 0), alpha=0.22 * draw_p, fill=True)

            # Walls draw smoothly
            roof_color = (249, 248, 246) if t < 3.6 else (255, 250, 238)
            wall_glow = 6.0 if t >= 3.6 else 3.5

            if draw_p > 0.02:
                # Floor base
                p_base = min(1.0, draw_p * 1.4)
                draw_segment(bg, bl[0], bl[1], bl[0] + (br[0] - bl[0]) * p_base, br[1], roof_color, thickness=4.0, alpha=0.95, glow=wall_glow)
            if draw_p > 0.18:
                p_wall = clamp((draw_p - 0.18) / 0.45)
                draw_segment(bg, bl[0], bl[1], tl[0], bl[1] + (tl[1] - bl[1]) * p_wall, roof_color, thickness=4.0, alpha=0.95, glow=wall_glow)
                draw_segment(bg, br[0], br[1], tr[0], br[1] + (tr[1] - br[1]) * p_wall, roof_color, thickness=4.0, alpha=0.95, glow=wall_glow)
            if draw_p > 0.48:
                p_roof = clamp((draw_p - 0.48) / 0.45)
                # Eaves overhang
                el_x, el_y = tl[0] - 24 * h_scale, tl[1] + 6 * h_scale
                er_x, er_y = tr[0] + 24 * h_scale, tr[1] + 6 * h_scale
                draw_segment(bg, el_x, el_y, el_x + (apex[0] - el_x) * p_roof, el_y + (apex[1] - el_y) * p_roof, roof_color, thickness=5.0, alpha=1.0, glow=wall_glow + 1.5)
                draw_segment(bg, er_x, er_y, er_x + (apex[0] - er_x) * p_roof, er_y + (apex[1] - er_y) * p_roof, roof_color, thickness=5.0, alpha=1.0, glow=wall_glow + 1.5)

            # Warm sunlit windows ignite in Act 3 (t >= 3.55)
            lit_p = ease_out_cubic((t - 3.55) / 0.7)
            win_col = (
                int(95 + 150 * lit_p),
                int(85 + 108 * lit_p),
                int(130 - 65 * lit_p),
            )
            win_glow = 1.5 + lit_p * 14.0
            win_alpha = clamp((t - 0.55) / 0.5)
            if win_alpha > 0.01:
                draw_rect_fill(bg, hx - 54 * h_scale, hy_base - 66 * h_scale, 36 * h_scale, 34 * h_scale, win_col, alpha=win_alpha * 0.92, glow=win_glow)
                draw_rect_fill(bg, hx + 54 * h_scale, hy_base - 66 * h_scale, 36 * h_scale, 34 * h_scale, win_col, alpha=win_alpha * 0.92, glow=win_glow)
                # Center arched doorway
                door_col = (34, 68, 255) if t < 3.6 else (16, 185, 129)
                draw_rect_fill(bg, hx, hy_base - 30 * h_scale, 38 * h_scale, 60 * h_scale, door_col, alpha=win_alpha * 0.85, glow=4.5 + lit_p * 6.0)

            # Act 1 pulsing alert beacon inside gable apex
            apex_beacon_y = hy_base - hh - roof_h * 0.42
            if t < 3.6:
                pulse_r = 16.0 + 18.0 * ((t * 1.4) % 1.0)
                pulse_a = 1.0 - ((t * 1.4) % 1.0)
                draw_circle(bg, hx, apex_beacon_y, pulse_r, (245, 190, 59), alpha=pulse_a * 0.75 * draw_p, fill=False, thickness=2.0, glow=5.0)
                draw_circle(bg, hx, apex_beacon_y, 8.5, (245, 190, 59), alpha=draw_p, fill=True, glow=10.0)

            # Act 2 (1.6-3.6s): Specialist Dispatch Orb launches along curved Bezier route
            if 1.5 <= t <= 3.75:
                p0 = (260.0, horizon_y - 12.0)
                p1 = (500.0, 125.0)
                p2 = (hx, apex_beacon_y)

                # Origin verified hub pin
                hub_fade = clamp((t - 1.5) / 0.35) * (1.0 - clamp((t - 3.35) / 0.4))
                draw_circle(bg, p0[0], p0[1], 14.0, (34, 68, 255), alpha=hub_fade, fill=True, glow=16.0)
                draw_circle(bg, p0[0], p0[1], 24.0 + 14.0 * ((t * 1.6) % 1.0), (34, 68, 255), alpha=hub_fade * 0.5, fill=False, thickness=1.8)

                flight_t = ease_in_out_cubic((t - 1.75) / 1.8)
                # Glowing route comet trail
                for step in range(18):
                    st = max(0.0, flight_t - step * 0.025)
                    if st <= 0.0:
                        continue
                    sx, sy = bezier_point(p0, p1, p2, st)
                    fade = (1.0 - step / 18.0)
                    col = (34, 68, 255) if step > 6 else (245, 190, 59)
                    draw_circle(bg, sx, sy, 3.0 + 5.5 * fade, col, alpha=fade * 0.85, fill=True, glow=6.0 * fade)

                ox, oy = bezier_point(p0, p1, p2, flight_t)
                draw_circle(bg, ox, oy, 11.0, (255, 255, 255), alpha=1.0, fill=True, glow=18.0)

            # Act 3 (3.55-5.6s): Arrival Shockwave, Emerald Verified Keystone & Rising Sparks
            if t >= 3.55:
                impact_dt = t - 3.55
                # Expanding arrival shockwave
                if impact_dt < 1.35:
                    sr = 12.0 + ease_out_cubic(impact_dt / 1.35) * 210.0
                    sa = (1.0 - impact_dt / 1.35) * 0.85
                    draw_circle(bg, hx, apex_beacon_y, sr, (16, 185, 129), alpha=sa, fill=False, thickness=3.0, glow=8.0)

                # Emerald verified keystone medallion
                draw_circle(bg, hx, apex_beacon_y, 18.0 * ease_out_back(min(1.0, impact_dt / 0.45)), (16, 185, 129), alpha=1.0, fill=True, glow=16.0)
                # Crisp white checkmark inside medallion
                chk_p = ease_out_cubic(min(1.0, (impact_dt - 0.12) / 0.35))
                if chk_p > 0.05:
                    c0 = (hx - 7.5, apex_beacon_y + 0.5)
                    c1 = (hx - 2.0, apex_beacon_y + 6.0)
                    c2 = (hx + 8.5, apex_beacon_y - 5.5)
                    p1_seg = min(1.0, chk_p * 2.0)
                    draw_segment(bg, c0[0], c0[1], c0[0] + (c1[0] - c0[0]) * p1_seg, c0[1] + (c1[1] - c0[1]) * p1_seg, (255, 255, 255), thickness=3.2, alpha=1.0)
                    if chk_p > 0.5:
                        p2_seg = (chk_p - 0.5) * 2.0
                        draw_segment(bg, c1[0], c1[1], c1[0] + (c2[0] - c1[0]) * p2_seg, c1[1] + (c2[1] - c1[1]) * p2_seg, (255, 255, 255), thickness=3.2, alpha=1.0)

                # Celebratory sparks bursting upward
                if impact_dt < 1.9:
                    for i in range(22):
                        spx = hx + math.cos(spark_ang[i]) * spark_spd[i] * impact_dt
                        spy = apex_beacon_y + math.sin(spark_ang[i]) * spark_spd[i] * impact_dt + 95.0 * (impact_dt ** 2)
                        sal = max(0.0, 1.0 - impact_dt / 1.7)
                        draw_circle(bg, spx, spy, 2.8 * sal + 0.8, spark_col[i], alpha=sal, fill=True, glow=4.0 * sal)

            # Act 4 (5.2-7.2s): Serene Orbital Harmony Rings around centered home
            if t >= 5.1:
                op = ease_out_cubic((t - 5.1) / 0.85)
                cy_ring = hy_base - hh * 0.65
                draw_circle(bg, hx, cy_ring, 185.0 + math.sin(t * 2.2) * 5.0, (245, 190, 59), alpha=0.35 * op, fill=False, thickness=1.8, glow=6.0)
                draw_circle(bg, hx, cy_ring, 230.0 + math.cos(t * 1.8) * 6.0, (34, 68, 255), alpha=0.28 * op, fill=False, thickness=1.4, glow=5.0)
                for k in range(3):
                    ang = t * 1.35 + k * (math.tau / 3.0)
                    ox = hx + math.cos(ang) * 185.0
                    oy = cy_ring + math.sin(ang) * 185.0
                    draw_circle(bg, ox, oy, 5.5, (245, 190, 59) if k % 2 == 0 else (16, 185, 129), alpha=0.92 * op, fill=True, glow=10.0)

            # Soft cinematic fade in (first 0.35s) & gentle dip out (last 0.4s)
            fade_in = clamp(t / 0.35)
            fade_out = clamp((DURATION - t) / 0.35)
            master = min(fade_in, fade_out)
            frame = np.clip(bg * master, 0, 255).astype(np.uint8)
            f.write(frame.tobytes())

    size = os.path.getsize(raw_out_path)
    print(f"[Mender Motion] Rendered {TOTAL_FRAMES} animated frames -> {raw_out_path} ({size} bytes)")


if __name__ == "__main__":
    out_file = sys.argv[1] if len(sys.argv) > 1 else "mender-story.raw"
    render_video(out_file)
