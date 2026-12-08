"""Render and verify the historical case catalogue from export-numeric-cases.js.

Usage: python tools/render-numeric-cases-pdf.py cases.json catalogue.pdf
The verification step requires Poppler's pdftotext on PATH.
"""
import argparse
import json
import os
from pathlib import Path
import re
import subprocess

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen.canvas import Canvas


SECTIONS = (
    ("integral", "01", "定积分", "DEFINITE INTEGRALS", "1.151e-9", "int(f, lo, hi) 使用下限 lo 和上限 hi。"),
    ("derivative", "02", "求导", "DERIVATIVES", "2.562e-12", "deriv(f, x0) 在 x0 处求导。"),
    ("roots", "03", "求根", "ROOT FINDING", "2.342e-16", "在 [-1, 1] 内求 f(x)=0 的实根。REF 按从小到大列出参考根。"),
    ("matrix", "04", "矩阵", "MATRIX OPERATIONS", "4.441e-16", "A、B、C 是原始输入矩阵，按行列出；REF 为参考结果。"),
)
W, H = A4
M = 40
TOP, BOTTOM = H - 137, 56
LEAD, SIZE = 11.7, 9
LABEL_W = 49
INK = colors.HexColor("#172836")
MUTED = colors.HexColor("#476272")
ACCENT = colors.HexColor("#086970")
LIGHT = colors.HexColor("#EDF5F6")
RULE = colors.HexColor("#C9DDE0")


def compact(value):
    return json.dumps(value, separators=(",", ":"), allow_nan=False)


def case_fields(case):
    fields = [("EXPR", case["expr"])]
    if case["kind"] == "matrix":
        fields.extend((k, compact(case["data"][k]["values"])) for k in ("A", "B", "C"))
    fields.extend((("REF", compact(case["expected"])), ("TOL", compact(case["tol"]))))
    return fields


def render(data, path, fonts):
    pdfmetrics.registerFont(TTFont("Han", str(fonts / "simhei.ttf")))
    pdfmetrics.registerFont(TTFont("Mono", str(fonts / "consola.ttf")))
    cols = int((W - M * 2 - LABEL_W - 12) / pdfmetrics.stringWidth("0", "Mono", SIZE))

    def wrap(fields):
        rows = []
        for label, content in fields:
            assert content and content.isascii() and not any(char.isspace() for char in content), content
            rows.extend((label if offset == 0 else "", content[offset:offset + cols])
                        for offset in range(0, len(content), cols))
        return rows

    def paginate(records):
        pages, page, used = [], [], 0
        for name, fields in records:
            rows = wrap(fields)
            height = 30 + LEAD * len(rows)
            if height > TOP - BOTTOM:
                raise ValueError(f"{name} does not fit on one page")
            if used + height > TOP - BOTTOM:
                pages.append(page)
                page, used = [], 0
            page.append((name, rows, height))
            used += height
        return pages + [page]

    sections = []
    for kind, index, cn, en, err, note in SECTIONS:
        records = [(f"CASE {x['id']:05d}", case_fields(x)) for x in data["cases"] if x["kind"] == kind]
        assert len(records) == 2500
        sections.append((kind, index, cn, en, err, note, paginate(records)))
    sections.append(("edge", "A", "边界探针", "BOUNDARY PROBES", "-",
                     "附录另外列出 18 条边界探针；不计入正文 10,000 条。",
                     paginate([(f"EDGE {i:02d}", [("INPUT", x)]) for i, x in enumerate(data["edge"], 1)])))
    total = 1 + sum(len(pages) for *_, pages in sections)
    path.parent.mkdir(parents=True, exist_ok=True)
    c = Canvas(str(path), pagesize=A4, pageCompression=1)
    c.setTitle("WebCASIO v3.2.0 | 10,000 numerical test cases")
    c.setAuthor("WebCASIO")

    def text(x, y, value, size=10, font="Helvetica", color=INK, right=False):
        c.setFillColor(color)
        c.setFont(font, size)
        (c.drawRightString if right else c.drawString)(x, y, value)

    def rect(x, y, width, height, color):
        c.setFillColor(color)
        c.rect(x, y, width, height, fill=1, stroke=0)

    def line(y):
        c.setStrokeColor(RULE)
        c.setLineWidth(0.7)
        c.line(M, y, W - M, y)

    def frame(tag):
        rect(M, H - 38, 20, 3, ACCENT)
        text(M, H - 55, "WEBCASIO  /  NUMERICAL TEST CATALOGUE", 8, "Helvetica-Bold", ACCENT)
        text(W - M, H - 55, tag, 8, "Helvetica", MUTED, right=True)
        line(44)
        text(M, 29, f"v3.2.0   /   {data['revision']}   /   seed {data['seed']}", 8, "Helvetica", MUTED)
        text(W - M, 29, f"{c.getPageNumber()} / {total}", 8, "Helvetica", MUTED, right=True)

    c.bookmarkPage("cover")
    c.addOutlineEntry("封面与索引", "cover")
    frame("HISTORICAL REGRESSION")
    text(M, H - 117, "10,000", 61, "Helvetica-Bold")
    text(M, H - 153, "条数值回归表达式", 29, "Han")
    text(M, H - 192, "历史版本 v3.2.0  ·  定积分 / 求导 / 求根 / 矩阵", 13, "Han", ACCENT)
    for i, s in enumerate((
        "目录中的用例按类别归档，CASE 编号保留生成顺序。",
        "表达式由固定提交和随机种子复原；折行只是排版，不省略任何字符。",
        "REF / TOL 分别是生成器给出的参考值与容差，不是历史实测逐项日志。",
        "上次运行记录：10,000 / 10,000 通过。此次导出不是重跑，也不是逐键记录。",
    )):
        text(M, H - 237 - 20 * i, s, 10.7, "Han")
    text(M, H - 343, "目录  /  点击跳转", 15, "Han")
    text(W - M, H - 343, "历史通过数 / 最大误差  /  起始页", 9.7, "Han", MUTED, right=True)
    first = 2
    starts = {}
    for i, (kind, index, cn, en, err, _, pages) in enumerate(sections):
        y = H - 364 - 43 * i
        rect(M, y - 35, W - 2 * M, 36, LIGHT)
        text(M + 11, y - 21, index, 10, "Helvetica-Bold", ACCENT)
        text(M + 42, y - 21, cn, 13, "Han")
        text(M + 114, y - 21, en, 8, "Helvetica", MUTED)
        result = f"2500 / 2500   ·   {err}" if kind != "edge" else "18 additional inputs"
        text(W - M - 55, y - 21, result, 9, "Helvetica", INK, right=True)
        text(W - M - 12, y - 21, str(first), 11, "Helvetica-Bold", ACCENT, right=True)
        c.linkRect("", kind, (M, y - 35, W - M, y + 1), thickness=0)
        starts[kind] = first
        first += len(pages)
    text(M, 160, "复现来源", 12, "Han", ACCENT)
    text(M, 141, f"{data['revision']}:tools/numeric-stress.js   |   seed {data['seed']}", 9, "Mono")
    text(M, 123, "上次结果汇总：docs/CHECKPOINT-numerics.md。", 10, "Han", MUTED)
    c.showPage()

    for kind, index, cn, en, _, note, pages in sections:
        for offset, page in enumerate(pages, 1):
            if offset == 1:
                c.bookmarkPage(kind)
                c.addOutlineEntry(f"{index} {cn}", kind)
            frame(f"{en}   /   {offset} OF {len(pages)}")
            text(M, H - 91, f"{index}  {cn}", 23, "Han")
            text(M, H - 113, note, 10, "Han", MUTED)
            y = TOP
            for name, rows, height in page:
                rect(M, y - 18, W - 2 * M, 18, LIGHT)
                text(M + 7, y - 12.5, name, 8.8, "Helvetica-Bold", ACCENT)
                for i, (label, content) in enumerate(rows):
                    yy = y - 31 - i * LEAD
                    text(M + 7, yy, label, 7.3, "Helvetica-Bold", MUTED)
                    text(M + LABEL_W, yy, content, SIZE, "Mono")
                y -= height
            c.showPage()
    c.save()
    return total, starts


