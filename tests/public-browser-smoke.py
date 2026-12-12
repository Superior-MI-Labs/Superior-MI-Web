"""Public static-export acceptance using the actual Pages base path.

Test only a local, built export. No credentials, provider calls or external links.
"""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Thread
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

WIDTHS = (320, 390, 768, 1280)
PREFIX = "/Superior-MI-Web"
APPLICATIONS = PREFIX + "/ecosystem/technologies/applications/"
PROJECT = APPLICATIONS + "browser-extension/"
ECOSYSTEM = PREFIX + "/ecosystem/"

class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, format, *args):
        pass

def check_page(page, url, width):
    response = page.goto(url, wait_until="load")
    assert response and response.status == 200, url
    expect(page.get_by_role("heading", level=1)).to_have_count(1)
    expect(page.get_by_role("main")).to_have_count(1)
    nav = page.get_by_role("navigation", name="Primary navigation")
    expect(nav).to_be_visible()
    for link in nav.get_by_role("link").all():
        assert link.bounding_box()["height"] >= 44
    header = page.get_by_role("banner")
    expect(header.locator('[aria-current]')).to_have_count(1)
    if urlsplit(url).path == PREFIX + "/":
        expect(header.get_by_role("link", name="Superior MI", exact=True)).to_have_attribute("aria-current", "page")
    elif urlsplit(url).path in (PROJECT, APPLICATIONS):
        expect(nav.get_by_role("link", name="Ecosystem", exact=True)).to_have_attribute("aria-current", "location")
    assert page.evaluate("document.documentElement.clientWidth") == width
    assert page.evaluate("document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1"), url
    skip = page.get_by_role("link", name="Skip to content", exact=True)
    page.keyboard.press("Tab")
    expect(skip).to_be_focused()
    expect(skip).to_be_in_viewport()
    page.keyboard.press("Enter")
    expect(page.get_by_role("main")).to_be_focused()
    expect(page.get_by_role("main")).to_be_in_viewport()
    page.wait_for_url(url + "#main-content")

def check_workspace(page, base):
    main = page.get_by_role("main")
    expect(main.get_by_text("Public environment", exact=True)).to_be_visible()
    expect(main.get_by_text("No account required", exact=True)).to_be_visible()
    expect(main.get_by_role("heading", name="Products in development")).to_be_visible()
    expect(main.get_by_role("heading", name="Research and experiments")).to_be_visible()
    expect(main.get_by_role("navigation", name="Workspace sections")).to_be_visible()
    expect(main.get_by_role("link", name="Explore ecosystem")).to_have_attribute("href", ECOSYSTEM)
    expect(main.locator(".workspace-tile")).to_have_count(3)
    expect(main.locator(".workspace-project-list li")).to_have_count(5)
    expect(page.locator(".react-flow")).to_have_count(0)
    assert main.locator('a[href*="/hub/account"]').count() == 0
    expect(main.get_by_role("searchbox", name="Search public resources")).to_have_count(1)
    assert main.locator("input:not([type=search]), form").count() == 0
    # The inner locator is evaluated relative to each tile, not the outer main.
    product = main.locator(".workspace-tile").filter(
        has=page.get_by_role("heading", name="Superior MI Browser Extension", exact=True)
    )
    expect(product).to_have_count(1)
    # The canonical route is available from a normal link without graph interaction.
    expect(product).to_have_attribute("href", PROJECT)
    sections = main.get_by_role("navigation", name="Workspace sections")
    sections.get_by_role("link", name="Products", exact=True).click()
    page.wait_for_url(base + PREFIX + "/#workspace-products")
    expect(main.locator("#workspace-products")).to_be_focused()
    page.go_back(wait_until="load")
    page.wait_for_url(base + PREFIX + "/#main-content")
    expect(main.get_by_role("heading", level=1)).to_have_text("Superior MI")

def check_application_directory(page):
    main = page.get_by_role("main")
    products = main.get_by_role("region", name="Products in development")
    research = main.get_by_role("region", name="Research and experiments")
    expect(products.locator(".node-card")).to_have_count(2)
    expect(research.locator(".node-card")).to_have_count(5)
    for slug in ("browser-extension", "chatgpt-integration"):
        expect(products.locator(f'a.node-card[href="{APPLICATIONS}{slug}/"]')).to_have_count(1)
        expect(research.locator(f'a.node-card[href="{APPLICATIONS}{slug}/"]')).to_have_count(0)
    for slug in ("atlas", "worlds", "nexus", "tabletop", "studio"):
        expect(research.locator(f'a.node-card[href="{APPLICATIONS}{slug}/"]')).to_have_count(1)
        expect(products.locator(f'a.node-card[href="{APPLICATIONS}{slug}/"]')).to_have_count(0)
    expect(research.locator(".status--research")).to_have_count(5)

