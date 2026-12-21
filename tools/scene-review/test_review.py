"""Portable smoke tests. Only temporary, local fixtures are used."""
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

from compare import comparison


class SceneReviewTest(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        self.out = self.root / "proof"

    def run_scene(self, html, status):
        (self.root / "game.html").write_text(
            '<meta name="viewport" content="width=device-width"><main id="playing">' +
            html + '</main><script>document.querySelector("main").dataset.ready=1</script>')
        result = subprocess.run([
            sys.executable, str(Path(__file__).with_name("review.py")), "--game", "custom",
            "--root", str(self.root), "--path", "game.html?t=3", "--out", str(self.out),
            "--size", "320", "480", "--ready", "#playing[data-ready='1']"
        ], capture_output=True, text=True, timeout=55)
        self.assertEqual(result.returncode, status, result.stderr)
        return json.loads((self.out / "report.json").read_text())["games"]["custom"]

    def test_new_game(self):
        game = self.run_scene('<style>main{height:200px;background:navy}</style>', 0)
        self.assertTrue(game["ok"])
        self.assertEqual(game["shots"]["play"]["size"], [320, 480])
        self.assertIn("data:image/png", comparison(self.out, self.out))
        (self.out / "custom/play.png").write_bytes(b"changed")
        with self.assertRaisesRegex(ValueError, "Evidence changed"):
            comparison(self.out)

    def test_blank(self):
        game = self.run_scene('<style>main{height:200px}</style>', 1)
        self.assertFalse(game["ok"])
        self.assertIn("Nearly uniform", game["errors"][0])
        with self.assertRaisesRegex(ValueError, "Unverified"):
            comparison(self.out)


if __name__ == "__main__":
    unittest.main()
