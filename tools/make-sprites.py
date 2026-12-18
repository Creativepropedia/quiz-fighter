#!/usr/bin/env python3
"""把 GPT/画师给的原始动作条（一排帧）处理成游戏用的素材：
抠掉洋红背景 → 按脚底对齐 → 统一大小 → 输出到 characters/<id>/ 并写入 character.json 的 sprite 设定。

用法：python3 tools/make-sprites.py tools/my-hero.spec.json
需要：pip install pillow numpy scipy

spec 例子：
{
  "id": "penny",
  "raw": "raw/penny",                       # 原始图所在文件夹
  "sheets": {                               # 每个动作：文件名、帧数、scale（微调大小，1 = 不缩放）
    "idle":    {"file": "idle.png",    "frames": 6},
    "dash":    {"file": "dash.png",    "frames": 6},
    "punch":   {"file": "punch.png",   "frames": 5},
    "kick":    {"file": "kick.png",    "frames": 6},
    "special": {"file": "special.png", "frames": 10, "scale": 1.6},
    "hit":     {"file": "hit.png",     "frames": 3,  "scale": 0.8},
    "down":    {"file": "down.png",    "frames": 7,  "scale": 1.5},
    "whiff":   {"file": "whiff.png",   "frames": 4,  "scale": 0.8},
    "win":     {"file": "win.png",     "frames": 6},
    "intro":   {"file": "intro.png",   "frames": 8}      # 出场动作，可选；没有就不播放
  }
}
portrait（可选）：{"file": "设定图.png", "box": [x0,y0,x1,y1]}，从设定图里切大头照（宽:高 = 1.25，头发要完整），输出 210x168。
cuts（可选）：帧和帧连在一起时（例如火球碰到下一帧），手动写每帧的切线 x 坐标，共 帧数+1 个，如 [0,209,...,图片宽度]。
scale 怎么调：看输出的 preview.png，各动作里角色的大小要和 idle 差不多；偏大就调小，偏小就调大。
原始图的背景是洋红色(#FF00FF)或已经透明都可以。脚的位置不用完全对齐，工具会自动对齐。
"""
import json, sys, io, os
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

H, BASE_W, PAD, DOWNSCALE, REAR = 560, 384, 12, 0.6, -158   # 与引擎和 idle 的站位对应，不要改
ACTIONS = {  # 动作名 -> (文件, 总帧数来自 sheets, 起始帧, 帧数, 时长秒, 模式)；launch/ko 共用 down.png
    'idle': ('idle', None, None, .85, 'pingpong'), 'dash': ('dash', None, None, .5, 'loop'),
    'punch': ('punch', None, None, .6, 'once'), 'kick': ('kick', None, None, .65, 'once'),
    'special': ('special', None, None, .65, 'once'), 'hit': ('hit', None, None, .4, 'once'),
    'launch': ('down', 0, 4, .56, 'once'), 'ko': ('down', 4, 3, .4, 'once'),
    'whiff': ('whiff', None, None, .65, 'once'), 'win': ('win', None, None, .8, 'pingpong'), 'intro': ('intro', None, None, .9, 'once'),
}
POSES = {'guard': 'idle', 'dash': 'dash', 'jab': 'punch', 'kick': 'kick', 'special': 'special', 'hurt': 'hit',
         'launch': 'launch', 'ko': 'ko', 'miss': 'whiff', 'win': 'win', 'intro': 'intro'}

def load(path):
    im = Image.open(path).convert('RGBA'); a = np.array(im)
    if (a[..., 3] < 255).mean() < 0.01:              # 不透明 → 按洋红抠背景
        r, g, b = [a[..., i].astype(int) for i in range(3)]
        loose = np.minimum(r, b) - g > 45; strict = (r > 200) & (b > 200) & (g < 80)           # 洋红边缘 / 纯洋红背景
        bg = strict | (loose & ndi.binary_dilation(strict, iterations=3))                       # 抠纯洋红背景 + 它旁边 3 像素内的洋红边缘；粉红衣服离纯洋红远，不会被抠
        a[..., 3] = np.where(bg, 0, 255).astype(np.uint8)
    lab, n = ndi.label(a[..., 3] > 0)                 # 去掉小杂点
    if n:
        sz = ndi.sum(np.ones_like(lab), lab, range(1, n + 1)); keep = [i + 1 for i, v in enumerate(sz) if v >= 60]
        a[..., 3] = np.where(np.isin(lab, keep), a[..., 3], 0)
    return a

