"""Native-browser release gate, isolated from all user data and external sites.

Run after generating precache hashes:
  python -m pip install -r dev/tests/requirements-ci.txt
  python -m playwright install --with-deps chromium
  KARADA_QA_OUTPUT=artifacts/browser python dev/tests/release-browser-v100rc29.py

KARADA_APP_ROOT may point at the staged public runtime. The real files are served
under /karada-daibouken/ on a disposable loopback HTTP server (a secure context).
No page scripts, localStorage APIs, responses or service workers are mocked.
This is Chromium/CI coverage, not a claim about physical iOS/Android devices.
"""
from __future__ import annotations

import hashlib
import json
import os
from pathlib import Path
import re
import socket
import threading
import traceback
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import unquote, urlsplit

from playwright.sync_api import sync_playwright, expect


ROOT = Path(os.environ.get("KARADA_APP_ROOT", Path(__file__).resolve().parents[2])).resolve()
OUTPUT = Path(os.environ.get("KARADA_QA_OUTPUT", ROOT / "artifacts" / "browser")).resolve()
MOUNT = "/karada-daibouken/"
SW = (ROOT / "sw.js").read_text(encoding="utf-8")
VERSION = re.search(r"const VERSION='([^']+)';", SW)[1]
HASHES = json.loads(re.search(r"const FILE_HASHES=(\{[^\n]+\});", SW)[1])
PUBLIC_FILES = {name.removeprefix("./") for name in HASHES} | {"sw.js", ".nojekyll"}
KEYS = {
    "main": "manabitane.karada-daibouken.save",
    "protected": "manabitane.karada-daibouken.protected",
    "staging": "manabitane.karada-daibouken.staging",
}


class RuntimeHandler(SimpleHTTPRequestHandler):
    """Serve only the public runtime; development artifacts are never exposed."""

    extensions_map = {**SimpleHTTPRequestHandler.extensions_map,
                      ".webp": "image/webp", ".webmanifest": "application/manifest+json",
                      ".js": "text/javascript", ".mp4": "video/mp4"}

    def relative_file(self):
        path = unquote(urlsplit(self.path).path)
        if not path.startswith(MOUNT):
            return None
        relative = path[len(MOUNT):] or "index.html"
        return relative if relative in PUBLIC_FILES else None

    def translate_path(self, _path):
        relative = self.relative_file()
        return str(ROOT / relative) if relative is not None else str(ROOT / "__not_public__")

    def send_head(self):
        if self.relative_file() is None:
            self.send_error(404)
            return None
        return super().send_head()

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def log_message(self, _format, *_args):
        pass


class RuntimeHTTPServer(ThreadingHTTPServer):
    allow_reuse_address = True
    daemon_threads = True


def start_origin(address=("127.0.0.1", 0)):
    server=RuntimeHTTPServer(address,RuntimeHandler)
    thread=threading.Thread(target=server.serve_forever,daemon=True)
    thread.start()
    return server,thread


SEED = """() => {
  const d=KE.defaults(),q=KD.legacyQuestions.find(x=>x.level===2),j=KD.journeys.find(x=>x.id==='nerve');
  d.revision=17;d.updatedAt='2026-12-01T00:00:00.000Z';
  d.settings.chosen=true;d.settings.reducedMotion=true;
  d.viewedIds=['circ-heart','resp-lungs'];
  d.journeys.nerve={index:1,visited:j.nodes.slice(0,2).map(x=>x.id),completed:false};
  d.questionStats[q.id]=KE.recordQuestion({},q,true,false);
  d.labs.breath={done:true,prediction:0,states:[0,1],modelVersion:1};
  d.activeSession={kind:'quiz',level:q.level,ids:[q.id],index:0,correct:0,results:[],selection:null,
    order:[],choices:[...q.choices],hinted:false,answered:false,contentVersion:1};
  if(!KE.valid(d))throw Error('Test fixture is invalid');
  const raw=JSON.stringify(d);
  localStorage.setItem(KE.keys.main,raw);localStorage.setItem(KE.keys.protected,raw);
  localStorage.removeItem(KE.keys.staging);
  return {data:d,raw};
}"""


def storage_snapshot(page):
    return page.evaluate("keys=>Object.fromEntries(Object.entries(keys).map(([k,v])=>[k,localStorage.getItem(v)]))", KEYS)


def app_ready(page, route="home"):
    expect(page.locator("#main")).to_have_attribute("data-route", route)
    expect(page.locator(".kd-startup-notice")).to_have_count(0)


def route_to(page, route):
    page.evaluate("route=>{location.hash='/'+route}", route)
    app_ready(page, route)


def click_to(page, selector, route):
    page.locator(selector).click()
    app_ready(page, route)


def guided_state(page, journey):
    return page.evaluate("id=>KE.read(localStorage).data.guided?.[id]||null", journey)


def wait_guided(page, journey, stage, index):
    page.wait_for_function("""({id,stage,index})=>{
      const s=KE.read(localStorage).data.guided?.[id];
      return !!s&&s.stage===stage&&s.index===index;
    }""", arg={"id": journey, "stage": stage, "index": index})


def decoded_images(page):
    page.locator("#main img").evaluate_all("imgs=>imgs.forEach(i=>{i.loading='eager'})")
    page.wait_for_function("""()=>[...document.querySelectorAll('#main img')]
      .filter(i=>i.getClientRects().length&&getComputedStyle(i).visibility!=='hidden')
      .every(i=>i.complete&&i.naturalWidth>0)""")
    return page.locator("#main img").evaluate_all("""async imgs=>{
      const visible=imgs.filter(i=>i.getClientRects().length&&getComputedStyle(i).visibility!=='hidden');
      await Promise.all(visible.map(i=>i.decode()));return visible.length;
    }""")


def check_layout(page, label, report, screenshot=False):
    images = decoded_images(page)
    measures = page.evaluate("""()=>({width:innerWidth,scroll:document.documentElement.scrollWidth,
      overflow:[...document.querySelectorAll('#main *')].filter(e=>{
        const r=e.getBoundingClientRect();return r.width>0&&(r.right>innerWidth+1||r.left < -1);
      }).slice(0,10).map(e=>({tag:e.tagName,cls:typeof e.className==='string'?e.className:'',right:e.getBoundingClientRect().right}))})""")
    assert measures["scroll"] <= measures["width"] + 1, (label, measures)
    controls = page.locator(".kd-quick-card,.kd-unit-card,[data-act='guided-answer'],[data-act='guided-next'],[data-act='guided-order'],.kd-guided-next-card,.kd-journey-nav button").evaluate_all("""elements=>elements
      .filter(e=>e.getClientRects().length&&!e.disabled).map(e=>{const r=e.getBoundingClientRect();return {act:e.dataset.act||e.className,width:r.width,height:r.height}})""")
    assert all(c["width"] >= 43 and c["height"] >= 43 for c in controls), (label, controls)
    report["layouts"].append({"route": label, "width": measures["width"], "decodedImages": images, "checkedControls": len(controls)})
    if screenshot:
        page.screenshot(path=str(OUTPUT / f"{label.replace('/', '-')}-{measures['width']}.png"), full_page=True)


def cache_status(page):
    return page.evaluate("""()=>new Promise((resolve,reject)=>{
      const worker=navigator.serviceWorker.controller;if(!worker)return reject(Error('No SW controller'));
      const channel=new MessageChannel(),timeout=setTimeout(()=>reject(Error('SW status timeout')),15000);
      channel.port1.onmessage=e=>{clearTimeout(timeout);channel.port1.close();resolve(e.data)};
      worker.postMessage({type:'KD_CACHE_STATUS'},[channel.port2]);
    })""")


