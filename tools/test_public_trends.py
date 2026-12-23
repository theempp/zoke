"""Check the public research launcher without an installation or network."""
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import unittest


class PublicTrends(unittest.TestCase):
    def setUp(self):
        home = tempfile.TemporaryDirectory()
        self.addCleanup(home.cleanup)
        root = Path(home.name)
        script = Path(".agents/skills/zoke-research/scripts/public_trends.py")
        self.launcher = root / script
        self.launcher.parent.mkdir(parents=True)
        shutil.copyfile(Path(__file__).resolve().parents[1] / script, self.launcher)
        self.engine = root / "private/crew-tools/last30days-4.8.1/skills/last30days/scripts/last30days.py"
        self.engine.parent.mkdir(parents=True)
        self.engine.write_text("""
import json, os, sys
from pathlib import Path
assert "TEST_PRIVATE_VALUE" not in os.environ
assert Path.home() == Path.cwd()
assert os.environ["LAST30DAYS_LIBRARY_CONTEXT"] == "off"
assert os.environ["LAST30DAYS_CONFIG_DIR"] == ""
assert os.environ["LAST30DAYS_SKIP_KEYCHAIN"] == "1"
assert os.environ["EXCLUDE_SOURCES"] == "yahoo_finance,jobs,patents"
assert "--research-only" in sys.argv
assert "--no-research-persistence" in sys.argv
if sys.argv[1] == "fail":
    sys.exit(3)
print(json.dumps(sys.argv[1:]))
""", encoding="utf8")

    def launch(self, *args):
        return subprocess.run(
            [sys.executable, "-B", str(self.launcher), *args],
            env={**os.environ, "TEST_PRIVATE_VALUE": "fixture"},
            capture_output=True, text=True, timeout=15, check=False,
        )

    def test_public_source_and_mock_are_separate(self):
        public = self.launch("button size")
        self.assertEqual(public.returncode, 0, public.stderr)
        common = ["--research-only", "--no-research-persistence", "--quick", "--emit=json"]
        self.assertEqual(json.loads(public.stdout), [
            "button size", "--search=hackernews", "--days=30", *common])
        mock = self.launch("--mock", "button size")
        self.assertEqual(mock.returncode, 0, mock.stderr)
        self.assertIn("MOCK DATA", mock.stderr)
        self.assertEqual(json.loads(mock.stdout), ["button size", "--mock", *common])

    def test_treat_commands_as_topics_and_reject_options(self):
        for term in ["queue list", "LIBRARY   search test", "setup", "doctor"]:
            with self.subTest(term=term):
                result = self.launch("--mock", term)
                self.assertEqual(result.returncode, 0, result.stderr)
                self.assertEqual(json.loads(result.stdout)[0], term)
        for term in ["--publish-html", " "]:
            with self.subTest(term=term):
                result = self.launch("--", term)
                self.assertEqual(result.returncode, 2)
                self.assertFalse(result.stdout)

    def test_failure_and_absent_install(self):
        self.assertEqual(self.launch("fail").returncode, 3)
        self.engine.unlink()
        result = self.launch("example")
        self.assertEqual(result.returncode, 2)
        self.assertIn("runner missing", result.stderr)


if __name__ == "__main__":
    unittest.main()
