"""Create an installable Decky archive from an explicit list of release files."""
from hashlib import sha256
import json
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

root = Path(__file__).resolve().parent
version = json.loads((root / "package.json").read_text())["version"]
output = root / "out"
output.mkdir(exist_ok=True)
package = output / f"FamilyPlayers-v{version}.zip"
files = ["plugin.json", "package.json", "main.py", "dist/index.js", "README.md",
         "LICENSE", "LICENSE.decky-api"]

with ZipFile(package, "w") as bundle:
    for name in files:
        entry = ZipInfo("FamilyPlayers/" + name)
        entry.create_system = 3
        entry.external_attr = 0o100644 << 16
        bundle.writestr(entry, (root / name).read_bytes(), compress_type=ZIP_DEFLATED)

digest = sha256(package.read_bytes()).hexdigest()
(output / "SHA256SUMS").write_text(f"{digest}  {package.name}\n")
print(package.name, digest)
