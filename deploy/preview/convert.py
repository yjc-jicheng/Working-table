"""Private LibreOffice worker. Receives only the selected presentation, never a URL."""

import os
from pathlib import Path
import shutil
import signal
import subprocess
import tempfile
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from zipfile import BadZipFile, ZipFile

MAX_UPLOAD = 50 * 1024**2
MAX_PDF = 64 * 1024**2
SLOT = threading.BoundedSemaphore(1)


def convert(source):
    work = source.parent
    if source.suffix == ".pptx":
        with ZipFile(source) as archive:
            if ("ppt/presentation.xml" not in archive.namelist()
                    or sum(part.file_size for part in archive.infolist()) > 512 * 1024**2):
                raise ValueError("not a supported presentation")
    else:
        with source.open("rb") as data:
            if data.read(8) != bytes.fromhex("d0cf11e0a1b11ae1"):
                raise ValueError("not an OLE file")

    profile = work / "profile"
    (profile / "user").mkdir(parents=True)
    (profile / "user/registrymodifications.xcu").write_text(
        '<oor:items xmlns:oor="http://openoffice.org/2001/registry">'
        '<item oor:path="/org.openoffice.Office.Common/Security/Scripting">'
        '<prop oor:name="MacroSecurityLevel" oor:op="fuse"><value>3</value></prop>'
        '</item></oor:items>', encoding="utf-8")
    process = subprocess.Popen([
        "soffice", "-env:UserInstallation=" + profile.as_uri(),
        "--headless", "--nologo", "--nodefault", "--norestore", "--nofirststartwizard",
        "--convert-to", "pdf:impress_pdf_Export", "--outdir", str(work), str(source)
    ], cwd=work, start_new_session=True, stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL, env={**os.environ, "TMPDIR": str(work),
                                        "XDG_CACHE_HOME": str(work / "cache")})
    try:
        result = process.wait(timeout=40)
    except subprocess.TimeoutExpired:
        try:
            os.killpg(process.pid, signal.SIGKILL)
        except ProcessLookupError:
            pass
        process.wait()
        raise
    pdf = source.with_suffix(".pdf")
    if result or not pdf.is_file() or pdf.is_symlink() or not 0 < pdf.stat().st_size <= MAX_PDF:
        raise ValueError("no usable PDF")
    return pdf


class Converter(BaseHTTPRequestHandler):
    timeout = 12

    def log_message(self, *_):
        pass

    def do_GET(self):
        self.send_response(204 if self.path == "/health" and shutil.which("soffice") else 404)
        self.end_headers()

    def do_POST(self):
        if self.path not in ("/convert/ppt", "/convert/pptx"):
            return self.send_error(404)
        try:
            size = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            return self.send_error(400)
        if not 0 < size <= MAX_UPLOAD:
            return self.send_error(413)
        # Leave a short grace period for cleanup after the previous download.
        if not SLOT.acquire(timeout=0.25):
            return self.send_error(503)
        try:
            with tempfile.TemporaryDirectory(prefix="slides-") as folder:
                source = Path(folder) / ("slides." + self.path.rsplit("/", 1)[1])
                with source.open("xb") as output:
                    while size:
                        chunk = self.rfile.read(min(size, 65536))
                        if not chunk:
                            return self.send_error(400)
                        output.write(chunk)
                        size -= len(chunk)
                try:
                    pdf = convert(source)
                except subprocess.TimeoutExpired:
                    return self.send_error(504)
                except (OSError, BadZipFile, ValueError):
                    return self.send_error(422)
                with pdf.open("rb") as data:
                    if data.read(5) != b"%PDF-":
                        return self.send_error(422)
                    data.seek(0)
                    self.send_response(200)
                    self.send_header("Content-Type", "application/pdf")
                    self.send_header("Content-Length", str(pdf.stat().st_size))
                    self.send_header("Cache-Control", "no-store")
                    self.end_headers()
                    shutil.copyfileobj(data, self.wfile)
        except (ConnectionError, TimeoutError):
            pass
        finally:
            SLOT.release()


if __name__ == "__main__":
    ThreadingHTTPServer(("0.0.0.0", 3000), Converter).serve_forever()