def split(a, n):                                      # 在每个等分点附近找最空的一列当切线
    cols = (a[..., 3] > 128).sum(axis=0); W = a.shape[1]; cw = W / n; cuts = [0]
    for i in range(1, n):
        c = int(i * cw); lo, hi = int(c - cw * .35), int(c + cw * .35); seg = cols[lo:hi]
        idx = np.where(seg == seg.min())[0]; cuts.append(lo + int(idx[len(idx) // 2]))
    return cuts + [W]

def build(a, n, scale, lying, cuts=None):
    fg = a[..., 3] > 128; c = cuts or split(a, n); info = []; own = None
    if cuts:                                           # 手动切线：连在一起的火球等按「整块」归属于中心落在哪一格的那一帧，不会被切断
        lab, m = ndi.label(ndi.binary_dilation(fg, iterations=4)); cx = ndi.center_of_mass(np.ones_like(lab), lab, range(1, m + 1))
        own = np.array([-1] + [int(np.searchsorted(c, x[1]) - 1) for x in cx])[lab]
    for i in range(n):
        lo, hi = (0, a.shape[1]) if own is not None else (c[i], c[i + 1])
        sub = (fg & (own == i))[:, lo:hi] if own is not None else fg[:, lo:hi]; ys = np.where(sub.any(axis=1))[0]; xs = np.where(sub.any(axis=0))[0]
        y0, y1 = ys.min(), ys.max(); low = sub[y1 - int((y1 - y0) * .1):y1 + 1]
        info.append(dict(x0=xs.min() + lo, x1=xs.max() + lo, y0=y0, y1=y1, back=np.where(low.any(axis=0))[0].min() + lo, nom=(i + .5) * a.shape[1] / n))
    ground = float(np.percentile([d['y1'] for d in info], 75))
    for d in info:
        d['ox'] = scale * (d['x0'] - d['nom']) if lying else scale * (d['x0'] - d['back']) + REAR
        d['oy'] = H - PAD - scale * (ground - d['y0'])
    left = min(d['ox'] for d in info); right = max(d['ox'] + scale * (d['x1'] - d['x0'] + 1) for d in info)
    Wc = int(max(BASE_W, 2 * (max(abs(left), abs(right)) + 8))); Wc += Wc % 2
    cw, ch = int(Wc * DOWNSCALE), int(H * DOWNSCALE); strip = Image.new('RGBA', (cw * n, ch))
    for k, d in enumerate(info):
        src = a if own is None else np.where((own == k)[..., None], a, 0).astype(np.uint8); fr = Image.fromarray(src[d['y0']:d['y1'] + 1, d['x0']:d['x1'] + 1]); fr = fr.resize((max(1, round(fr.width * scale)), max(1, round(fr.height * scale))), Image.LANCZOS)
        cell = Image.new('RGBA', (Wc, H)); cell.alpha_composite(fr, (int(round(Wc / 2 + d['ox'])), int(round(d['oy']))))
        if d['oy'] < 0: print('  ! 角色顶部超出格子，请把 scale 调小')
        strip.paste(cell.resize((cw, ch), Image.LANCZOS), (k * cw, 0))
    return strip, Wc / BASE_W

def main(spec_path):
    spec = json.load(open(spec_path)); root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    out = os.path.join(root, 'characters', spec['id']); os.makedirs(out, exist_ok=True); raw = spec['raw']; strips = {}; meta = {}
    for name, s in spec['sheets'].items():
        strip, ratio = build(load(os.path.join(raw, s['file'])), s['frames'], s.get('scale', 1), name == 'down', s.get('cuts'))
        q = strip.quantize(colors=128, method=Image.FASTOCTREE, dither=Image.NONE); q.save(os.path.join(out, name + '.png'), optimize=True)
        strips[name] = strip; meta[name] = (s['frames'], round(ratio, 4)); print(name, s['frames'], '帧', 'ratio', round(ratio, 2))
    actions = {}
    for act, (sheet, frm, cnt, dur, mode) in ACTIONS.items():
        if sheet not in meta: continue
        n, ratio = meta[sheet]; d = {'file': sheet + '.png', 'frames': n, 'ratio': ratio, 'dur': dur, 'mode': mode}
        if frm is not None: d.update({'from': frm, 'count': cnt})
        actions[act] = d
    pt = spec.get('portrait')                           # 头像：优先用设定图里的大头照（file + box=[x0,y0,x1,y1]），否则退回待机第一帧
    if pt:
        im = Image.fromarray(load(os.path.join(raw, pt['file']))).crop(pt['box']).resize((210, 168), Image.LANCZOS)
        im.quantize(colors=96, method=Image.FASTOCTREE, dither=Image.NONE).save(os.path.join(out, 'portrait.png'), optimize=True)
    elif 'idle' in strips:                                # 头像：待机第一帧的上半身
        f = strips['idle']; cw = f.width // spec['sheets']['idle']['frames']
        top = max(0, f.crop((0, 0, cw, f.height)).getchannel('A').getbbox()[1] - int(cw * .03))   # 从头顶（含头发）往下切
        f.crop((int(cw * .04), top, int(cw * .96), top + int(cw * .92 / 1.25))).convert('RGBA').quantize(colors=96, method=Image.FASTOCTREE, dither=Image.NONE).save(os.path.join(out, 'portrait.png'), optimize=True)
    cj = os.path.join(out, 'character.json'); data = json.load(open(cj)) if os.path.exists(cj) else {}
    data['sprite'] = {'scale': round(H / 480, 5), 'poses': POSES, 'actions': actions}
    json.dump(data, open(cj, 'w'), ensure_ascii=False, indent=1); print('已写入', cj)
    names = list(strips); W = max(s.width for s in strips.values()); tot = sum(s.height for s in strips.values())
    pv = Image.new('RGBA', (W, tot), (40, 40, 70, 255)); y = 0
    for k in names: pv.alpha_composite(strips[k], (0, y)); y += strips[k].height
    pv.convert('RGB').save(os.path.join(out, 'preview.png')); print('预览图：', os.path.join(out, 'preview.png'), '（检查后可删除）')

if __name__ == '__main__':
    main(sys.argv[1]) if len(sys.argv) == 2 else print(__doc__)
