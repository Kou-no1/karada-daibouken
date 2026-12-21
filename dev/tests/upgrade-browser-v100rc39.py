"""Real two-version service-worker regression on a disposable origin.
No user data, no mock cache, no skipWaiting and no forced unregister.
"""
from __future__ import annotations
import hashlib
import importlib.util
import json
import os
from pathlib import Path
import re
import traceback
import time
from playwright.sync_api import sync_playwright, expect

spec=importlib.util.spec_from_file_location("native_qa",Path(__file__).with_name("release-browser-v100rc29.py"))
qa=importlib.util.module_from_spec(spec)
spec.loader.exec_module(qa)

def inventory(root):
    sw=(root/"sw.js").read_text(encoding="utf-8")
    version=re.search(r"const VERSION='([^']+)';",sw)[1]
    hashes=json.loads(re.search(r"const FILE_HASHES=(\{[^\n]+\});",sw)[1])
    for name,digest in hashes.items():
        assert hashlib.sha256((root/name.removeprefix("./")).read_bytes()).hexdigest()==digest,(version,name)
    return version,hashes

def wait_for_worker(page, predicate, arg=None):
    # Explicitly await each async result, never the truthiness of a pending Promise.
    deadline=time.monotonic()+120
    while time.monotonic()<deadline:
        if page.evaluate(predicate,arg) is True:
            return
        page.wait_for_timeout(150)
    raise AssertionError("Timed out waiting for the worker lifecycle and cache inventory")

def main():
    newroot=qa.ROOT
    baseline=Path(os.environ["KARADA_BASELINE_ROOT"]).resolve()
    oldversion,oldhash=inventory(baseline)
    newversion,newhash=inventory(newroot)
    assert oldversion=="v1.0.0-rc.29" and newversion!=oldversion
    qa.OUTPUT.mkdir(parents=True,exist_ok=True)
    report={"baseline":oldversion,"candidate":newversion,"status":"running","physicalDeviceCoverage":False,"upgradeLifecycleCoverage":False,"phases":[],"pageErrors":[]}
    server=None;thread=None
    try:
        qa.ROOT=baseline;qa.PUBLIC_FILES={n.removeprefix("./") for n in oldhash}|{"sw.js",".nojekyll"}
        server,thread=qa.start_origin()
        origin=f"http://127.0.0.1:{server.server_address[1]}"
        base=origin+qa.MOUNT
        with sync_playwright() as pw:
            browser=pw.chromium.launch(executable_path=os.getenv("CHROMIUM") or None)
            context=browser.new_context(viewport={"width":390,"height":844},locale="ja-JP",reduced_motion="reduce",service_workers="allow")
            context.set_default_timeout(20000)
            context.on("page",lambda p:p.on("pageerror",lambda e:report["pageErrors"].append(str(e))))
            old=context.new_page();old.goto(base+"#/home",wait_until="domcontentloaded");qa.app_ready(old)
            old.evaluate("()=>navigator.serviceWorker.ready.then(r=>r.scope)")
            fixture=old.evaluate(qa.SEED)
            saved=qa.storage_snapshot(old)
            old.reload(wait_until="domcontentloaded");qa.app_ready(old)
            old.wait_for_function("()=>!!navigator.serviceWorker.controller")
            assert qa.cache_status(old)["version"]==oldversion
            second=context.new_page();second.goto(base+"#/home",wait_until="domcontentloaded");qa.app_ready(second)
            second.wait_for_function("()=>!!navigator.serviceWorker.controller")
            assert qa.cache_status(second)["version"]==oldversion
            assert qa.storage_snapshot(second)==saved
            report["phases"].append({"name":"old-version-two-controlled-tabs","passed":True})
            # Swap the actual HTTP runtime, not the clients or their storage.
            qa.ROOT=newroot;qa.PUBLIC_FILES={n.removeprefix("./") for n in newhash}|{"sw.js",".nojekyll"}
            old.evaluate("async()=>{const r=await navigator.serviceWorker.getRegistration();await r.update();}")
            wait_for_worker(old,"async()=>{const r=await navigator.serviceWorker.getRegistration();return !!r?.waiting && r.waiting.state==='installed'}")
            assert qa.cache_status(old)["version"]==oldversion
            assert qa.cache_status(second)["version"]==oldversion
            names=old.evaluate("()=>caches.keys()")
            assert any(n.endswith("-"+oldversion) for n in names) and any(n.endswith("-"+newversion) for n in names),names
            second.reload(wait_until="domcontentloaded");qa.app_ready(second)
            assert qa.cache_status(second)["version"]==oldversion
            assert qa.storage_snapshot(old)==saved==qa.storage_snapshot(second)
            report["phases"].append({"name":"candidate-waits-while-old-tabs-remain","passed":True})
            # Same-origin, outside the service worker's scope. Keeps the browser
            # context alive without keeping an old controlled client alive.
            probe=context.new_page();probe.goto(origin+"/",wait_until="domcontentloaded")
            assert probe.evaluate("()=>navigator.serviceWorker.controller===null")
            old.close();second.close()
            wait_for_worker(probe,"""async ({base,oldversion,newversion})=>{
              const r=await navigator.serviceWorker.getRegistration(base),keys=await caches.keys();
              return r?.active?.state==='activated'&&!r.waiting&&keys.some(k=>k.endsWith('-'+newversion))&&!keys.some(k=>k.endsWith('-'+oldversion));
            }""",arg={"base":base,"oldversion":oldversion,"newversion":newversion})
            probe.goto(base+"#/home",wait_until="domcontentloaded");qa.app_ready(probe)
            probe.wait_for_function("()=>!!navigator.serviceWorker.controller")
            status=qa.cache_status(probe)
            assert status["version"]==newversion and status["present"]==len(newhash) and status["invalid"]==status["missing"]==0,status
            assert qa.storage_snapshot(probe)==saved
            assert probe.evaluate("()=>KE.valid(KE.read(localStorage).data)")
            report["phases"].append({"name":"new-version-activates-after-all-old-clients-close","passed":True,"cache":status})
            # Truly offline: stop the real local HTTP server.
            server.shutdown();server.server_close();thread.join(timeout=5)
            assert not thread.is_alive()
            server=None
            context.set_offline(True)
            response=probe.reload(wait_until="domcontentloaded");qa.app_ready(probe)
            assert response and response.status==200 and response.from_service_worker
            for route in ["museum/heart","body-flow","body-story/lunch","micro-view/cell/0","teach/food/0"]:
                qa.route_to(probe,route);qa.decoded_images(probe)
                assert qa.storage_snapshot(probe)==saved,route
            assert not report["pageErrors"],report["pageErrors"]
            report["phases"].append({"name":"new-version-offline-features-and-all-save-keys","passed":True,"routes":5})
            report["status"]="passed";report["upgradeLifecycleCoverage"]=True
            context.close();browser.close()
    except Exception as error:
        report["status"]="failed";report["error"]=str(error);report["traceback"]=traceback.format_exc()
        raise
    finally:
        if server is not None:server.shutdown();server.server_close()
        (qa.OUTPUT/"upgrade-browser-results.json").write_text(json.dumps(report,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
        print(json.dumps(report,ensure_ascii=False),flush=True)

if __name__=="__main__":main()
