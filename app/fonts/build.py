"""Tạo lại các file phông trong thư mục này (chỉ cần khi đổi phông hoặc độ đậm).

Vì sao không dùng next/font/google: phông của Google chia nhỏ theo bảng chữ, một trang tiếng Việt phải tải 6 file (222 KB).
Ở đây chữ thường và chữ Việt gộp một file (*-core), chữ cái châu Âu khác (*-ext) chỉ tải khi trang có dùng, ví dụ tên tác giả.

Cách chạy: pip install fonttools brotli; tải inter.ttf và fraunces.ttf (bản variable) từ github.com/google/fonts/tree/main/ofl
vào thư mục này; python build.py; rồi xoá hai file .ttf.
"""
from io import BytesIO

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont


def chars(ranges):
    out = set()
    for part in ranges.split():
        a, _, b = part.partition("-")
        out |= set(range(int(a, 16), int(b or a, 16) + 1))
    return out


CORE = chars(
    "0-FF 131 152-153 2BB-2BC 2C6 2DA 2DC 304 308 329 2000-206F 20AC 2122 2191 2193 2212 2215 FEFF FFFD "
    "102-103 110-111 128-129 168-169 1A0-1A1 1AF-1B0 300-301 303-304 309 323 1EA0-1EF9 20AB"
)
EXT = chars("100-2BA 2BD-2C5 2C7-2CC 2CE-2D7 2DD-2FF 1E00-1E9F 1EF2-1EFF 2020 20A0-20AB 20AD-20C4 2113") - CORE
FONTS = {
    "inter": {"opsz": 14, "wght": (400, 700)},
    "fraunces": {"opsz": 14, "SOFT": 0, "WONK": 0, "wght": (600, 700)},
}

for name, axes in FONTS.items():
    fixed = BytesIO()
    instantiateVariableFont(TTFont(f"{name}.ttf"), axes).save(fixed)
    for part, unicodes in (("core", CORE), ("ext", EXT)):
        fixed.seek(0)
        font = TTFont(fixed)
        options = subset.Options()
        options.notdef_outline = True
        s = subset.Subsetter(options)
        s.populate(unicodes=unicodes)
        s.subset(font)
        font.flavor = "woff2"
        font.save(f"{name}-{part}.woff2")
