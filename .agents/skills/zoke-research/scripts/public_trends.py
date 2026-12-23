"""Run the PC's Last30Days engine on a public Hacker News topic or its mock data."""
import argparse
import os
from pathlib import Path
import subprocess
import sys
import tempfile


def main():
    parser = argparse.ArgumentParser(description=__doc__, allow_abbrev=False)
    parser.add_argument("topic", help="Public search terms only")
    parser.add_argument("--mock", action="store_true", help="Use sample data only")
    args = parser.parse_args()
    topic = args.topic.strip()
    if not topic or topic.startswith("-"):
        parser.error("Expected a public topic")
    if sys.version_info < (3, 12):
        parser.error("Last30Days requires Python 3.12 or later")
    root = Path(__file__).resolve().parents[4]
    runner = (root / "private/crew-tools/last30days-4.8.1"
              / "skills/last30days/scripts/last30days.py")
    if not runner.is_file():
        parser.error("Local Last30Days runner missing. See docs/Zoke-crews.md")

    flags = ["--mock"] if args.mock else ["--search=hackernews", "--days=30"]
    print("MOCK DATA" if args.mock else "Source filter set to Hacker News", file=sys.stderr)
    with tempfile.TemporaryDirectory() as home:
        env = {key: os.environ[key] for key in ("PATH", "SystemRoot", "COMSPEC")
               if key in os.environ}
        env.update(USERPROFILE=home, HOME=home, APPDATA=home, LOCALAPPDATA=home,
                   TEMP=home, TMP=home, TMPDIR=home, LAST30DAYS_CONFIG_DIR="",
                   LAST30DAYS_LIBRARY_CONTEXT="off", LAST30DAYS_SKIP_KEYCHAIN="1",
                   EXCLUDE_SOURCES="yahoo_finance,jobs,patents", PYTHONUTF8="1")
        try:
            return subprocess.run(
                [sys.executable, "-B", str(runner), topic, *flags, "--research-only",
                 "--no-research-persistence", "--quick", "--emit=json"],
                cwd=home, env=env, timeout=90, check=False,
            ).returncode
        except subprocess.TimeoutExpired:
            parser.error("Research timed out. Discard incomplete results.")


if __name__ == "__main__":
    sys.exit(main())
