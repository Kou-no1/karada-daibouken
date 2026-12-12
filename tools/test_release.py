"""Small independent filesystem fixtures for release trust boundaries."""
import json
from pathlib import Path
import tempfile
import unittest
from release_common import ReleaseError,development_paths,generate_release,runtime_paths,safe_relative,stage_release,verify_release

class ReleaseGateTests(unittest.TestCase):
    def setUp(self):
        self.temporary=tempfile.TemporaryDirectory();self.root=Path(self.temporary.name)/"project";self.root.mkdir()
        files={".nojekyll":b"","index.html":b"<!doctype html><footer>v1.0.0-rc.28</footer>","style.css":b"body{margin:0}",
               "src/app.js":b"console.log('fixture');","assets/icon.png":b"fixture-image",
               "manifest.webmanifest":json.dumps({"id":"./","scope":"./","start_url":"./#/home","icons":[{"src":"assets/icon.png"}]}).encode(),
               "sw.js":b"const VERSION='v1.0.0-rc.28';\nconst FILES=[\"./index.html\"];\nconst FILE_HASHES={\"./index.html\":\"old\"};\n"}
        for name,raw in files.items():
            target=self.root/name;target.parent.mkdir(parents=True,exist_ok=True);target.write_bytes(raw)
        self.manifest=generate_release(self.root,"v1.0.0-rc.29")

    def tearDown(self):self.temporary.cleanup()

    def test_public_staging_excludes_git_dev_tools_and_reports(self):
        for name in [".git/config","dev/private-original.png",".github/workflows/pages.yml","tools/check.py","qa-artifacts/shot.png","node_modules/pkg/a.js","_site/stale.html"]:
            target=self.root/name;target.parent.mkdir(parents=True,exist_ok=True);target.write_text("private fixture")
        before=(self.root/"release-manifest.json").read_bytes();output=Path(self.temporary.name)/"site"
        stage_release(self.root,output)
        self.assertEqual(sorted(p.relative_to(output).as_posix() for p in output.rglob("*") if p.is_file()),runtime_paths(self.root))
        self.assertEqual(before,(self.root/"release-manifest.json").read_bytes())
        with self.assertRaises(ReleaseError):stage_release(self.root,output)
        dev=development_paths(self.root)
        self.assertIn("dev/private-original.png",dev);self.assertIn(".github/workflows/pages.yml",dev)
        self.assertFalse(any(p.startswith((".git/","qa-artifacts/","node_modules/","_site/")) for p in dev))

    def test_tampered_bytes_fail_without_rewriting_manifest_or_creating_output(self):
        before=(self.root/"release-manifest.json").read_bytes();(self.root/"src/app.js").write_text("tampered")
        output=Path(self.temporary.name)/"site"
        with self.assertRaisesRegex(ReleaseError,"Runtime differs"):stage_release(self.root,output)
        self.assertFalse(output.exists());self.assertEqual(before,(self.root/"release-manifest.json").read_bytes())

    def test_hidden_unsafe_case_collision_and_symlink_runtime_rejected(self):
        for name in ["../escape","/absolute","assets/../escape","assets/.hidden","assets\\escape","assets/a?b","assets/a%2fb","assets/a "]:
            with self.subTest(name=name),self.assertRaises(ReleaseError):safe_relative(name)
        hidden=self.root/"assets/.hidden";hidden.write_text("hidden")
        with self.assertRaises(ReleaseError):runtime_paths(self.root)
        hidden.unlink();collision=self.root/"assets/ICON.png";collision.write_text("collision")
        with self.assertRaises(ReleaseError):runtime_paths(self.root)
        collision.unlink();link=self.root/"assets/link.png";link.symlink_to(self.root/"index.html")
        with self.assertRaises(ReleaseError):runtime_paths(self.root)

    def test_manifest_cannot_admit_dev_path_or_duplicate_runtime_entry(self):
        manifest=dict(self.manifest);manifest["files"]=self.manifest["files"]+[self.manifest["files"][0]]
        (self.root/"release-manifest.json").write_text(json.dumps(manifest))
        with self.assertRaises(ReleaseError):verify_release(self.root)
        target=self.root/"dev/leak.txt";target.parent.mkdir();target.write_text("leak")
        manifest["files"]=sorted(self.manifest["files"]+[{"path":"dev/leak.txt","bytes":4,"sha256":"0"*64}],key=lambda record:record["path"])
        manifest["runtimeCount"]+=1;(self.root/"release-manifest.json").write_text(json.dumps(manifest))
        with self.assertRaises(ReleaseError):verify_release(self.root)

    def test_scope_change_is_rejected_even_after_explicit_hash_regeneration(self):
        web=json.loads((self.root/"manifest.webmanifest").read_text());web["scope"]="/"
        (self.root/"manifest.webmanifest").write_text(json.dumps(web))
        with self.assertRaisesRegex(ReleaseError,"scope"):generate_release(self.root,"v1.0.0-rc.29")

if __name__=="__main__":unittest.main()
