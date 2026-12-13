"""Real software WebGL2 in isolated Chromium; separate no-WebGL and origin-down checks."""
import json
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

def main():
    OUTPUT.mkdir(parents=True,exist_ok=True)
    report = {"status":"running","environment":"Chromium with SwiftShader WebGL2, not physical device coverage","layouts":[],"pageErrors":[],"checks":[]}
    server, thread = start_origin()
    base = f"http://127.0.0.1:{server.server_address[1]}{MOUNT}"
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(args=["--use-angle=swiftshader","--enable-unsafe-swiftshader"])
            ctx = browser.new_context(viewport={"width":390,"height":844},reduced_motion="reduce",service_workers="allow")
            page=ctx.new_page()
            page.on("pageerror",lambda e:report["pageErrors"].append(str(e)))
            page.goto(base+"#/home",wait_until="domcontentloaded")
            app_ready(page); page.evaluate(SEED)
            page.evaluate("async()=>{await navigator.serviceWorker.ready}")
            page.reload(wait_until="domcontentloaded");app_ready(page)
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
            no=browser.new_context(viewport={"width":320,"height":740},service_workers="block")
            no.add_init_script("""(()=>{const old=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){return /^webgl|experimental-webgl/.test(type)?null:old.call(this,type,...args)}})()""")
            other=no.new_page();other.goto(base+"#/body-3d",wait_until="domcontentloaded");otherroot=mount(other)
            click(other,"3d");expect(otherroot.locator("[data-kd-3d-status]")).to_contain_text("3Dを利用できないため",timeout=30000)
            expect(otherroot.locator("[data-kd-planar]")).to_be_visible()
            click(other,"predict","flexor");click(other,"pose","0");click(other,"pose","90");click(other,"explain")
            expect(otherroot.locator("[data-kd-explanation]")).to_be_visible()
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
            assert not report["pageErrors"],report["pageErrors"]
            ctx.close();browser.close()
            report["status"]="passed"
    finally:
        if server is not None:
            server.shutdown();server.server_close();thread.join(timeout=5)
        (OUTPUT/"body3d-results.json").write_text(json.dumps(report,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")

if __name__=="__main__":
    main()
