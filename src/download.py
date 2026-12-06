# Download the first N files of a record-80030 set and unzip them into $DATA_DIR/raw.
# python src/download.py train_nominal 100   (resumable: reruns skip finished files)
import json, os, subprocess, sys, urllib.request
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
    while subprocess.run(["curl", "-sfL", "-C", "-", "-o", gz, url]).returncode:
        pass  # the server drops connections now and then; -C - continues where it stopped
    part = h5.with_name(h5.name + ".part")  # a crash mid-unzip must not leave a half file that looks finished
    subprocess.run(f"gzip -dc {gz} > {part}", shell=True, check=True)  # gzip checks the crc here
    part.rename(h5)


with ThreadPoolExecutor(12) as ex:
    list(ex.map(fetch, files))
print("done", name, len(files))
