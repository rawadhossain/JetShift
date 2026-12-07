# Download the first N files of a record-80030 set and unzip them into $DATA_DIR/raw.
# python src/download.py train_nominal 100   (resumable: reruns skip finished files)
import json, os, subprocess, sys, time, urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

raw = Path(os.environ["DATA_DIR"]) / "raw"
name, n = sys.argv[1], int(sys.argv[2])
meta = json.load(urllib.request.urlopen("https://opendata.cern.ch/api/records/80030"))["metadata"]
files = sorted((f["filename"], f["uri"]) for ix in meta["_file_indices"] for f in ix["files"]
               if f["filename"].startswith(name + "_"))[:n]


def fetch(item):
    fn, uri = item
    gz, h5 = raw / fn, raw / fn[:-3]
    if h5.exists():
        return
    url = uri.replace("root://eospublic.cern.ch/", "https://opendata.cern.ch")
    for _ in range(5):  # the server drops connections now and then; -C - continues where it stopped
        # curl also fails on an already complete gz (nothing left to resume), hence the gzip test
        if not subprocess.run(["curl", "-sfL", "-C", "-", "-o", gz, url]).returncode \
                or not subprocess.run(["gzip", "-tq", gz], stderr=subprocess.DEVNULL).returncode:
            break
        time.sleep(5)
    else:
        return fn
    part = h5.with_name(h5.name + ".part")  # a crash mid-unzip must not leave a half file that looks finished
    if subprocess.run(f"gzip -dc {gz} > {part}", shell=True).returncode:  # gzip checks the crc here
        gz.unlink(); part.unlink()  # corrupt, so a rerun starts it over
        return fn
    part.rename(h5)


with ThreadPoolExecutor(12) as ex:
    failed = [fn for fn in ex.map(fetch, files) if fn]
if failed:
    sys.exit(f"FAILED {len(failed)}/{len(files)}: {' '.join(failed)}")
print("done", name, len(files))
