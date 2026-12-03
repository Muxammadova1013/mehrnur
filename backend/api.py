import argparse
import json
import posixpath
import sys
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlparse

BASE_DIR = Path(__file__).resolve().parent.parent
DATA_FILE = BASE_DIR / "data" / "exercises.json"
FRONTEND_DIR = (BASE_DIR / "fronted").resolve()

CONTENT_TYPES = {
    ".html": "text/html; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".js": "application/javascript; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".svg": "image/svg+xml",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".gif": "image/gif",
    ".webp": "image/webp",
    ".ico": "image/x-icon",
    ".woff2": "font/woff2",
}


def load_exercises():
    try:
        with DATA_FILE.open("r", encoding="utf-8") as f:
            data = json.load(f)
    except FileNotFoundError:
        sys.exit(f"Xatolik: {DATA_FILE} fayli topilmadi.")
    except json.JSONDecodeError as exc:
        sys.exit(f"Xatolik: {DATA_FILE} noto'g'ri JSON formatida: {exc}")

    topics = data.get("topics")
    if not isinstance(topics, list) or not topics:
        sys.exit("Xatolik: exercises.json ichida 'topics' ro'yxati bo'sh.")
    for topic in topics:
        if not isinstance(topic, dict) or not isinstance(topic.get("exercises"), list) or not topic["exercises"]:
            sys.exit("Xatolik: har bir mavzuda kamida bitta mashq bo'lishi kerak.")
    return data


class MehrNurHandler(BaseHTTPRequestHandler):
    server_version = "MehrNurAPI/1.1"

    def _cors_headers(self):
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")

    def _send_bytes(self, body, content_type, status=HTTPStatus.OK):
        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self._cors_headers()
        self.end_headers()
        self.wfile.write(body)

    def _send_json(self, payload, status=HTTPStatus.OK):
        body = json.dumps(payload, ensure_ascii=False, indent=2).encode("utf-8")
        self._send_bytes(body, "application/json; charset=utf-8", status)

    def _not_found(self):
        self._send_json({"error": "Sahifa topilmadi"}, HTTPStatus.NOT_FOUND)

    def _safe_static_path(self, url_path):
        relative = posixpath.normpath(unquote(url_path).replace("\\", "/").lstrip("/"))
        if relative in ("", ".", "..") or relative.startswith("../"):
            return None
        candidate = (FRONTEND_DIR / relative).resolve()
        try:
            candidate.relative_to(FRONTEND_DIR)
        except ValueError:
            return None
        return candidate if candidate.is_file() else None

    def _serve_static(self, url_path):
        candidate = self._safe_static_path(url_path)
        if candidate is None:
            self._not_found()
            return
        content_type = CONTENT_TYPES.get(candidate.suffix.lower(), "application/octet-stream")
        self._send_bytes(candidate.read_bytes(), content_type)

    def do_OPTIONS(self):
        self.send_response(HTTPStatus.NO_CONTENT)
        self._cors_headers()
        self.end_headers()

    def do_GET(self):
        path = urlparse(self.path).path

        if path in ("", "/"):
            self._serve_static("index.html")
            return

        if path == "/api/exercises":
            self._send_json(self.server.exercises)
            return

        if path == "/health":
            self._send_json({"status": "ok"})
            return

        if path.startswith("/api/"):
            self._send_json({"error": "API yo'li topilmadi"}, HTTPStatus.NOT_FOUND)
            return

        self._serve_static(path)

    def log_message(self, fmt, *args):
        sys.stdout.write("[%s] %s\n" % (self.log_date_time_string(), fmt % args))
        sys.stdout.flush()


def parse_args():
    parser = argparse.ArgumentParser(description="MehrNur platformasi uchun backend server")
    parser.add_argument("--host", default="127.0.0.1", help="Server manzili (standart: 127.0.0.1)")
    parser.add_argument("--port", type=int, default=8001, help="Port raqami (standart: 8001)")
    return parser.parse_args()


def main():
    args = parse_args()
    exercises = load_exercises()
    try:
        server = ThreadingHTTPServer((args.host, args.port), MehrNurHandler)
    except OSError as exc:
        sys.exit(f"Xatolik: {args.host}:{args.port} manzilini ochib bo'lmadi ({exc}).")
    server.daemon_threads = True
    server.exercises = exercises
    print(f"MehrNur backend ishga tushdi: http://{args.host}:{args.port}")
    print("To'xtatish uchun Ctrl+C bosing.")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nServer to'xtatildi.")
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
