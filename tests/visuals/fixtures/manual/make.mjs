// Makes the invented brand manual: node tests/visuals/fixtures/manual/make.mjs <file.pdf>
//
// The company, its colors and its rules are made up. What makes a manual hard to take over is in it on purpose:
//   1 a cover without a statement         7 type sizes in pt
//   2 an own order of validity            8 a rule that stands in a caption only
//   3 CMYK and Pantone beside the codes   9 measures in mm, and another code for the blue of page 3
//   4 a color whose code is in a picture 10 a rule for a Word template
//   5 a clear space that is only drawn   11 a color too weak for the text it is meant for
//   6 wrong uses, only crossed out       12 an address for orders
// None of this is named in the PDF, because it is also used to try out the skills.

import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { documentPython } from "../../helpers.mjs";

const read = (name) => readFileSync(new URL(name, import.meta.url), "utf8");
const fonts = fileURLToPath(new URL("../kits/", import.meta.url));

// The fan is drawn as an image first, so that its lettering is no text in the PDF.
export const makeManual = (file) =>
  documentPython(
    `import base64, io, pypdfium2, weasyprint
def pdf(html, **options):
    return weasyprint.HTML(string=html, base_url=job["fonts"]).write_pdf(pdf_identifier=b"invented manual", **options)
with pypdfium2.PdfDocument(pdf(job["fan"])) as document:
    picture = io.BytesIO()
    document[0].render(scale=2).to_pil().quantize(64).save(picture, "PNG", optimize=True)
html = job["manual"].replace("FAN", "data:image/png;base64," + base64.b64encode(picture.getvalue()).decode())
Path(job["file"]).write_bytes(pdf(html))
answer = None`,
    { file: resolve(file), fonts, fan: read("fan.html"), manual: read("manual.html") },
  );

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (!process.argv[2]?.endsWith(".pdf")) throw new Error("Name the PDF to write");
  await makeManual(process.argv[2]);
}
