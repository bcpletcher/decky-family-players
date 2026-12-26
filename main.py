"""Deck-local preferences. Steam owns logins, profile images and account changes."""
from pathlib import Path
import json
import os
import re
import tempfile

import decky

LABELS = Path(decky.DECKY_PLUGIN_SETTINGS_DIR) / "nicknames.json"
KEY = re.compile(r"[0-9a-f]{64}")


def valid_name(value):
    return (
        isinstance(value, str)
        and 1 <= len(value) <= 20
        and value == value.strip()
        and any(ch.isalnum() for ch in value)
        and all(ch.isalnum() or ch in " .'-" for ch in value)
    )


def read_labels():
    try:
        data = json.loads(LABELS.read_text(encoding="utf-8"))
    except FileNotFoundError:
        return {}
    if not isinstance(data, dict):
        raise ValueError("Invalid local nickname settings")
    return {k: v for k, v in data.items() if KEY.fullmatch(k) and valid_name(v)}


class Plugin:
    async def _main(self):
        LABELS.parent.mkdir(mode=0o700, parents=True, exist_ok=True)

    async def nicknames(self):
        return read_labels()

    async def save_nicknames(self, updates: dict):
        # Merge just the visible accounts. A profile can be signed out temporarily.
        if not isinstance(updates, dict) or not 1 <= len(updates) <= 64:
            return False
        data = read_labels()
        for key, label in updates.items():
            if not isinstance(key, str) or not KEY.fullmatch(key):
                return False
            if label == "":
                data.pop(key, None)
            elif valid_name(label):
                data[key] = label
            else:
                return False
        temp = None
        try:
            with tempfile.NamedTemporaryFile(
                "w", dir=LABELS.parent, encoding="utf-8", delete=False
            ) as f:
                temp = Path(f.name)
                json.dump(data, f, ensure_ascii=False, sort_keys=True)
                f.flush()
                os.fsync(f.fileno())
            os.replace(temp, LABELS)
        finally:
            if temp:
                temp.unlink(missing_ok=True)
        return True
