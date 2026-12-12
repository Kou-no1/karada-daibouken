"""Standard-library release inventory, verification and staging helpers."""
from __future__ import annotations
import hashlib
import json
import os
from pathlib import Path, PurePosixPath
import re
import shutil
import stat

ROOT_FILES=(".nojekyll","index.html","style.css","sw.js","manifest.webmanifest")
RUNTIME_DIRS=("src","assets")
NON_PRECACHE={".nojekyll","sw.js"}
VERSION_PATTERN=r"v\d+\.\d+\.\d+(?:-rc\.\d+)?"
EXCLUDED_DEVELOPMENT={".git","_site","qa-artifacts","artifacts","node_modules","__pycache__",".pytest_cache",".venv","venv",".cache","output","dist","coverage","playwright-report","test-results"}

class ReleaseError(ValueError):
    pass

def safe_relative(name):
    if not isinstance(name,str) or not name or "\\" in name or any(ord(c)<32 for c in name):
        raise ReleaseError(f"Unsafe path: {name!r}")
    parts=name.split("/")
    if PurePosixPath(name).is_absolute() or any(p in ("",".","..") for p in parts):
        raise ReleaseError(f"Unsafe path: {name!r}")
    if any(any(c in p for c in '<>:"|?*#%') or p.endswith((" ",".")) for p in parts):
        raise ReleaseError(f"Unsafe filename: {name!r}")
    if any(p.startswith(".") for p in parts) and name!=".nojekyll":
        raise ReleaseError(f"Hidden runtime path: {name!r}")
    return name

def regular(path):
    if path.is_symlink() or not path.is_file() or not stat.S_ISREG(path.stat().st_mode):
        raise ReleaseError(f"Not a regular non-symlink file: {path}")

def runtime_paths(root):
    root=Path(root)
    if root.is_symlink():
        raise ReleaseError("The runtime root cannot be a symlink")
    names=list(ROOT_FILES);seen={}
    def register(name):
        safe_relative(name);folded=name.casefold()
        if folded in seen:
            raise ReleaseError(f"Case-insensitive path collision: {seen[folded]} / {name}")
        seen[folded]=name
    for name in ROOT_FILES:
        register(name);regular(root/name)
    for directory in RUNTIME_DIRS:
        start=root/directory
        if start.is_symlink() or not start.is_dir():
            raise ReleaseError(f"Missing or symlink runtime directory: {directory}")
        register(directory)
        for parent,directories,files in os.walk(start,followlinks=False):
            for child in sorted(directories):
                candidate=Path(parent)/child;register(candidate.relative_to(root).as_posix())
                if candidate.is_symlink():
                    raise ReleaseError(f"Symlink runtime directory: {candidate}")
            for child in sorted(files):
                candidate=Path(parent)/child;name=candidate.relative_to(root).as_posix()
                register(name);regular(candidate);names.append(name)
    return sorted(names)

def file_record(root,name):
    raw=(root/name).read_bytes()
    return {"path":name,"bytes":len(raw),"sha256":hashlib.sha256(raw).hexdigest()}

def runtime_records(root):
    return [file_record(root,name) for name in runtime_paths(root)]

def valid_version(version):
    if not isinstance(version,str) or re.fullmatch(VERSION_PATTERN,version) is None:
        raise ReleaseError(f"Unsupported release version: {version!r}")
    return version

def json_unique(raw):
    def pairs(items):
        result={}
        for key,value in items:
            if key in result:raise ReleaseError(f"Duplicate JSON key: {key}")
            result[key]=value
        return result
    try:return json.loads(raw,object_pairs_hook=pairs)
    except (json.JSONDecodeError,TypeError) as error:raise ReleaseError(f"Invalid release JSON: {error}") from error

def sw_value(source,name):
    found=re.findall(r"const "+re.escape(name)+r"=([^\n]+);",source)
    if len(found)!=1:raise ReleaseError(f"Expected one SW {name} declaration")
    return json_unique(found[0])

def replace_one(source,pattern,replacement):
    result,count=re.subn(pattern,lambda _match:replacement,source)
    if count!=1:raise ReleaseError(f"Expected one replacement for {pattern!r}, got {count}")
    return result

def generate_release(root,version):
    """Explicit developer command only; CI must use verify_release."""
    root=Path(root);valid_version(version);names=runtime_paths(root)
    index=(root/"index.html").read_text(encoding="utf-8");versions=re.findall(VERSION_PATTERN,index)
    if len(versions)!=1:raise ReleaseError("index.html must contain exactly one release version")
    index=index.replace(versions[0],version)
    source=(root/"sw.js").read_text(encoding="utf-8")
    source=replace_one(source,r"const VERSION='[^']+';",f"const VERSION='{version}';")
    precache=["./"+name for name in names if name not in NON_PRECACHE]
    hashes={name:hashlib.sha256(index.encode("utf-8") if name=="./index.html" else (root/name[2:]).read_bytes()).hexdigest() for name in precache}
    source=replace_one(source,r"const FILES=\[[^\n]+\];","const FILES="+json.dumps(precache,separators=(",",":"))+";")
    source=replace_one(source,r"const FILE_HASHES=\{[^\n]+\};","const FILE_HASHES="+json.dumps(hashes,separators=(",",":"))+";")
    (root/"index.html").write_text(index,encoding="utf-8");(root/"sw.js").write_text(source,encoding="utf-8")
    records=runtime_records(root)
    manifest={"schemaVersion":1,"appId":"karada-daibouken","version":version,"runtimeCount":len(records),"precacheCount":len(precache),"files":records}
    (root/"release-manifest.json").write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    verify_release(root)
    return manifest

