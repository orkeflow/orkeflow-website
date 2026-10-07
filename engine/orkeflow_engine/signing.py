"""HMAC-SHA256 over the exact request body: the scheme of src/lib/pipeline/signing.ts."""

import hashlib
import hmac

PREFIX = "sha256="


def sign(body: bytes, secret: str) -> str:
    return PREFIX + hmac.new(secret.encode(), body, hashlib.sha256).hexdigest()


def verify(body: bytes, signature: str | None, secret: str) -> bool:
    if not secret or not signature or not signature.startswith(PREFIX):
        return False
    return hmac.compare_digest(sign(body, secret), signature)
