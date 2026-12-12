"""Package verified runtime and development sources without repository internals."""
from pathlib import Path
import argparse
import hashlib
import json
import shutil
import sys
import zipfile

root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root/"tools"))
from release_common import development_paths,qa_slug,verify_release

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output",type=Path,required=True)
    args=parser.parse_args();out=args.output.resolve()
    if out==root or root in out.parents:
        raise SystemExit("Choose an output directory outside the project.")
    release=verify_release(root);version=release["version"];slug=qa_slug(version)
    qa_source=root/"dev"/("qa-"+slug+".md")
    if not qa_source.is_file():raise SystemExit("Missing current release QA report: "+str(qa_source))
    out.mkdir(parents=True,exist_ok=True)
    runtime=[record["path"] for record in release["files"]]
    development=development_paths(root);stem="karada-daibouken-"+version;delivery=[]
    for kind,selected in [("development",development),("runtime",runtime)]:
        destination=out/(stem+"-"+kind+".zip");temporary=destination.with_suffix(".zip.tmp")
        try:
            with zipfile.ZipFile(temporary,"w",zipfile.ZIP_DEFLATED,compresslevel=6) as archive:
                for name in selected:archive.write(root/name,stem+"/"+name if kind=="development" else name)
            with zipfile.ZipFile(temporary) as archive:
                if archive.testzip() is not None or len(archive.namelist())!=len(set(archive.namelist())):raise ValueError("Invalid ZIP contents")
                if kind=="runtime":
                    if sorted(archive.namelist())!=runtime:raise ValueError("Runtime ZIP must have the exact flat-root inventory")
                    for record in release["files"]:
                        raw=archive.read(record["path"])
                        if len(raw)!=record["bytes"] or hashlib.sha256(raw).hexdigest()!=record["sha256"]:raise ValueError("Runtime ZIP content mismatch: "+record["path"])
            temporary.replace(destination)
        finally:temporary.unlink(missing_ok=True)
        delivery.append({"name":destination.name,"bytes":destination.stat().st_size,"sha256":hashlib.sha256(destination.read_bytes()).hexdigest(),"entries":len(selected)})
    report=out/("karada-"+slug+"-qa.md");shutil.copyfile(qa_source,report)
    delivery.append({"name":report.name,"bytes":report.stat().st_size,"sha256":hashlib.sha256(report.read_bytes()).hexdigest()})
    label="rc"+version.rsplit("-rc.",1)[1] if "-rc." in version else slug
    (out/("karada-"+label+"-delivery-manifest.json")).write_text(json.dumps(delivery,indent=2)+"\n",encoding="utf-8")
    print(json.dumps(delivery,indent=2))

if __name__=="__main__":main()