def verify_release(root):
    """Read-only verification of committed metadata and actual runtime bytes."""
    root=Path(root);regular(root/"release-manifest.json")
    manifest=json_unique((root/"release-manifest.json").read_text(encoding="utf-8"))
    if not isinstance(manifest,dict) or manifest.get("schemaVersion")!=1 or manifest.get("appId")!="karada-daibouken":raise ReleaseError("Unknown release manifest schema/app")
    version=valid_version(manifest.get("version"));records=manifest.get("files")
    if not isinstance(records,list) or not records:raise ReleaseError("Manifest must contain files")
    listed=[]
    for record in records:
        if not isinstance(record,dict) or set(record)!={"path","bytes","sha256"}:raise ReleaseError("Malformed manifest file entry")
        name=safe_relative(record["path"])
        if type(record["bytes"]) is not int or record["bytes"]<0 or re.fullmatch(r"[0-9a-f]{64}",str(record["sha256"])) is None:raise ReleaseError(f"Invalid size/digest: {name}")
        listed.append(name)
    if listed!=sorted(set(listed)):raise ReleaseError("Manifest paths must be sorted and unique")
    actual=runtime_records(root)
    if records!=actual:
        expected_by_name={r["path"]:r for r in records};actual_by_name={r["path"]:r for r in actual}
        changed=sorted(name for name in set(expected_by_name)|set(actual_by_name) if expected_by_name.get(name)!=actual_by_name.get(name))
        raise ReleaseError("Runtime differs from release manifest: "+", ".join(changed))
    if type(manifest.get("runtimeCount")) is not int or manifest["runtimeCount"]!=len(actual):raise ReleaseError("Manifest runtimeCount mismatch")
    source=(root/"sw.js").read_text(encoding="utf-8")
    if re.findall(r"const VERSION='([^']+)';",source)!=[version]:raise ReleaseError("Service worker version mismatch")
    precache=["./"+r["path"] for r in records if r["path"] not in NON_PRECACHE]
    hashes={"./"+r["path"]:r["sha256"] for r in records if r["path"] not in NON_PRECACHE}
    if sw_value(source,"FILES")!=precache or sw_value(source,"FILE_HASHES")!=hashes:raise ReleaseError("Service worker precache paths/hashes mismatch")
    if type(manifest.get("precacheCount")) is not int or manifest["precacheCount"]!=len(precache):raise ReleaseError("Manifest precacheCount mismatch")
    if re.findall(VERSION_PATTERN,(root/"index.html").read_text(encoding="utf-8"))!=[version]:raise ReleaseError("index.html version mismatch")
    web=json_unique((root/"manifest.webmanifest").read_text(encoding="utf-8"))
    if not isinstance(web,dict) or any(web.get(k)!=v for k,v in {"id":"./","scope":"./","start_url":"./#/home"}.items()):raise ReleaseError("Web manifest must preserve relative app id, scope and start URL")
    for icon in web.get("icons",[]):
        if not isinstance(icon,dict) or safe_relative(icon.get("src")) not in listed:raise ReleaseError("Unavailable local manifest icon")
    return manifest

def stage_release(root,output,manifest=None):
    root=Path(root).resolve();output=Path(output)
    if output.exists() or output.is_symlink():raise ReleaseError("Staging output must be fresh; existing output is not overwritten")
    target=output.resolve()
    if target==root or any(target==root/name or root/name in target.parents for name in RUNTIME_DIRS):raise ReleaseError("Staging output overlaps runtime source")
    checked=verify_release(root)
    if manifest is not None and manifest!=checked:raise ReleaseError("Manifest changed before staging")
    target.mkdir(parents=True,exist_ok=False)
    try:
        for record in checked["files"]:
            name=record["path"];destination=target/name;destination.parent.mkdir(parents=True,exist_ok=True)
            shutil.copyfile(root/name,destination,follow_symlinks=False)
        if runtime_records(target)!=checked["files"]:raise ReleaseError("Staged bytes do not match release manifest")
    except Exception:
        shutil.rmtree(target);raise
    return checked

def development_paths(root):
    root=Path(root);names=[]
    for parent,directories,files in os.walk(root,followlinks=False):
        directories[:]=sorted(d for d in directories if d not in EXCLUDED_DEVELOPMENT and (not d.startswith(".") or d==".github"))
        for directory in directories:
            if (Path(parent)/directory).is_symlink():raise ReleaseError(f"Symlink in development archive: {Path(parent)/directory}")
        for filename in sorted(files):
            if filename in EXCLUDED_DEVELOPMENT or filename.endswith((".pyc",".tmp")) or (filename.startswith(".") and filename not in {".nojekyll",".gitignore",".gitattributes"}):continue
            candidate=Path(parent)/filename;regular(candidate);name=candidate.relative_to(root).as_posix()
            if "\\" in name or any(p in ("",".","..") for p in name.split("/")):raise ReleaseError(f"Unsafe development path: {name}")
            names.append(name)
    return sorted(names)

def qa_slug(version):
    valid_version(version)
    return version.replace(".","").replace("-rc","rc")