def check_content_layout(page, width, graph_first):
    experience = page.locator(".node-experience")
    first = experience.locator(":scope > :first-child")
    expect(first).to_have_class("network-stage" if graph_first else "content-stage")
    main = page.get_by_role("main")
    network = page.get_by_role("region", name="Explore Superior MI")
    assert main.count() == network.count() == 1
    page.evaluate("window.scrollTo(0, 0)")
    content_box = experience.locator(".content-stage").bounding_box()
    graph_box = network.bounding_box()
    if width > 980:
        assert (graph_box["x"] < content_box["x"]) == graph_first
    else:
        assert (graph_box["y"] < content_box["y"]) == graph_first
    if not graph_first:
        link = main.get_by_role("link", name="Explore network", exact=True)
        expect(link).to_have_attribute("href", "#network-explorer")
        link.click()
        expect(network).to_be_focused()
        expect(network).to_be_in_viewport()
        page.wait_for_url(lambda url: urlsplit(url).fragment == "network-explorer")
        previous = page.url
        page.get_by_role("navigation", name="Primary navigation").get_by_role("link", name="Ecosystem", exact=True).click()
        page.wait_for_url(lambda url: urlsplit(url).path == ECOSYSTEM)
        expect(page.get_by_role("heading", level=1)).to_have_text("Superior MI Ecosystem")
        page.go_back(wait_until="load")
        page.wait_for_url(previous)
        expect(page.get_by_role("link", name="Explore network", exact=True)).to_be_visible()

def check_workspace_search(page, base):
    search = page.get_by_role("searchbox", name="Search public resources")
    page.keyboard.press("Control+k")
    expect(search).to_be_focused()
    search.fill("no-such-superior-mi-node")
    expect(page.get_by_text("No matching public nodes.", exact=True)).to_be_visible()
    expect(page.get_by_role("status")).to_contain_text("0 matching public nodes")
    search.fill("Superior MI Browser Extension")
    results = page.get_by_role("group", name="Search results")
    button = results.get_by_role("button", name="product Extension building")
    expect(button).to_be_visible()
    expect(page.get_by_role("status")).to_contain_text("1 matching public nodes")
    page.keyboard.press("Tab")
    expect(button).to_be_focused()
    page.keyboard.press("Escape")
    expect(search).to_be_focused()
    expect(search).to_have_value("")
    expect(results).to_have_count(0)
    search.fill("Superior MI Browser Extension")
    page.keyboard.press("Tab")
    page.keyboard.press("Enter")
    page.wait_for_url(base + PROJECT)
    expect(page.get_by_role("heading", level=1)).to_have_text("Superior MI Browser Extension")
    page.go_back(wait_until="load")
    page.wait_for_url(base + PREFIX + "/#main-content")
    expect(page.get_by_role("heading", level=1)).to_have_text("Superior MI")
    expect(page.get_by_role("searchbox", name="Search public resources")).to_be_visible()

def check_search(page, base):
    page.goto(base + PREFIX + "/", wait_until="load")
    page.get_by_role("link", name="Explore ecosystem", exact=True).click()
    page.wait_for_url(base + ECOSYSTEM)
    nav = page.get_by_role("navigation", name="Primary navigation")
    ecosystem_link = nav.get_by_role("link", name="Ecosystem", exact=True)
    expect(ecosystem_link).to_have_attribute("aria-current", "page")
    # Wait for the interactive graph before exercising client navigation.
    expect(page.locator(".react-flow__node").first).to_be_visible(timeout=15000)
    search = page.get_by_role("searchbox", name="Explore network")
    page.keyboard.press("Control+k")
    expect(search).to_be_focused()
    search.fill("Superior MI Browser Extension")
    results = page.get_by_role("group", name="Search results")
    button = results.get_by_role("button", name="product Extension building")
    expect(button).to_be_visible()
    expect(page.get_by_role("status")).to_contain_text("matching public nodes")
    page.keyboard.press("Tab")
    expect(button).to_be_focused()
    page.keyboard.press("Enter")
    page.wait_for_url(base + PROJECT)
    expect(ecosystem_link).to_have_attribute("aria-current", "location")
    expect(page.get_by_role("heading", level=1)).to_have_text("Superior MI Browser Extension")
    page.go_back(wait_until="load")
    page.wait_for_url(base + ECOSYSTEM)
    expect(ecosystem_link).to_have_attribute("aria-current", "page")
    expect(page.get_by_role("heading", level=1)).to_have_text("Superior MI Ecosystem")

def run(base):
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch()
        try:
            for width in WIDTHS:
                context = browser.new_context(viewport={"width": width, "height": 900},
                                              reduced_motion="reduce", service_workers="block")
                context.route("**/*", lambda route: route.continue_()
                              if route.request.url.startswith(base + "/") else route.abort())
                try:
                    for route in (PREFIX + "/", PROJECT, ECOSYSTEM, APPLICATIONS):
                        page = context.new_page()
                        page.set_default_timeout(10000)
                        try:
                            check_page(page, base + route, width)
                            if route == PREFIX + "/":
                                check_workspace(page, base)
                                check_workspace_search(page, base)
                                if width == 1280:
                                    check_search(page, base)
                            else:
                                if route == APPLICATIONS:
                                    check_application_directory(page)
                                check_content_layout(page, width, graph_first=route == ECOSYSTEM)
                        finally:
                            page.close()
                finally:
                    context.close()
                print(f"PASS public static site keyboard/layout at {width}px")
        finally:
            browser.close()

if __name__ == "__main__":
    export = Path("out").resolve()
    assert (export / "index.html").is_file(), "build the Pages export first"
    with TemporaryDirectory() as directory:
        (Path(directory) / PREFIX[1:]).symlink_to(export, target_is_directory=True)
        with ThreadingHTTPServer(("127.0.0.1", 0), partial(QuietHandler, directory=directory)) as server:
            worker = Thread(target=server.serve_forever, daemon=True)
            worker.start()
            try:
                run(f"http://127.0.0.1:{server.server_port}")
            finally:
                server.shutdown()
                worker.join()
