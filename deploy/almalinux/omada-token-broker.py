import json
import os
import ssl
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.request import Request, urlopen

HOST = os.environ.get("OMADA_BROKER_HOST", "127.0.0.1")
PORT = int(os.environ.get("OMADA_BROKER_PORT", "8055"))
CONTROLLER_URL = os.environ.get("OMADA_CONTROLLER_URL", "https://127.0.0.1:8043").rstrip("/")
OMADA_ID = os.environ.get("OMADA_ID", "")
CLIENT_ID = os.environ.get("CLIENT_ID", "")
CLIENT_SECRET = os.environ.get("CLIENT_SECRET", "")


def as_int(value, fallback):
    try:
        return int(value)
    except (TypeError, ValueError):
        return fallback


def issue_token():
    missing = [
        name
        for name, value in (
            ("OMADA_ID", OMADA_ID),
            ("CLIENT_ID", CLIENT_ID),
            ("CLIENT_SECRET", CLIENT_SECRET),
        )
        if not value
    ]
    if missing:
        raise RuntimeError("Missing env: " + ", ".join(missing))

    body = json.dumps(
        {
            "omadacId": OMADA_ID,
            "client_id": CLIENT_ID,
            "client_secret": CLIENT_SECRET,
        }
    ).encode("utf-8")

    request = Request(
        f"{CONTROLLER_URL}/openapi/authorize/token?grant_type=client_credentials",
        data=body,
        headers={"Content-Type": "application/json"},
        method="POST",
    )

    context = ssl.create_default_context()
    context.check_hostname = False
    context.verify_mode = ssl.CERT_NONE

    with urlopen(request, context=context, timeout=15) as response:
        payload = json.loads(response.read().decode("utf-8", "replace"))

    if payload.get("errorCode") not in (0, None):
        raise RuntimeError(payload.get("msg") or f"Controller error {payload.get('errorCode')}")

    result = payload.get("result") or {}
    access_token = result.get("accessToken") or result.get("token")
    if not access_token:
        raise RuntimeError("Controller response missing accessToken")

    return {
        "accessToken": access_token,
        "expiresIn": as_int(result.get("expiresIn"), 7200),
        "tokenType": result.get("tokenType") or "bearer",
        "omadacId": result.get("omadacId") or OMADA_ID,
    }


class BrokerHandler(BaseHTTPRequestHandler):
    server_version = "OmadaTokenBroker/1.0"

    def send_json(self, status, payload):
        body = json.dumps(payload).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.path.rstrip("/") in ("/health", "/healthz"):
            self.send_json(
                200,
                {
                    "status": "ok",
                    "controller": CONTROLLER_URL,
                    "omadaIdConfigured": bool(OMADA_ID),
                },
            )
            return
        self.send_json(404, {"error": "not found"})

    def do_POST(self):
        if self.path.rstrip("/") not in ("/token", ""):
            self.send_json(404, {"error": "not found"})
            return
        try:
            self.send_json(200, issue_token())
        except Exception as exc:
            self.send_json(502, {"error": str(exc)})

    def log_message(self, fmt, *args):
        return


if __name__ == "__main__":
    ThreadingHTTPServer((HOST, PORT), BrokerHandler).serve_forever()
