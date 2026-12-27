#!/usr/bin/env python3
"""Serve the Omar Center / KAR0218 host on the local network.

Usage:
    python serve.py                 # http://<PC-IP>:8080/
    python serve.py --port 9000

This is a read-only static file server. It never executes or sends payloads.
On the console, open the printed LAN address with the PlayStation browser.
"""
from __future__ import annotations

import argparse
import socket
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parent


class HostHandler(SimpleHTTPRequestHandler):
    """Static handler with the MIME types used by the legacy host pages."""

    extensions_map = {
        **SimpleHTTPRequestHandler.extensions_map,
        ".manifest": "text/cache-manifest",
        ".appcache": "text/cache-manifest",
        ".cache": "text/cache-manifest",
        ".bin": "application/octet-stream",
        ".elf": "application/octet-stream",
        ".bz2": "application/octet-stream",
    }

    def end_headers(self) -> None:
        # Host pages update often; never let the portal itself stick in cache.
        path = self.path.split("?", 1)[0].lower()
        if path == "/" or path.endswith(("/", ".html", ".htm", ".js", ".css", ".manifest", ".appcache", ".cache")):
            self.send_header("Cache-Control", "no-cache")
        self.send_header("X-Content-Type-Options", "nosniff")
        super().end_headers()

    def log_message(self, format: str, *args: object) -> None:  # noqa: A002
        super().log_message(format, *args)


def lan_ip() -> str:
    try:
        # UDP connect selects the outbound interface without sending any data.
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as probe:
            probe.connect(("8.8.8.8", 80))
            return probe.getsockname()[0]
    except OSError:
        try:
            return socket.gethostbyname(socket.gethostname())
        except OSError:
            return "127.0.0.1"


def main() -> None:
    parser = argparse.ArgumentParser(description="Local static server for the PlayStation host portal")
    parser.add_argument("--port", type=int, default=8080, help="TCP port (default: 8080)")
    parser.add_argument("--bind", default="0.0.0.0", help="address to bind (default: all interfaces)")
    args = parser.parse_args()

    handler = partial(HostHandler, directory=str(ROOT))
    try:
        server = ThreadingHTTPServer((args.bind, args.port), handler)
    except OSError as error:
        raise SystemExit(f"Could not start server on port {args.port}: {error}")
    print("=" * 58)
    print("  Omar Center / KAR0218 host is running")
    print(f"  This PC : http://127.0.0.1:{args.port}/")
    print(f"  Console : http://{lan_ip()}:{args.port}/")
    print("  Keep this window open. Press Ctrl+C to stop.")
    print("=" * 58, flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nServer stopped.")
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
