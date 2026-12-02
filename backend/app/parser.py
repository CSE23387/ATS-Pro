"""PDF parsing: validation, text lines with coordinates, fonts, links, page images.
Everything runs in memory (BytesIO). Nothing is written to disk."""
import base64
import io
from dataclasses import dataclass, field
from typing import Dict, List

import fitz  # PyMuPDF
import pdfplumber

MAX_BYTES = 5 * 1024 * 1024  # 5 MB


class PDFError(Exception):
    """Raised for any invalid upload; message is shown to the user."""


@dataclass
class Line:
    page: int
    text: str
    x0: float
    y0: float
    x1: float
    y1: float
    size: float
    font: str


@dataclass
class Parsed:
    lines: List[Line] = field(default_factory=list)
    pages: List[Dict] = field(default_factory=list)   # {w,h,img,text}
    links: List[str] = field(default_factory=list)    # clickable URIs
    fonts: List[str] = field(default_factory=list)
    sizes: List[float] = field(default_factory=list)
    page_count: int = 0
    char_count: int = 0
    table_count: int = 0
    image_count: int = 0
    scanned: bool = False


def validate(data: bytes) -> None:
    """Size + magic-byte check (real PDFs start with %PDF-)."""
    if not data:
        raise PDFError("The file is empty.")
    if len(data) > MAX_BYTES:
        raise PDFError("File is larger than 5 MB.")
    if not data.startswith(b"%PDF-"):
        raise PDFError("This is not a valid PDF file.")


def _page_image(doc: "fitz.Document", i: int) -> str:
    """Render page i to a base64 PNG data URL (1.5x zoom)."""
    pix = doc[i].get_pixmap(matrix=fitz.Matrix(1.5, 1.5))
    return "data:image/png;base64," + base64.b64encode(pix.tobytes("png")).decode()


def parse_pdf(data: bytes, render: bool = True) -> Parsed:
    validate(data)
    out = Parsed()
    try:
        doc = fitz.open(stream=data, filetype="pdf")
        plumber = pdfplumber.open(io.BytesIO(data))
    except Exception:
        raise PDFError("Could not open this PDF (corrupt or password-protected).")

    try:
        out.page_count = len(plumber.pages)
        if out.page_count == 0:
            raise PDFError("The PDF has no pages.")

        for i, page in enumerate(plumber.pages):
            # Words with font info -> group into lines by their 'top' position
            words = page.extract_words(extra_attrs=["fontname", "size"], keep_blank_chars=False)
            rows: Dict[int, list] = {}
            for w in words:
                rows.setdefault(round(w["top"] / 3), []).append(w)

            page_text = []
            for key in sorted(rows):
                ws = sorted(rows[key], key=lambda w: w["x0"])
                text = " ".join(w["text"] for w in ws).strip()
                if not text:
                    continue
                size = round(sum(w["size"] for w in ws) / len(ws), 1)
                font = ws[0]["fontname"].split("+")[-1]
                out.lines.append(
                    Line(
                        i,
                        text,
                        min(w["x0"] for w in ws),
                        min(w["top"] for w in ws),
                        max(w["x1"] for w in ws),
                        max(w["bottom"] for w in ws),
                        size,
                        font,
                    )
                )
                out.fonts.append(font)
                out.sizes.append(size)
                page_text.append(text)

            out.char_count += sum(len(t) for t in page_text)
            out.table_count += len(page.find_tables())
            out.image_count += len(page.images)
            out.pages.append(
                {
                    "w": float(page.width),
                    "h": float(page.height),
                    "img": _page_image(doc, i) if render else "",
                    "text": "\n".join(page_text),
                }
            )

            # Clickable links (PyMuPDF reads real link annotations)
            for lk in doc[i].get_links():
                if lk.get("uri"):
                    out.links.append(lk["uri"])
    finally:
        plumber.close()
        doc.close()

    # Scanned PDF = pages exist but almost no extractable text
    out.scanned = out.char_count < 50 * out.page_count
    if out.scanned:
        raise PDFError(
            "This looks like a scanned/image-only PDF. ATS cannot read it. "
            "Export a text-based PDF from Word or Google Docs."
        )
    return out