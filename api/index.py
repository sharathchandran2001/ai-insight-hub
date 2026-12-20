"""Vercel entrypoint for the Quantum Lab API.

Serves the FastAPI app at /api/quantum/*. The /api/insights route used by the
AI Insight Hub is handled separately and is untouched by this.
"""
from __future__ import annotations

import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from quantum.main import app as fastapi_app  # noqa: E402

_KNOWN = {r.path for r in fastapi_app.routes if hasattr(r, "path")}


class PathNormaliser:
    """Resolve the route whether or not the rewrite preserves the prefix."""

    def __init__(self, inner):
        self.inner = inner

    async def __call__(self, scope, receive, send):
        if scope.get("type") == "http":
            path = scope.get("path", "")
            if path not in _KNOWN:
                for candidate in (
                    f"/api/quantum{path}",
                    f"/api{path}",
                    path.replace("/api/api/", "/api/", 1),
                ):
                    if candidate in _KNOWN:
                        scope = dict(scope, path=candidate,
                                     raw_path=candidate.encode())
                        break
        await self.inner(scope, receive, send)


app = PathNormaliser(fastapi_app)
