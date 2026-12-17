#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Sprite Anim Checker
도트(픽셀아트) 스프라이트 시트 애니메이션 확인 도구

- WASD / 방향키로 캐릭터를 움직이며 정면/좌측/우측/후면 아이들·걷기 애니 확인
- 공격, 점프 등 커스텀 애니메이션을 단축키로 재생
- 선택 애니메이션 / 실시간 녹화 결과를 GIF로 내보내기
"""
import sys
import os
import json
import math
import re
import uuid
from dataclasses import dataclass, asdict, fields

from PIL import Image

from PySide6.QtCore import Qt, QTimer, QElapsedTimer, QRectF, QPointF, QObject, QEvent, Signal, QSize
from PySide6.QtGui import (QImage, QPixmap, QPainter, QColor, QPen, QBrush, QFont, QIcon,
                           QKeySequence, QAction)
from PySide6.QtWidgets import (
    QApplication, QMainWindow, QWidget, QFrame, QLabel, QPushButton, QVBoxLayout, QHBoxLayout,
    QGridLayout, QFormLayout, QSplitter, QListWidget, QListWidgetItem, QLineEdit, QSpinBox,
    QDoubleSpinBox, QCheckBox, QComboBox, QFileDialog, QMessageBox, QScrollArea, QDialog,
    QDialogButtonBox, QColorDialog, QMenu, QAbstractSpinBox, QSizePolicy, QStatusBar,
)

APP_NAME = "Sprite Anim Checker"
APP_VERSION = "1.0.0"
PROJECT_EXT = ".sacproj"

DIRS = ["down", "left", "right", "up"]
DIR_KO = {"down": "정면", "left": "좌측", "right": "우측", "up": "후면", "any": "모든 방향"}
KIND_KO = {"idle": "아이들", "walk": "걷기", "custom": "커스텀"}

MOVE_KEYS = {
    Qt.Key.Key_W: "up", Qt.Key.Key_Up: "up",
    Qt.Key.Key_S: "down", Qt.Key.Key_Down: "down",
    Qt.Key.Key_A: "left", Qt.Key.Key_Left: "left",
    Qt.Key.Key_D: "right", Qt.Key.Key_Right: "right",
}
DIR_VEC = {"up": (0, -1), "down": (0, 1), "left": (-1, 0), "right": (1, 0)}
RESERVED_KEYS = set(MOVE_KEYS) | {Qt.Key.Key_Shift, Qt.Key.Key_Control, Qt.Key.Key_Alt,
                                  Qt.Key.Key_Meta, Qt.Key.Key_Escape, Qt.Key.Key_Tab}

REC_FPS = 25                 # 녹화 프레임레이트 (GIF 40ms)
REC_MAX_SECONDS = 30
REC_MEMORY_BUDGET = 350_000_000  # bytes

# ── 색상 ──────────────────────────────────────────────────────────────
C_PRIMARY = "#2F6FED"
C_PRIMARY_DARK = "#1F55C9"
C_ACCENT = "#FF9F1C"
C_TEXT = "#1E2A3B"
C_MUTED = "#6B7A90"
C_BORDER = "#D9E3F2"

BG_MODES = [("체크 (밝게)", "checker_light"), ("체크 (어둡게)", "checker_dark"), ("단색", "solid")]


def resource_path(rel):
    base = getattr(sys, "_MEIPASS", os.path.dirname(os.path.abspath(__file__)))
    return os.path.join(base, rel)


# ── 이미지 변환 유틸 ───────────────────────────────────────────────────
def pil_to_qimage(im):
    im = im.convert("RGBA")
    data = im.tobytes("raw", "RGBA")
    q = QImage(data, im.width, im.height, im.width * 4, QImage.Format.Format_RGBA8888)
    return q.copy()


def qimage_to_pil(q):
    q = q.convertToFormat(QImage.Format.Format_RGBA8888)
    w, h = q.width(), q.height()
    buf = bytes(q.constBits())
    return Image.frombuffer("RGBA", (w, h), buf, "raw", "RGBA", q.bytesPerLine(), 1).copy()


def save_gif(frames, path, duration_ms, transparent=True, bg=(255, 255, 255), loop=True):
    """frames: PIL RGBA 이미지 리스트"""
    out = []
    for im in frames:
        im = im.convert("RGBA")
        if transparent:
            mask = im.getchannel("A").point(lambda a: 255 if a < 128 else 0)
            p = im.convert("RGB").quantize(colors=255, method=Image.Quantize.MEDIANCUT,
                                           dither=Image.Dither.NONE)
            pal = (p.getpalette() or [])[:765]
            pal += [0] * (768 - len(pal))
            p.putpalette(pal)
            p.paste(255, mask=mask)
        else:
            base = Image.new("RGBA", im.size, tuple(bg) + (255,))
            base.alpha_composite(im)
            p = base.convert("RGB").quantize(colors=256, method=Image.Quantize.MEDIANCUT,
                                             dither=Image.Dither.NONE)
        out.append(p)
    if not out:
        raise ValueError("내보낼 프레임이 없습니다.")
    kw = dict(save_all=True, append_images=out[1:], duration=duration_ms, optimize=False,
              disposal=2 if transparent else 1)
    if loop:
        kw["loop"] = 0
    if transparent:
        kw["transparency"] = 255
    out[0].save(path, **kw)


def safe_filename(name):
    name = name.replace(" · ", "_").replace(" ", "_")
    name = re.sub(r'[\\/:*?"<>|]+', "_", name).strip("._")
    return name or "anim"


# ── 앱 아이콘 (픽셀아트) ───────────────────────────────────────────────
ICON_PIXELS = [
    "..BBBBBBBBBBBB..",
    ".BBBBBBBBBBBBBB.",
    "BBBBBBBBBBBBBBBB",
    "BBBBBBLLLLBBBBBB",
    "BBBBBLWWWWLBBBBB",
    "BBBBLWWWWWWLBBBB",
    "BBBBWWDWWDWWBBBB",
    "BBBBWWDWWDWWBBBB",
    "BBBBWWWWWWWWBBBB",
    "BBBBWWWOOWWWBBBB",
    "BBBBWWWWWWWWBBBB",
    "BBBBWWWWWWWWBBBB",
    "BBBBWWBWWBWWBBBB",
    "BBBBWBBBBBBWBBBB",
    ".BBBBBBBBBBBBBB.",
    "..BBBBBBBBBBBB..",
]
ICON_COLORS = {"B": (47, 111, 237, 255), "W": (255, 255, 255, 255), "L": (214, 228, 255, 255),
               "D": (24, 52, 120, 255), "O": (255, 159, 28, 255), ".": (0, 0, 0, 0)}


def ensure_ui_assets():
    """QSS에 사용할 화살표/체크 아이콘을 임시 폴더에 생성"""
    import tempfile
    from PIL import ImageDraw
    d = os.path.join(tempfile.gettempdir(), "sprite_anim_checker_ui")
    os.makedirs(d, exist_ok=True)
    S = 64

    def save(name, draw_fn, color):
        im = Image.new("RGBA", (S, S), (0, 0, 0, 0))
        draw_fn(ImageDraw.Draw(im), color)
        im.resize((16, 16), Image.LANCZOS).save(os.path.join(d, name))

    blue = (47, 111, 237, 255)
    save("up.png", lambda g, c: g.polygon([(10, 44), (32, 18), (54, 44)], fill=c), blue)
    save("down.png", lambda g, c: g.polygon([(10, 20), (32, 46), (54, 20)], fill=c), blue)
    save("up_dis.png", lambda g, c: g.polygon([(10, 44), (32, 18), (54, 44)], fill=c), (180, 192, 210, 255))
    save("down_dis.png", lambda g, c: g.polygon([(10, 20), (32, 46), (54, 20)], fill=c), (180, 192, 210, 255))
    save("check.png", lambda g, c: g.line([(12, 33), (27, 47), (53, 17)], fill=c, width=9, joint="curve"),
         (255, 255, 255, 255))
    return d.replace("\\", "/")


def make_icon_image(size=256):
    im = Image.new("RGBA", (16, 16))
    for y, row in enumerate(ICON_PIXELS):
        for x, ch in enumerate(row):
            im.putpixel((x, y), ICON_COLORS[ch])
    return im.resize((size, size), Image.NEAREST)


def write_icon(path="app.ico"):
    make_icon_image(256).save(path, sizes=[(16, 16), (24, 24), (32, 32), (48, 48),
                                           (64, 64), (128, 128), (256, 256)])


# ── 데이터 모델 ────────────────────────────────────────────────────────
@dataclass
class Slot:
    uid: str
    name: str
    kind: str = "custom"        # idle / walk / custom
    direction: str = "any"      # down / left / right / up / any
    path: str = ""
    fw: int = 32
    fh: int = 32
    margin: int = 0
    spacing: int = 0
    row: int = 0
    start: int = 0
    count: int = 0              # 0 = 행 끝까지
    fps: float = 8.0
    loop: bool = True
    pingpong: bool = False
    flip: bool = False
    hotkey: int = 0             # Qt key (커스텀 전용)
    hold: bool = False          # 키를 누르는 동안 반복
    lock_move: bool = True      # 재생 중 이동 잠금


SLOT_FIELDS = {f.name for f in fields(Slot)}


def default_slots():
    out = []
    for kind in ("idle", "walk"):
        for d in DIRS:
            out.append(Slot(uid=f"{kind}_{d}", name=f"{KIND_KO[kind]} · {DIR_KO[d]}", kind=kind,
                            direction=d, fps=4.0 if kind == "idle" else 8.0))
    return out


def grid_dims(im, s):
    fw, fh = max(1, s.fw), max(1, s.fh)
    cols = max(0, (im.width - 2 * s.margin + s.spacing) // (fw + s.spacing))
    rows = max(0, (im.height - 2 * s.margin + s.spacing) // (fh + s.spacing))
    return cols, rows


def frame_indices(s, cols, rows):
    if cols <= 0 or rows <= 0:
        return []
    first = s.row * cols + s.start
    n = s.count if s.count > 0 else max(0, cols - s.start)
    total = cols * rows
    return [i for i in range(first, first + n) if 0 <= i < total]


def frame_rect(s, cols, idx):
    c, r = idx % cols, idx // cols
    return (s.margin + c * (s.fw + s.spacing), s.margin + r * (s.fh + s.spacing), s.fw, s.fh)


class SheetCache:
    """시트 이미지 캐시 + 파일 변경 감지(자동 새로고침)"""

    def __init__(self):
        self._d = {}

    def get(self, path):
        if not path:
            return None
        e = self._d.get(path)
        if e is not None:
            return e[1]
        try:
            mt = os.path.getmtime(path)
        except OSError:
            mt = None
        im = None
        try:
            with Image.open(path) as f:
                f.load()
                im = f.convert("RGBA")
        except Exception:
            im = None
        self._d[path] = (mt, im)
        return im

    def poll(self):
        changed = False
        for p, (mt, _) in list(self._d.items()):
            try:
                cur = os.path.getmtime(p)
            except OSError:
                cur = None
            if cur != mt:
                del self._d[p]
                changed = True
        return changed


class Project:
    def __init__(self):
        self.slots = default_slots()
        self.cache = SheetCache()
        self._frames = {}
        self.path = None
        self.dirty = False
        self.settings = self.default_settings()

    @staticmethod
    def default_settings():
        return dict(zoom=4, speed=60, bg="checker_light", bg_color="#2B3445",
                    mirror_right=True, grid=False, shadow=True, overlay=True)

    # 조회
    def slot(self, uid):
        for s in self.slots:
            if s.uid == uid:
                return s
        return None

    def find(self, kind, direction):
        for s in self.slots:
            if s.kind == kind and s.direction == direction:
                return s
        return None

    def sheet(self, s):
        return self.cache.get(s.path) if s and s.path else None

    def invalidate(self):
        self._frames.clear()

    def frames(self, s, extra_flip=False):
        """(PIL 프레임들, QImage 프레임들, 시트상의 인덱스들)"""
        if s is None or not s.path:
            return [], [], []
        im = self.sheet(s)
        if im is None:
            return [], [], []
        flip = bool(s.flip) ^ bool(extra_flip)
        sig = (s.path, s.fw, s.fh, s.margin, s.spacing, s.row, s.start, s.count,
               s.pingpong, flip, id(im))
        key = (s.uid, flip)
        e = self._frames.get(key)
        if e and e[0] == sig:
            return e[1]
        cols, rows = grid_dims(im, s)
        idxs = frame_indices(s, cols, rows)
        pil = []
        for i in idxs:
            x, y, w, h = frame_rect(s, cols, i)
            fr = im.crop((x, y, x + w, y + h))
            if flip:
                fr = fr.transpose(Image.FLIP_LEFT_RIGHT)
            pil.append(fr)
        if s.pingpong and len(pil) > 2:
            pil = pil + pil[-2:0:-1]
            idxs = idxs + idxs[-2:0:-1]
        q = [pil_to_qimage(f) for f in pil]
        result = (pil, q, idxs)
        self._frames[key] = (sig, result)
        return result

    def has_frames(self, s):
        return bool(self.frames(s)[1])

    # 저장/불러오기
    def to_dict(self, base_dir):
        slots = []
        for s in self.slots:
            d = asdict(s)
            if s.path and base_dir:
                try:
                    d["path_rel"] = os.path.relpath(s.path, base_dir)
                except ValueError:
                    pass
            slots.append(d)
        return {"app": APP_NAME, "version": APP_VERSION, "settings": self.settings, "slots": slots}

    def load_dict(self, data, base_dir):
        slots = []
        for d in data.get("slots", []):
            path = d.get("path", "")
            rel = d.get("path_rel")
            if rel and base_dir:
                cand = os.path.normpath(os.path.join(base_dir, rel))
                if os.path.exists(cand) or not (path and os.path.exists(path)):
                    path = cand
            d = {k: v for k, v in d.items() if k in SLOT_FIELDS}
            d["path"] = path
            slots.append(Slot(**d))
        # 기본 8개 슬롯 보장
        have = {(s.kind, s.direction) for s in slots}
        base = [s for s in default_slots() if (s.kind, s.direction) not in have]
        self.slots = base + slots
        self.slots.sort(key=lambda s: {"idle": 0, "walk": 1}.get(s.kind, 2))
        st = self.default_settings()
        st.update(data.get("settings", {}))
        self.settings = st
        self.cache = SheetCache()
        self.invalidate()


# ── 미리보기 ──────────────────────────────────────────────────────────
class Preview(QWidget):
    frameChanged = Signal(str, int)          # slot uid, 시트 인덱스
    recordingChanged = Signal(bool)
    recordingTick = Signal(float, int)

    def __init__(self, project, get_selected, parent=None):
        super().__init__(parent)
        self.P = project
        self.get_selected = get_selected
        self.setMinimumSize(380, 300)
        self.setFocusPolicy(Qt.FocusPolicy.StrongFocus)
        self.setSizePolicy(QSizePolicy.Policy.Expanding, QSizePolicy.Policy.Expanding)

        self.pos = None
        self.facing = "down"
        self.moving = False
        self.running = False
        self.held = set()
        self.dir_order = []
        self.action = None
        self.cur_key = None
        self.anim_t = 0.0
        self.current = (None, False, False)  # slot, flip, single
        self.cur_q = None
        self.cur_idx = 0
        self.cur_n = 0
        self.fixed = False
        self._last_emit = None
        self._brush_cache = {}

        self.recording = False
        self.rec_frames = []
        self.rec_acc = 0.0
        self.rec_t = 0.0
        self.rec_track = False
        self.rec_size = (0, 0)
        self.rec_limit = 0

        self.clock = QElapsedTimer()
        self.clock.start()
        self.last_ms = self.clock.elapsed()
        self.timer = QTimer(self)
        self.timer.timeout.connect(self.tick)
        self.timer.start(16)

    # 입력 ---------------------------------------------------------------
    def key_down(self, key):
        if key in MOVE_KEYS:
            self.held.add(key)
            d = MOVE_KEYS[key]
            if d in self.dir_order:
                self.dir_order.remove(d)
            self.dir_order.append(d)
            return True
        if key == Qt.Key.Key_Shift:
            self.held.add(key)
            return True
        s, flip = self.find_action(key)
        if s:
            self.held.add(key)
            self.action = dict(slot=s, flip=flip, key=key, hold=s.hold, lock=s.lock_move)
            self.cur_key = None
            return True
        return False

    def key_up(self, key):
        self.held.discard(key)
        if key in MOVE_KEYS:
            d = MOVE_KEYS[key]
            if not any(MOVE_KEYS[k] == d for k in self.held if k in MOVE_KEYS):
                if d in self.dir_order:
                    self.dir_order.remove(d)

    def clear_keys(self):
        self.held.clear()
        self.dir_order.clear()

    def mousePressEvent(self, e):
        self.setFocus()
        super().mousePressEvent(e)

    def focusOutEvent(self, e):
        super().focusOutEvent(e)

    def reset_position(self):
        self.pos = None

    # 슬롯 결정 ---------------------------------------------------------
    def find_action(self, key):
        P = self.P
        cands = [s for s in P.slots if s.kind == "custom" and s.hotkey == key and P.has_frames(s)]
        if not cands:
            return None, False
        for s in cands:
            if s.direction == self.facing:
                return s, False
        mirror = P.settings.get("mirror_right", True)
        if mirror and self.facing in ("left", "right"):
            other = "left" if self.facing == "right" else "right"
            for s in cands:
                if s.direction == other:
                    return s, True
        for s in cands:
            if s.direction == "any":
                return s, False
        return cands[0], False

    def resolve(self, kind, d, _depth=0):
        P = self.P
        s = P.find(kind, d)
        if s and P.has_frames(s):
            return s, False, False
        if P.settings.get("mirror_right", True) and d in ("left", "right"):
            o = P.find(kind, "left" if d == "right" else "right")
            if o and P.has_frames(o):
                return o, True, False
        if _depth == 0:
            if kind == "idle":
                r = self.resolve("walk", d, 1)
                if r[0]:
                    return r[0], r[1], True     # 걷기 첫 프레임으로 대체
            else:
                r = self.resolve("idle", d, 1)
                if r[0]:
                    return r
        return None, False, False

    # 프레임 진행 -------------------------------------------------------
    def tick(self):
        now = self.clock.elapsed()
        dt = min(0.1, (now - self.last_ms) / 1000.0)
        self.last_ms = now
        self.step(dt)
        if self.recording:
            self.capture(dt)
        self.update()

    def step(self, dt):
        S = self.P.settings
        z = S["zoom"]
        if self.pos is None and self.width() > 0:
            self.pos = [self.width() / 2.0, self.height() / 2.0]

        if self.fixed:
            s = self.get_selected()
            key = ("fixed", s.uid if s else None)
            if key != self.cur_key:
                self.cur_key = key
                self.anim_t = 0.0
            self.current = (s, False, False)
            self.anim_t += dt
            self.update_frame(force_loop=True)
            return

        self.running = Qt.Key.Key_Shift in self.held
        if self.action and self.action["hold"] and self.action["key"] not in self.held:
            self.action = None
            self.cur_key = None
        locked = bool(self.action and self.action["lock"])

        vx = vy = 0
        for d in set(self.dir_order):
            vx += DIR_VEC[d][0]
            vy += DIR_VEC[d][1]
        if self.dir_order and not locked:
            self.facing = self.dir_order[-1]
        self.moving = (vx or vy) and not locked
        if self.moving and self.pos is not None:
            l = math.hypot(vx, vy)
            sp = S["speed"] * z * (2.0 if self.running else 1.0)
            self.pos[0] += vx / l * sp * dt
            self.pos[1] += vy / l * sp * dt
        self.clamp_pos()

        if self.action:
            a = self.action
            key = ("act", a["slot"].uid, a["flip"])
            self.current = (a["slot"], a["flip"], False)
        elif self.moving:
            key = ("walk",)
            self.current = self.resolve("walk", self.facing)
        else:
            key = ("idle", self.facing)
            self.current = self.resolve("idle", self.facing)
        if key != self.cur_key:
            self.cur_key = key
            self.anim_t = 0.0
        self.anim_t += dt * (1.5 if (self.running and self.moving and not self.action) else 1.0)
        finished = self.update_frame()
        if finished:
            self.action = None
            self.cur_key = None

    def clamp_pos(self):
        if self.pos is None:
            return
        z = self.P.settings["zoom"]
        s = self.current[0]
        fw = (s.fw if s else 32) * z
        fh = (s.fh if s else 32) * z
        W, H = self.width(), self.height()
        hw, hh = fw / 2.0, fh / 2.0
        self.pos[0] = W / 2.0 if W < fw else min(max(self.pos[0], hw), W - hw)
        self.pos[1] = H / 2.0 if H < fh else min(max(self.pos[1], hh), H - hh)

    def update_frame(self, force_loop=False):
        s, flip, single = self.current
        finished = False
        if not s:
            self.cur_q, self.cur_n, self.cur_idx = None, 0, 0
            return False
        _, q, idxs = self.P.frames(s, flip)
        if not q:
            self.cur_q, self.cur_n, self.cur_idx = None, 0, 0
            return bool(self.action)
        n = len(q)
        raw = int(self.anim_t * max(0.1, s.fps))
        if single:
            idx = 0
        elif self.action and s is self.action["slot"] and not force_loop:
            if self.action["hold"]:
                idx = raw % n
            else:
                if raw >= n:
                    finished = True
                idx = min(raw, n - 1)
        elif s.loop or force_loop:
            idx = raw % n
        else:
            idx = min(raw, n - 1)
        self.cur_q, self.cur_n, self.cur_idx = q[idx], n, idx
        em = (s.uid, idxs[idx])
        if em != self._last_emit:
            self._last_emit = em
            self.frameChanged.emit(s.uid, idxs[idx])
        return finished

    # 그리기 -------------------------------------------------------------
    def bg_brush(self):
        S = self.P.settings
        mode = S["bg"]
        key = (mode, S["bg_color"])
        b = self._brush_cache.get(key)
        if b:
            return b
        if mode == "solid":
            b = QBrush(QColor(S["bg_color"]))
        else:
            c1, c2 = (("#F3F6FB", "#E3E9F3") if mode == "checker_light" else ("#2A3242", "#232A38"))
            t = 16
            pm = QPixmap(t * 2, t * 2)
            pm.fill(QColor(c1))
            p = QPainter(pm)
            p.fillRect(0, 0, t, t, QColor(c2))
            p.fillRect(t, t, t, t, QColor(c2))
            p.end()
            b = QBrush(pm)
        self._brush_cache = {key: b}
        return b

    def bg_is_dark(self):
        S = self.P.settings
        if S["bg"] == "checker_dark":
            return True
        if S["bg"] == "solid":
            return QColor(S["bg_color"]).lightness() < 128
        return False

    def paintEvent(self, e):
        p = QPainter(self)
        self.draw_scene(p, QRectF(self.rect()), self.P.settings["overlay"])
        p.end()

    def draw_scene(self, p, view, overlay):
        S = self.P.settings
        z = S["zoom"]
        p.fillRect(view, self.bg_brush())
        s = self.current[0]
        dark = self.bg_is_dark()

        if S["grid"]:
            gw = (s.fw if s else 32) * z
            gh = (s.fh if s else 32) * z
            pen = QPen(QColor(255, 255, 255, 40) if dark else QColor(47, 111, 237, 45))
            pen.setWidth(1)
            p.setPen(pen)
            x = math.floor(view.left() / gw) * gw
            while x <= view.right():
                p.drawLine(QPointF(x, view.top()), QPointF(x, view.bottom()))
                x += gw
            y = math.floor(view.top() / gh) * gh
            while y <= view.bottom():
                p.drawLine(QPointF(view.left(), y), QPointF(view.right(), y))
                y += gh

        if self.pos is None:
            return
        cx, cy = self.pos
        if self.cur_q is not None:
            w, h = self.cur_q.width() * z, self.cur_q.height() * z
            x = round(cx - w / 2.0)
            y = round(cy - h / 2.0)
            if S["shadow"]:
                p.setPen(Qt.PenStyle.NoPen)
                p.setBrush(QColor(0, 0, 0, 55))
                sw, sh = w * 0.5, max(3.0, h * 0.1)
                p.drawEllipse(QRectF(cx - sw / 2, y + h - sh * 0.9, sw, sh))
            p.setRenderHint(QPainter.RenderHint.SmoothPixmapTransform, False)
            p.drawImage(QRectF(x, y, w, h), self.cur_q)
        else:
            w = h = 32 * z
            pen = QPen(QColor(255, 255, 255, 120) if dark else QColor(47, 111, 237, 140))
            pen.setStyle(Qt.PenStyle.DashLine)
            pen.setWidth(2)
            p.setPen(pen)
            p.setBrush(Qt.BrushStyle.NoBrush)
            r = QRectF(cx - w / 2, cy - h / 2, w, h)
            p.drawRoundedRect(r, 8, 8)
            f = QFont(p.font())
            f.setPointSize(max(10, int(8 * z / 2)))
            f.setBold(True)
            p.setFont(f)
            p.drawText(r, Qt.AlignmentFlag.AlignCenter, "?")

        if overlay:
            self.draw_overlay(p, view)

    def draw_overlay(self, p, view):
        s, flip, single = self.current
        lines = []
        if self.fixed:
            lines.append("선택 애니 고정 재생")
        if s:
            nm = s.name + ("  (반전)" if flip else "") + ("  (첫 프레임 대체)" if single else "")
            lines.append(nm)
            if self.cur_n:
                lines.append(f"프레임 {self.cur_idx + 1}/{self.cur_n}  ·  {s.fps:g} FPS")
            else:
                lines.append("시트 없음")
        else:
            lines.append("애니메이션 없음")
        if not self.fixed:
            state = "액션" if self.action else ("달리기" if (self.moving and self.running) else
                                               ("걷기" if self.moving else "아이들"))
            lines.append(f"방향 {DIR_KO[self.facing]}  ·  {state}")
        f = QFont(p.font())
        f.setPointSize(9)
        f.setBold(False)
        p.setFont(f)
        fm = p.fontMetrics()
        lh = fm.height() + 2
        bw = max(fm.horizontalAdvance(t) for t in lines) + 24
        bh = lh * len(lines) + 14
        r = QRectF(view.left() + 12, view.top() + 12, bw, bh)
        p.setPen(Qt.PenStyle.NoPen)
        p.setBrush(QColor(16, 32, 72, 175))
        p.drawRoundedRect(r, 8, 8)
        p.setPen(QColor("white"))
        for i, t in enumerate(lines):
            if i == 0:
                f.setBold(True)
            else:
                f.setBold(False)
            p.setFont(f)
            p.drawText(QPointF(r.left() + 12, r.top() + 7 + fm.ascent() + i * lh), t)

        if not any(self.P.has_frames(x) for x in self.P.slots):
            msg = ("왼쪽 목록에서 슬롯을 선택하고 오른쪽에서 스프라이트 시트를 불러오세요.\n"
                   "이미지를 창에 드래그 앤 드롭하거나 '빠른 설정'을 사용할 수도 있어요.")
            f.setBold(False)
            f.setPointSize(10)
            p.setFont(f)
            p.setPen(QColor(255, 255, 255, 200) if self.bg_is_dark() else QColor(C_MUTED))
            rr = QRectF(view.left(), view.bottom() - 70, view.width(), 60)
            p.drawText(rr, Qt.AlignmentFlag.AlignCenter, msg)

    # 녹화 ---------------------------------------------------------------
    def start_recording(self, track):
        if self.pos is None:
            return
        self.rec_track = track
        if track:
            s = self.current[0]
            z = self.P.settings["zoom"]
            fw = (s.fw if s else 32) * z
            fh = (s.fh if s else 32) * z
            cw = int(max(96, fw * 2.4)) // 2 * 2
            ch = int(max(96, fh * 1.8)) // 2 * 2
            self.rec_size = (min(cw, 1600), min(ch, 1200))
        else:
            self.rec_size = (self.width(), self.height())
        w, h = self.rec_size
        self.rec_limit = max(10, min(REC_FPS * REC_MAX_SECONDS, REC_MEMORY_BUDGET // max(1, w * h * 4)))
        self.rec_frames = []
        self.rec_acc = 1.0 / REC_FPS
        self.rec_t = 0.0
        self.recording = True
        self.recordingChanged.emit(True)

    def stop_recording(self):
        if not self.recording:
            return []
        self.recording = False
        frames, self.rec_frames = self.rec_frames, []
        self.recordingChanged.emit(False)
        return frames

    def render_image(self):
        w, h = self.rec_size
        if self.rec_track:
            left = round(self.pos[0] - w / 2.0)
            top = round(self.pos[1] - h / 2.0)
        else:
            left = top = 0
        img = QImage(w, h, QImage.Format.Format_ARGB32_Premultiplied)
        img.fill(QColor("white"))
        p = QPainter(img)
        p.translate(-left, -top)
        self.draw_scene(p, QRectF(left, top, w, h), False)
        p.end()
        return img

    def capture(self, dt):
        self.rec_t += dt
        self.rec_acc += dt
        step = 1.0 / REC_FPS
        while self.rec_acc >= step:
            self.rec_acc -= step
            self.rec_frames.append(self.render_image())
        self.recordingTick.emit(self.rec_t, len(self.rec_frames))
        if len(self.rec_frames) >= self.rec_limit:
            self.window().finish_recording(auto=True)


# ── 시트 뷰 ───────────────────────────────────────────────────────────
class SheetCanvas(QWidget):
    cellClicked = Signal(int, bool)

    def __init__(self, project):
        super().__init__()
        self.P = project
        self.slot = None
        self.im = None
        self.qim = None
        self.scale = 1.0
        self.playing_idx = -1
        self.avail_w = 300
        self.setMouseTracking(True)

    def set_slot(self, s):
        self.slot = s
        im = self.P.sheet(s) if s else None
        if im is not self.im:
            self.im = im
            self.qim = pil_to_qimage(im) if im is not None else None
        self.relayout()

    def relayout(self, avail_w=None):
        if avail_w:
            self.avail_w = avail_w
        if self.im is None:
            self.setFixedSize(max(10, self.avail_w - 4), 120)
        else:
            s = (self.avail_w - 4) / self.im.width
            s = min(8.0, s)
            if s >= 1:
                s = math.floor(s)
            self.scale = max(0.1, s)
            self.setFixedSize(max(1, int(self.im.width * self.scale)), max(1, int(self.im.height * self.scale)))
        self.update()

    def set_playing(self, idx):
        if idx != self.playing_idx:
            self.playing_idx = idx
            self.update()

    def paintEvent(self, e):
        p = QPainter(self)
        if self.qim is None:
            p.setPen(QColor(C_MUTED))
            p.drawText(self.rect(), Qt.AlignmentFlag.AlignCenter,
                       "시트가 없습니다\n'시트 열기' 또는 드래그 앤 드롭")
            p.end()
            return
        t = 8
        for y in range(0, self.height(), t):
            for x in range(0, self.width(), t):
                c = "#F1F4F9" if ((x // t + y // t) % 2 == 0) else "#E2E8F1"
                p.fillRect(x, y, t, t, QColor(c))
        p.setRenderHint(QPainter.RenderHint.SmoothPixmapTransform, False)
        p.drawImage(QRectF(0, 0, self.width(), self.height()), self.qim)
        s = self.slot
        cols, rows = grid_dims(self.im, s)
        if cols <= 0 or rows <= 0:
            p.end()
            return
        sc = self.scale
        p.setPen(QPen(QColor(47, 111, 237, 90), 1))
        p.setBrush(Qt.BrushStyle.NoBrush)
        for i in range(cols * rows):
            x, y, w, h = frame_rect(s, cols, i)
            p.drawRect(QRectF(x * sc, y * sc, w * sc - 1, h * sc - 1))
        sel = frame_indices(s, cols, rows)
        f = QFont(p.font())
        f.setPointSize(7)
        f.setBold(True)
        p.setFont(f)
        for n, i in enumerate(sel):
            x, y, w, h = frame_rect(s, cols, i)
            r = QRectF(x * sc, y * sc, w * sc - 1, h * sc - 1)
            p.setPen(QPen(QColor(C_PRIMARY), 2))
            p.setBrush(QColor(47, 111, 237, 50))
            p.drawRect(r)
            if r.width() > 16:
                tag = QRectF(r.left() + 1, r.top() + 1, 16, 13)
                p.setPen(Qt.PenStyle.NoPen)
                p.setBrush(QColor(C_PRIMARY))
                p.drawRect(tag)
                p.setPen(QColor("white"))
                p.drawText(tag, Qt.AlignmentFlag.AlignCenter, str(n + 1))
        if 0 <= self.playing_idx < cols * rows:
            x, y, w, h = frame_rect(s, cols, self.playing_idx)
            p.setPen(QPen(QColor(C_ACCENT), 3))
            p.setBrush(Qt.BrushStyle.NoBrush)
            p.drawRect(QRectF(x * sc + 1, y * sc + 1, w * sc - 3, h * sc - 3))
        p.end()

    def mousePressEvent(self, e):
        if self.im is None or self.slot is None:
            return
        s = self.slot
        cols, rows = grid_dims(self.im, s)
        if cols <= 0:
            return
        px, py = e.position().x() / self.scale, e.position().y() / self.scale
        c = int((px - s.margin) // (s.fw + s.spacing))
        r = int((py - s.margin) // (s.fh + s.spacing))
        if 0 <= c < cols and 0 <= r < rows:
            shift = bool(e.modifiers() & Qt.KeyboardModifier.ShiftModifier)
            self.cellClicked.emit(r * cols + c, shift)


class SheetScroll(QScrollArea):
    def __init__(self, canvas):
        super().__init__()
        self.canvas = canvas
        self.setWidget(canvas)
        self.setWidgetResizable(False)
        self.setAlignment(Qt.AlignmentFlag.AlignHCenter | Qt.AlignmentFlag.AlignTop)
        self.setMinimumHeight(160)

    def resizeEvent(self, e):
        super().resizeEvent(e)
        self.canvas.relayout(self.viewport().width())


# ── 작은 위젯들 ───────────────────────────────────────────────────────
class KeyCaptureButton(QPushButton):
    keyChanged = Signal(int)

    def __init__(self):
        super().__init__()
        self.key = 0
        self.capturing = False
        self.clicked.connect(self.start)
        self.refresh()

    def start(self):
        self.capturing = True
        self.setText("키를 누르세요…  (Esc 취소 · Del 해제)")
        self.setFocus()
        self.grabKeyboard()

    def stop(self):
        if self.capturing:
            self.capturing = False
            self.releaseKeyboard()
        self.refresh()

    def set_key(self, k):
        self.key = k or 0
        self.refresh()

    def refresh(self):
        self.setText(f"[ {QKeySequence(self.key).toString()} ]  변경" if self.key else "지정 안 됨  (클릭해서 지정)")

    def keyPressEvent(self, e):
        if not self.capturing:
            return super().keyPressEvent(e)
        k = e.key()
        if k in (Qt.Key.Key_Shift, Qt.Key.Key_Control, Qt.Key.Key_Alt, Qt.Key.Key_Meta):
            return
        if k == Qt.Key.Key_Escape:
            pass
        elif k in (Qt.Key.Key_Delete, Qt.Key.Key_Backspace):
            self.key = 0
            self.keyChanged.emit(0)
        elif k in RESERVED_KEYS:
            self.setText("WASD·방향키·Shift는 사용할 수 없어요. 다른 키를 누르세요…")
            return
        else:
            self.key = k
            self.keyChanged.emit(k)
        self.stop()

    def focusOutEvent(self, e):
        self.stop()
        super().focusOutEvent(e)


class ColorButton(QPushButton):
    colorChanged = Signal(str)

    def __init__(self, color="#2B3445"):
        super().__init__()
        self.color = color
        self.setFixedWidth(40)
        self.clicked.connect(self.pick)
        self.refresh()

    def set_color(self, c):
        self.color = c
        self.refresh()

    def refresh(self):
        self.setStyleSheet(f"QPushButton {{ background:{self.color}; border:2px solid #FFFFFF;"
                           f" border-radius:6px; min-height:22px; }}"
                           f"QPushButton:hover {{ border-color:{C_PRIMARY}; }}")

    def pick(self):
        c = QColorDialog.getColor(QColor(self.color), self, "색상 선택")
        if c.isValid():
            self.set_color(c.name())
            self.colorChanged.emit(c.name())


def card(parent=None):
    f = QFrame(parent)
    f.setProperty("card", True)
    return f


def section_label(text):
    l = QLabel(text)
    l.setProperty("section", True)
    return l


def muted_label(text=""):
    l = QLabel(text)
    l.setProperty("muted", True)
    l.setWordWrap(True)
    return l


def spin(lo, hi, val=0, suffix=""):
    s = QSpinBox()
    s.setRange(lo, hi)
    s.setValue(val)
    if suffix:
        s.setSuffix(suffix)
    s.setKeyboardTracking(False)
    s.setMinimumWidth(64)
    return s


# ── 대화상자 ──────────────────────────────────────────────────────────
class GifExportDialog(QDialog):
    def __init__(self, parent, zoom, bg_color, title, info=""):
        super().__init__(parent)
        self.setWindowTitle(title)
        self.setMinimumWidth(360)
        lay = QVBoxLayout(self)
        lay.setContentsMargins(18, 18, 18, 18)
        lay.setSpacing(12)
        lay.addWidget(section_label(title))
        if info:
            lay.addWidget(muted_label(info))
        form = QFormLayout()
        form.setSpacing(10)
        self.scale = spin(1, 16, zoom, " 배")
        form.addRow("확대 배율", self.scale)
        self.bg = QComboBox()
        self.bg.addItems(["투명 배경", "단색 배경"])
        row = QHBoxLayout()
        row.addWidget(self.bg, 1)
        self.color = ColorButton(bg_color)
        row.addWidget(self.color)
        form.addRow("배경", row)
        self.loop = QComboBox()
        self.loop.addItems(["무한 반복", "1회 재생"])
        form.addRow("반복", self.loop)
        lay.addLayout(form)
        lay.addWidget(muted_label("GIF는 프레임 지연을 10ms 단위로 저장하므로 FPS가 약간 반올림될 수 있어요."))
        bb = QDialogButtonBox(QDialogButtonBox.StandardButton.Ok | QDialogButtonBox.StandardButton.Cancel)
        bb.button(QDialogButtonBox.StandardButton.Ok).setText("내보내기")
        bb.button(QDialogButtonBox.StandardButton.Ok).setProperty("primary", True)
        bb.button(QDialogButtonBox.StandardButton.Cancel).setText("취소")
        bb.accepted.connect(self.accept)
        bb.rejected.connect(self.reject)
        lay.addWidget(bb)
        self.bg.currentIndexChanged.connect(lambda i: self.color.setEnabled(i == 1))
        self.color.setEnabled(False)

    def values(self):
        c = QColor(self.color.color)
        return dict(scale=self.scale.value(), transparent=self.bg.currentIndex() == 0,
                    bg=(c.red(), c.green(), c.blue()), loop=self.loop.currentIndex() == 0)


ROW_ORDERS = [
    ("정면 · 좌측 · 우측 · 후면", ["down", "left", "right", "up"]),
    ("정면 · 우측 · 좌측 · 후면", ["down", "right", "left", "up"]),
    ("정면 · 후면 · 좌측 · 우측", ["down", "up", "left", "right"]),
    ("후면 · 좌측 · 정면 · 우측", ["up", "left", "down", "right"]),
    ("정면 · 좌측 · 후면  (우측 = 좌측 반전)", ["down", "left", "up"]),
    ("정면 · 우측 · 후면  (좌측 = 우측 반전)", ["down", "right", "up"]),
]


class QuickSetupDialog(QDialog):
    """한 장의 시트로 기본 8개 슬롯을 한 번에 설정"""

    def __init__(self, parent, path="", fw=32, fh=32):
        super().__init__(parent)
        self.setWindowTitle("빠른 설정")
        self.setMinimumWidth(460)
        lay = QVBoxLayout(self)
        lay.setContentsMargins(18, 18, 18, 18)
        lay.setSpacing(10)
        lay.addWidget(section_label("한 장의 시트로 기본 애니 한 번에 설정"))
        lay.addWidget(muted_label("방향별로 행이 나뉜 시트를 선택하면 아이들·걷기 8개 슬롯을 자동으로 채워요. "
                                  "세부 조정은 이후 슬롯별로 할 수 있어요."))
        form = QFormLayout()
        form.setSpacing(9)
        prow = QHBoxLayout()
        self.path = QLineEdit(path)
        self.path.setReadOnly(True)
        b = QPushButton("찾아보기")
        b.clicked.connect(self.browse)
        prow.addWidget(self.path, 1)
        prow.addWidget(b)
        form.addRow("시트 파일", prow)
        frow = QHBoxLayout()
        self.fw = spin(1, 4096, fw, " px")
        self.fh = spin(1, 4096, fh, " px")
        frow.addWidget(self.fw)
        frow.addWidget(QLabel("×"))
        frow.addWidget(self.fh)
        form.addRow("프레임 크기", frow)
        self.info = muted_label()
        form.addRow("", self.info)
        self.order = QComboBox()
        for t, _ in ROW_ORDERS:
            self.order.addItem(t)
        form.addRow("행 순서", self.order)
        wrow = QHBoxLayout()
        self.walk_row = spin(0, 999, 0)
        self.walk_count = spin(0, 999, 0)
        self.walk_count.setSpecialValueText("행 전체")
        wrow.addWidget(QLabel("시작 행"))
        wrow.addWidget(self.walk_row)
        wrow.addWidget(QLabel("프레임 수"))
        wrow.addWidget(self.walk_count)
        form.addRow("걷기", wrow)
        self.idle_mode = QComboBox()
        self.idle_mode.addItems(["걷기 행의 첫 프레임 사용", "별도의 행 사용", "아이들은 변경하지 않음"])
        form.addRow("아이들", self.idle_mode)
        irow = QHBoxLayout()
        self.idle_row = spin(0, 999, 4)
        self.idle_count = spin(0, 999, 0)
        self.idle_count.setSpecialValueText("행 전체")
        irow.addWidget(QLabel("시작 행"))
        irow.addWidget(self.idle_row)
        irow.addWidget(QLabel("프레임 수"))
        irow.addWidget(self.idle_count)
        self.idle_box = QWidget()
        self.idle_box.setLayout(irow)
        irow.setContentsMargins(0, 0, 0, 0)
        form.addRow("", self.idle_box)
        frow2 = QHBoxLayout()
        self.walk_fps = QDoubleSpinBox()
        self.walk_fps.setRange(0.5, 60)
        self.walk_fps.setValue(8)
        self.idle_fps = QDoubleSpinBox()
        self.idle_fps.setRange(0.5, 60)
        self.idle_fps.setValue(4)
        frow2.addWidget(QLabel("걷기"))
        frow2.addWidget(self.walk_fps)
        frow2.addWidget(QLabel("아이들"))
        frow2.addWidget(self.idle_fps)
        form.addRow("FPS", frow2)
        lay.addLayout(form)
        bb = QDialogButtonBox(QDialogButtonBox.StandardButton.Ok | QDialogButtonBox.StandardButton.Cancel)
        bb.button(QDialogButtonBox.StandardButton.Ok).setText("적용")
        bb.button(QDialogButtonBox.StandardButton.Ok).setProperty("primary", True)
        bb.button(QDialogButtonBox.StandardButton.Cancel).setText("취소")
        bb.accepted.connect(self.try_accept)
        bb.rejected.connect(self.reject)
        lay.addWidget(bb)
        self.idle_mode.currentIndexChanged.connect(lambda i: self.idle_box.setEnabled(i == 1))
        self.idle_box.setEnabled(False)
        self.fw.valueChanged.connect(self.update_info)
        self.fh.valueChanged.connect(self.update_info)
        self.update_info()

    def browse(self):
        p, _ = QFileDialog.getOpenFileName(self, "스프라이트 시트 선택", os.path.dirname(self.path.text()),
                                           "이미지 (*.png *.gif *.bmp *.jpg *.jpeg *.webp *.tga)")
        if p:
            self.path.setText(p)
            self.update_info()

    def update_info(self):
        p = self.path.text()
        try:
            with Image.open(p) as im:
                w, h = im.size
            cols, rows = w // max(1, self.fw.value()), h // max(1, self.fh.value())
            self.info.setText(f"이미지 {w}×{h}px  →  {cols}열 × {rows}행")
        except Exception:
            self.info.setText("시트를 선택하세요.")

    def try_accept(self):
        if not os.path.isfile(self.path.text()):
            QMessageBox.warning(self, "빠른 설정", "시트 파일을 선택해 주세요.")
            return
        self.accept()


# ── 키 입력 라우터 ────────────────────────────────────────────────────
class KeyRouter(QObject):
    """포커스와 관계없이 WASD/단축키를 미리보기로 전달 (입력칸 제외)"""

    def __init__(self, win):
        super().__init__()
        self.win = win

    def eventFilter(self, obj, ev):
        t = ev.type()
        if t not in (QEvent.Type.KeyPress, QEvent.Type.KeyRelease):
            return False
        if not isinstance(obj, QWidget):
            return False
        fw = QApplication.focusWidget()
        target = fw if fw is not None else QApplication.activeWindow()
        if obj is not target:
            return False
        if ev.isAutoRepeat():
            return self._consumable(fw, ev)
        prev = self.win.preview
        if t == QEvent.Type.KeyRelease:
            prev.key_up(ev.key())
            return False
        if QApplication.activeModalWidget() is not None or obj.window() is not self.win:
            return False
        if not self._consumable(fw, ev):
            return False
        return prev.key_down(ev.key())

    def _consumable(self, fw, ev):
        if getattr(fw, "capturing", False):
            return False
        if isinstance(fw, (QLineEdit, QAbstractSpinBox)):
            return False
        if isinstance(fw, QComboBox) and fw.isEditable():
            return False
        if ev.modifiers() & (Qt.KeyboardModifier.ControlModifier | Qt.KeyboardModifier.AltModifier):
            return False
        return True


# ── 메인 윈도우 ───────────────────────────────────────────────────────
class MainWindow(QMainWindow):
    def __init__(self):
        super().__init__()
        self.P = Project()
        self.sel_uid = "idle_down"
        self._loading = False
        self.setWindowTitle(APP_NAME)
        self.setWindowIcon(QIcon(QPixmap.fromImage(pil_to_qimage(make_icon_image(256)))))
        self.resize(1360, 820)
        self.setAcceptDrops(True)
        self.build_ui()
        self.load_settings_to_ui()
        self.rebuild_list()
        self.load_slot_to_ui()

        self.poll_timer = QTimer(self)
        self.poll_timer.timeout.connect(self.poll_files)
        self.poll_timer.start(1000)
        self.update_title()

    # UI 구성 -----------------------------------------------------------
    def build_ui(self):
        root = QWidget()
        root.setObjectName("root")
        self.setCentralWidget(root)
        v = QVBoxLayout(root)
        v.setContentsMargins(0, 0, 0, 0)
        v.setSpacing(0)

        # 헤더
        header = QFrame()
        header.setObjectName("header")
        h = QHBoxLayout(header)
        h.setContentsMargins(20, 12, 16, 12)
        logo = QLabel()
        logo.setPixmap(QPixmap.fromImage(pil_to_qimage(make_icon_image(32))))
        h.addWidget(logo)
        h.addSpacing(8)
        tbox = QVBoxLayout()
        tbox.setSpacing(0)
        t = QLabel(APP_NAME)
        t.setObjectName("title")
        st = QLabel("도트 스프라이트 시트 애니메이션 확인 도구")
        st.setObjectName("subtitle")
        tbox.addWidget(t)
        tbox.addWidget(st)
        h.addLayout(tbox)
        h.addStretch(1)
        for text, fn, tip in [("새 프로젝트", self.new_project, "Ctrl+N"),
                              ("열기", self.open_project, "Ctrl+O"),
                              ("저장", self.save_project, "Ctrl+S"),
                              ("다른 이름으로 저장", lambda: self.save_project(as_new=True), "Ctrl+Shift+S"),
                              ("도움말", self.show_help, "F1")]:
            b = QPushButton(text)
            b.setToolTip(tip)
            b.setCursor(Qt.CursorShape.PointingHandCursor)
            b.clicked.connect(fn)
            h.addWidget(b)
        v.addWidget(header)

        for seq, fn in [("Ctrl+N", self.new_project), ("Ctrl+O", self.open_project),
                        ("Ctrl+S", self.save_project),
                        ("Ctrl+Shift+S", lambda: self.save_project(as_new=True)),
                        ("F1", self.show_help), ("F9", self.toggle_recording)]:
            a = QAction(self)
            a.setShortcut(QKeySequence(seq))
            a.triggered.connect(fn)
            self.addAction(a)

        body = QWidget()
        bl = QHBoxLayout(body)
        bl.setContentsMargins(12, 12, 12, 6)
        split = QSplitter(Qt.Orientation.Horizontal)
        split.setChildrenCollapsible(False)
        split.setHandleWidth(10)
        bl.addWidget(split)
        v.addWidget(body, 1)

        split.addWidget(self.build_left())
        split.addWidget(self.build_center())
        split.addWidget(self.build_right())
        split.setStretchFactor(0, 0)
        split.setStretchFactor(1, 1)
        split.setStretchFactor(2, 0)
        split.setSizes([260, 740, 360])

        sb = QStatusBar()
        self.setStatusBar(sb)
        self.status_hint = QLabel("WASD / 방향키: 이동   ·   Shift: 달리기   ·   커스텀 단축키: 액션   ·   "
                                  "F9: 녹화   ·   이미지를 창에 드래그 앤 드롭해 슬롯에 적용")
        sb.addWidget(self.status_hint)

        self.router = KeyRouter(self)
        QApplication.instance().installEventFilter(self.router)
        QApplication.instance().applicationStateChanged.connect(
            lambda st: self.preview.clear_keys() if st != Qt.ApplicationState.ApplicationActive else None)

    def build_left(self):
        c = card()
        c.setMinimumWidth(230)
        l = QVBoxLayout(c)
        l.setContentsMargins(12, 14, 12, 12)
        l.setSpacing(8)
        l.addWidget(section_label("애니메이션"))
        qb = QPushButton("⚡  한 장으로 빠른 설정")
        qb.setProperty("primary", True)
        qb.setCursor(Qt.CursorShape.PointingHandCursor)
        qb.clicked.connect(self.quick_setup)
        l.addWidget(qb)
        self.list = QListWidget()
        self.list.setIconSize(QSize(28, 28))
        self.list.currentItemChanged.connect(self.on_list_changed)
        l.addWidget(self.list, 1)
        row = QHBoxLayout()
        row.setSpacing(6)
        b_add = QPushButton("＋ 커스텀")
        b_add.setToolTip("공격, 점프 등 원하는 애니메이션 추가")
        b_add.clicked.connect(self.add_custom)
        self.b_dup = QPushButton("복제")
        self.b_dup.clicked.connect(self.dup_slot)
        self.b_del = QPushButton("삭제")
        self.b_del.clicked.connect(self.del_slot)
        for b in (b_add, self.b_dup, self.b_del):
            b.setCursor(Qt.CursorShape.PointingHandCursor)
            row.addWidget(b)
        l.addLayout(row)
        return c

    def build_center(self):
        c = card()
        l = QVBoxLayout(c)
        l.setContentsMargins(12, 12, 12, 12)
        l.setSpacing(8)

        r1 = QHBoxLayout()
        r1.setSpacing(8)
        r1.addWidget(section_label("미리보기"))
        r1.addSpacing(8)
        r1.addWidget(QLabel("확대"))
        self.zoom = spin(1, 16, 4, "×")
        r1.addWidget(self.zoom)
        r1.addWidget(QLabel("이동 속도"))
        self.speed = spin(5, 1000, 60, " px/s")
        r1.addWidget(self.speed)
        r1.addWidget(QLabel("배경"))
        self.bg = QComboBox()
        for t, _ in BG_MODES:
            self.bg.addItem(t)
        r1.addWidget(self.bg)
        self.bg_color = ColorButton()
        r1.addWidget(self.bg_color)
        r1.addStretch(1)
        l.addLayout(r1)

        r2 = QHBoxLayout()
        r2.setSpacing(14)
        self.cb_fixed = QCheckBox("선택 애니 고정 재생")
        self.cb_fixed.setToolTip("왼쪽에서 선택한 애니메이션만 반복 재생합니다")
        self.cb_mirror = QCheckBox("빈 좌/우는 반전으로 대체")
        self.cb_mirror.setToolTip("우측(또는 좌측) 슬롯이 비어 있으면 반대쪽을 좌우 반전해서 사용")
        self.cb_grid = QCheckBox("그리드")
        self.cb_shadow = QCheckBox("그림자")
        self.cb_overlay = QCheckBox("정보 표시")
        for w in (self.cb_fixed, self.cb_mirror, self.cb_grid, self.cb_shadow, self.cb_overlay):
            r2.addWidget(w)
        r2.addStretch(1)
        l.addLayout(r2)

        self.preview = Preview(self.P, self.selected_slot)
        pv_frame = QFrame()
        pv_frame.setObjectName("previewFrame")
        pl = QVBoxLayout(pv_frame)
        pl.setContentsMargins(1, 1, 1, 1)
        pl.addWidget(self.preview)
        l.addWidget(pv_frame, 1)

        r3 = QHBoxLayout()
        r3.setSpacing(8)
        b_center = QPushButton("캐릭터 가운데로")
        b_center.clicked.connect(self.preview.reset_position)
        r3.addWidget(b_center)
        r3.addStretch(1)
        self.rec_area = QComboBox()
        self.rec_area.addItems(["녹화: 미리보기 전체", "녹화: 캐릭터 따라가기"])
        r3.addWidget(self.rec_area)
        self.b_rec = QPushButton("●  녹화 시작 (F9)")
        self.b_rec.setCursor(Qt.CursorShape.PointingHandCursor)
        self.b_rec.clicked.connect(self.toggle_recording)
        r3.addWidget(self.b_rec)
        self.b_gif = QPushButton("GIF 내보내기  ▾")
        self.b_gif.setProperty("primary", True)
        self.b_gif.setCursor(Qt.CursorShape.PointingHandCursor)
        m = QMenu(self)
        m.addAction("선택한 애니메이션을 GIF로…", self.export_selected_gif)
        m.addAction("모든 애니메이션을 GIF로 일괄 저장…", self.export_all_gifs)
        m.addSeparator()
        m.addAction("현재 프레임을 PNG로 저장…", self.export_frame_png)
        self.b_gif.setMenu(m)
        r3.addWidget(self.b_gif)
        l.addLayout(r3)

        self.zoom.valueChanged.connect(lambda v: self.set_setting("zoom", v))
        self.speed.valueChanged.connect(lambda v: self.set_setting("speed", v))
        self.bg.currentIndexChanged.connect(lambda i: self.set_setting("bg", BG_MODES[i][1]))
        self.bg_color.colorChanged.connect(lambda c_: self.set_setting("bg_color", c_))
        self.cb_mirror.toggled.connect(lambda b: self.set_setting("mirror_right", b))
        self.cb_grid.toggled.connect(lambda b: self.set_setting("grid", b))
        self.cb_shadow.toggled.connect(lambda b: self.set_setting("shadow", b))
        self.cb_overlay.toggled.connect(lambda b: self.set_setting("overlay", b))
        self.cb_fixed.toggled.connect(self.on_fixed)
        self.preview.frameChanged.connect(self.on_frame_changed)
        self.preview.recordingTick.connect(self.on_rec_tick)
        return c

    def build_right(self):
        outer = card()
        outer.setMinimumWidth(330)
        ol = QVBoxLayout(outer)
        ol.setContentsMargins(0, 0, 0, 0)
        scroll = QScrollArea()
        scroll.setWidgetResizable(True)
        scroll.setHorizontalScrollBarPolicy(Qt.ScrollBarPolicy.ScrollBarAlwaysOff)
        ol.addWidget(scroll)
        inner = QWidget()
        inner.setObjectName("propsInner")
        scroll.setWidget(inner)
        l = QVBoxLayout(inner)
        l.setContentsMargins(14, 14, 14, 14)
        l.setSpacing(8)

        self.prop_title = section_label("속성")
        l.addWidget(self.prop_title)
        self.prop_kind = muted_label()
        l.addWidget(self.prop_kind)

        form = QFormLayout()
        form.setSpacing(8)
        form.setLabelAlignment(Qt.AlignmentFlag.AlignLeft | Qt.AlignmentFlag.AlignVCenter)
        self.e_name = QLineEdit()
        form.addRow("이름", self.e_name)

        prow = QHBoxLayout()
        prow.setSpacing(6)
        self.e_path = QLineEdit()
        self.e_path.setReadOnly(True)
        self.e_path.setPlaceholderText("시트 없음")
        self.e_path.setMinimumWidth(60)
        b_open = QPushButton("시트 열기")
        b_open.clicked.connect(self.browse_sheet)
        b_clear = QPushButton("✕")
        b_clear.setFixedWidth(30)
        b_clear.setToolTip("시트 제거")
        b_clear.clicked.connect(self.clear_sheet)
        prow.addWidget(self.e_path, 1)
        prow.addWidget(b_open)
        prow.addWidget(b_clear)
        form.addRow("시트", prow)

        def pair(a, b, sep="×"):
            w = QWidget()
            hl = QHBoxLayout(w)
            hl.setContentsMargins(0, 0, 0, 0)
            hl.setSpacing(6)
            hl.addWidget(a, 1)
            hl.addWidget(QLabel(sep))
            hl.addWidget(b, 1)
            return w

        self.e_fw = spin(1, 4096, 32, " px")
        self.e_fh = spin(1, 4096, 32, " px")
        form.addRow("프레임 크기", pair(self.e_fw, self.e_fh))
        self.e_margin = spin(0, 512, 0, " px")
        self.e_spacing = spin(0, 512, 0, " px")
        form.addRow("여백 / 간격", pair(self.e_margin, self.e_spacing, "/"))
        self.e_row = spin(0, 9999, 0)
        self.e_start = spin(0, 9999, 0)
        form.addRow("행 / 시작 열", pair(self.e_row, self.e_start, "/"))
        self.e_count = spin(0, 9999, 0)
        self.e_count.setSpecialValueText("행 끝까지")
        form.addRow("프레임 수", self.e_count)
        self.e_fps = QDoubleSpinBox()
        self.e_fps.setRange(0.5, 60)
        self.e_fps.setDecimals(1)
        self.e_fps.setSingleStep(1)
        self.e_fps.setSuffix(" FPS")
        self.e_fps.setKeyboardTracking(False)
        self.e_fps.setMinimumWidth(64)
        form.addRow("속도", self.e_fps)
        l.addLayout(form)

        cbrow = QHBoxLayout()
        self.e_loop = QCheckBox("반복")
        self.e_ping = QCheckBox("핑퐁")
        self.e_ping.setToolTip("1-2-3-4-3-2 순서로 왕복 재생")
        self.e_flip = QCheckBox("좌우 반전")
        cbrow.addWidget(self.e_loop)
        cbrow.addWidget(self.e_ping)
        cbrow.addWidget(self.e_flip)
        cbrow.addStretch(1)
        l.addLayout(cbrow)

        # 커스텀 전용
        self.custom_box = QFrame()
        self.custom_box.setObjectName("customBox")
        cl = QVBoxLayout(self.custom_box)
        cl.setContentsMargins(10, 10, 10, 10)
        cl.setSpacing(8)
        cl.addWidget(QLabel("<b>액션 설정</b>"))
        cf = QFormLayout()
        cf.setSpacing(8)
        self.e_hotkey = KeyCaptureButton()
        cf.addRow("단축키", self.e_hotkey)
        self.e_dir = QComboBox()
        for d in ["any"] + DIRS:
            self.e_dir.addItem(DIR_KO[d], d)
        self.e_dir.setToolTip("같은 단축키로 방향별 애니를 만들면 바라보는 방향에 맞춰 재생돼요")
        cf.addRow("방향", self.e_dir)
        cl.addLayout(cf)
        self.e_hold = QCheckBox("키를 누르는 동안 반복 재생")
        self.e_lock = QCheckBox("재생 중 이동 잠금")
        cl.addWidget(self.e_hold)
        cl.addWidget(self.e_lock)
        cl.addWidget(muted_label("같은 단축키·다른 방향으로 여러 개 만들면 (예: 공격·정면/좌측/우측/후면) "
                                 "캐릭터가 바라보는 방향에 맞는 애니가 재생됩니다."))
        l.addWidget(self.custom_box)

        l.addSpacing(4)
        hl = QHBoxLayout()
        hl.addWidget(section_label("스프라이트 시트"))
        hl.addStretch(1)
        self.b_apply_all = QPushButton("기본 8개에 적용")
        self.b_apply_all.setToolTip("현재 슬롯의 시트 파일과 프레임 크기/여백/간격을 아이들·걷기 슬롯 전체에 복사")
        self.b_apply_all.clicked.connect(self.apply_sheet_to_base)
        hl.addWidget(self.b_apply_all)
        l.addLayout(hl)
        self.sheet_info = muted_label()
        l.addWidget(self.sheet_info)
        self.sheet = SheetCanvas(self.P)
        self.sheet.cellClicked.connect(self.on_cell_clicked)
        self.sheet_scroll = SheetScroll(self.sheet)
        self.sheet_scroll.setObjectName("sheetScroll")
        l.addWidget(self.sheet_scroll, 1)
        l.addWidget(muted_label("칸 클릭: 시작 프레임 지정  ·  Shift+클릭: 마지막 프레임 지정  ·  "
                                "주황 테두리: 현재 재생 중인 프레임"))

        # 연결
        self.e_name.textEdited.connect(self.apply_props)
        for w in (self.e_fw, self.e_fh, self.e_margin, self.e_spacing, self.e_row, self.e_start, self.e_count):
            w.valueChanged.connect(self.apply_props)
        self.e_fps.valueChanged.connect(self.apply_props)
        for w in (self.e_loop, self.e_ping, self.e_flip, self.e_hold, self.e_lock):
            w.toggled.connect(self.apply_props)
        self.e_dir.currentIndexChanged.connect(self.apply_props)
        self.e_hotkey.keyChanged.connect(self.apply_props)
        return outer

    # 설정 ---------------------------------------------------------------
    def load_settings_to_ui(self):
        S = self.P.settings
        self._loading = True
        self.zoom.setValue(S["zoom"])
        self.speed.setValue(S["speed"])
        self.bg.setCurrentIndex(next((i for i, (_, k) in enumerate(BG_MODES) if k == S["bg"]), 0))
        self.bg_color.set_color(S["bg_color"])
        self.bg_color.setEnabled(S["bg"] == "solid")
        self.cb_mirror.setChecked(S["mirror_right"])
        self.cb_grid.setChecked(S["grid"])
        self.cb_shadow.setChecked(S["shadow"])
        self.cb_overlay.setChecked(S["overlay"])
        self._loading = False

    def set_setting(self, k, v):
        if self._loading:
            return
        self.P.settings[k] = v
        if k == "bg":
            self.bg_color.setEnabled(v == "solid")
        self.mark_dirty()

    def on_fixed(self, b):
        self.preview.fixed = b
        self.preview.cur_key = None

    # 목록 ---------------------------------------------------------------
    def selected_slot(self):
        return self.P.slot(self.sel_uid)

    def slot_icon(self, s):
        pm = QPixmap(28, 28)
        pm.fill(Qt.GlobalColor.transparent)
        p = QPainter(pm)
        q = self.P.frames(s)[1]
        if q:
            img = q[0]
            sc = min(28 / img.width(), 28 / img.height())
            if sc >= 1:
                sc = math.floor(sc)
            w, h = img.width() * sc, img.height() * sc
            p.setRenderHint(QPainter.RenderHint.SmoothPixmapTransform, sc < 1)
            p.drawImage(QRectF((28 - w) / 2, (28 - h) / 2, w, h), img)
        else:
            pen = QPen(QColor("#B7C5DB"))
            pen.setStyle(Qt.PenStyle.DashLine)
            p.setPen(pen)
            p.drawRoundedRect(QRectF(3.5, 3.5, 21, 21), 4, 4)
        p.end()
        return QIcon(pm)

    def slot_text(self, s):
        t = s.name
        if s.kind == "custom":
            if s.hotkey:
                t += f"   [{QKeySequence(s.hotkey).toString()}]"
            if s.direction != "any":
                t += f"  · {DIR_KO[s.direction]}"
        if not s.path:
            t += "   —"
        return t

    def rebuild_list(self):
        self.list.blockSignals(True)
        self.list.clear()

        def header(text):
            it = QListWidgetItem(text)
            it.setFlags(Qt.ItemFlag.NoItemFlags)
            f = it.font()
            f.setBold(True)
            f.setPointSizeF(f.pointSizeF() * 0.9)
            it.setFont(f)
            it.setForeground(QColor(C_MUTED))
            self.list.addItem(it)

        sel_item = None
        for kind, title in (("idle", "아이들"), ("walk", "걷기"), ("custom", "커스텀 액션")):
            header(title)
            items = [s for s in self.P.slots if s.kind == kind]
            for s in items:
                it = QListWidgetItem(self.slot_icon(s), self.slot_text(s))
                it.setData(Qt.ItemDataRole.UserRole, s.uid)
                self.list.addItem(it)
                if s.uid == self.sel_uid:
                    sel_item = it
            if kind == "custom" and not items:
                it = QListWidgetItem("  ＋ 커스텀으로 공격·점프 등 추가")
                it.setFlags(Qt.ItemFlag.NoItemFlags)
                it.setForeground(QColor("#9AA8BC"))
                self.list.addItem(it)
        if sel_item is None:
            for i in range(self.list.count()):
                it = self.list.item(i)
                if it.data(Qt.ItemDataRole.UserRole):
                    sel_item = it
                    self.sel_uid = it.data(Qt.ItemDataRole.UserRole)
                    break
        if sel_item:
            self.list.setCurrentItem(sel_item)
        self.list.blockSignals(False)

    def refresh_current_item(self):
        s = self.selected_slot()
        for i in range(self.list.count()):
            it = self.list.item(i)
            if it.data(Qt.ItemDataRole.UserRole) == self.sel_uid and s:
                it.setText(self.slot_text(s))
                it.setIcon(self.slot_icon(s))

    def refresh_all_icons(self):
        for i in range(self.list.count()):
            it = self.list.item(i)
            uid = it.data(Qt.ItemDataRole.UserRole)
            s = self.P.slot(uid) if uid else None
            if s:
                it.setText(self.slot_text(s))
                it.setIcon(self.slot_icon(s))

    def on_list_changed(self, cur, prev):
        if cur is None:
            return
        uid = cur.data(Qt.ItemDataRole.UserRole)
        if not uid:
            return
        self.sel_uid = uid
        self.load_slot_to_ui()
        self.preview.cur_key = None

    def add_custom(self):
        cur = self.selected_slot()
        n = sum(1 for s in self.P.slots if s.kind == "custom") + 1
        s = Slot(uid="custom_" + uuid.uuid4().hex[:8], name=f"액션 {n}", kind="custom",
                 direction="any", loop=False, fps=10.0)
        if cur and cur.path:
            s.path, s.fw, s.fh, s.margin, s.spacing = cur.path, cur.fw, cur.fh, cur.margin, cur.spacing
        self.P.slots.append(s)
        self.sel_uid = s.uid
        self.rebuild_list()
        self.load_slot_to_ui()
        self.mark_dirty()
        self.e_name.setFocus()
        self.e_name.selectAll()

    def dup_slot(self):
        s = self.selected_slot()
        if not s:
            return
        d = asdict(s)
        d["uid"] = "custom_" + uuid.uuid4().hex[:8]
        d["kind"] = "custom"
        if s.kind != "custom":
            d["direction"] = s.direction
            d["hotkey"] = 0
        d["name"] = s.name + " 복사본"
        ns = Slot(**d)
        self.P.slots.append(ns)
        self.sel_uid = ns.uid
        self.rebuild_list()
        self.load_slot_to_ui()
        self.mark_dirty()

    def del_slot(self):
        s = self.selected_slot()
        if not s or s.kind != "custom":
            return
        if QMessageBox.question(self, "삭제", f"'{s.name}' 애니메이션을 삭제할까요?") != QMessageBox.StandardButton.Yes:
            return
        self.P.slots.remove(s)
        self.sel_uid = "idle_down"
        self.rebuild_list()
        self.load_slot_to_ui()
        self.mark_dirty()

    # 속성 ---------------------------------------------------------------
    def load_slot_to_ui(self):
        s = self.selected_slot()
        self._loading = True
        try:
            enabled = s is not None
            if not s:
                return
            self.prop_title.setText(s.name)
            if s.kind == "custom":
                self.prop_kind.setText("커스텀 액션 — 단축키로 재생")
            else:
                self.prop_kind.setText(f"기본 슬롯 · {KIND_KO[s.kind]} · {DIR_KO[s.direction]}")
            self.e_name.setText(s.name)
            self.e_name.setEnabled(s.kind == "custom")
            self.e_path.setText(s.path)
            self.e_path.setToolTip(s.path)
            self.e_fw.setValue(s.fw)
            self.e_fh.setValue(s.fh)
            self.e_margin.setValue(s.margin)
            self.e_spacing.setValue(s.spacing)
            self.e_row.setValue(s.row)
            self.e_start.setValue(s.start)
            self.e_count.setValue(s.count)
            self.e_fps.setValue(s.fps)
            self.e_loop.setChecked(s.loop)
            self.e_ping.setChecked(s.pingpong)
            self.e_flip.setChecked(s.flip)
            self.custom_box.setVisible(s.kind == "custom")
            self.e_loop.setEnabled(s.kind != "custom")
            self.e_hotkey.set_key(s.hotkey)
            self.e_dir.setCurrentIndex(max(0, self.e_dir.findData(s.direction)))
            self.e_hold.setChecked(s.hold)
            self.e_lock.setChecked(s.lock_move)
            self.b_del.setEnabled(s.kind == "custom")
            _ = enabled
        finally:
            self._loading = False
        self.refresh_sheet_view()

    def apply_props(self, *_):
        if self._loading:
            return
        s = self.selected_slot()
        if not s:
            return
        if s.kind == "custom":
            s.name = self.e_name.text() or "액션"
            s.hotkey = self.e_hotkey.key
            s.direction = self.e_dir.currentData()
            s.hold = self.e_hold.isChecked()
            s.lock_move = self.e_lock.isChecked()
            self.prop_title.setText(s.name)
        s.fw, s.fh = self.e_fw.value(), self.e_fh.value()
        s.margin, s.spacing = self.e_margin.value(), self.e_spacing.value()
        s.row, s.start, s.count = self.e_row.value(), self.e_start.value(), self.e_count.value()
        s.fps = self.e_fps.value()
        s.loop = self.e_loop.isChecked()
        s.pingpong = self.e_ping.isChecked()
        s.flip = self.e_flip.isChecked()
        self.P.invalidate()
        self.preview.cur_key = None
        self.refresh_current_item()
        self.refresh_sheet_view()
        self.mark_dirty()

    def refresh_sheet_view(self):
        s = self.selected_slot()
        self.sheet.set_slot(s)
        im = self.P.sheet(s) if s else None
        if s and s.path and im is None:
            self.sheet_info.setText("⚠ 이미지를 불러올 수 없습니다: " + os.path.basename(s.path))
        elif im is not None:
            cols, rows = grid_dims(im, s)
            n = len(self.P.frames(s)[1])
            self.sheet_info.setText(f"{os.path.basename(s.path)}  ·  {im.width}×{im.height}px  ·  "
                                    f"{cols}열 × {rows}행  ·  선택 {n}프레임")
        else:
            self.sheet_info.setText("")

    def set_slot_sheet(self, s, path):
        s.path = path
        im = self.P.sheet(s)
        # 아직 크기가 기본값이면 정사각 프레임 추정 (가로 4~8칸)
        if im is not None and s.fw == 32 and s.fh == 32 and (im.width < 32 or im.height < 32):
            s.fw = s.fh = min(im.width, im.height)
        self.P.invalidate()

    def browse_sheet(self):
        s = self.selected_slot()
        if not s:
            return
        start = os.path.dirname(s.path) if s.path else ""
        p, _ = QFileDialog.getOpenFileName(self, "스프라이트 시트 열기", start,
                                           "이미지 (*.png *.gif *.bmp *.jpg *.jpeg *.webp *.tga)")
        if p:
            self.set_slot_sheet(s, p)
            self.load_slot_to_ui()
            self.refresh_current_item()
            self.mark_dirty()

    def clear_sheet(self):
        s = self.selected_slot()
        if s:
            s.path = ""
            self.P.invalidate()
            self.load_slot_to_ui()
            self.refresh_current_item()
            self.mark_dirty()

    def apply_sheet_to_base(self):
        s = self.selected_slot()
        if not s or not s.path:
            QMessageBox.information(self, APP_NAME, "먼저 현재 슬롯에 시트를 불러와 주세요.")
            return
        for o in self.P.slots:
            if o.kind in ("idle", "walk") and o is not s:
                o.path, o.fw, o.fh, o.margin, o.spacing = s.path, s.fw, s.fh, s.margin, s.spacing
        self.P.invalidate()
        self.refresh_all_icons()
        self.mark_dirty()
        self.statusBar().showMessage("시트와 프레임 크기를 기본 8개 슬롯에 적용했어요. 슬롯별로 행만 지정하세요.", 5000)

    def on_cell_clicked(self, idx, shift):
        s = self.selected_slot()
        im = self.P.sheet(s)
        if im is None:
            return
        cols, rows = grid_dims(im, s)
        if shift:
            first = s.row * cols + s.start
            if idx >= first:
                s.count = idx - first + 1
        else:
            s.row, s.start = idx // cols, idx % cols
            if s.count > 0 and s.start + s.count > cols * rows:
                s.count = 0
        self.P.invalidate()
        self.load_slot_to_ui()
        self.refresh_current_item()
        self.preview.cur_key = None
        self.mark_dirty()

    def on_frame_changed(self, uid, idx):
        self.sheet.set_playing(idx if uid == self.sel_uid else -1)

    # 빠른 설정 ---------------------------------------------------------
    def quick_setup(self):
        s = self.selected_slot()
        d = QuickSetupDialog(self, s.path if s else "", s.fw if s else 32, s.fh if s else 32)
        if d.exec() != QDialog.DialogCode.Accepted:
            return
        path = d.path.text()
        order = ROW_ORDERS[d.order.currentIndex()][1]
        fw, fh = d.fw.value(), d.fh.value()
        mode = d.idle_mode.currentIndex()
        for kind in ("walk", "idle"):
            if kind == "idle" and mode == 2:
                continue
            for dname in DIRS:
                sl = self.P.find(kind, dname)
                if dname not in order:
                    sl.path = ""
                    continue
                k = order.index(dname)
                sl.path, sl.fw, sl.fh, sl.margin, sl.spacing = path, fw, fh, 0, 0
                sl.start, sl.flip = 0, False
                if kind == "walk":
                    sl.row, sl.count, sl.fps, sl.loop = d.walk_row.value() + k, d.walk_count.value(), d.walk_fps.value(), True
                elif mode == 0:
                    sl.row, sl.count, sl.fps, sl.loop = d.walk_row.value() + k, 1, d.idle_fps.value(), True
                else:
                    sl.row, sl.count, sl.fps, sl.loop = d.idle_row.value() + k, d.idle_count.value(), d.idle_fps.value(), True
        if len(order) == 3:
            self.P.settings["mirror_right"] = True
            self.load_settings_to_ui()
        self.P.invalidate()
        self.rebuild_list()
        self.load_slot_to_ui()
        self.preview.cur_key = None
        self.mark_dirty()
        self.preview.setFocus()
        self.statusBar().showMessage("빠른 설정 완료! WASD로 움직여 보세요.", 5000)

    # 드래그 앤 드롭 ----------------------------------------------------
    def dragEnterEvent(self, e):
        if e.mimeData().hasUrls():
            e.acceptProposedAction()

    def dropEvent(self, e):
        urls = [u.toLocalFile() for u in e.mimeData().urls() if u.isLocalFile()]
        if not urls:
            return
        p = urls[0]
        if p.lower().endswith(PROJECT_EXT) or p.lower().endswith(".json"):
            if self.confirm_discard():
                self.load_project_file(p)
            return
        s = self.selected_slot()
        if s:
            self.set_slot_sheet(s, p)
            self.load_slot_to_ui()
            self.refresh_current_item()
            self.mark_dirty()
            self.statusBar().showMessage(f"'{s.name}' 슬롯에 시트를 적용했어요.", 4000)

    # 파일 감시 ---------------------------------------------------------
    def poll_files(self):
        if self.P.cache.poll():
            self.P.invalidate()
            self.sheet.im = None
            self.refresh_sheet_view()
            self.refresh_all_icons()
            self.statusBar().showMessage("시트 파일 변경을 감지해 새로고침했어요.", 3000)

    # 녹화 / 내보내기 ---------------------------------------------------
    def toggle_recording(self):
        if self.preview.recording:
            self.finish_recording()
        else:
            self.preview.start_recording(self.rec_area.currentIndex() == 1)
            self.b_rec.setProperty("rec", True)
            self.b_rec.setText("■  녹화 중지  0.0s")
            self.restyle(self.b_rec)
            self.rec_area.setEnabled(False)
            self.preview.setFocus()

    def on_rec_tick(self, t, n):
        self.b_rec.setText(f"■  녹화 중지  {t:.1f}s")

    def finish_recording(self, auto=False):
        frames = self.preview.stop_recording()
        self.preview.clear_keys()
        self.b_rec.setProperty("rec", False)
        self.b_rec.setText("●  녹화 시작 (F9)")
        self.restyle(self.b_rec)
        self.rec_area.setEnabled(True)
        if auto:
            QMessageBox.information(self, "녹화", "최대 녹화 길이에 도달해서 녹화를 멈췄어요.")
        if len(frames) < 2:
            self.statusBar().showMessage("녹화된 프레임이 너무 적어요.", 4000)
            return
        p, _ = QFileDialog.getSaveFileName(self, "녹화 GIF 저장", self.default_dir("recording.gif"), "GIF (*.gif)")
        if not p:
            return
        if not p.lower().endswith(".gif"):
            p += ".gif"
        QApplication.setOverrideCursor(Qt.CursorShape.WaitCursor)
        try:
            pil = [qimage_to_pil(f) for f in frames]
            save_gif(pil, p, int(1000 / REC_FPS), transparent=False)
            self.statusBar().showMessage(f"GIF 저장 완료: {p}  ({len(pil)}프레임)", 6000)
        except Exception as ex:
            QMessageBox.critical(self, "오류", f"GIF 저장 실패:\n{ex}")
        finally:
            QApplication.restoreOverrideCursor()

    def gif_frames(self, s, scale):
        pil = self.P.frames(s)[0]
        return [f.resize((f.width * scale, f.height * scale), Image.NEAREST) for f in pil]

    def export_selected_gif(self):
        s = self.selected_slot()
        if not s or not self.P.has_frames(s):
            QMessageBox.information(self, "GIF 내보내기", "선택한 애니메이션에 프레임이 없어요.")
            return
        d = GifExportDialog(self, self.P.settings["zoom"], self.P.settings["bg_color"], "선택 애니메이션 GIF",
                            f"{s.name}  ·  {len(self.P.frames(s)[0])}프레임  ·  {s.fps:g} FPS")
        if d.exec() != QDialog.DialogCode.Accepted:
            return
        o = d.values()
        p, _ = QFileDialog.getSaveFileName(self, "GIF 저장", self.default_dir(safe_filename(s.name) + ".gif"),
                                           "GIF (*.gif)")
        if not p:
            return
        if not p.lower().endswith(".gif"):
            p += ".gif"
        try:
            save_gif(self.gif_frames(s, o["scale"]), p, int(round(1000 / s.fps)), o["transparent"], o["bg"], o["loop"])
            self.statusBar().showMessage(f"GIF 저장 완료: {p}", 6000)
        except Exception as ex:
            QMessageBox.critical(self, "오류", f"GIF 저장 실패:\n{ex}")

    def export_all_gifs(self):
        slots = [s for s in self.P.slots if self.P.has_frames(s)]
        if not slots:
            QMessageBox.information(self, "GIF 일괄 저장", "프레임이 있는 애니메이션이 없어요.")
            return
        d = GifExportDialog(self, self.P.settings["zoom"], self.P.settings["bg_color"], "모든 애니메이션 GIF",
                            f"{len(slots)}개의 애니메이션을 폴더에 각각 GIF로 저장합니다.")
        if d.exec() != QDialog.DialogCode.Accepted:
            return
        o = d.values()
        folder = QFileDialog.getExistingDirectory(self, "저장할 폴더 선택", self.default_dir(""))
        if not folder:
            return
        QApplication.setOverrideCursor(Qt.CursorShape.WaitCursor)
        used = set()
        try:
            for s in slots:
                name = safe_filename(s.name)
                if name in used:
                    name += "_" + s.uid[-4:]
                used.add(name)
                save_gif(self.gif_frames(s, o["scale"]), os.path.join(folder, name + ".gif"),
                         int(round(1000 / s.fps)), o["transparent"], o["bg"], o["loop"])
            self.statusBar().showMessage(f"{len(slots)}개 GIF 저장 완료: {folder}", 6000)
        except Exception as ex:
            QMessageBox.critical(self, "오류", f"GIF 저장 실패:\n{ex}")
        finally:
            QApplication.restoreOverrideCursor()

    def export_frame_png(self):
        q = self.preview.cur_q
        if q is None:
            QMessageBox.information(self, "PNG 저장", "표시 중인 프레임이 없어요.")
            return
        p, _ = QFileDialog.getSaveFileName(self, "현재 프레임 PNG 저장", self.default_dir("frame.png"), "PNG (*.png)")
        if p:
            z = self.P.settings["zoom"]
            qimage_to_pil(q).resize((q.width() * z, q.height() * z), Image.NEAREST).save(p)
            self.statusBar().showMessage(f"PNG 저장 완료: {p}", 5000)

    # 프로젝트 ----------------------------------------------------------
    def default_dir(self, name):
        base = os.path.dirname(self.P.path) if self.P.path else ""
        if not base:
            s = self.selected_slot()
            base = os.path.dirname(s.path) if s and s.path else os.path.expanduser("~")
        return os.path.join(base, name) if name else base

    def mark_dirty(self):
        if not self.P.dirty:
            self.P.dirty = True
            self.update_title()

    def update_title(self):
        nm = os.path.basename(self.P.path) if self.P.path else "새 프로젝트"
        self.setWindowTitle(f"{'● ' if self.P.dirty else ''}{nm} — {APP_NAME}")

    def confirm_discard(self):
        if not self.P.dirty:
            return True
        r = QMessageBox.question(self, APP_NAME, "저장하지 않은 변경 사항이 있어요. 저장할까요?",
                                 QMessageBox.StandardButton.Save | QMessageBox.StandardButton.Discard |
                                 QMessageBox.StandardButton.Cancel)
        if r == QMessageBox.StandardButton.Save:
            return self.save_project()
        return r == QMessageBox.StandardButton.Discard

    def new_project(self):
        if not self.confirm_discard():
            return
        self.P.slots = default_slots()
        self.P.settings = Project.default_settings()
        self.P.path = None
        self.P.invalidate()
        self.P.dirty = False
        self.sel_uid = "idle_down"
        self.load_settings_to_ui()
        self.rebuild_list()
        self.load_slot_to_ui()
        self.preview.reset_position()
        self.update_title()

    def open_project(self):
        if not self.confirm_discard():
            return
        p, _ = QFileDialog.getOpenFileName(self, "프로젝트 열기", self.default_dir(""),
                                           f"Sprite Anim Checker 프로젝트 (*{PROJECT_EXT} *.json)")
        if p:
            self.load_project_file(p)

    def load_project_file(self, p):
        try:
            with open(p, "r", encoding="utf-8") as f:
                data = json.load(f)
            self.P.load_dict(data, os.path.dirname(os.path.abspath(p)))
        except Exception as ex:
            QMessageBox.critical(self, "오류", f"프로젝트를 열 수 없어요:\n{ex}")
            return
        self.P.path = p
        self.P.dirty = False
        self.sel_uid = "idle_down"
        self.load_settings_to_ui()
        self.rebuild_list()
        self.load_slot_to_ui()
        self.preview.reset_position()
        self.update_title()
        missing = [s.name for s in self.P.slots if s.path and not os.path.exists(s.path)]
        if missing:
            QMessageBox.warning(self, "파일 없음", "다음 슬롯의 시트 파일을 찾을 수 없어요:\n" + "\n".join(missing))

    def save_project(self, as_new=False):
        p = self.P.path
        if as_new or not p:
            p, _ = QFileDialog.getSaveFileName(self, "프로젝트 저장", self.default_dir("sprite" + PROJECT_EXT),
                                               f"Sprite Anim Checker 프로젝트 (*{PROJECT_EXT})")
            if not p:
                return False
            if not p.lower().endswith(PROJECT_EXT):
                p += PROJECT_EXT
        try:
            with open(p, "w", encoding="utf-8") as f:
                json.dump(self.P.to_dict(os.path.dirname(os.path.abspath(p))), f, ensure_ascii=False, indent=2)
        except Exception as ex:
            QMessageBox.critical(self, "오류", f"저장 실패:\n{ex}")
            return False
        self.P.path = p
        self.P.dirty = False
        self.update_title()
        self.statusBar().showMessage(f"저장 완료: {p}", 4000)
        return True

    def show_help(self):
        QMessageBox.information(self, "도움말", (
            f"<h3>{APP_NAME} {APP_VERSION}</h3>"
            "<b>조작</b><br>"
            "• WASD / 방향키 — 이동 (정면·좌측·우측·후면 자동 전환)<br>"
            "• Shift — 달리기 (속도 2배, 걷기 애니 1.5배)<br>"
            "• 커스텀 단축키 — 액션 재생<br>"
            "• F9 — 녹화 시작/중지 → GIF 저장<br><br>"
            "<b>시작하기</b><br>"
            "1. '빠른 설정'으로 방향별 행이 있는 시트를 한 번에 지정하거나,<br>"
            "2. 슬롯을 선택 → '시트 열기' → 프레임 크기·행·프레임 수 지정<br>"
            "3. 시트 뷰에서 칸 클릭(시작) / Shift+클릭(끝)으로 프레임 범위 지정<br><br>"
            "<b>팁</b><br>"
            "• 시트 파일을 다른 툴에서 수정·저장하면 자동으로 새로고침돼요.<br>"
            "• 우측 슬롯이 비어 있으면 좌측을 반전해서 사용해요(옵션).<br>"
            "• 아이들이 비어 있으면 걷기의 첫 프레임을 사용해요.<br>"
            "• 같은 단축키로 방향별 커스텀 애니를 만들면 바라보는 방향에 맞게 재생돼요."))

    def restyle(self, w):
        w.style().unpolish(w)
        w.style().polish(w)

    def closeEvent(self, e):
        if self.preview.recording:
            self.preview.stop_recording()
        if self.confirm_discard():
            e.accept()
        else:
            e.ignore()


STYLE = f"""
QWidget {{ color:{C_TEXT}; font-size:9.5pt; }}
#root {{ background:#EEF3FA; }}
#header {{ background:qlineargradient(x1:0,y1:0,x2:1,y2:0, stop:0 #1D4FC4, stop:1 #3B82F6); }}
#title {{ color:white; font-size:14pt; font-weight:700; }}
#subtitle {{ color:rgba(255,255,255,0.80); font-size:9pt; }}
#header QPushButton {{ background:rgba(255,255,255,0.14); color:white; border:1px solid rgba(255,255,255,0.28);
    border-radius:7px; padding:6px 14px; }}
