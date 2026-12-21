#!/usr/bin/env python3
"""Offline release gate for optional paid paper materials. Never reads buyer files."""
from __future__ import annotations

import argparse
import datetime as dt
import json
from pathlib import Path, PurePosixPath
import re
import subprocess

PRODUCT_IDS = ("atlas", "poster", "cards", "classroom", "complete")
# Public repo currently has no downloadable document/archive binaries.
# An intentional free sample needs a separately reviewed policy change.
BLOCKED_SUFFIXES = {
    ".pdf", ".zip", ".7z", ".rar", ".tar", ".gz", ".bz2", ".xz",
    ".doc", ".docx", ".ppt", ".pptx", ".xls", ".xlsx", ".odt", ".odp",
    ".epub", ".psd", ".ai", ".indd", ".key", ".pages", ".numbers",
}
ARTICLE = re.compile(r"https://note\.com/[A-Za-z0-9_]+/n/n[0-9a-f]+")
ROOT = Path(__file__).resolve().parents[1]


class MaterialsGateError(ValueError):
    pass


def app_products(source):
    marker = "const paperProducts="
    if source.count(marker) != 1:
        raise MaterialsGateError("Expected exactly one paperProducts declaration")
    raw = source.split(marker, 1)[1].lstrip()
    try:
        products, end = json.JSONDecoder().raw_decode(raw)
    except ValueError as exc:
        raise MaterialsGateError("paperProducts must remain a literal JSON array") from exc
    if not raw[end:].lstrip().startswith(";") or not isinstance(products, list):
        raise MaterialsGateError("Malformed paperProducts declaration")
    return products


def blocked_paths(paths):
    return sorted({
        name for name in paths
        if any(suffix.lower() in BLOCKED_SUFFIXES
               for suffix in PurePosixPath(name).suffixes)
    })


def validate_products(products, approvals, public_paths):
    if (not isinstance(products, list)
            or any(not isinstance(p, dict) for p in products)
            or tuple(p.get("id") for p in products) != PRODUCT_IDS):
        raise MaterialsGateError("Unexpected or duplicated product IDs")
    if not isinstance(approvals, dict) or set(approvals) != set(PRODUCT_IDS):
        raise MaterialsGateError("Approval register must contain the five exact IDs")
    active = set()
    pending = 0
    for product in products:
        pid = product["id"]
        if not {"noteUrl", "price", "art"}.issubset(product):
            raise MaterialsGateError(f"{pid}: missing public fields")
        if product["art"] not in public_paths:
            raise MaterialsGateError(f"{pid}: art missing from public runtime")
        url, price, approved = product["noteUrl"], product["price"], approvals[pid]
        if url is None and price is None:
            if approved is not None:
                raise MaterialsGateError(f"{pid}: approval exists but offer is pending")
            pending += 1
            continue
        if not isinstance(url, str) or not ARTICLE.fullmatch(url):
            raise MaterialsGateError(f"{pid}: invalid note article URL")
        if type(price) is not int or price <= 0:
            raise MaterialsGateError(f"{pid}: positive integer price required")
        if url in active:
            raise MaterialsGateError(f"{pid}: reused article URL")
        if not isinstance(approved, dict) or set(approved) != {
            "noteUrl", "price", "checkedOn", "articleChecked",
            "priceChecked", "downloadChecked", "rightsChecked",
        }:
            raise MaterialsGateError(f"{pid}: complete explicit approval required")
        if (approved["noteUrl"] != url or type(approved["price"]) is not int
                or approved["price"] != price):
            raise MaterialsGateError(f"{pid}: approval does not match offer")
        for field in ("articleChecked", "priceChecked", "downloadChecked", "rightsChecked"):
            if approved[field] is not True:
                raise MaterialsGateError(f"{pid}: {field} not confirmed")
        try:
            date = dt.date.fromisoformat(approved["checkedOn"])
            if date.isoformat() != approved["checkedOn"] or date > dt.date.today():
                raise ValueError("noncanonical or future date")
        except (ValueError, TypeError) as exc:
            raise MaterialsGateError(f"{pid}: invalid approval date") from exc
        active.add(url)
    return {"pending": pending, "active": len(active)}


def tracked_paths(root):
    try:
        proc = subprocess.run(
            ["git", "ls-files", "-z", "--cached"], cwd=root,
            check=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE,
        )
    except (OSError, subprocess.CalledProcessError) as exc:
        raise MaterialsGateError("Run in a Git checkout to check tracked files") from exc
    return proc.stdout.decode("utf-8", errors="surrogateescape").split("\0")


def run(root=ROOT):
    root = Path(root)
    manifest = json.loads((root / "release-manifest.json").read_text(encoding="utf-8"))
    public_paths = {row["path"] for row in manifest["files"]}
    unsafe = blocked_paths(public_paths | set(tracked_paths(root)))
    if unsafe:
        raise MaterialsGateError("Unreviewed document/archive in public repository: " + ", ".join(unsafe))
    registry = json.loads((root / "docs/materials-offers.json").read_text(encoding="utf-8"))
    if not isinstance(registry, dict) or set(registry) != {"schemaVersion", "offers"} or registry["schemaVersion"] != 1:
        raise MaterialsGateError("Unknown approval register schema")
    products = app_products((root / "src/app.js").read_text(encoding="utf-8"))
    result = validate_products(products, registry["offers"], public_paths)
    return {"verified": True, **result, "trackedDocumentArchiveCheck": "passed"}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", type=Path, default=ROOT)
    args = parser.parse_args()
    try:
        print(json.dumps(run(args.root), ensure_ascii=False))
    except (MaterialsGateError, OSError, ValueError, KeyError, TypeError) as exc:
        parser.exit(1, f"Materials gate failed: {exc}\n")


if __name__ == "__main__":
    main()
