---
name: ios-app-data-analysis
description: >
  See what one iPhone app stores on the device (sizes, cache vs data, tokens,
  ad/tracking SDKs, user content) from a Mac, with no jailbreak, and without
  leaving a copy of the rest of the phone on disk.
---

Find out what an App Store app keeps on an iPhone, using a filtered USB backup that writes only that app's files.

## Why use it

- Gives exact sizes from the phone: app bundle vs Documents & Data, and how much is cache that backups never hold.
- Reads the app's real files: preferences, cookies, WebKit storage, SQLite, MMKV, SDK state.
- The filter drains every other app's files without writing them. Only the target app lands on disk.
- Tested end to end on 2026-10-24 with pymobiledevice3 11.44.0 on a recent iPhone and iOS.

## When to use

- "What does app X store on my phone?", "why is app X so big?", privacy or SDK audits of an installed app.

## When NOT to use

- To see `Library/Caches` or `tmp` contents. iOS never backs them up. You can only measure their size (data size minus backed-up size).
- For keychain items. They need an encrypted backup and its password; this flow is unencrypted.
- When only the size matters. Step 2 alone answers that in seconds; skip the backup.
- Direct container access (house_arrest) does not work for App Store apps: the phone answers `InstallationLookupFailed`.

## Rules

- **Mask every value you print.** Cookies and preferences hold live login tokens in plain files. Print names, sizes and domains; print values only through `mask()`. If a token leaks into the transcript, tell the user to log out and back in.
- The backup is a user decision: it needs the user at the phone (passcode) and briefly streams the whole phone over USB. Ask first.
- Write the backup to a drive with space; prove the disk identity first (`diskutil info <volume>`).
- Deleting a top-level folder on a drive is blocked by the safety check. Ask the user to run the `rm`.
- Delete the backup after extraction. Tell the user the extract also holds tokens.

## Usage

### 1. Install (once)

pylzss has no wheel for Python 3.15; use 3.12. Run in a replmux kernel:

```python
import subprocess, os
VENV = os.path.expanduser("~/virtualenvs/pmd3")
subprocess.run(["uv", "venv", "--python", "3.12", "--prompt", "pmd3", VENV], check=True)
subprocess.run(["uv", "pip", "install", "--python", VENV + "/bin/python", "pymobiledevice3", "ipykernel"], check=True)
import json
kdir = VENV + "/share/jupyter/kernels/pmd3"; os.makedirs(kdir, exist_ok=True)
json.dump({"argv": [VENV + "/bin/python", "-I", "-m", "ipykernel_launcher", "-f", "{connection_file}"],
           "display_name": "pmd3 (py3.12)", "language": "python"}, open(kdir + "/kernel.json", "w"))
```

Then `repl-manage create name=<n> kernelspec=$HOME/virtualenvs/pmd3/share/jupyter/kernels/pmd3/kernel.json`.
The API is async: use top-level `await` in the kernel.

### 2. Find the app and its sizes (read-only)

```python
import subprocess, json, os
from pymobiledevice3.lockdown import create_using_usbmux
from pymobiledevice3.services import installation_proxy as ip
PMD = os.path.expanduser("~/virtualenvs/pmd3/bin/pymobiledevice3")
apps = json.loads(subprocess.run([PMD, "apps", "list", "-t", "User"], capture_output=True, text=True).stdout)
[b for b in apps if "<app name>" in b.lower()]           # pick the bundle id
a = apps["<bundle id>"]; a["Container"]              # container UUID is the last path part
ld = await create_using_usbmux()
sizes = await ip.InstallationProxyService(lockdown=ld).browse(
    options={"ApplicationType": "User"}, attributes=["CFBundleIdentifier", "StaticDiskUsage", "DynamicDiskUsage"])
```

`StaticDiskUsage` = app bundle. `DynamicDiskUsage` = Documents & Data (cache included). Also read `a["Entitlements"]`, `UIBackgroundModes` and the SDK keys in `a` (Braze, GAD, Firebase flags).

### 3. Filtered backup

The regex must match both path forms the filter sees: the domain (`AppDomain-<bundle id>/...`) and the device path (holds the container UUID). Run under `script` so the progress bar is written; without a TTY the log shows nothing until the end.

```bash
script -q /dev/null /usr/bin/env COLUMNS=120 $HOME/virtualenvs/pmd3/bin/pymobiledevice3 backup2 backup --full \
  --only-regex '<bundle id, dots escaped>|<container UUID>' --patch-manifest \
  /Volumes/<backup drive>/iphone-backup-YYYY-MM-DD > /tmp/app-backup.log 2>&1
```

Run it in the background. Timeline seen:

- The phone asks for its passcode at once. **The prompt dies after about 2 minutes**; then the run fails with `Device locked (MBErrorDomain/208)`. Have the user at the phone before you start.
- About 1 minute of preparing (no USB traffic), then data flows. After that the user may lock the phone; the backup continues.
- A phone with about 200 GiB used, over USB 2 (480 Mb/s): about 25 minutes. The percent comes from the phone, so time the percent to get an ETA; the bar's own ETA swings widely.
- Folder size does not show progress: the filter drops almost everything.

