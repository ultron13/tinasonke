from pathlib import Path
import json


def test_package_manifest_exists_and_is_valid_json():
    manifest_path = Path(__file__).resolve().parents[1] / "package.json"

    assert manifest_path.exists()

    manifest = json.loads(manifest_path.read_text())

    assert manifest["name"] == "farmconnect-sa-backend"
    assert manifest["private"] is True
    assert manifest["type"] == "module"
