"""Real software WebGL2 in isolated Chromium; separate no-WebGL and origin-down checks."""
import json, os
from pathlib import Path
import runpy
from playwright.sync_api import sync_playwright, expect

common = runpy.run_path(str(Path(__file__).with_name("release-browser-v100rc29.py")))
start_origin = common["start_origin"]
app_ready = common["app_ready"]
route_to = common["route_to"]
storage_snapshot = common["storage_snapshot"]
check_layout = common["check_layout"]
OUTPUT = common["OUTPUT"]
MOUNT = common["MOUNT"]
SEED = common["SEED"]

def click(page, action, value=""):
    page.locator(f"[data-kd-elbow3d] button[data-kd-action='{action}'][data-kd-value='{value}']").click()

def mount(page):
    app_ready(page, "body-3d")
    root = page.locator("[data-kd-elbow3d]")
    expect(root).to_have_attribute("data-kd-mounted", "true")
    expect(root).to_have_attribute("data-kd3d-mode", "fallback")
    return root

def open_3d(page, root):
    click(page, "3d")
    expect(root).to_have_attribute("data-kd3d-mode", "ready", timeout=30000)
    canvas = root.locator("canvas")
    expect(canvas).to_be_visible()
    assert canvas.count() == 1
    host = root.locator("[data-kd-canvas]")
    assert int(host.get_attribute("data-triangles")) > 0
    assert float(host.get_attribute("data-dpr")) <= 1
    return canvas, host


def heart_click(page, action, value=""):
    page.locator(f"[data-kd-heart3d] button[data-heart-action='{action}'][data-heart-value='{value}']").click()

def heart_mount(page):
    app_ready(page,"body-3d/heart")
    r=page.locator("[data-kd-heart3d]")
    expect(r).to_have_attribute("data-heart-mounted","true")
    expect(r).to_have_attribute("data-heart-mode","fallback")
    return r

def heart_open(page,r):
    heart_click(page,"3d")
    expect(r).to_have_attribute("data-heart-mode","ready",timeout=30000)
    expect(r.locator("canvas")).to_be_visible()
    return r.locator("[data-heart-canvas]")

def heart_cycle(page,r,start=0):
    for i in range(start,12):
        heart_click(page,"next")
        expect(r).to_have_attribute("data-heart-step",str(i+1))
    expect(r).to_have_attribute("data-heart-current","vena")
    heart_click(page,"explain")
    expect(r.locator("[data-heart-explanation]")).to_be_visible()


def body_click(page,action,value=""):
    page.locator(f"[data-kd-fullbody3d] button[data-body3d-action='{action}'][data-body3d-value='{value}']").click()

def body_mount(page):
    app_ready(page,"body-3d/full")
    r=page.locator("[data-kd-fullbody3d]")
    expect(r).to_have_attribute("data-body3d-mounted","true")
    expect(r).to_have_attribute("data-body3d-mode","fallback")
    return r

def body_open(page,r):
    body_click(page,"3d")
    expect(r).to_have_attribute("data-body3d-mode","ready",timeout=30000)
    expect(r.locator("canvas")).to_be_visible()
    return r.locator("[data-body3d-canvas]")

def body_task(page,r,task,answer,ids,view):
    body_click(page,"task",task);body_click(page,"predict",str(answer))
    expect(r.locator("[data-body3d-action='explain']")).to_be_disabled()
    for part_id in ids:
        body_click(page,"select",part_id)
        expect(r).to_have_attribute("data-body3d-selected",part_id)
        expect(r.locator("[data-body3d-atlas]")).to_have_attribute("href","#/atlas/"+part_id)
    expect(r.locator("[data-body3d-action='explain']")).to_be_disabled()
    body_click(page,"view",view)
    body_click(page,"explain")
    expect(r.locator("[data-body3d-explanation]")).to_contain_text("予想と観察が一致")


def surface_click(page,action,value=""):
    page.locator(f"[data-kd-surface3d] button[data-surface-action='{action}'][data-surface-value='{value}']").click()

def surface_mount(page,kind):
    app_ready(page,"body-3d/"+kind)
    r=page.locator("[data-kd-surface3d]")
    expect(r).to_have_attribute("data-surface-mounted","true")
    expect(r).to_have_attribute("data-surface-id",kind)
    expect(r).to_have_attribute("data-surface-mode","fallback")
    return r

def surface_open(page,r):
    surface_click(page,"3d")
    expect(r).to_have_attribute("data-surface-mode","ready",timeout=30000)
    expect(r.locator("canvas")).to_be_visible()
    return r.locator("[data-surface-canvas]")

