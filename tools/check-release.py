#!/usr/bin/env python3
"""Verify committed release bytes without regenerating metadata; optionally stage."""
import argparse
import json
from pathlib import Path
from release_common import stage_release,verify_release

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root",type=Path,default=Path(__file__).resolve().parents[1])
    parser.add_argument("--output",type=Path)
    args=parser.parse_args();manifest=verify_release(args.root)
    if args.output is not None:stage_release(args.root,args.output,manifest)
    print(json.dumps({"version":manifest["version"],"runtimeCount":manifest["runtimeCount"],"precacheCount":manifest["precacheCount"],"verified":True,"output":str(args.output) if args.output else None}))

if __name__=="__main__":main()