Progress monitor (macOS awk has no `strftime`; reports every 10%):

```bash
export LC_ALL=C; tail -n 0 -F /tmp/app-backup.log | tr -u '\r' '\n' | awk '{ gsub(/\x1b\[[0-9;?]*[A-Za-z]/, "") } /passcode|ERROR|Error|Traceback|Exception|locked/ { print; fflush(); next } match($0, /[0-9]+%/) { p = substr($0, RSTART, RLENGTH - 1) + 0; d = int(p / 10); if (d > last) { last = d; print $0; fflush() } }'
```

Activity check if the percent stalls: process CPU time (`ps -o time= -p <pid>`) and the USB counter (`ioreg -r -n iPhone -l -w0 | grep -o '"IOMemoryDescriptor"=[0-9]*'`). Both rise while data flows.

### 4. Verify and extract

```python
import plistlib, sqlite3, pathlib, shutil, datetime, csv
D = next(p for p in pathlib.Path("/Volumes/<backup drive>/iphone-backup-YYYY-MM-DD").iterdir() if p.is_dir())
plistlib.loads((D/"Status.plist").read_bytes())["SnapshotState"]          # must be 'finished'
con = sqlite3.connect(f"file:{D/'Manifest.db'}?mode=ro", uri=True)
con.execute("select domain, flags, count(*) from Files group by domain, flags").fetchall()   # only the app's domain
OUT = pathlib.Path("/Volumes/<backup drive>/<app>-extract-YYYY-MM-DD"); FILES = OUT/"files"; FILES.mkdir(parents=True)
def meta(blob):
    p = plistlib.loads(blob); top = p["$objects"][p["$top"]["root"].data]
    return {k: top.get(k) for k in ("Size", "LastModified", "Birth", "ProtectionClass")}
rows = []
for fid, rel, blob in con.execute("select fileID, relativePath, file from Files where flags=1"):
    assert ".." not in pathlib.PurePosixPath(rel).parts and not rel.startswith("/")
    m = meta(blob); dst = FILES/rel; dst.parent.mkdir(parents=True, exist_ok=True)
    shutil.copy2(D/fid[:2]/fid, dst)
    rows.append({"path": rel, "size": m["Size"], "protection": m["ProtectionClass"],
                 "modified": datetime.datetime.fromtimestamp(m["LastModified"]).isoformat(timespec="seconds")})
with open(OUT/"file-list.csv", "w", newline="") as f:
    w = csv.DictWriter(f, fieldnames=rows[0].keys()); w.writeheader(); w.writerows(rows)
shutil.copy2(D/"Manifest.db", OUT/"Manifest.db")
```

Compare file count and total bytes against the backup, then have the user delete the backup folder.

### 5. Analyze (masked)

```python
import re
def mask(s, keep=4):
    s = str(s); return s if len(s) <= 2*keep + 3 else f"{s[:keep]}…{s[-keep:]} (len {len(s)})"
def strings(b, n=6): return [s.decode() for s in re.findall(rb"[\x20-\x7e]{%d,}" % n, b)]
# Cookies: domains and auth-cookie presence only. Never print other strings from this file.
cb = (FILES/"Library/Cookies/Cookies.binarycookies").read_bytes()
domains = sorted({s.lstrip("A") for s in strings(cb, 4) if re.fullmatch(r"A?\.?[a-z0-9-]+(\.[a-z0-9-]+)+", s)})
auth = {n: n.encode() in cb for n in ("HTTP_AUTHORIZATION", "web-next-auth", "session", "token", "auth")}
```

Where to look:

| Path | What it shows |
|---|---|
| `Library/Preferences/<bundle>.plist` | SDK state: ad networks, AppsFlyer counters (install date, launches), consent flags, cached iOS version (shows last run) |
| `Library/Preferences/*.plist` | One file per SDK: RevenueCat (purchases, subscriber attributes), Amplitude (user_id), Google consent (`APMAnalyticsSuiteName`), AppLovin compliance |
| `Library/Cookies/Cookies.binarycookies` | Login cookies (tokens in plain files) |
| `Library/WebKit/WebsiteData/ResourceLoadStatistics/observations.db` | `select registrableDomain from ObservedDomains`: every domain the web views loaded |
| `Library/WebKit/.../LocalStorage/localstorage.sqlite3` | `ItemTable` key/value per origin (often ad SDK state) |
| `Documents/mmkv/*` | React Native key-value stores; first 4 bytes = used length (little endian), e.g. chat drafts |
| `Documents/bundle-store`, `CODE_PUSH_*` keys | Over-the-air JS updates (CodePush / HotUpdater) |
| max `modified` in `rows` | Last time the app wrote anything |

Not-backed-up cache = `DynamicDiskUsage` minus the sum of `rows` sizes.

## Output

A ticket (`tk create ... -t report`) with: sizes, cache estimate, usage timeline, user content found, credentials in files, SDK list, consent state. Keep the extract only as long as the user needs it.

Cost: about 30 minutes of USB transfer and two short user actions (passcode, deleting the backup). Benefit: the app's real on-device data, with no jailbreak and no copy of the rest of the phone.