def decode_runtime_videos(page, base, report):
    """Native metadata and first-frame decode only; this is not a full-film review."""
    files=sorted(name.removeprefix("./") for name in HASHES if name.endswith(".mp4"))
    assert len(files)==11, f"Expected the reviewed 11-video runtime inventory, got {len(files)}"
    before=storage_snapshot(page)
    for file in files:
        # A new query ensures the request is observed even if the menu loaded this URL earlier.
        url=base+file+"?native-video-decode=1"
        with page.expect_response(lambda response: response.url==url, timeout=20000) as received:
            result=page.evaluate("""url=>new Promise((resolve,reject)=>{
              const video=document.createElement('video');
              video.muted=true;video.playsInline=true;video.preload='auto';
              video.style.cssText='position:fixed;left:0;top:0;width:2px;height:2px;pointer-events:none';
              const cleanup=()=>{clearTimeout(timeout);video.onloadeddata=null;video.onerror=null;
                video.pause();video.removeAttribute('src');video.load();video.remove()};
              const timeout=setTimeout(()=>{cleanup();reject(Error('First video frame timed out: '+url))},18000);
              video.onerror=()=>{const code=video.error?.code;cleanup();reject(Error('Video decode error '+code+': '+url))};
              video.onloadeddata=()=>{
                try{
                  if(video.readyState<2||video.videoWidth<=0||video.videoHeight<=0||!Number.isFinite(video.duration)||video.duration<=0)
                    throw Error('Invalid video metadata/current frame: '+url);
                  const canvas=document.createElement('canvas');canvas.width=1;canvas.height=1;
                  const drawing=canvas.getContext('2d');drawing.drawImage(video,0,0,1,1);drawing.getImageData(0,0,1,1);
                  const result={url,width:video.videoWidth,height:video.videoHeight,duration:video.duration,
                    readyState:video.readyState,firstFrameDecoded:true};
                  cleanup();resolve(result);
                }catch(error){cleanup();reject(error)}
              };
              document.body.appendChild(video);video.src=url;video.load();
            })""",url)
        response=received.value
        assert response.from_service_worker and response.status in (200,206), (file,response.status,response.from_service_worker)
        assert response.headers.get("content-type", "").startswith("video/mp4"), file
        result["fromServiceWorker"]=True;result["httpStatus"]=response.status
        report["videoDecodes"].append(result)
    assert storage_snapshot(page)==before
    report["phases"].append({"name":"native-sw-video-metadata-first-frame-decode","videos":len(files),"fullFilmReview":False})


def assert_preserved(page, original):
    current=page.evaluate("()=>KE.read(localStorage).data")
    for field in ("settings", "questionStats", "labs", "activeSession"):
        assert current[field] == original[field], f"Unrelated saved field changed: {field}"
    assert set(original["viewedIds"]).issubset(current["viewedIds"])
    assert page.evaluate("()=>KE.valid(KE.read(localStorage).data)")


def finish_guided(page, journey, report):
    app_ready(page, "guided/" + journey)
    nodes=page.evaluate("id=>KD.journeys.find(j=>j.id===id).nodes.map(n=>({id:n.id,organ:n.organId}))", journey)
    for index,node in enumerate(nodes):
        expect(page.locator("[data-act='guided-answer']")).to_have_count(3)
        # The first food prediction is intentionally wrong: observation must still proceed.
        choice=1 if journey=="food" and index==0 else 0
        answer=page.locator(f"[data-act='guided-answer'][data-val='{journey}|{choice}']")
        if journey=="food" and index==0:
            answer.focus();page.keyboard.press("Enter")
            assert page.evaluate("()=>document.activeElement.matches('.kd-guided h2')")
            report["keyboardChecks"] += 1
        else:
            answer.click()
        wait_guided(page,journey,"observe",index)
        expect(page.locator(".kd-observe-layout")).to_be_visible()
        if journey=="food" and index==0:
            check_layout(page,"guided-food-observe",report,screenshot=True)
            before=guided_state(page,journey)
            click_to(page,f".kd-observe-layout a[href='#/atlas/{node['organ']}']","atlas/"+node["organ"])
            click_to(page,f".kd-guided-return a[href='#/guided/{journey}']","guided/"+journey)
            assert guided_state(page,journey)==before
            report["observationReturns"] += 1
        page.locator(f"[data-act='guided-next'][data-val='{journey}']").click()
        wait_guided(page,journey,"order" if index==len(nodes)-1 else "predict",index if index==len(nodes)-1 else index+1)
    if journey=="food":
        for node in reversed(nodes):
            page.locator(f"[data-act='guided-order'][data-val='{journey}|{node['id']}']").click()
        page.locator(f"[data-act='guided-check'][data-val='{journey}']").click()
        assert guided_state(page,journey)["stage"]=="order"
        expect(page.locator(".kd-guided .notice[role='status']")).to_be_visible()
        page.locator(f"[data-act='guided-clear'][data-val='{journey}']").click()
        assert guided_state(page,journey)["order"]==[]
    for node in nodes:
        page.locator(f"[data-act='guided-order'][data-val='{journey}|{node['id']}']").click()
    page.locator(f"[data-act='guided-check'][data-val='{journey}']").click()
    completion=page.evaluate("()=>KE.read(localStorage)")
    saved=completion["data"].get("guided",{}).get(journey)
    report.setdefault("completionDiagnostics",[]).append({"id":journey,"blocked":completion["blocked"],"error":completion.get("error"),"state":saved})
    assert not completion["blocked"], completion
    assert saved and saved["stage"]=="done" and saved["index"]==len(nodes)-1, saved
    assert saved["order"]==[node["id"] for node in nodes], saved
    wait_guided(page,journey,"done",len(nodes)-1)
    expect(page.locator(".kd-guided-complete")).to_be_visible()
    expect(page.locator(".kd-unit-return")).to_have_count(0)
    expect(page.locator(f".kd-guided-complete a[href='#/learn/g6/{journey}']")).to_have_count(1)
    before_reload=storage_snapshot(page)
    panel=page.locator(".kd-connection-check")
    expect(panel.locator("li")).to_have_count(3)
    expect(panel.locator("[data-act='connection-answer']")).to_have_count(6)
    answers={"food":[1,0,1],"blood":[0,1,0]}[journey]
    for i,correct in enumerate(answers):
        wrong=panel.locator(f"[data-val='{journey}|{i}|{1-correct}']")
        wrong.click()
        feedback=panel.locator(f"[data-key='{journey}-{i}']")
        expect(feedback).to_contain_text("もう一度考えよう")
        right=panel.locator(f"[data-val='{journey}|{i}|{correct}']")
        right.click()
        expect(feedback).to_contain_text("正解！")
        expect(right).to_have_attribute("aria-pressed","true")
        expect(feedback.locator("a[href^='#/atlas/']")).to_be_visible()
    expect(panel).to_contain_text("正解 3 / 3")
    assert storage_snapshot(page)==before_reload
    report.setdefault("connectionChecks",[]).append({"id":journey,"questions":3,"storageUnchanged":True})
    page.reload(wait_until="domcontentloaded")
    app_ready(page,"guided/"+journey)
    expect(page.locator(".kd-guided-complete")).to_be_visible()
    expect(page.locator(".kd-unit-return")).to_have_count(0)
    reloaded=page.evaluate("()=>KE.read(localStorage)")
    assert not reloaded["blocked"], reloaded
    assert reloaded["data"]==completion["data"], {"before":completion,"after":reloaded}
    assert storage_snapshot(page)==before_reload
    expect(page.locator(".kd-connection-check")).to_contain_text("正解 0 / 3")
    wait_guided(page,journey,"done",len(nodes)-1)
    page.locator(".kd-guided-recap summary").click()
    expect(page.locator(".kd-guided-recap .kd-guided-records > li")).to_have_count(len(nodes))
    expect(page.locator(f".kd-guided-next-card[href='#/classroom/{journey}']")).to_be_visible()
    if journey=="food":
        expect(page.locator(".kd-guided-prediction")).to_have_count(1)
    assert guided_state(page,journey)["order"]==[node["id"] for node in nodes]
    report["guidedJourneys"].append({"id":journey,"observedStages":len(nodes),"reconstructedStages":len(nodes),"wrongPredictionRetained":journey=="food"})


