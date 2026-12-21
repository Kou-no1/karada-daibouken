"""RC41 compatibility gate using native Playwright Firefox and WebKit.

The candidate is served as the exact verified runtime at a local project
subpath. No user records or external services are used. These are Linux browser
engine tests, not physical Safari/iOS/Android device or installed-PWA tests.
"""
from __future__ import annotations

import importlib.util
import json
import socket
from pathlib import Path
import traceback

from playwright.sync_api import sync_playwright, expect

spec = importlib.util.spec_from_file_location(
    "native_qa", Path(__file__).with_name("release-browser-v100rc29.py")
)
qa = importlib.util.module_from_spec(spec)
spec.loader.exec_module(qa)

ENGINES = ("firefox", "webkit")
SIZES = [(320, 740), (390, 844), (768, 1024), (1440, 900)]
ROUTES = [
    "home", "museum/heart", "detail-scan/heart", "body-flow",
    "micro-view/cell/1", "body-story/lunch", "teach/food/2",
]

def phase(result, name, **extra):
    result["phases"].append({"name": name, "passed": True, **extra})

def check_engine(pw, engine, result):
    server, thread = qa.start_origin()
    context = browser = page = None
    try:
        base = f"http://127.0.0.1:{server.server_address[1]}{qa.MOUNT}"
        browser = getattr(pw, engine).launch()
        result["browserVersion"] = browser.version
        context = browser.new_context(
            viewport={"width": 390, "height": 844}, locale="ja-JP",
            reduced_motion="reduce", service_workers="allow", accept_downloads=True
        )
        context.set_default_timeout(20000)
        context.set_default_navigation_timeout(30000)
        context.on("page", lambda p: p.on("pageerror", lambda e: result["pageErrors"].append(str(e))))
        page = context.new_page()
        page.goto(base + "#/home", wait_until="domcontentloaded")
        qa.app_ready(page)
        assert page.evaluate("()=>window.isSecureContext&&'serviceWorker'in navigator")
        fixture = page.evaluate(qa.SEED)
        seeded = qa.storage_snapshot(page)
        page.evaluate("""()=>new Promise((resolve,reject)=>{
          const t=setTimeout(()=>reject(Error('SW registration/activation timeout')),90000);
          navigator.serviceWorker.ready.then(r=>{clearTimeout(t);resolve(r.scope)},reject);
        })""")
        page.reload(wait_until="domcontentloaded")
        qa.app_ready(page)
        page.wait_for_function("()=>!!navigator.serviceWorker.controller",timeout=30000)
        assert qa.storage_snapshot(page) == seeded
        status = qa.cache_status(page)
        assert status["version"] == qa.VERSION and status["present"] == len(qa.HASHES), status
        assert status["missing"] == status["invalid"] == 0, status
        phase(result, "service-worker-and-verified-cache", cache=status)

        # Persist one real learner action, then verify the entire stored record
        # remains exactly identical during read-only activities and a reload.
        qa.click_to(page, "#header a[href='#/menu']", "menu")
        qa.click_to(page, ".kd-quick-card[href='#/guided/food']", "guided/food")
        expect(page.locator("[data-act='guided-answer']")).to_have_count(3)
        page.locator("[data-act='guided-answer']").first.click()
        qa.wait_guided(page, "food", "observe", 0)
        saved = qa.storage_snapshot(page)
        assert saved != seeded
        page.reload(wait_until="domcontentloaded")
        qa.app_ready(page, "guided/food")
        assert qa.storage_snapshot(page) == saved
        qa.assert_preserved(page, fixture["data"])
        phase(result, "real-guided-answer-survives-reload")

        for width, height in SIZES:
            page.set_viewport_size({"width": width, "height": height})
            for route in ROUTES:
                qa.route_to(page, route)
                qa.check_layout(page, route, result)
            # Projection is a distinct layout, not just the regular lesson.
            page.locator("[data-act='teach-project']").click()
            expect(page.locator(".kd-teach-resources")).to_be_hidden()
            expect(page.locator(".kd-teacher-note")).to_be_hidden()
            qa.check_layout(page, "teach-projection", result)
            page.locator("[data-act='teach-project']").click()
        assert qa.storage_snapshot(page) == saved
        phase(result, "responsive-layouts-and-projection-privacy", layouts=len(result["layouts"]))

        page.set_viewport_size({"width": 390, "height": 844})
        qa.route_to(page, "detail-scan/heart")
        for n in range(2):
            page.locator(f".kd-scan-hotspot[data-val='heart|{n}']").click()
            expect(page.locator(".kd-scan-discovery-count")).to_have_text(f"発見 {n+1} / 2 か所")
        expect(page.locator("[data-act='scan-quiz']")).to_have_count(6)

        qa.route_to(page, "body-flow")
        for key in ("oxygen", "glucose"):
            for _ in range(4):
                page.locator(f"[data-act='body-flow-step'][data-val='{key}|1']").click()
        expect(page.locator(".kd-flow-joined")).to_be_visible()
        expect(page.locator("[data-flow-lane='carbon']")).to_be_visible()

        qa.route_to(page, "body-story/lunch")
        expect(page.locator("[data-act='story-answer']")).to_have_count(0)
        for n in range(2):
            page.locator(f"[data-act='story-discover'][data-val='lunch|{n}']").click()
        page.locator("[data-act='story-answer'][data-val='lunch|0']").click()
        expect(page.locator("#story-feedback")).to_contain_text("そのとおり")

        qa.route_to(page, "micro-view/cell/1")
        page.locator("[data-act='expedition-discover']").click()
        expect(page.locator("[data-expedition-count]")).to_have_text("発見 1 / 3 地点")

        qa.route_to(page, "museum/heart")
        page.locator("a[data-museum-destination='cinema/heart']").click()
        qa.app_ready(page, "cinema/heart")
        expect(page.locator(".kd-museum-return a[href='#/museum/heart']")).to_be_visible()
        # The reduced-motion alternative must work even when an MP4 decoder is
        # unavailable on this Linux engine. Full video decode is covered separately
        # by the Chromium gate. Do not assert media playback on this path.
        expect(page.locator(".cinema-player video")).to_have_count(0)
        expect(page.locator(".cinema-image img")).to_be_visible()
        page.locator("[data-cinema-act='stage'][data-stage='1']").click()
        expect(page.locator("[data-cinema-title]")).to_contain_text("弛緩")
        page.locator(".kd-museum-return a").click()
        qa.app_ready(page, "museum/heart")
        qa.route_to(page, "teach/food/2")
        expect(page.locator("[data-teach-clock-time]")).to_have_text("15:00")
        page.locator("[data-act='teach-clock'][data-val='start']").click()
        expect(page.locator("[data-teach-clock-state]")).to_have_text("計測中")
        page.locator("[data-act='teach-clock'][data-val='pause']").click()
        expect(page.locator("[data-teach-clock-state]")).to_have_text("停止中")
        assert qa.storage_snapshot(page) == saved
        phase(result, "native-interactions-and-reduced-motion-fallback", storageUnchanged=True)

        # Actual offline operation, not a mock HTTP response.
        qa.route_to(page, "home")
        server.shutdown()
        server.server_close()
        thread.join(timeout=5)
        assert not thread.is_alive()
        server = None
        # Use physical origin shutdown as the common cross-engine offline
        # condition. Network emulation plus reload produced a WebKit internal
        # error in the first gate; do not attribute that to the app without
        # separating these conditions. There must be no live HTTP origin.
        try:
            with socket.create_connection(("127.0.0.1", int(base.split(":")[2].split("/")[0])), timeout=2):
                pass
        except OSError:
            result["originReachable"] = False
        else:
            raise AssertionError("HTTP origin still reachable")
        # Fetch a known verified asset using the existing controlled page.
        # It must be served by the actual service worker with the origin down.
        probe = page.evaluate("""async()=>{
          const r=await fetch('src/engine.js?rc41=offline-probe');
          const bytes=await r.arrayBuffer();
          const sha=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
          return {status:r.status,sha,controlled:!!navigator.serviceWorker.controller};
        }""")
        assert probe["status"] == 200 and probe["controlled"] and probe["sha"] == qa.HASHES["./src/engine.js"],probe
        phase(result, "offline-origin-stopped-asset-integrity", probe=probe)
        # A fresh page proves navigation from scratch, not just the previously
        # rendered DOM. Use a real navigation rather than WebKit's reload IPC.
        old_page = page
        page = context.new_page()
        response = page.goto(base + "#/home", wait_until="domcontentloaded")
        qa.app_ready(page)
        assert response is not None and response.status == 200
        page.wait_for_function("()=>!!navigator.serviceWorker.controller", timeout=30000)
        assert qa.storage_snapshot(page) == saved
        old_page.close()
        for route in ("museum/heart", "detail-scan/heart", "body-flow", "teach/food/2"):
            qa.route_to(page, route)
            qa.decoded_images(page)
            assert qa.storage_snapshot(page) == saved
        phase(result, "offline-fresh-navigation-with-real-origin-stopped", routes=4, fromServiceWorker=response.from_service_worker)
        # Independently verify a reload with the real origin still stopped.
        # No exception is ignored: both cold navigation and reload are gates.
        qa.route_to(page, "home")
        reload_response = page.reload(wait_until="domcontentloaded")
        qa.app_ready(page)
        assert reload_response is not None and reload_response.status == 200
        assert page.evaluate("()=>!!navigator.serviceWorker.controller")
        qa.decoded_images(page)
        assert qa.storage_snapshot(page) == saved
        phase(result, "offline-reload-with-real-origin-stopped", fromServiceWorker=reload_response.from_service_worker)
        # The additional Playwright offline-emulation behavior is recorded
        # separately, not silently treated as passing. The real-origin test
        # above is the cross-engine release gate.
        try:
            context.set_offline(True)
            emulated = page.reload(wait_until="domcontentloaded")
            qa.app_ready(page)
            assert emulated is not None and emulated.status == 200
            assert qa.storage_snapshot(page) == saved
            result["offlineEmulation"] = {"status":"passed"}
        except Exception as exc:
            result["offlineEmulation"] = {"status":"failed","error":str(exc)}
        finally:
            context.set_offline(False)
        assert not result["pageErrors"], result["pageErrors"]
        result["status"] = "passed"
    except Exception as error:
        result["status"] = "failed"
        result["error"] = str(error)
        result["traceback"] = traceback.format_exc()
        if page is not None:
            try:
                result["failureUrl"] = page.url
                page.screenshot(path=str(qa.OUTPUT / f"rc41-{engine}-failure.png"), full_page=True)
            except Exception:
                pass
    finally:
        for item in (context, browser):
            if item is not None:
                try:
                    item.close()
                except Exception:
                    pass
        if server is not None:
            server.shutdown()
            server.server_close()

def main():
    qa.OUTPUT.mkdir(parents=True, exist_ok=True)
    report = {
        "version": qa.VERSION, "validationMilestone": "RC41",
        "physicalDeviceCoverage": False, "videoPlaybackCoverage": False,
        "engines": {},
    }
    with sync_playwright() as pw:
        for engine in ENGINES:
            result = {"status": "running", "layouts": [], "phases": [], "pageErrors": []}
            report["engines"][engine] = result
            check_engine(pw, engine, result)
            (qa.OUTPUT / f"rc41-{engine}.json").write_text(
                json.dumps(result, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
            )
    report["status"] = "passed" if all(r["status"] == "passed" for r in report["engines"].values()) else "failed"
    (qa.OUTPUT / "cross-browser-results.json").write_text(
        json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    print(json.dumps({
        "status": report["status"], "version": qa.VERSION,
        "engines": {k: {"status": v["status"], "layouts": len(v["layouts"]), "phases": v["phases"], "offlineEmulation": v.get("offlineEmulation"), "error": v.get("error")} for k,v in report["engines"].items()}
    }, ensure_ascii=False), flush=True)
    if report["status"] != "passed":
        raise SystemExit(1)

if __name__ == "__main__":
    main()