#header QPushButton:hover {{ background:rgba(255,255,255,0.26); }}
#header QPushButton:pressed {{ background:rgba(0,0,0,0.12); }}
QFrame[card="true"] {{ background:white; border:1px solid {C_BORDER}; border-radius:12px; }}
QFrame[card="true"] QLabel, QFrame[card="true"] QCheckBox {{ background:transparent; }}
#propsInner {{ background:white; border-radius:12px; }}
#previewFrame {{ border:1px solid {C_BORDER}; border-radius:8px; background:#F3F6FB; }}
#customBox {{ background:#F2F6FE; border:1px solid #D3E0FA; border-radius:8px; }}
#customBox QLabel, #customBox QCheckBox {{ background:transparent; }}
#sheetScroll {{ border:1px solid {C_BORDER}; border-radius:8px; background:#F7F9FD; }}
QLabel[section="true"] {{ font-weight:700; color:{C_PRIMARY_DARK}; font-size:10.5pt; }}
QLabel[muted="true"] {{ color:{C_MUTED}; font-size:8.5pt; }}
QPushButton {{ background:white; border:1px solid #C9D6EA; border-radius:7px; padding:5px 11px; min-height:20px; }}
QPushButton:hover {{ background:#EEF4FF; border-color:#3B82F6; }}
QPushButton:pressed {{ background:#DCE8FF; }}
QPushButton:disabled {{ color:#A9B4C4; background:#F4F6FA; border-color:#E1E7F0; }}
QPushButton[primary="true"] {{ background:{C_PRIMARY}; color:white; border:1px solid {C_PRIMARY}; font-weight:600; padding:6px 14px; }}
QPushButton[primary="true"]:hover {{ background:{C_PRIMARY_DARK}; border-color:{C_PRIMARY_DARK}; }}
QPushButton[rec="true"] {{ background:#E5484D; color:white; border:1px solid #E5484D; font-weight:600; }}
QPushButton[rec="true"]:hover {{ background:#CC3A3F; }}
QPushButton::menu-indicator {{ image:none; width:0; }}
QLineEdit, QSpinBox, QDoubleSpinBox, QComboBox {{ background:#F7F9FD; border:1px solid #CFDAEA; border-radius:6px;
    padding:3px 6px; min-height:22px; selection-background-color:{C_PRIMARY}; }}
QLineEdit:focus, QSpinBox:focus, QDoubleSpinBox:focus, QComboBox:focus {{ border:1px solid #3B82F6; background:white; }}
QLineEdit:disabled {{ color:#7D8A9E; background:#F1F4F8; }}
QLineEdit[readOnly="true"] {{ color:#55657C; }}
QComboBox::drop-down {{ border:none; width:22px; }}
QComboBox::down-arrow {{ image:url({{A}}/down.png); width:9px; height:9px; }}
QComboBox::down-arrow:disabled {{ image:url({{A}}/down_dis.png); }}
QSpinBox, QDoubleSpinBox {{ padding-right:22px; }}
QAbstractSpinBox::up-button {{ subcontrol-origin:border; subcontrol-position:top right; width:20px;
    border:none; border-left:1px solid #E1E8F3; border-top-right-radius:6px; background:transparent; }}
QAbstractSpinBox::down-button {{ subcontrol-origin:border; subcontrol-position:bottom right; width:20px;
    border:none; border-left:1px solid #E1E8F3; border-bottom-right-radius:6px; background:transparent; }}
QAbstractSpinBox::up-button:hover, QAbstractSpinBox::down-button:hover {{ background:#E6EEFD; }}
QAbstractSpinBox::up-arrow {{ image:url({{A}}/up.png); width:8px; height:8px; }}
QAbstractSpinBox::down-arrow {{ image:url({{A}}/down.png); width:8px; height:8px; }}
QAbstractSpinBox::up-arrow:disabled, QAbstractSpinBox::up-arrow:off {{ image:url({{A}}/up_dis.png); }}
QAbstractSpinBox::down-arrow:disabled, QAbstractSpinBox::down-arrow:off {{ image:url({{A}}/down_dis.png); }}
QComboBox QAbstractItemView {{ background:white; border:1px solid {C_BORDER}; selection-background-color:{C_PRIMARY};
    selection-color:white; outline:0; }}
QListWidget {{ background:white; border:none; outline:0; }}
QListWidget::item {{ padding:5px 4px; border-radius:7px; margin:1px 0px; }}
QListWidget::item:selected {{ background:{C_PRIMARY}; color:white; }}
QListWidget::item:hover:!selected {{ background:#EEF4FF; }}
QCheckBox {{ spacing:6px; }}
QCheckBox::indicator {{ width:15px; height:15px; border-radius:4px; border:1px solid #AFC0DA; background:white; }}
QCheckBox::indicator:hover {{ border-color:#3B82F6; }}
QCheckBox::indicator:checked {{ background:{C_PRIMARY}; border-color:{C_PRIMARY}; image:url({{A}}/check.png); }}
QCheckBox::indicator:checked:disabled {{ background:#B9C6DA; border-color:#B9C6DA; }}
QCheckBox:disabled {{ color:#A9B4C4; }}
QSplitter::handle {{ background:transparent; }}
QScrollArea {{ border:none; background:transparent; }}
QScrollBar:vertical {{ background:transparent; width:10px; margin:2px; }}
QScrollBar::handle:vertical {{ background:#C8D5EA; border-radius:4px; min-height:30px; }}
QScrollBar::handle:vertical:hover {{ background:#9FB6DD; }}
QScrollBar:horizontal {{ background:transparent; height:10px; margin:2px; }}
QScrollBar::handle:horizontal {{ background:#C8D5EA; border-radius:4px; min-width:30px; }}
QScrollBar::add-line, QScrollBar::sub-line {{ width:0; height:0; }}
QScrollBar::add-page, QScrollBar::sub-page {{ background:transparent; }}
QStatusBar {{ background:white; border-top:1px solid {C_BORDER}; }}
QStatusBar QLabel {{ color:{C_MUTED}; padding:2px 8px; font-size:8.5pt; }}
QToolTip {{ background:#1E2A3B; color:white; border:none; padding:5px 8px; border-radius:4px; }}
QMenu {{ background:white; border:1px solid {C_BORDER}; padding:4px; }}
QMenu::item {{ padding:7px 22px; border-radius:5px; }}
QMenu::item:selected {{ background:{C_PRIMARY}; color:white; }}
QMenu::separator {{ height:1px; background:{C_BORDER}; margin:4px 8px; }}
QDialog {{ background:white; }}
QMessageBox {{ background:white; }}
"""


def build_style():
    try:
        a = ensure_ui_assets()
    except Exception:
        a = ""
    return STYLE.replace("{A}", a)


def main():
    if len(sys.argv) >= 3 and sys.argv[1] == "--make-icon":
        write_icon(sys.argv[2])
        return
    if hasattr(Qt, "HighDpiScaleFactorRoundingPolicy"):
        QApplication.setHighDpiScaleFactorRoundingPolicy(Qt.HighDpiScaleFactorRoundingPolicy.PassThrough)
    app = QApplication(sys.argv)
    app.setApplicationName(APP_NAME)
    app.setStyle("Fusion")
    font = QFont("Malgun Gothic" if sys.platform.startswith("win") else app.font().family())
    font.setPointSizeF(9.5)
    app.setFont(font)
    app.setStyleSheet(build_style())
    w = MainWindow()
    w.show()
    # 실행 인자로 프로젝트 파일 열기 (파일 연결/드래그 실행)
    args = [a for a in sys.argv[1:] if os.path.isfile(a)]
    if args:
        if args[0].lower().endswith((PROJECT_EXT, ".json")):
            w.load_project_file(args[0])
    sys.exit(app.exec())


if __name__ == "__main__":
    main()
