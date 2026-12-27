"""Run browser QA against a local copy; production network calls are mocked."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
import mimetypes
import os
from pathlib import Path
import shutil
import threading
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = Path(os.environ.get("RUNNER_TEMP", str(ROOT.parent))) / "browser-previews"
OUTPUT.mkdir(exist_ok=True)
PROD = "https://islam-n222.github.io/llc-nurmatov/"
PAGES = sorted(p.relative_to(ROOT).as_posix() for p in ROOT.rglob("*.html") if ".git" not in p.parts)
READ_IDS = {
    "better-you/read/index.html": "small-list",
    "projects/read/index.html": "willowbrook",
    "downloads/read/index.html": "grade-journal",
    "news/read/index.html": "site-news",
}

class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

def open_page(page, base, relative):
    url = base + relative
    if relative in READ_IDS:
        url += "?id=" + READ_IDS[relative]
    response = page.goto(url, wait_until="load")
    assert response and response.ok, (url, response.status if response else None)
    if page.locator('script[src$="cms-data.js"]').count():
        page.wait_for_function("Object.hasOwn(window, 'LN_SITE_SETTINGS')")
        assert page.evaluate("window.LN_SITE_SETTINGS !== null"), url
    expect(page.locator("body")).to_be_visible()

def report_layout(browser, base):
    issues = []
    for width, height, locale, scheme in [(360,800,"ru-RU","dark"), (768,1024,"ky-KG","light"), (1440,900,"en-GB","dark")]:
        ctx = browser.new_context(viewport={"width":width,"height":height}, locale=locale,
                                  color_scheme=scheme, reduced_motion="reduce", service_workers="block")
        ctx.route("**/*", lambda r: r.continue_() if r.request.url.startswith(base) else r.abort())
        page = ctx.new_page()
        page.set_default_timeout(12000)
        page.on("pageerror", lambda err: issues.append(f"{width}px {page.url}: JS {err}"))
        page.on("response", lambda res: issues.append(f"{width}px {res.url}: HTTP {res.status}")
                if res.url.startswith(base) and res.status >= 400 else None)
        for relative in PAGES:
            try:
                open_page(page, base, relative)
                page.evaluate("document.fonts.ready")
                size = page.evaluate("({w: document.documentElement.clientWidth, actual: document.documentElement.scrollWidth})")
                if size["actual"] > size["w"] + 3:
                    issues.append(f"{width}px {relative}: horizontal overflow {size}")
                if relative == "index.html":
                    page.screenshot(path=str(OUTPUT / f"home-{width}.png"), full_page=True, animations="disabled")
                    expected = locale.split("-")[0]
                    assert page.locator("html").get_attribute("lang") == expected
                if relative in ("tools/index.html", "contacts/index.html", "tools/grades/index.html"):
                    page.screenshot(path=str(OUTPUT / f"{relative.split('/')[1] if relative.startswith('tools/') else 'contacts'}-{width}.png"), full_page=True, animations="disabled")
            except Exception as err:
                issues.append(f"{width}px {relative}: {err}")
        ctx.close()
        print(f"Rendered {len(PAGES)} pages at {width}px ({locale}, {scheme})", flush=True)
    assert not issues, "\n".join(issues)

def interactions(browser, base):
    ctx = browser.new_context(viewport={"width":390,"height":844}, locale="ru-RU",
                              reduced_motion="reduce", service_workers="block")
    ctx.route("**/*", lambda r: r.continue_() if r.request.url.startswith(base) else r.abort())
    p = ctx.new_page()
    p.set_default_timeout(12000)
    open_page(p,base,"index.html")
    menu = p.locator("#menu-toggle")
    menu.click()
    expect(menu).to_have_attribute("aria-expanded","true")
    assert p.locator("#nav a").count() == 8
    assert p.locator("#nav a[href*='better-you']").inner_text() == "Лучшая версия себя"
    p.keyboard.press("Escape")
    expect(menu).to_have_attribute("aria-expanded","false")
    p.locator("#language").select_option("en")
    expect(p.locator("html")).to_have_attribute("lang","en")
    p.locator("#theme").select_option("light")
    expect(p.locator("html")).to_have_attribute("data-theme","light")
    open_page(p,base,"better-you/index.html")
    expect(p.locator("html")).to_have_attribute("lang","en")
    expect(p.locator("html")).to_have_attribute("data-theme","light")
    assert p.locator("[data-cms-list='articles'] .article-card").count() == 4
    p.locator("[data-filter]").select_option("lifehacks")
    assert p.locator("[data-cms-list='articles'] .article-card:visible").count() == 1
    open_page(p,base,"better-you/lifehacks/small-list/index.html")
    p.locator("[data-bookmark]").click()
    expect(p.locator("[data-bookmark]")).to_have_attribute("aria-pressed","true")
    open_page(p,base,"better-you/index.html")
    assert p.locator("[data-saved-list] a").count() == 1
    open_page(p,base,"tools/percent/index.html")
    p.locator("input[name=amount]").fill("200")
    p.locator("input[name=rate]").fill("25")
    assert p.locator("[data-result] strong").all_inner_texts() == ["50","250","150"]
    p.locator("[data-save]").click()
    assert p.locator("[data-history] .history-item").count() == 1
    p.locator("[data-favorite]").click()
    p.locator("input[name=rate]").fill("101")
    expect(p.locator("[data-invalid]")).to_be_visible()
    expect(p.locator("[data-save]")).to_be_disabled()
    p.locator("[data-reset]").click()
    expect(p.locator("[data-invalid]")).to_be_hidden()
    open_page(p,base,"tools/index.html")
    assert p.locator("[data-tool-card]").count() == 9
    p.locator("[data-favorites-only]").check()
    assert p.locator("[data-tool-card]:visible").count() == 1
    p.locator("[data-favorites-only]").uncheck()
    p.locator("[data-search]").fill("No such tool 987654")
    expect(p.locator("[data-no-results]")).to_be_visible()
    open_page(p,base,"tools/grades/index.html")
    p.locator("#name").fill("QA Test Student")
    p.locator("#ordinary-5").fill("2")
    p.locator("#ordinary-4").fill("2")
    expect(p.locator("#count")).to_have_text("4")
    expect(p.locator("#average")).to_have_text("4,50")
    expect(p.locator("#mark")).to_have_text("5")
    p.locator("#save").click()
    expect(p.locator("#rosterList")).to_contain_text("QA Test Student")
    p.reload(wait_until="load")
    expect(p.locator("#rosterList")).to_contain_text("QA Test Student")
    open_page(p,base,"contacts/index.html")
    p.locator("input[name=name]").fill("QA Test")
    p.locator("input[name=email]").fill("qa@example.com")
    p.locator("textarea[name=message]").fill("Local preview only")
    p.locator("[data-contact-form] button[type=submit]").click()
    expect(p.locator("[data-contact-preview]")).to_contain_text("Local preview only")
    # Both links must use the same validated release. Never install or fetch an APK in UI tests.
    release=next(x for x in json.loads((ROOT/"content/downloads.json").read_text()) if x["id"]=="willowbrook")
    if release["stage"]=="available" and release["status"]=="published":
        for path in ("projects/willowbrook/index.html","downloads/read/index.html?id=willowbrook"):
            open_page(p,base,path)
            button=p.locator('[data-download-id="willowbrook"]')
            expect(button).to_be_visible()
            expect(button).to_have_attribute("href",release["releaseUrl"])
            assert release["releaseUrl"].startswith("https://github.com/islam-n222/") and release["releaseUrl"].endswith(".apk")
            expect(p.locator(".willowbrook-check code")).to_have_text(release["sha256"])
            for code in ("ru","ky","en"):
                p.locator("#language").select_option(code)
                strings=json.loads((ROOT/"lang"/(code+".json")).read_text())
                expect(button).to_contain_text(strings["willowDownload"])
                policy=p.locator(".willowbrook-actions a").last
                assert policy.get_attribute("href")==base+"willowbrook-privacy.html#"+("en" if code=="en" else "ru")
                expect(p.locator(f'[data-cms-lang="{code}"]')).to_be_visible()
            assert p.evaluate("document.documentElement.scrollWidth <= document.documentElement.clientWidth+3")
        open_page(p,base,"willowbrook-privacy.html#ru")
        expect(p.locator("article#ru")).to_be_visible()
        p.locator('nav a[href="#en"]').click()
        expect(p.locator("article#en")).to_be_visible()
        print("PASS: Willowbrook project, download, 3 site languages and bilingual privacy", flush=True)
    # The same public PDFs are available from the app and the document catalogue.
    open_page(p,base,"downloads/index.html")
    p.locator("[data-filter]").select_option("documents")
    guides=p.locator('[data-items] a[href$="?id=willowbrook-guide"]')
    expect(guides).to_be_visible()
    guides.click()
    expect(p.locator(".willowbrook-guides")).to_be_visible()
    for path in ("downloads/read/index.html?id=willowbrook-guide","projects/willowbrook/index.html","downloads/read/index.html?id=willowbrook"):
        open_page(p,base,path)
        for code in ("ru","en"):
            name=f"willowbrook-guide-{code}.pdf"
            href=base+"downloads/files/"+name
            view=p.locator(f"#guide-{code}-read")
            save=p.locator(f"#guide-{code}-save")
            expect(view).to_be_visible()
            expect(save).to_be_visible()
            expect(view).to_have_attribute("href",href)
            expect(save).to_have_attribute("href",href)
            expect(save).to_have_attribute("download",name)
            if path.endswith("willowbrook-guide"):
                with p.expect_download() as pending:
                    save.click()
                item=pending.value
                assert item.suggested_filename==name
                assert item.path().read_bytes()==(ROOT/"downloads"/"files"/name).read_bytes()
        assert p.evaluate("document.documentElement.scrollWidth <= document.documentElement.clientWidth+3")
    print("PASS: both PDF guides match the site files on download, all three entry points",flush=True)
    open_page(p,base,"downloads/grade-journal/index.html")
    p.locator("[data-verify-file]").set_input_files(ROOT/"downloads/files/LLC-Nurmatov-grades.html")
    expect(p.locator("[data-hash-feedback]")).to_have_attribute("data-hash-key","hashMatch")
    ctx.close()
    print("PASS: navigation, language/theme, filtering, bookmarks, calculator, grade journal, contact preview, file hash", flush=True)

def offline(browser, base):
    ctx = browser.new_context(locale="ru-RU", service_workers="allow")
    p = ctx.new_page()
    p.set_default_timeout(30000)
    open_page(p,base,"index.html")
    p.wait_for_function("navigator.serviceWorker.controller !== null")
    cached = p.evaluate("async () => (await (await caches.open((await caches.keys()).find(k=>k.startsWith('ln-v2-')))).keys()).length")
    assert cached >= 73, cached
    ctx.set_offline(True)
    open_page(p,base,"tools/percent/index.html")
    expect(p.locator("[data-offline]")).to_be_visible()
    p.locator("input[name=amount]").fill("200")
    p.locator("input[name=rate]").fill("25")
    expect(p.locator("[data-result] strong").first).to_have_text("50")
    open_page(p,base,"better-you/index.html")
    assert p.locator("[data-cms-list='articles'] .article-card").count() == 4
    ctx.close()
    print(f"PASS: real service worker, {cached} cached resources, offline tool and content", flush=True)

def production_simulation(browser):
    """Intercept every production/third-party request; no live visitor data or email sent."""
    ctx = browser.new_context(locale="ru-RU", service_workers="block")
    cfg = json.loads((ROOT/"content/settings.json").read_text())
    ga = cfg["analyticsMeasurementId"]
    form_id = cfg["contactFormId"]
    assert ga.startswith("G-") and form_id, "Expected configured integration IDs"
    sent = []
    tag_requests = []
    def handler(route):
        url = route.request.url
        if url.startswith(PROD):
            rel = urlsplit(url).path[len("/llc-nurmatov/"):]
            file = ROOT/(rel or "index.html")
            if file.is_dir():
                file /= "index.html"
            if not file.is_file():
                return route.fulfill(status=404,body="not found")
            return route.fulfill(path=str(file), content_type=mimetypes.guess_type(file)[0] or "application/octet-stream")
        if url.startswith("https://www.googletagmanager.com/gtag/js?id="):
            tag_requests.append(url)
            return route.fulfill(status=200,content_type="application/javascript",body="/* QA mock */")
        if url == "https://formspree.io/f/"+form_id:
            headers={"access-control-allow-origin":"*","access-control-allow-methods":"POST, OPTIONS","access-control-allow-headers":"accept, content-type"}
            if route.request.method=="OPTIONS":
                return route.fulfill(status=204,headers=headers)
            sent.append(route.request.post_data or "")
            return route.fulfill(status=200,headers=headers,content_type="application/json",body='{"ok":true}')
        return route.abort()
    ctx.route("**/*",handler)
    p=ctx.new_page()
    p.set_default_timeout(12000)
    open_page(p,PROD,"index.html")
    expect(p.locator("[data-consent-panel]")).to_be_visible()
    assert not tag_requests
    p.locator("[data-consent-decline]").click()
    expect(p.locator("[data-consent-panel]")).to_be_hidden()
    assert not tag_requests
    p.locator("[data-consent-open]").click()
    p.locator("[data-consent-accept]").click()
    p.wait_for_function("Array.isArray(window.dataLayer) && window.dataLayer.length >= 5")
    p.wait_for_function("document.querySelector('script[src*=googletagmanager]') !== null")
    p.wait_for_load_state("networkidle")
    assert any(ga in url for url in tag_requests)
    assert p.evaluate("dataLayer.filter(x=>x[0]==='config' && x[2].send_page_view===true && x[2].page_referrer==='' && !x[2].page_location.includes('?')).length===1 && !dataLayer.some(x=>x[0]==='event' && x[1]==='page_view')")
    p.locator("[data-consent-open]").click()
    p.locator("[data-consent-decline]").click()
    assert p.evaluate("(id)=>window['ga-disable-'+id]===true",ga)
    p.locator("[data-consent-open]").click()
    p.locator("[data-consent-accept]").click()
    count_before=len(tag_requests)
    open_page(p,PROD,"better-you/index.html?test=private")
    assert len(tag_requests)==count_before
    open_page(p,PROD,"contacts/index.html")
    expect(p.locator("[data-contact-disclosure]")).to_be_visible()
    p.locator("input[name=name]").fill("QA Test")
    p.locator("input[name=email]").fill("qa@example.com")
    p.locator("textarea[name=message]").fill("Simulated network only")
    p.locator("[data-contact-form] button[type=submit]").click()
    expect(p.locator("textarea[name=message]")).to_have_value("")
    assert len(sent)==1 and "Simulated network only" in sent[0]
    ctx.close()
    print("PASS: production integration UI with intercepted requests; no real analytics/email traffic", flush=True)

if __name__ == "__main__":
    server=ThreadingHTTPServer(("127.0.0.1",0),partial(Handler,directory=str(ROOT.parent)))
    threading.Thread(target=server.serve_forever,daemon=True).start()
    base=f"http://127.0.0.1:{server.server_port}/{ROOT.name}/"
    try:
        with sync_playwright() as pw:
            chrome=shutil.which("google-chrome") or shutil.which("google-chrome-stable")
            b=pw.chromium.launch(executable_path=chrome,headless=True,args=["--no-sandbox"])
            try:
                report_layout(b,base)
                interactions(b,base)
                offline(b,base)
                production_simulation(b)
            finally:
                b.close()
    finally:
        server.shutdown()