def go_journey_stage(page, journey, index):
    route_to(page,"journey/"+journey)
    page.locator(f"[data-act='jreset'][data-val='{journey}']").click()
    for _ in range(index):
        page.locator(f".kd-journey-nav [data-act='jnext'][data-val='{journey}']").click()


def main():
    OUTPUT.mkdir(parents=True,exist_ok=True)
    report={"version":VERSION,"status":"running","environment":"native Chromium, real loopback HTTP subpath, isolated browser contexts",
            "physicalDeviceCoverage":False,"upgradeLifecycleCoverage":False,"guidedJourneys":[],"layouts":[],"videoDecodes":[],"keyboardChecks":0,"observationReturns":0,"phases":[],"pageErrors":[]}
    server=None;thread=None;browser=None;context=None;page=None;playwright=None
    try:
        for name,expected in HASHES.items():
            assert hashlib.sha256((ROOT/name.removeprefix("./")).read_bytes()).hexdigest()==expected, f"Precache mismatch before browser: {name}"
        server,thread=start_origin()
        base=f"http://127.0.0.1:{server.server_address[1]}{MOUNT}"
        playwright=sync_playwright().start()
        browser=playwright.chromium.launch(executable_path=os.getenv("CHROMIUM") or None)
        report["browserVersion"]=browser.version
        context=browser.new_context(viewport={"width":390,"height":844},locale="ja-JP",reduced_motion="reduce",service_workers="allow")
        context.set_default_timeout(15000);context.set_default_navigation_timeout(30000)
        context.on("page",lambda p:p.on("pageerror",lambda error:report["pageErrors"].append(str(error))))
        page=context.new_page();page.goto(base+"#/home",wait_until="domcontentloaded");app_ready(page)
        fixture=page.evaluate(SEED)
        before=storage_snapshot(page)
        page.evaluate("""()=>new Promise((resolve,reject)=>{
          const timeout=setTimeout(()=>reject(Error('SW install/activation timeout')),45000);
          navigator.serviceWorker.ready.then(r=>{clearTimeout(timeout);resolve(r.scope)},reject);
        })""")
        page.reload(wait_until="domcontentloaded");app_ready(page)
        page.wait_for_function("()=>navigator.serviceWorker.controller!==null")
        assert storage_snapshot(page)==before
        status=cache_status(page)
        assert status["version"]==VERSION and status["present"]==len(HASHES) and status["invalid"]==0 and status["missing"]==0,status
        report["phases"].append({"name":"native-sw-install-controller-cache","result":status})
        decode_runtime_videos(page,base,report)
        page.locator(".skip").focus();page.keyboard.press("Enter")
        assert page.evaluate("()=>document.activeElement.id==='main'")
        assert page.url.endswith("#/home")
        report["keyboardChecks"] += 1
        click_to(page,"#header a[href='#/menu']","menu")
        click_to(page,".kd-quick-card[href='#/guided/food']","guided/food")
        check_layout(page,"guided-food-predict",report,screenshot=True)
        finish_guided(page,"food",report)
        route_to(page,"menu")
        click_to(page,"[data-act='learn-band'][data-val='g6']","learn/g6")
        click_to(page,"[data-act='learn-unit'][data-val='g6|blood']","learn/g6/blood")
        click_to(page,".kd-learn-feature a[href='#/guided/blood']","guided/blood")
        expect(page.locator(".kd-unit-return")).to_have_count(1)
        finish_guided(page,"blood",report)
        route_to(page,"atlas/circ-heart")
        expect(page.locator(".kd-unit-return")).to_have_count(1)
        expect(page.locator(".kd-unit-return a[href='#/learn/g6/blood']")).to_have_count(1)
        assert_preserved(page,fixture["data"])
        report["phases"].append({"name":"home-grade-guided-completion","passed":True})
        for width,height in [(320,568),(390,844),(768,1024),(1440,900)]:
            page.set_viewport_size({"width":width,"height":height})
            for route in ["home","learn/g6","guided/food","guided/blood"]:
                route_to(page,route)
                check_layout(page,route,report,screenshot=(width in (390,1440) and route in ("home","guided/blood")))
            for journey,index,label,selector in [
                ("nerve",1,"nerve-sensory",".kd-nerve-role-figure img"),
                ("nerve",4,"nerve-motor",".kd-nerve-role-figure img"),
                ("life",3,"life-birth",".kd-life-scene-figure img"),
                ("life",4,"life-childhood",".kd-life-scene-figure img"),
                ("life",5,"life-adulthood",".kd-life-scene-figure img"),
            ]:
                go_journey_stage(page,journey,index)
                expect(page.locator(selector)).to_have_count(1)
                if label=="life-birth":
                    expect(page.locator(".kd-life-transition a[href='#/atlas/resp-lungs']")).to_be_visible()
                check_layout(page,label,report,screenshot=(width==390 and label in ("life-birth","nerve-motor")))
        assert_preserved(page,fixture["data"])
        # RC30: real click checks, not just a source-string assertion.
        discovery_id=page.evaluate("()=>KD.organs.find(o=>o.relatedIds.length>=3).id")
        assert discovery_id
        for width,height in [(390,844),(768,1024),(1440,900)]:
            page.set_viewport_size({"width":width,"height":height})
            route_to(page,"atlas/"+discovery_id)
            panel=page.locator(".kd-atlas-discovery")
            expect(panel).to_be_visible()
            if width == 390:
                for count in range(1,4):
                    panel.locator("[data-act='atlas-discover']").first.click()
                    expect(page.locator(".kd-discovery-count")).to_contain_text(f"発見 {count} / 3")
                    expect(page.locator(".kd-discovery-tile.is-found")).to_have_count(count)
            else:
                expect(page.locator(".kd-discovery-count")).to_contain_text("発見 3 / 3")
                expect(page.locator(".kd-discovery-tile.is-found")).to_have_count(3)
            check_layout(page,"atlas-discovery",report,screenshot=(width==390))
            first_link=page.locator(".kd-discovery-tile.is-found").first.get_attribute("href")
            assert first_link and first_link.startswith("#/atlas/")
            click_to(page,f".kd-discovery-tile.is-found[href='{first_link}']",first_link[2:])
            route_to(page,"atlas/"+discovery_id)
            expect(page.locator(".kd-discovery-count")).to_contain_text("発見 3 / 3")
        report["phases"].append({"name":"rc30-native-click-discovery","passed":True,"screenWidths":[390,768,1440],"discoveredPerTopic":3,"savedSchemaChange":False})
        # RC32: link from the discovered theme to the gallery, separate counts, and native system navigation.
        before_collection=storage_snapshot(page)
        targets=page.evaluate("id=>KD.organs.find(o=>o.id===id).relatedIds.slice(0,3)",discovery_id)
        click_to(page,".kd-atlas-discovery a[href='#/collection']","collection")
        gallery=page.locator(".kd-collection-discovery")
        expect(gallery.locator("[data-discovery-unique]")).to_have_text(str(len(set(targets))))
        expect(gallery.locator("[data-discovery-links]")).to_contain_text("3 /")
        expect(gallery.locator("[data-discovered-id]")).to_have_count(len(set(targets)))
        for target in set(targets):
            expect(gallery.locator(f"[data-discovered-id='{target}']")).to_be_visible()
        for width,height in [(320,740),(390,844),(768,1024),(1440,900)]:
            page.set_viewport_size({"width":width,"height":height})
            check_layout(page,"discovery-collection",report,screenshot=(width==390))
            expect(gallery.locator("[data-discovery-unique]")).to_have_text(str(len(set(targets))))
        page.locator(".kd-collection-system-card[data-val='digest']").click()
        expect(page.locator(".kd-collection-system-card[data-val='digest']")).to_have_attribute("aria-pressed","true")
        assert page.evaluate("()=>document.activeElement.id==='kd-collection-results'")
        expected=page.evaluate("()=>KD.organs.filter(o=>o.system==='digest').map(o=>o.id)")
        assert page.locator(".collection-card").evaluate_all("els=>els.map(el=>el.dataset.collectionId)")==expected
        assert storage_snapshot(page)==before_collection
        report["phases"].append({"name":"rc32-discovery-gallery-and-system-filter","passed":True,"storageUnchanged":True,"screenWidths":[320,390,768,1440]})
        # RC33: native image marker taps, duplicate prevention, concept checks and storage isolation.
        before_scan=storage_snapshot(page)
        scan_keys=["villi","heart","alveoli","synapse","muscle","bone","cell","kidney","mito","liver","islet"]
        answer_keys=[[1,2],[0,1],[2,0],[1,2],[0,1],[2,0],[1,2],[0,1],[2,0],[1,2],[0,1]]
        page.set_viewport_size({"width":390,"height":844})
        for key,answers in zip(scan_keys,answer_keys):
            route_to(page,"detail-scan/"+key)
            panel=page.locator(".kd-scan-discovery")
            expect(panel.locator(".kd-scan-discovery-count")).to_have_text("発見 0 / 2 か所")
            expect(panel.locator("[data-act='scan-quiz']")).to_have_count(0)
            for i in range(2):
                button=page.locator(f".kd-scan-hotspot[data-val='{key}|{i}']")
                box=button.bounding_box()
                assert box and box["width"]>=44 and box["height"]>=44,(key,i,box)
                button.click()
                expect(panel.locator(".kd-scan-discovery-count")).to_have_text(f"発見 {i+1} / 2 か所")
                button.click()
                expect(panel.locator(".kd-scan-discovery-count")).to_have_text(f"発見 {i+1} / 2 か所")
            for i,correct in enumerate(answers):
                panel.locator(f"[data-val='{key}|{i}|{(correct+1)%3}']").click()
                expect(panel.locator(f"[data-scan-question='{i}']")).to_contain_text("もう一度考えよう")
                panel.locator(f"[data-val='{key}|{i}|{correct}']").click()
                expect(panel.locator(f"[data-scan-question='{i}']")).to_contain_text("そのとおり")
            expect(panel.locator(".kd-scan-quiz-score")).to_have_text("正解 2 / 2")
        route_to(page,"detail-scan/heart")
        for width,height in [(320,740),(390,844),(768,1024),(1440,900)]:
            page.set_viewport_size({"width":width,"height":height})
            check_layout(page,"scan-discovery",report,screenshot=(width==390))
            expect(page.locator(".kd-scan-discovery-count")).to_have_text("発見 2 / 2 か所")
            page.locator(".kd-scan-hotspot").first.click()
        route_to(page,"collection")
        expect(page.locator("[data-scan-collection-count]")).to_contain_text("22 / 22 か所")
        assert storage_snapshot(page)==before_scan
        report["phases"].append({"name":"rc33-illustration-hotspots-and-concept-checks","passed":True,"illustrations":11,"regions":22,"questions":22,"storageUnchanged":True})
        # RC34: two independent traces, return-path gating and concept checks.
        before_flow=storage_snapshot(page)
        route_to(page,"delivery")
        click_to(page,"a[href='#/body-flow']","body-flow")
        expect(page.locator("[data-flow-lane='carbon']")).to_have_count(0)
        expect(page.locator(".kd-flow-quiz")).to_have_count(0)
        for width,height in [(320,740),(390,844),(768,1024),(1440,900)]:
            page.set_viewport_size({"width":width,"height":height})
            check_layout(page,"body-flow-initial",report,screenshot=(width==390))
        for id in ["oxygen","glucose"]:
            lane=page.locator(f"[data-flow-lane='{id}']")
            next_button=lane.locator(f"[data-val='{id}|1']")
            expect(lane.locator(f"[data-val='{id}|-1']")).to_be_disabled()
            for step in range(2,6):
                next_button.click()
                expect(lane.locator(".kd-flow-stage")).to_contain_text(f"地点 {step} / 5")
            expect(next_button).to_be_disabled()
            if id=="oxygen":
                expect(page.locator("[data-flow-lane='glucose'] .kd-flow-stage")).to_contain_text("地点 1 / 5")
                expect(page.locator(".kd-flow-quiz")).to_have_count(0)
        expect(page.locator(".kd-flow-joined")).to_be_visible()
        for width,height in [(320,740),(390,844),(768,1024),(1440,900)]:
            page.set_viewport_size({"width":width,"height":height})
            check_layout(page,"body-flow-joined",report,screenshot=(width==390))
        carbon=page.locator("[data-flow-lane='carbon']")
        for step in range(2,4):
            carbon.locator("[data-val='carbon|1']").click()
            expect(carbon.locator(".kd-flow-stage")).to_contain_text(f"地点 {step} / 3")
        quiz=page.locator(".kd-flow-quiz")
        for i,correct in enumerate([1,2,0]):
            quiz.locator(f"[data-val='{i}|{(correct+1)%3}']").click()
            expect(quiz.locator(f"[data-flow-question='{i}']")).to_contain_text("もう一度考えよう")
            quiz.locator(f"[data-val='{i}|{correct}']").click()
            expect(quiz.locator(f"[data-flow-question='{i}']")).to_contain_text("そのとおり")
        expect(quiz.locator(".kd-flow-score")).to_have_text("正解 3 / 3")
        page.locator("[data-val='oxygen|-1']").click()
        expect(page.locator("[data-flow-lane='carbon']")).to_have_count(0)
        page.locator("[data-val='oxygen|1']").click()
        expect(page.locator("[data-flow-lane='carbon'] .kd-flow-stage")).to_contain_text("地点 1 / 3")
        expect(page.locator(".kd-flow-score")).to_have_text("正解 0 / 3")
        page.locator("[data-act='body-flow-reset']").click()
        expect(page.locator("[data-flow-lane='oxygen'] .kd-flow-stage")).to_contain_text("地点 1 / 5")
        expect(page.locator("[data-flow-lane='glucose'] .kd-flow-stage")).to_contain_text("地点 1 / 5")
        assert storage_snapshot(page)==before_flow
        report["phases"].append({"name":"rc34-independent-body-flow-model","passed":True,"inputRoutes":2,"returnRoutes":1,"stages":13,"questions":3,"storageUnchanged":True})
        # RC35: free-view passport, no writes to existing guided records, resume and retry.
        before_expedition=storage_snapshot(page)
        keys=["kidney","blood","nerve","bone","digestion","cell","liver","pancreas","blood-elements"]
        sizes=[3,4,3,3,4,3,3,3,3]
        answers=[1,0,0,1,0,1,0,1,0]
        page.set_viewport_size({"width":390,"height":844})
        route_to(page,"micro-view/cell/1")
        expect(page.locator("[data-expedition-count]")).to_have_text("発見 0 / 3 地点")
        expect(page.locator(".kd-expedition-compare-grid figure")).to_have_count(2)
        page.locator("[data-act='expedition-discover']").click()
        expect(page.locator("[data-expedition-count]")).to_have_text("発見 1 / 3 地点")
        expect(page.locator("[data-act='expedition-discover']")).to_be_disabled()
        route_to(page,"micro")
        expect(page.locator("[data-expedition-total]")).to_contain_text("1 / 29")
        cell_card=page.locator(".kd-scale-card[href='#/micro-view/cell/0']")
        expect(cell_card).to_have_count(1)
        for key,size,correct in zip(keys,sizes,answers):
            route_to(page,"micro-view/"+key+"/finish")
            expect(page.locator(".kd-expedition-quiz")).to_have_count(0)
            for i in range(size):
                route_to(page,f"micro-view/{key}/{i}")
                button=page.locator("[data-act='expedition-discover']")
                if not button.is_disabled():
                    button.click()
                expect(button).to_be_disabled()
                if i>0:
                    expect(page.locator(".kd-expedition-compare-grid figure")).to_have_count(2)
            expect(page.locator("[data-expedition-count]")).to_have_text(f"発見 {size} / {size} 地点")
            route_to(page,"micro-view/"+key+"/finish")
            quiz=page.locator(".kd-expedition-quiz")
            quiz.locator(f"[data-val='{key}|{1-correct}']").click()
            expect(quiz.locator(".kd-expedition-feedback")).to_contain_text("もう一度考えよう")
            quiz.locator(f"[data-val='{key}|{correct}']").click()
            expect(quiz.locator(".kd-expedition-feedback")).to_contain_text("そのとおり")
        for width,height in [(320,740),(390,844),(768,1024),(1440,900)]:
            page.set_viewport_size({"width":width,"height":height})
            route_to(page,"micro-view/cell/2")
            check_layout(page,"micro-expedition-view",report,screenshot=(width==390))
            route_to(page,"micro-view/cell/finish")
            check_layout(page,"micro-expedition-recap",report,screenshot=(width==390))
        route_to(page,"collection")
        expect(page.locator("[data-expedition-total]")).to_contain_text("29 / 29 地点")
        expect(page.locator("[data-expedition-total]")).to_contain_text("9 / 9 コース達成")
        assert storage_snapshot(page)==before_expedition
        report["phases"].append({"name":"rc35-micro-expedition-passport","passed":True,"tracks":9,"locations":29,"questions":9,"storageUnchanged":True})
        # RC36: solve all three stories through evidence gates, retry and an isolated reset.
        before_story=storage_snapshot(page)
        route_to(page,"body-story")
        expect(page.locator(".kd-story-gallery-card")).to_have_count(3)
        for key,answers in [("lunch",[0,1,2]),("catch",[2,0,1]),("defense",[0,2,1])]:
            route_to(page,"body-story/"+key)
            for i,correct in enumerate(answers):
                expect(page.locator("[data-act='story-answer']")).to_have_count(0)
                expect(page.locator("[data-act='story-next']")).to_have_count(0)
                page.locator(f"[data-act='story-discover'][data-val='{key}|0']").click()
                expect(page.locator("[data-act='story-answer']")).to_have_count(0)
                page.locator(f"[data-act='story-discover'][data-val='{key}|1']").click()
                expect(page.locator(".kd-story-count")).to_have_text(f"発見 {(i+1)*2} / 6 枚")
                page.locator(f"[data-act='story-answer'][data-val='{key}|{(correct+1)%3}']").click()
                expect(page.locator("#story-feedback")).to_contain_text("もう一度考えよう")
                expect(page.locator("[data-act='story-next']")).to_have_count(0)
                page.locator(f"[data-act='story-answer'][data-val='{key}|{correct}']").click()
                expect(page.locator("#story-feedback")).to_contain_text("そのとおり")
                if key=="lunch" and i==0:
                    for width,height in [(320,740),(390,844),(768,1024),(1440,900)]:
                        page.set_viewport_size({"width":width,"height":height})
                        check_layout(page,"body-story-scene",report,screenshot=(width==390))
                page.locator("[data-act='story-next']").click()
            expect(page.locator(".kd-story-finish h2")).to_have_text("ミッション解決！")
            expect(page.locator(".kd-story-finish")).to_contain_text("最初の回答で正解：0 / 3 問")
        route_to(page,"collection")
        expect(page.locator("[data-story-total]")).to_contain_text("完了 3 / 3 ミッション · 発見 18 / 18 枚")
        route_to(page,"body-story/lunch")
        page.once("dialog",lambda dialog: dialog.accept())
        page.locator("[data-act='story-reset']").click()
        expect(page.locator(".kd-story-count")).to_have_text("発見 0 / 6 枚")
        route_to(page,"body-story/catch")
        expect(page.locator(".kd-story-finish")).to_be_visible()
        assert storage_snapshot(page)==before_story
        report["phases"].append({"name":"rc36-body-story-evidence-missions","passed":True,"missions":3,"scenes":9,"cards":18,"questions":9,"storageUnchanged":True})
        # RC37: all exhibit assets, media availability, route checks and exact return context.
        before_museum=storage_snapshot(page)
        route_to(page,"museum")
        expect(page.locator(".kd-museum-card")).to_have_count(14)
        for value,count in [("precision",12),("video",7),("model",9),("all",14)]:
            page.locator(f"[data-act='museum-filter'][data-val='{value}']").click()
            expect(page.locator(".kd-museum-card")).to_have_count(count)
            expect(page.locator(".kd-museum-count")).to_have_text(f"{count} / 14 展示")
        for width,height in [(320,740),(390,844),(768,1024),(1440,900)]:
            page.set_viewport_size({"width":width,"height":height})
            check_layout(page,"museum-gallery",report,screenshot=(width==390))
        keys=["heart","alveoli","villi","synapse","muscle","bone","cell","kidney","mito","liver","islet","blood-cells","breath","peristalsis"]
        for key in keys:
            route_to(page,"museum/"+key)
            expect(page.locator(".kd-museum-hero")).to_be_visible()
            expect(page.locator(".kd-museum-media")).to_have_count(2)
            decoded_images(page)
            links=page.locator("a[data-museum-destination]").evaluate_all("els=>els.map(e=>e.dataset.museumDestination)")
            assert len(links)>=3,(key,links)
            for link in links:
                assert link and not link.startswith("http"),(key,link)
        route_to(page,"museum/heart")
        for width,height in [(320,740),(390,844),(768,1024),(1440,900)]:
            page.set_viewport_size({"width":width,"height":height})
            check_layout(page,"museum-heart",report,screenshot=(width==390))
        for destination in ["detail-scan/heart","cinema/heart","motion/heart"]:
            page.locator(f"a[data-museum-destination='{destination}']").click()
            app_ready(page,destination)
            expect(page.locator(".kd-museum-return a[href='#/museum/heart']")).to_be_visible()
            page.locator(".kd-museum-return a").click()
            app_ready(page,"museum/heart")
        route_to(page,"museum/alveoli")
        expect(page.locator(".kd-museum-media").first).to_contain_text("関連する別の観察テーマ")
        page.locator("a[data-museum-destination='cinema/breath']").click()
        app_ready(page,"cinema/breath")
        expect(page.locator(".kd-museum-return a[href='#/museum/alveoli']")).to_be_visible()
        route_to(page,"home")
        route_to(page,"cinema/breath")
        expect(page.locator(".kd-museum-return")).to_have_count(0)
        route_to(page,"museum/mito")
        expect(page.locator(".kd-museum-media").first).to_contain_text("専用MP4は未収録")
        expect(page.locator("a[data-museum-destination^='cinema/']")).to_have_count(0)
        assert storage_snapshot(page)==before_museum
        report["phases"].append({"name":"rc37-media-museum","passed":True,"exhibits":14,"precisionArt":12,"uniqueClips":6,"storageUnchanged":True})
        # RC38: teacher stage clock, projection privacy, resource return and no learner writes.
        before_teach=storage_snapshot(page)
        route_to(page,"teach")
        expect(page.locator(".kd-exhibit-card")).to_have_count(3)
        for lesson in ["food","breathing","blood"]:
            route_to(page,"teach/"+lesson)
            expect(page.locator(".kd-teach-timeline li")).to_have_count(5)
            expect(page.locator(f"a[href='#/classroom/{lesson}/answers']")).to_have_count(1)
            for i,minutes in enumerate([5,10,15,10,5]):
                route_to(page,f"teach/{lesson}/{i}")
                expect(page.locator("[data-teach-clock-time]")).to_have_text(f"{minutes:02d}:00")
                expect(page.locator(".kd-teach-resources a[data-teach-origin]")).to_have_count(2)
                expect(page.locator(".kd-teach-slide .kd-reveal:not(.kd-teacher-note)")).not_to_have_attribute("open","")
        route_to(page,"teach/food/0")
        page.locator("[data-act='teach-clock'][data-val='start']").click()
        expect(page.locator("[data-teach-clock-state]")).to_have_text("計測中")
        page.wait_for_function("()=>document.querySelector('[data-teach-clock-time]').textContent!=='05:00'")
        page.locator("[data-act='teach-clock'][data-val='pause']").click()
        paused=page.locator("[data-teach-clock-time]").inner_text()
        page.wait_for_timeout(1100)
        expect(page.locator("[data-teach-clock-time]")).to_have_text(paused)
        page.locator("[data-act='teach-clock'][data-val='start']").click()
        route_to(page,"teach/food/1")
        expect(page.locator("[data-teach-clock-time]")).to_have_text("10:00")
        route_to(page,"teach/food/0")
        expect(page.locator("[data-teach-clock-state]")).to_have_text("停止中")
        page.locator("[data-act='teach-clock'][data-val='reset']").click()
        expect(page.locator("[data-teach-clock-time]")).to_have_text("05:00")
        route_to(page,"teach/food/2")
        page.locator("[data-act='teach-project']").click()
        expect(page.locator("body")).to_have_class(__import__("re").compile(r"kd-projection-mode"))
        expect(page.locator(".kd-teach-resources")).to_be_hidden()
        expect(page.locator(".kd-teacher-note")).to_be_hidden()
        expect(page.locator(".kd-teach-slide .kd-reveal:not(.kd-teacher-note)")).not_to_have_attribute("open","")
        for width,height in [(320,740),(390,844),(768,1024),(1440,900)]:
            page.set_viewport_size({"width":width,"height":height})
            check_layout(page,"teacher-projection",report,screenshot=(width==1440))
        page.locator("[data-act='teach-project']").click()
        expect(page.locator(".kd-teach-resources")).to_be_visible()
        page.locator("[data-teach-destination='detail-scan/villi']").click()
        app_ready(page,"detail-scan/villi")
        expect(page.locator(".kd-teach-return a[href='#/teach/food/2']")).to_be_visible()
        page.locator(".kd-teach-return a").click()
        app_ready(page,"teach/food/2")
        expect(page.locator(".kd-teach-slide .kd-reveal:not(.kd-teacher-note)")).not_to_have_attribute("open","")
        route_to(page,"teach/food")
        expect(page.locator("a[href='#/teach/food/2']").filter(has_text="前回の発問から再開")).to_be_visible()
        assert storage_snapshot(page)==before_teach
        report["phases"].append({"name":"rc38-classroom-studio","passed":True,"lessons":3,"stages":15,"projectionPrivacy":True,"storageUnchanged":True})
        # RC39: grouped catalogue keeps every old entrance, storage scope is explicit.
        before_catalogue=storage_snapshot(page)
        route_to(page,"menu")
        expected_groups={"observe":["museum","observe","micro","cinema"],"explore":["journeys","delivery","body-story","cross"],"think":["body-flow","motion","compare-lab","reasoning"],"support":["review","teach"]}
        for group,ids in expected_groups.items():
            cards=page.locator(f"[data-activity-group='{group}'] [data-cta]")
            assert cards.evaluate_all("els=>els.map(e=>e.dataset.cta)")==ids
        expect(page.locator(".kd-activity-catalog [data-cta]")).to_have_count(14)
        for width,height in [(320,740),(390,844),(768,1024),(1440,900)]:
            page.set_viewport_size({"width":width,"height":height})
            check_layout(page,"rc39-grouped-home",report,screenshot=(width==390))
        for key in ["museum","body-story","body-flow","teach"]:
            page.locator(f".kd-activity-catalog [data-cta='{key}']").click()
            app_ready(page,key)
            route_to(page,"menu")
        route_to(page,"collection")
        expect(page.locator(".kd-record-scope")).to_contain_text("JSONには含まれません")
        route_to(page,"settings")
        expect(page.locator(".kd-record-scope")).to_contain_text("再読み込みすると初期化")
        expect(page.locator(".offline-panel a[href='#/museum']")).to_be_visible()
        assert storage_snapshot(page)==before_catalogue
        report["phases"].append({"name":"rc39-grouped-catalogue-and-record-scope","passed":True,"groups":4,"entries":14,"storageUnchanged":True})
        # V1.0.1: adult-facing optional paper catalogue; no live purchase links.
        before_materials=storage_snapshot(page)
        route_to(page,"menu")
        expect(page.locator(".kd-adults a[href='#/materials']")).to_have_count(1)
        click_to(page,".kd-adults a[href='#/materials']","materials")
        expect(page.locator("[data-paper-product]")).to_have_count(5)
        expect(page.locator(".kd-paper-product a[target='_blank']")).to_have_count(0)
        assert page.locator(".kd-product-status").all_text_contents()==["販売準備中"]*5
        expect(page.locator("[data-paper-preview]")).to_have_count(5)
        expect(page.locator(".kd-paper-compare li")).to_have_count(5)
        for preview_id, free_route in [("atlas","detail-sheet/villi"),("poster","detail-compare/heart"),("cards","observe/blood-cells"),("classroom","classroom/food"),("complete","pack")]:
            preview=page.locator(f"[data-paper-preview='{preview_id}']")
            expect(preview.locator(f"a[href='#/{free_route}']")).to_have_count(1)
            expect(preview.locator("details")).not_to_have_attribute("open","")
            preview.locator("summary").click()
            expect(preview.locator("details")).to_have_attribute("open","")
            expect(preview.get_by_text("答えの例：",exact=True)).to_be_visible()
            preview.locator("summary").click()
        assert storage_snapshot(page)==before_materials
        for width,height in [(320,740),(390,844),(768,1024),(1440,900)]:
            page.set_viewport_size({"width":width,"height":height})
            check_layout(page,"optional-paper-materials",report,screenshot=(width==390))
        click_to(page,".kd-product-notice a[href='#/pack']","pack")
        route_to(page,"guide")
        click_to(page,".kd-paper-product-entry a[href='#/materials']","materials")
        assert storage_snapshot(page)==before_materials
        report["phases"].append({"name":"v101-adult-paper-product-catalogue","passed":True,"products":5,"paidLinks":0,"storageUnchanged":True})

        # V1.1: six independent 2D layers, 18 stages, local explanation mode.
        route_to(page,"menu")
        before_explorer=storage_snapshot(page)
        click_to(page,".kd-body-explorer-entry a[href='#/body-explorer']","body-explorer")
        expect(page.locator("[data-body-track]")).to_have_count(6)
        for width,height in [(320,740),(390,844),(768,1024),(1440,900)]:
            page.set_viewport_size({"width":width,"height":height})
            check_layout(page,"body-explorer-gallery",report,screenshot=(width==390))
        for system in ["bone","muscle","circulation","respiration","digestion","urinary"]:
            route_to(page,"body-explorer")
            click_to(page,f"[data-body-track='{system}']",f"body-explorer/{system}/0/basic")
            for index in range(3):
                basic=f"body-explorer/{system}/{index}/basic"
                advanced=f"body-explorer/{system}/{index}/advanced"
                expect(page.locator("[data-body-stage]")).to_have_attribute("data-body-stage",str(index))
                expect(page.locator("[data-body-mode]")).to_have_attribute("data-body-mode","basic")
                decoded_images(page)
                click_to(page,f".kd-body-explorer-modes a[href='#/{advanced}']",advanced)
                expect(page.locator("[data-body-mode]")).to_have_attribute("data-body-mode","advanced")
                page.locator(".kd-body-explorer-question summary").click()
                expect(page.locator(".kd-body-explorer-question details")).to_have_attribute("open","")
                click_to(page,f".kd-body-explorer-modes a[href='#/{basic}']",basic)
                if index<2:
                    target=f"body-explorer/{system}/{index+1}/basic"
                    click_to(page,f".kd-body-explorer-next a[href='#/{target}']",target)
            assert storage_snapshot(page)==before_explorer
        for width,height in [(320,740),(390,844),(768,1024),(1440,900)]:
            page.set_viewport_size({"width":width,"height":height})
            check_layout(page,"body-explorer-detail",report,screenshot=(width==390))
        route_to(page,"body-explorer/not-a-system/99/unknown")
        expect(page.locator("[data-body-track]")).to_have_count(6)
        assert storage_snapshot(page)==before_explorer
        report["phases"].append({"name":"v110-body-layer-explorer","passed":True,"systems":6,"stages":18,"storageUnchanged":True})
        # RC2: curated organ comparison, no new storage writes.
        route_to(page,"body-explorer")
        click_to(page,".kd-body-compare-entry a[href='#/body-compare']","body-compare")
        expect(page.locator("[data-body-pair]")).to_have_count(6)
        for width,height in [(320,740),(390,844),(768,1024),(1440,900)]:
            page.set_viewport_size({"width":width,"height":height})
            check_layout(page,"body-compare-gallery",report,screenshot=(width==390))
        for pair in ["bone-muscle","lung-heart","gut-blood","kidney-blood","lung-gut","muscle-blood"]:
            route_to(page,"body-compare")
            click_to(page,f"[data-body-pair='{pair}']",f"body-compare/{pair}/basic")
            expect(page.locator("[data-compare-side]")).to_have_count(2)
            expect(page.locator("[data-compare-mode]")).to_have_attribute("data-compare-mode","basic")
            decoded_images(page)
            for selector in ("[data-compare-hint]","[data-compare-answer]"):
                page.locator(selector+" summary").click()
                expect(page.locator(selector)).to_have_attribute("open","")
            advanced=f"body-compare/{pair}/advanced"
            click_to(page,f".kd-body-compare-modes a[href='#/{advanced}']",advanced)
            expect(page.locator("[data-compare-mode]")).to_have_attribute("data-compare-mode","advanced")
            for side in range(2):
                link=page.locator(f"[data-compare-side='{side}'] a[href^='#/body-explorer/']")
                href=link.get_attribute("href")
                link.click()
                app_ready(page,href[2:])
                expect(page.locator("[data-body-mode]")).to_have_attribute("data-body-mode","advanced")
                route_to(page,advanced)
            assert storage_snapshot(page)==before_explorer
        for width,height in [(320,740),(390,844),(768,1024),(1440,900)]:
            page.set_viewport_size({"width":width,"height":height})
            check_layout(page,"body-compare-detail",report,screenshot=(width==390))
        route_to(page,"body-compare/invalid/unknown")
        expect(page.locator("[data-body-pair]")).to_have_count(6)
        assert storage_snapshot(page)==before_explorer
        report["phases"].append({"name":"v110-body-comparison","passed":True,"pairs":6,"storageUnchanged":True})
        # RC3: actual links, different answer feedback, review, no record writes.
        route_to(page,"body-compare")
        click_to(page,".kd-link-mission-entry a[href='#/body-link-mission']","body-link-mission")
        expect(page.locator("[data-link-mission]")).to_have_count(4)
        for width,height in [(320,740),(390,844),(768,1024),(1440,900)]:
            page.set_viewport_size({"width":width,"height":height})
            check_layout(page,"body-link-mission-gallery",report,screenshot=(width==390))
        for mission,corrects in [("lunch",[0,1,2]),("stairs",[2,0,1]),("breath",[1,2,0]),("water",[0,1,2])]:
            route_to(page,"body-link-mission")
            click_to(page,f"[data-link-mission='{mission}']",f"body-link-mission/{mission}/0")
            for i,c in enumerate(corrects):
                prefix=f"body-link-mission/{mission}/{i}"
                expect(page.locator("[data-link-step]")).to_have_attribute("data-link-step",str(i))
                expect(page.locator("[data-link-result]")).to_have_count(0)
                page.locator(".kd-link-mission-hint summary").click()
                expect(page.locator(".kd-link-mission-hint")).to_have_attribute("open","")
                wrong=(c+1)%3
                click_to(page,f"[data-link-choice='{wrong}']",prefix+f"/{wrong}")
                expect(page.locator("[data-link-result]")).to_have_attribute("data-link-result","retry")
                expect(page.get_by_role("link",name="次の発問へ →",exact=True)).to_have_count(0)
                click_to(page,".kd-link-mission-question a[href='#/"+prefix+"']",prefix)
                click_to(page,f"[data-link-choice='{c}']",prefix+f"/{c}")
                expect(page.locator("[data-link-result]")).to_have_attribute("data-link-result","correct")
                decoded_images(page)
                dest=f"body-link-mission/{mission}/"+("review" if i==2 else str(i+1))
                click_to(page,".kd-link-mission-question a[href='#/"+dest+"']",dest)
            expect(page.locator("[data-link-review]")).to_have_attribute("data-link-review",mission)
            decoded_images(page)
            assert storage_snapshot(page)==before_explorer
        route_to(page,"body-link-mission/stairs/1/0")
        for width,height in [(320,740),(390,844),(768,1024),(1440,900)]:
            page.set_viewport_size({"width":width,"height":height})
            check_layout(page,"body-link-mission-feedback",report,screenshot=(width==390))
        route_to(page,"body-link-mission/invalid/99/99")
        expect(page.locator("[data-link-mission]")).to_have_count(4)
        assert storage_snapshot(page)==before_explorer
        report["phases"].append({"name":"v110-body-link-missions","passed":True,"missions":4,"questions":12,"storageUnchanged":True})


        assert_preserved(page,fixture["data"])
        route_to(page,"home")
        before=storage_snapshot(page)
        context.set_offline(True)
        # Browser network emulation alone need not prevent every service-worker fetch.
        # Remove the actual HTTP origin so successful loads must come from stored bytes.
        origin_address=server.server_address
        server.shutdown();server.server_close();thread.join(timeout=5)
        assert not thread.is_alive(), "The disposable origin did not stop"
        server=None
        try:
            probe=socket.create_connection(origin_address,timeout=2)
        except OSError as error:
            report["offlineOrigin"]={"stopped":True,"connectionFailed":True,"address":list(origin_address),"error":str(error)}
        else:
            probe.close()
            raise AssertionError("The origin is still reachable during the offline test")
        response=page.reload(wait_until="domcontentloaded");app_ready(page)
        report["offlineAppResponse"]={"status":response.status if response else None,"fromServiceWorker":response.from_service_worker if response else None}
        assert response.status==200 and response.from_service_worker
        decoded_images(page)
        assert storage_snapshot(page)==before
        report["phases"].append({"name":"offline-app-reload-preserves-native-storage","passed":True,"originStopped":True})
        route_to(page,"body-explorer/respiration/2/advanced")
        decoded_images(page)
        expect(page.locator("[data-body-stage]")).to_have_attribute("data-body-stage","2")
        assert storage_snapshot(page)==before
        route_to(page,"home")
        report["phases"].append({"name":"offline-body-layer-explorer","passed":True,"storageUnchanged":True})
        route_to(page,"body-compare/lung-heart/advanced")
        decoded_images(page)
        expect(page.locator("[data-compare-side]")).to_have_count(2)
        assert storage_snapshot(page)==before
        route_to(page,"home")
        report["phases"].append({"name":"offline-body-comparison","passed":True,"storageUnchanged":True})
        route_to(page,"body-link-mission/breath/0")
        click_to(page,"[data-link-choice='1']","body-link-mission/breath/0/1")
        expect(page.locator("[data-link-result]")).to_have_attribute("data-link-result","correct")
        decoded_images(page)
        assert storage_snapshot(page)==before
        route_to(page,"home")
        report["phases"].append({"name":"offline-body-link-mission","passed":True,"storageUnchanged":True})


        asset_page=context.new_page()
        asset="assets/art/renal-corpuscle-rc18.webp"
        response=asset_page.goto(base+asset+"?native-test=1",wait_until="load")
        report["offlineAssetResponse"]={"status":response.status if response else None,"fromServiceWorker":response.from_service_worker if response else None}
        assert response.status==200 and response.from_service_worker
        assert response.headers["content-type"].startswith("image/webp")
        assert hashlib.sha256(response.body()).hexdigest()==HASHES["./"+asset]
        asset_page.close()
        assert storage_snapshot(page)==before
        report["phases"].append({"name":"offline-asset-navigation-exact-bytes","passed":True,"originStopped":True})
        removed=page.evaluate("""async ({base,version})=>{
          const name='manabitane-karada-daibouken-'+encodeURIComponent(base)+'-'+version;
          return (await caches.open(name)).delete(new URL('index.html',base).href);
        }""",{"base":base,"version":VERSION})
        assert removed
        report["afterDeleteCacheStatus"]=cache_status(page)
        deleted_status=report["afterDeleteCacheStatus"]
        assert deleted_status["missing"]==1 and deleted_status["invalid"]==0 and deleted_status["present"]==len(HASHES)-1,deleted_status
        response=page.reload(wait_until="domcontentloaded")
        report["recoveryNavigation"]={"status":response.status if response else None,"fromServiceWorker":response.from_service_worker if response else None}
        assert response.status==503 and response.from_service_worker
        expect(page.locator("main h1")).to_have_text("教材を開けませんでした")
        assert storage_snapshot(page)==before
        page.screenshot(path=str(OUTPUT/"offline-recovery.png"),full_page=True)
        server,thread=start_origin(origin_address)
        assert server.server_address==origin_address
        report["originRestart"]={"sameAddress":True,"address":list(server.server_address)}
        context.set_offline(False)
        recovery_link=page.get_by_role("link",name="教材を開き直す",exact=True)
        recovery_href=recovery_link.get_attribute("href")
        assert recovery_href==base, {"expected":base,"actual":recovery_href}
        report["recoveryAction"]={"method":"click actual recovery link","fromUrl":page.url,"href":recovery_href}
        with page.expect_navigation(wait_until="domcontentloaded",timeout=30000) as recovered:
            recovery_link.click()
        recovered_response=recovered.value
        report["recoveredNavigation"]={"status":recovered_response.status if recovered_response else None,
                                       "fromServiceWorker":recovered_response.from_service_worker if recovered_response else None,"url":page.url}
        assert recovered_response is not None and recovered_response.status==200 and recovered_response.from_service_worker,report["recoveredNavigation"]
        app_ready(page)
        assert storage_snapshot(page)==before
        status=cache_status(page)
        report["recoveredCacheStatus"]=status
        assert status["present"]==len(HASHES) and status["missing"]==0 and status["invalid"]==0,status
        report["phases"].append({"name":"native-cache-recovery-without-save-reset","passed":True})
        recovery_context=browser.new_context(locale="ja-JP",reduced_motion="reduce",service_workers="allow")
        recovery_context.set_default_timeout(15000)
        recovery_page=recovery_context.new_page()
        recovery_page.on("pageerror",lambda error:report["pageErrors"].append(str(error)))
        recovery_page.goto(base+"#/home",wait_until="domcontentloaded");app_ready(recovery_page)
        records={"main":"{deliberately invalid synthetic fixture", "protected":fixture["raw"],"staging":fixture["raw"]}
        recovery_page.evaluate("({keys,records})=>{for(const [k,value]of Object.entries(records))localStorage.setItem(keys[k],value)}",{"keys":KEYS,"records":records})
        recovery_page.reload(wait_until="domcontentloaded");app_ready(recovery_page)
        expect(recovery_page.locator("#main > .notice.warning")).to_be_visible()
        assert recovery_page.evaluate("()=>KE.read(localStorage).blocked")
        assert storage_snapshot(recovery_page)==records
        recovery_context.close()
        report["phases"].append({"name":"corrupt-synthetic-save-keeps-raw-protected-staging","passed":True})
        # RC40: a stale tab cannot overwrite a newer valid main record.
        conflict_context=browser.new_context(viewport={"width":390,"height":844},locale="ja-JP",reduced_motion="reduce",service_workers="allow",accept_downloads=True)
        conflict_context.set_default_timeout(15000)
        conflict_context.on("page",lambda p:p.on("pageerror",lambda error:report["pageErrors"].append(str(error))))
        writer=conflict_context.new_page()
        writer.goto(base+"#/home",wait_until="domcontentloaded");app_ready(writer)
        writer.evaluate(SEED);writer.reload(wait_until="domcontentloaded");app_ready(writer)
        route_to(writer,"settings")
        stale=conflict_context.new_page()
        stale.goto(base+"#/settings",wait_until="domcontentloaded");app_ready(stale,"settings")
        original=storage_snapshot(writer)
        writer.locator("[data-act='toggle'][data-val='colorMode']").click()
        writer.wait_for_function("()=>KE.read(localStorage).data.settings.colorMode===true")
        latest=storage_snapshot(writer)
        assert latest!=original
        expect(stale.locator(".kd-record-warning")).to_contain_text("別のタブで記録が更新")
        for selector in ["[data-act='restore']","[data-act='restorestage']","[data-act='reset']","#import"]:
            expect(stale.locator(selector)).to_be_disabled()
        for width,height in [(320,740),(390,844),(768,1024),(1440,900)]:
            stale.set_viewport_size({"width":width,"height":height})
            check_layout(stale,"stale-record-warning",report,screenshot=(width==390))
        with stale.expect_download() as result:
            stale.locator("[data-act='record-export-tab']").click()
        exported=json.loads(Path(result.value.path()).read_text(encoding="utf-8"))
        assert exported==json.loads(original["main"])
        with stale.expect_download() as result:
            stale.locator(".kd-record-warning [data-act='exportraw']").click()
        assert Path(result.value.path()).read_text(encoding="utf-8")==latest["main"]
        # A stale action already queued before the warning must not bypass the guard.
        stale.evaluate("()=>{const b=document.querySelector('[data-act=reset]');b.disabled=false;}")
        stale.once("dialog",lambda d:d.accept())
        stale.locator("[data-act='reset']").click()
        assert storage_snapshot(stale)==latest==storage_snapshot(writer)
        stale.once("dialog",lambda d:d.dismiss())
        stale.locator("[data-act='record-reload']").click()
        expect(stale.locator(".kd-record-warning")).to_be_visible()
        stale.once("dialog",lambda d:d.accept())
        stale.locator("[data-act='record-reload']").click()
        app_ready(stale,"settings")
        expect(stale.locator(".kd-record-warning")).to_have_count(0)
        expect(stale.locator("[data-act='reset']")).to_be_enabled()
        assert storage_snapshot(stale)==latest==storage_snapshot(writer)
        conflict_context.close()
        report["phases"].append({"name":"rc40-stale-tab-save-restore-protection","passed":True,"separateExports":2,"saveKeysUnchanged":True})
        assert not report["pageErrors"],report["pageErrors"]
        report["status"]="passed"
        context.close();context=None
        browser.close();browser=None
    except Exception as error:
        report["status"]="failed";report["error"]=str(error);report["traceback"]=traceback.format_exc()
        if page is not None:
            try:
                report["failureState"]=page.evaluate("""keys=>({
                  url:location.href,route:document.querySelector('#main')?.dataset.route||null,
                  controller:!!navigator.serviceWorker?.controller,
                  rawStorage:Object.fromEntries(Object.entries(keys).map(([k,v])=>[k,localStorage.getItem(v)])),
                  read:typeof KE==='undefined'?null:KE.read(localStorage)
                })""",KEYS)
            except Exception as diagnostic_error:
                report["failureDiagnosticError"]=str(diagnostic_error)
            try:
                page.screenshot(path=str(OUTPUT/"failure.png"),full_page=True)
                report["failureUrl"]=page.url
            except Exception:
                pass
        raise
    finally:
        for resource in (context,browser):
            if resource is not None:
                try:resource.close()
                except Exception:pass
        if playwright is not None:
            try:playwright.stop()
            except Exception:pass
        if server is not None:
            server.shutdown();server.server_close()
        (OUTPUT/"release-browser-results.json").write_text(json.dumps(report,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
        print(json.dumps({"status":report["status"],"version":VERSION,"layouts":len(report["layouts"]),"guidedJourneys":len(report["guidedJourneys"]),"report":str(OUTPUT/"release-browser-results.json")},ensure_ascii=False),flush=True)


if __name__=="__main__":
    main()
