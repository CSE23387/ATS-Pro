"""DOCX input: read the Word file in memory, rebuild a simple PDF in memory, then reuse parse_pdf.
Layout checks (columns, fonts) reflect the rebuilt PDF; tables, images and links come from the DOCX itself."""
import io
from typing import List

from docx import Document
from docx.table import Table
from docx.text.paragraph import Paragraph
from reportlab.lib.pagesizes import A4
from reportlab.lib.utils import simpleSplit
from reportlab.pdfgen import canvas

from .parser import MAX_BYTES, Parsed, PDFError, parse_pdf


def is_docx(data: bytes) -> bool:
    """DOCX files are ZIP archives (magic bytes PK\\x03\\x04)."""
    return data[:4] == b"PK\x03\x04"


def _rows(doc) -> List[tuple]:
    """Yield (text, bold, bullet) in document order, including table cell text."""
    out = []
    for child in doc.element.body.iterchildren():
        if child.tag.endswith("}p"):
            p = Paragraph(child, doc)
            t = p.text.strip()
            if t:
                style = (p.style.name or "").lower() if p.style is not None else ""
                out.append((t, style.startswith("heading") or style == "title", "list" in style))
        elif child.tag.endswith("}tbl"):
            for row in Table(child, doc).rows:
                t = "  ".join(c.text.strip() for c in row.cells if c.text.strip())
                if t:
                    out.append((t, False, False))
    return out


def parse_docx(data: bytes, render: bool = True) -> Parsed:
    if not data:
        raise PDFError("The file is empty.")
    if len(data) > MAX_BYTES:
        raise PDFError("File is larger than 5 MB.")
    try:
        doc = Document(io.BytesIO(data))
    except Exception:
        raise PDFError("Could not open this Word file (corrupt or not a .docx).")

    # Rebuild a plain single-column PDF in memory
    buf = io.BytesIO()
    c = canvas.Canvas(buf, pagesize=A4)
    w, h = A4
    y = h - 50
    for text, bold, bullet in _rows(doc):
        font, size = ("Helvetica-Bold", 13) if bold else ("Helvetica", 11)
        text = ("\u2022 " if bullet else "") + text
        text = text.encode("cp1252", "replace").decode("cp1252")
        for ln in simpleSplit(text, font, size, w - 100):
            if y < 50:
                c.showPage()
                y = h - 50
            c.setFont(font, size)
            c.drawString(50, y, ln)
            y -= size + 4
        y -= 3
    c.save()

    parsed = parse_pdf(buf.getvalue(), render)  # raises PDFError if there is almost no text

    # Real facts from the DOCX itself
    parsed.table_count = len(doc.tables)
    parsed.image_count = len(doc.inline_shapes)
    parsed.links = [
        r.target_ref
        for r in doc.part.rels.values()
        if (r.reltype or "").endswith("/hyperlink")
    ]
    return parsed