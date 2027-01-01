"""Worker-only calculation. The API needs neither fpdf2 nor the generated file."""

from base64 import b64encode
from hashlib import sha256


def sales_pdf(units: list[int]) -> bytes:
    from fpdf import FPDF, __version__

    if __version__ != "2.9.1":
        raise RuntimeError("Use the reviewed fpdf2 release in a clean worker environment.")
    pdf = FPDF()
    pdf.add_page()
    pdf.set_font("Helvetica", style="B", size=16)
    pdf.cell(h=10, text=f"Units sold: {sum(units)}", new_x="LMARGIN", new_y="NEXT")
    pdf.set_font("Helvetica", size=12)
    for day, count in enumerate(units, start=1):
        pdf.cell(h=7, text=f"Day {day}: {count}", new_x="LMARGIN", new_y="NEXT")
    return bytes(pdf.output())


def calculate(batch):
    document = sales_pdf(batch["units"])
    # The app_jobs queue accepts small JSON results. Keep the PDF and its
    # receipt in a single commit. An interrupted render has no side effects.
    return {
        "data": b64encode(document).decode("ascii"),
        "size": len(document),
        "sha256": sha256(document).hexdigest(),
    }