def verify(data, path):
    output = subprocess.check_output(["pdftotext", "-enc", "UTF-8", "-layout", str(path), "-"])
    expected = {f"CASE {x['id']:05d}": dict(case_fields(x)) for x in data["cases"]}
    expected.update({f"EDGE {i:02d}": {"INPUT": x} for i, x in enumerate(data["edge"], 1)})
    extracted = {}
    for page in output.decode("utf-8").split("\f"):
        name = field = None
        for row in page.splitlines():
            s = row.strip()
            if re.fullmatch(r"CASE \d{5}|EDGE \d{2}", s):
                assert s not in extracted, s
                name = s
                extracted[name] = {}
                field = None
            elif name and (field_match := re.fullmatch(r"\s*(EXPR|REF|TOL|A|B|C|INPUT)\s+(\S+)\s*", row)):
                assert field_match[1] not in extracted[name], row
                field, value = field_match.groups()
                extracted[name][field] = value
            elif field and s and not any(char.isspace() for char in s):
                extracted[name][field] += s
    assert extracted.keys() == expected.keys(), set(expected) ^ set(extracted)
    for name, values in expected.items():
        assert extracted[name] == values, (name, extracted[name], values)
    return len(extracted)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("json", type=Path)
    parser.add_argument("pdf", type=Path)
    parser.add_argument("--fonts", type=Path, default=Path(os.environ.get("WINDIR", "C:/Windows")) / "Fonts")
    args = parser.parse_args()
    data = json.loads(args.json.read_text(encoding="utf-8-sig"))
    assert len(data["cases"]) == 10000 and len(data["edge"]) == 18
    page_count, starts = render(data, args.pdf, args.fonts)
    print(f"PDF {page_count} pages, section starting pages: {starts}")
    print(f"Exact text round-trip verified for {verify(data, args.pdf)} records")


if __name__ == "__main__":
    main()
