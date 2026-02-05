#!/usr/bin/env python3
import json
import os
import webbrowser
from http.server import HTTPServer, SimpleHTTPRequestHandler

os.chdir(os.path.dirname(os.path.abspath(__file__)))


class BookmarkHandler(SimpleHTTPRequestHandler):
    MAX_CONTENT_LENGTH = 1048576  # 1MB limit
    ALLOWED_EXTENSIONS = {".html", ".js", ".css", ".json"}

    def do_GET(self):
        if self.path == "/":
            self.path = "/index.html"
        elif self.path.endswith("/"):
            self.send_response(403)
            self.end_headers()
            return

        path_lower = self.path.lower()
        if not any(path_lower.endswith(ext) for ext in self.ALLOWED_EXTENSIONS):
            self.send_response(403)
            self.send_header("Content-Type", "text/plain")
            self.end_headers()
            self.wfile.write(b"Access denied")
            return

        return super().do_GET()

    def do_POST(self):
        if self.path == "/save-bookmarks":
            self._save_bookmarks_handler("bookmarks.json", ["title", "url", "category"])
        elif self.path == "/save_x_bookmarks":
            self._save_bookmarks_handler(
                "x_bookmarks.json",
                [
                    "text",
                    "tweetUrl",
                    "nitterUrl",
                    "authorName",
                    "authorHandle",
                    "date",
                    "category",
                ],
            )
        else:
            self.send_response(404)
            self.end_headers()

    def _save_bookmarks_handler(self, filename, required_keys):
        try:
            content_length = int(self.headers.get("Content-Length", 0))
            if content_length > self.MAX_CONTENT_LENGTH:
                self.send_response(413)
                self.send_header("Content-Type", "application/json")
                self.end_headers()
                self.wfile.write(b'{"error": "payload too large"}')
                return

            body = self.rfile.read(content_length)
            bookmarks = json.loads(body.decode("utf-8"))

            if not isinstance(bookmarks, list):
                raise ValueError("bookmarks must be an array")

            for item in bookmarks:
                if not isinstance(item, dict) or not all(
                    k in item for k in required_keys
                ):
                    raise ValueError("invalid bookmark structure")

            with open(filename, "w") as f:
                json.dump(bookmarks, f, indent=2)

            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.end_headers()
            self.wfile.write(b'{"status": "ok"}')
        except (ValueError, json.JSONDecodeError) as e:
            self.send_response(400)
            self.send_header("Content-Type", "application/json")
            self.end_headers()
            self.wfile.write(json.dumps({"error": str(e)}).encode())
        except Exception:
            self.send_response(500)
            self.send_header("Content-Type", "application/json")
            self.end_headers()
            self.wfile.write(json.dumps({"error": "internal error"}).encode())

    def log_message(self, format, *args):
        pass


if __name__ == "__main__":
    port = 8000
    url = f"http://localhost:{port}"
    server = HTTPServer(("localhost", port), BookmarkHandler)
    print(">> opening bookmarks...")
    webbrowser.open(url)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\n>> stopped")
