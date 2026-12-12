#!/usr/bin/env python3
"""Explicitly regenerate release metadata; never used to repair CI failures."""
import argparse
import json
from pathlib import Path
from release_common import generate_release

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--version",required=True)
    parser.add_argument("--root",type=Path,default=Path(__file__).resolve().parents[1])
    args=parser.parse_args();manifest=generate_release(args.root,args.version)
    print(json.dumps({k:manifest[k] for k in ("version","runtimeCount","precacheCount")}))

if __name__=="__main__":main()
