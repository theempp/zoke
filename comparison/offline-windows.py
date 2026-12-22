"""Offline Windows 11 comparison. Call with --probe to stop before loading app code."""
import argparse
from concurrent.futures import ThreadPoolExecutor
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import uuid
import zipfile

ROOT = Path(__file__).resolve().parents[1]
CONFIG = """<Configuration><Networking>Disable</Networking>
<ClipboardRedirection>Disable</ClipboardRedirection><AudioInput>Disable</AudioInput>
<VGpu>Disable</VGpu></Configuration>""".replace("\n", "")


def wsb(*args, timeout=90):
    out = subprocess.check_output(["wsb.exe", *args, "--raw"], timeout=timeout)
    return json.loads(out.decode("utf-8-sig")) if out.strip() else {}


def stage(destination, probe):
    node = Path(shutil.which("node.exe"))
    with zipfile.ZipFile(destination / "input.zip", "x") as archive:
        archive.write(node, "node.exe")
        for name in ("windows-run.cjs", "windows-probe.cjs", "guard.cjs"):
            archive.write(ROOT / "comparison" / name, "comparison/" + name)
        if probe:
            return
        for name in ("server.cjs", "policy.cjs", "package.json", "package-lock.json",
                     "comparison/package.json", "comparison/package-lock.json",
                     "comparison/fixture.json", "comparison/controls.js"):
            archive.write(ROOT / name, name)
        files = []
        for folder, pattern in (("tests", "*.cjs"), ("comparison", "*.cjs"),
                                ("preview", "*"), ("node_modules", "**/*"),
                                ("comparison/node_modules", "**/*")):
            for file in (ROOT / folder).glob(pattern):
                if not file.is_file() or file.is_symlink() or file.name.startswith(".env"):
                    continue
                name = file.relative_to(ROOT).as_posix()
                if name not in archive.NameToInfo:
                    files.append(file)
        # Read small dependency files concurrently, then write in input order.
        with ThreadPoolExecutor(max_workers=8) as pool:
            for file, data in zip(files, pool.map(Path.read_bytes, files)):
                archive.writestr(file.relative_to(ROOT).as_posix(), data)
        chrome = Path(os.environ["ProgramFiles"]) / "Google/Chrome/Application"
        version = subprocess.check_output([
            "powershell.exe", "-NoProfile", "-NonInteractive", "-Command",
            "(Get-Item -LiteralPath ($env:ProgramFiles + '\\Google\\Chrome\\Application\\chrome.exe')).VersionInfo.ProductVersion"
        ], text=True).strip()
        if not version or not all(s.isdigit() for s in version.split(".")):
            raise ValueError("Chrome version is unavailable")
        target = "tools/Google/Chrome/Application/"
        for file in [chrome / "chrome.exe", *(chrome / version).rglob("*")]:
            rel = file.relative_to(chrome)
            if file.is_file() and "Installer" not in rel.parts:
                archive.write(file, target + rel.as_posix())


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--probe", action="store_true")
    args = parser.parse_args()
    output = ROOT / "private" / "comparison" / ("win-" + uuid.uuid4().hex[:12])
    output.mkdir(parents=True)
    print("Evidence:", output, flush=True)
    with tempfile.TemporaryDirectory(dir=ROOT / "private") as temp:
        stage(Path(temp), args.probe)
        sandbox = str(uuid.UUID(wsb("start", "--config", CONFIG)["Id"]))
        print("Offline Windows Sandbox", sandbox, flush=True)
        try:
            wsb("share", "--id", sandbox, "-f", temp, "-s", r"C:\input")
            wsb("share", "--id", sandbox, "-f", str(output), "-s", r"C:\evidence", "-w")
            def execute(command):
                result = wsb("exec", "--id", sandbox, "-r", "System",
                             "-c", 'cmd.exe /d /c "' + command + '"', timeout=900)
                return result["ExitCode"]
            setup = execute(r"mkdir C:\zoke && cd /d C:\zoke && tar.exe -xf C:\input\input.zip > C:\evidence\setup.log 2>&1")
            if setup:
                raise RuntimeError("Guest extraction failed. See setup.log")
            mode = "probe" if args.probe else "all"
            code = execute(r"cd /d C:\zoke && node.exe comparison\windows-run.cjs " +
                           mode + r" > C:\evidence\run.log 2>&1")
            if not args.probe:
                execute(r"copy /Y C:\zoke\private\comparison\* C:\evidence\ > C:\evidence\copy.log")
            print((output / "run.log").read_text(encoding="utf-8", errors="replace"))
            if not code and not args.probe:
                for name in ["scorecard.md", "javascript-first.json", "javascript-reverse.json",
                             "sdk-first.json", "sdk-reverse.json"]:
                    if not (output / name).is_file():
                        raise RuntimeError("Evidence missing: " + name)
            return code
        finally:
            wsb("stop", "--id", sandbox)


if __name__ == "__main__":
    raise SystemExit(main())