def surface_task(page,r,answer,base,goal,ratio):
    surface_click(page,"predict",str(answer))
    surface_click(page,"condition",str(base))
    expect(r.locator("[data-surface-action='explain']")).to_be_disabled()
    surface_click(page,"condition",str(goal))
    assert abs(float(r.get_attribute("data-surface-ratio"))-ratio)<1e-9
    surface_click(page,"explain")
    expect(r.locator("[data-surface-explanation]")).to_contain_text("予想と観察が一致")


def sensory_click(page,action,value=""):
    page.locator(f"[data-kd-sensory3d] button[data-sensory-action='{action}'][data-sensory-value='{value}']").click()
def sensory_mount(page,kind):
    app_ready(page,"body-3d/"+kind);r=page.locator("[data-kd-sensory3d]")
    expect(r).to_have_attribute("data-sensory-mounted","true")
    expect(r).to_have_attribute("data-sensory-id",kind)
    return r

def main():
    OUTPUT.mkdir(parents=True,exist_ok=True)
    report = {"status":"running","environment":"Chromium with SwiftShader WebGL2, not physical device coverage","layouts":[],"pageErrors":[],"checks":[]}
    server, thread = start_origin()
    base = f"http://127.0.0.1:{server.server_address[1]}{MOUNT}"
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(executable_path=os.getenv("CHROMIUM") or None,args=["--use-angle=swiftshader","--enable-unsafe-swiftshader"])
            ctx = browser.new_context(viewport={"width":390,"height":844},reduced_motion="reduce",service_workers="allow")
            page=ctx.new_page()
            page.on("pageerror",lambda e:report["pageErrors"].append(str(e)))
            page.goto(base+"#/menu",wait_until="domcontentloaded")
            app_ready(page,"menu"); page.evaluate(SEED)
            page.evaluate("async()=>{await navigator.serviceWorker.ready}")
            page.reload(wait_until="domcontentloaded");app_ready(page,"menu")
            page.wait_for_function("()=>!!navigator.serviceWorker.controller",timeout=45000)
            before=storage_snapshot(page)
            page.locator(".kd-body-explorer-entry a[href='#/body-3d']").click()
            root=mount(page)
            assert not page.evaluate("()=>performance.getEntriesByType('resource').some(x=>x.name.includes('/three/vendor/three.module.min.js'))")
            expect(root.locator("[data-kd-planar]")).to_be_visible()
            click(page,"predict","flexor");click(page,"pose","0");click(page,"pose","45")
            expect(root.locator("[data-kd-action='explain']")).to_be_disabled()
            click(page,"pose","90");click(page,"explain")
            expect(root.locator("[data-kd-explanation]")).to_contain_text("予想と観察が一致")
            click(page,"part","flexor");expect(root).to_have_attribute("data-kd-part","flexor")
            check_layout(page,"elbow-2d",report,screenshot=True)
            report["checks"].append("2D canonical exercise and lazy renderer")
            canvas,host=open_3d(page,root)
            expect(root).to_have_attribute("data-kd-angle","90")
            expect(root.locator("[data-kd-explanation]")).to_be_visible()
            click(page,"camera","side");assert abs(float(host.get_attribute("data-azimuth"))-1.57079632679)<0.01
            canvas.focus();canvas.press("ArrowLeft");click(page,"pose","120")
            assert float(host.get_attribute("data-azimuth"))<1.5
            click(page,"camera","in");assert float(host.get_attribute("data-distance"))<5.8
            click(page,"camera","reset");assert abs(float(host.get_attribute("data-distance"))-5.8)<.01
            click(page,"quality","standard");assert float(host.get_attribute("data-dpr"))<=1.5
            click(page,"quality","low")
            click(page,"part","bone");expect(root.locator("[data-kd-part-info]")).to_contain_text("骨と関節")
            for width,height in [(320,740),(390,844),(768,1024),(1440,900)]:
                page.set_viewport_size({"width":width,"height":height})
                check_layout(page,"elbow-3d",report,screenshot=width==390)
            report["triangles"]=int(host.get_attribute("data-triangles"))
            report["drawCalls"]=int(host.get_attribute("data-draw-calls"))
            assert report["triangles"]<=12000 and report["drawCalls"]<=30
            lost=canvas.evaluate("""c=>{const ext=c.getContext('webgl2')?.getExtension('WEBGL_lose_context');if(ext){ext.loseContext();return 'real-extension'}c.dispatchEvent(new Event('webglcontextlost',{cancelable:true}));return 'synthetic-event'}""")
            expect(root).to_have_attribute("data-kd3d-mode","fallback")
            expect(root.locator("canvas")).to_have_count(0)
            expect(root.locator("[data-kd-planar]")).to_be_visible()
            expect(root).to_have_attribute("data-kd-angle","120")
            report["contextLoss"]=lost
            click(page,"predict","extensor");click(page,"pose","0");click(page,"pose","120");click(page,"explain")
            expect(root.locator("[data-kd-explanation]")).to_contain_text("予想と観察の違い")
            assert storage_snapshot(page)==before
            canvas,host=open_3d(page,root)
            route_to(page,"home");expect(page.locator("canvas.kd-three-canvas")).to_have_count(0)
            route_to(page,"body-3d");root=mount(page);expect(root).to_have_attribute("data-kd-angle","0")
            assert storage_snapshot(page)==before
            report["checks"].append("real WebGL2, camera/keyboard/quality, context loss, cleanup, no record change")
            route_to(page,"body-3d/heart");hr=heart_mount(page)
            expect(hr.locator("[data-heart-route-node]")).to_have_count(12)
            expect(hr.locator("[data-heart-action='next']")).to_be_disabled()
            heart_click(page,"predict","aorta")
            heart_click(page,"next");expect(hr).to_have_attribute("data-heart-current","ra")
            expect(hr.locator("[data-heart-valve]")).to_contain_text("三尖弁")
            hh=heart_open(page,hr)
            expect(hr).to_have_attribute("data-heart-step","1")
            heart_click(page,"cut","false");expect(hr).to_have_attribute("data-heart-cut","false")
            heart_click(page,"cut","true");heart_click(page,"part","mitral")
            expect(hr.locator("[data-heart-part-info]")).to_contain_text("僧帽弁")
            heart_click(page,"camera","side")
            heart_click(page,"camera","reset")
            for width,height in [(320,740),(390,844),(768,1024),(1440,900)]:
                page.set_viewport_size({"width":width,"height":height})
                check_layout(page,"heart-3d",report,screenshot=width==390)
            report["heartTriangles"]=int(hh.get_attribute("data-triangles"))
            report["heartDrawCalls"]=int(hh.get_attribute("data-draw-calls"))
            assert 0<report["heartTriangles"]<=15000 and report["heartDrawCalls"]<=60
            heart_click(page,"2d");expect(hr).to_have_attribute("data-heart-mode","fallback")
            expect(hr.locator("canvas")).to_have_count(0)
            heart_cycle(page,hr,1)
            expect(hr.locator("[data-heart-explanation]")).to_contain_text("予想と観察の違い")
            assert storage_snapshot(page)==before
            route_to(page,"home");expect(page.locator("canvas.kd-three-canvas")).to_have_count(0)
            report["checks"].append("heart canonical route, four valves, cutaway, 3D/2D shared state and complete cycle")
            route_to(page,"body-3d/full");br=body_mount(page)
            expect(br.locator("[data-body3d-action='select']")).to_have_count(14)
            expect(br.locator("[data-body3d-action='layer']")).to_have_count(4)
            body_click(page,"preset","all")
            expect(br).to_have_attribute("data-body3d-layers","bones,muscles,vessels,organs")
            body_task(page,br,"heart-spine",0,["circ-heart","bone-spine"],"side")
            bh=body_open(page,br)
            expect(br).to_have_attribute("data-body3d-selected","bone-spine")
            expect(br.locator("[data-body3d-explanation]")).to_be_visible()
            body_click(page,"view","back");assert abs(float(bh.get_attribute("data-azimuth"))-3.14159265)<.01
            body_task(page,br,"kidney-depth",1,["ex-kidney","digest-small-intestine"],"side")
            body_click(page,"layer","organs");expect(br).to_have_attribute("data-body3d-selected","")
            body_task(page,br,"liver-side",2,["digest-liver","digest-stomach"],"front")
            body_click(page,"preset","all");body_click(page,"quality","low")
            for width,height in [(320,740),(390,844),(768,1024),(1440,900)]:
                page.set_viewport_size({"width":width,"height":height})
                check_layout(page,"fullbody-3d",report,screenshot=width==390)
            report["bodyTriangles"]=int(bh.get_attribute("data-triangles"))
            report["bodyDrawCalls"]=int(bh.get_attribute("data-draw-calls"))
            assert 0<report["bodyTriangles"]<=18000 and report["bodyDrawCalls"]<=100
            body_click(page,"2d");expect(br).to_have_attribute("data-body3d-mode","fallback")
            expect(br.locator("canvas")).to_have_count(0)
            expect(br.locator("[data-body3d-explanation]")).to_be_visible()
            assert storage_snapshot(page)==before
            route_to(page,"home");expect(page.locator("canvas.kd-three-canvas")).to_have_count(0)
            report["checks"].append("full body four layers, 14 parts, 3 spatial tasks, shared state")
            route_to(page,"body-3d/alveoli");sr=surface_mount(page,"alveoli")
            surface_task(page,sr,2,1,27,3)
            expect(sr.locator(".kd-surface-disc")).to_have_count(27)
            sh=surface_open(page,sr)
            expect(sr).to_have_attribute("data-surface-count","27")
            expect(sr.locator("[data-surface-explanation]")).to_be_visible()
            surface_click(page,"camera","top");surface_click(page,"quality","low")
            report["sphereTriangles"]=int(sh.get_attribute("data-triangles"))
            assert 0<report["sphereTriangles"]<=18000
            for width,height in [(320,740),(390,844),(768,1024),(1440,900)]:
                page.set_viewport_size({"width":width,"height":height})
                check_layout(page,"surface-alveoli-3d",report,screenshot=width==390)
            surface_click(page,"2d");expect(sr).to_have_attribute("data-surface-mode","fallback")
            expect(sr.locator("[data-surface-explanation]")).to_be_visible()
            route_to(page,"body-3d/villi");sr=surface_mount(page,"villi")
            sh=surface_open(page,sr)
            surface_task(page,sr,0,0,16,3.211681228127215)
            report["villiTriangles"]=int(sh.get_attribute("data-triangles"))
            assert 0<report["villiTriangles"]<=18000
            surface_click(page,"camera","top")
            surface_click(page,"2d");expect(sr.locator(".kd-surface-post")).to_have_count(16)
            expect(sr.locator("[data-surface-explanation]")).to_be_visible()
            assert storage_snapshot(page)==before
            route_to(page,"home");expect(page.locator("canvas.kd-three-canvas")).to_have_count(0)
            report["checks"].append("surface area: equal volume / fixed base, both experiments and shared 2D/3D state")
            for kind,part,count in [("nerve","axon",7),("eye","retina",6),("ear","cochlea",7)]:
                route_to(page,"body-3d/"+kind);sr=sensory_mount(page,kind)
                expect(sr.locator("[data-sensory-action='select']")).to_have_count(count)
                sensory_click(page,"select",part);sensory_click(page,"3d")
                expect(sr).to_have_attribute("data-sensory-mode","ready",timeout=30000)
                expect(sr.locator("canvas")).to_be_visible()
                sensory_click(page,"camera","side");sensory_click(page,"2d")
                expect(sr).to_have_attribute("data-sensory-mode","fallback")
            route_to(page,"body-3d/immune");sr=sensory_mount(page,"immune")
            expect(sr.locator("[data-sensory-action='3d']")).to_have_count(0)
            sensory_click(page,"select","dendritic");expect(sr.locator("[data-sensory-detail]")).to_contain_text("抗原")
            assert storage_snapshot(page)==before
            report["checks"].append("RC9 neuron, eye, ear 3D and immune 2D-first")
            no=browser.new_context(viewport={"width":320,"height":740},service_workers="block")
            no.add_init_script("""(()=>{const old=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){return /^webgl|experimental-webgl/.test(type)?null:old.call(this,type,...args)}})()""")
            other=no.new_page();other.goto(base+"#/body-3d",wait_until="domcontentloaded");otherroot=mount(other)
            click(other,"3d");expect(otherroot.locator("[data-kd-3d-status]")).to_contain_text("3Dを利用できないため",timeout=30000)
            expect(otherroot.locator("[data-kd-planar]")).to_be_visible()
            click(other,"predict","flexor");click(other,"pose","0");click(other,"pose","90");click(other,"explain")
            expect(otherroot.locator("[data-kd-explanation]")).to_be_visible()
            route_to(other,"body-3d/heart");hr=heart_mount(other)
            heart_click(other,"3d");expect(hr.locator("[data-heart-status]")).to_contain_text("3Dを利用できないため",timeout=30000)
            heart_click(other,"predict","pa");heart_cycle(other,hr)
            expect(hr.locator("[data-heart-explanation]")).to_contain_text("予想と観察が一致")
            route_to(other,"body-3d/full");br=body_mount(other)
            body_click(other,"3d");expect(br.locator("[data-body3d-status]")).to_contain_text("3Dを利用できないため",timeout=30000)
            body_task(other,br,"heart-spine",0,["circ-heart","bone-spine"],"side")
            for kind,answer,base_count,goal,ratio in [("alveoli",2,1,27,3),("villi",0,0,16,3.211681228127215)]:
                route_to(other,"body-3d/"+kind);sr=surface_mount(other,kind)
                surface_click(other,"3d");expect(sr.locator("[data-surface-status]")).to_contain_text("3Dを利用できないため",timeout=30000)
                surface_task(other,sr,answer,base_count,goal,ratio)
            for kind,part in [("nerve","axon"),("eye","retina"),("ear","cochlea")]:
                route_to(other,"body-3d/"+kind);sr=sensory_mount(other,kind)
                sensory_click(other,"3d");expect(sr.locator("[data-sensory-status]")).to_contain_text("3Dを利用できないため",timeout=30000)
                sensory_click(other,"select",part);expect(sr.locator("[data-sensory-detail]")).not_to_be_empty()
            no.close();report["checks"].append("WebGL unavailable; identical 2D learning")
            ctx.set_offline(True)
            server.shutdown();server.server_close();thread.join(timeout=5);server=None
            assert not thread.is_alive()
            offline=ctx.new_page();offline.on("pageerror",lambda e:report["pageErrors"].append(str(e)))
            response=offline.goto(base+"#/body-3d",wait_until="domcontentloaded")
            assert response.status==200 and response.from_service_worker
            offline_root=mount(offline)
            assert not offline.evaluate("()=>performance.getEntriesByType('resource').some(x=>x.name.includes('/three/vendor/three.module.min.js'))")
            canvas,host=open_3d(offline,offline_root)
            click(offline,"predict","flexor");click(offline,"pose","0");click(offline,"pose","90");click(offline,"explain")
            expect(offline_root.locator("[data-kd-explanation]")).to_be_visible()
            assert storage_snapshot(offline)==before
            report["checks"].append("origin-down cold module load and 3D learning with unchanged record")
            route_to(offline,"body-3d/heart");hr=heart_mount(offline)
            heart_open(offline,hr);heart_click(offline,"predict","pa");heart_cycle(offline,hr)
            assert storage_snapshot(offline)==before
            report["checks"].append("heart modules and complete 3D cycle offline")
            route_to(offline,"body-3d/full");br=body_mount(offline)
            body_open(offline,br);body_task(offline,br,"liver-side",2,["digest-liver","digest-stomach"],"front")
            assert storage_snapshot(offline)==before
            report["checks"].append("full body 3D modules and spatial task offline")
            for kind,answer,base_count,goal,ratio in [("alveoli",2,1,27,3),("villi",0,0,16,3.211681228127215)]:
                route_to(offline,"body-3d/"+kind);sr=surface_mount(offline,kind)
                surface_open(offline,sr);surface_task(offline,sr,answer,base_count,goal,ratio)
                assert storage_snapshot(offline)==before
            report["checks"].append("both surface experiments run in 3D offline")
            for kind,part in [("nerve","axon"),("eye","retina"),("ear","cochlea"),("immune","antibody")]:
                route_to(offline,"body-3d/"+kind);sr=sensory_mount(offline,kind)
                if kind!="immune":
                    sensory_click(offline,"3d");expect(sr).to_have_attribute("data-sensory-mode","ready",timeout=30000)
                sensory_click(offline,"select",part);expect(sr.locator("[data-sensory-detail]")).not_to_be_empty()
                assert storage_snapshot(offline)==before
            report["checks"].append("RC9 sensory lessons available offline")
            route_to(offline,"atlas-tour")
            expect(offline.locator('.at-loading')).to_be_hidden(timeout=30000)
            for tab in ('whole','gut','blood'):
                offline.locator(f'[data-at="{tab}"]').first.click()
                offline.locator('[data-at="plus"]').click()
                expect(offline.locator('.at-zoom span')).to_have_text('125%')
                offline.locator('[data-at="minus"]').click()
                expect(offline.locator('.at-zoom span')).to_have_text('100%')
            assert storage_snapshot(offline)==before
            report["checks"].append("offline atlas, gut and blood with zoom and preserved record")
            assert not report["pageErrors"],report["pageErrors"]
            ctx.close();browser.close()
            report["status"]="passed"
    finally:
        if server is not None:
            server.shutdown();server.server_close();thread.join(timeout=5)
        (OUTPUT/"body3d-results.json").write_text(json.dumps(report,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")

if __name__=="__main__":
    main()
