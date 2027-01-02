"""Build static portfolio cards, gallery data, and illustrated process slides.

Edit projects.json, then run: python scripts/build_portfolio.py
The generated cards remain usable when JavaScript is disabled.
"""

from __future__ import annotations

import html
import json
import re
import textwrap
from pathlib import Path, PurePosixPath
from urllib.parse import urlsplit
from xml.sax.saxutils import escape as xml_escape


ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "projects.json"
INDEX = ROOT / "index.html"
DATA_JS = ROOT / "projects-data.js"
GALLERY_DIR = ROOT / "assets" / "gallery"
CATEGORIES = ("automation", "web-development", "data-operations")
PALETTES = {
    "automation": ("#06201f", "#5eead4", "#0b3a37"),
    "web-development": ("#211a07", "#fbbf24", "#3d3011"),
    "data-operations": ("#061a26", "#7dd3fc", "#0c3247"),
}
EXTERNAL_DEMOS = {"script.google.com": "/macros/s/", "rldresort.siquijor.workers.dev": "/", "alon-pdf.siquijor.workers.dev": "/", "baidph.siquijor.workers.dev": "/", "new-year.siquijor.workers.dev": "/", "kylejbonachita.github.io": "/portfolio-projects-repository/demos/"}

AREAS = {"automation": "Automation", "web-development": "Web Development", "data-operations": "Data Operations"}
ICONS = {
    "Images": '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 22H4a2 2 0 0 1-2-2V6"/><path d="m22 13-1.296-1.296a2.41 2.41 0 0 0-3.408 0L11 18"/><circle cx="12" cy="8" r="2"/><rect width="16" height="16" x="6" y="2" rx="2"/></svg>',
    "Lock": '<svg class="lock" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>',
    "FileText": '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"></path><path d="M14 2v4a2 2 0 0 0 2 2h4"></path><path d="M10 9H8"></path><path d="M16 13H8"></path><path d="M16 17H8"></path></svg>',
    "Play": '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><polygon points="6 3 20 12 6 21 6 3"></polygon></svg>',
    "Eye": '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"></path><circle cx="12" cy="12" r="3"></circle></svg>',
    "ExternalLink": '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M15 3h6v6"></path><path d="M10 14 21 3"></path><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path></svg>',
    "SiGithub": '<svg stroke="currentColor" fill="currentColor" stroke-width="0" role="img" viewBox="0 0 24 24" aria-hidden="true" focusable="false" height="1em" width="1em" xmlns="http://www.w3.org/2000/svg"><path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12"></path></svg>',
    "ListChecks": '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="m3 17 2 2 4-4"></path><path d="m3 7 2 2 4-4"></path><path d="M13 6h8"></path><path d="M13 12h8"></path><path d="M13 18h8"></path></svg>',
}


def safe_local_path(value: str) -> Path:
    url = urlsplit(value)
    if url.scheme or url.netloc:
        raise ValueError(f"Use a local site path: {value}")
    relative = PurePosixPath(url.path)
    if not url.path or relative.is_absolute() or ".." in relative.parts:
        raise ValueError(f"Unsafe site path: {value}")
    return ROOT.joinpath(*relative.parts)


def lines(value: str, width: int, count: int) -> list[str]:
    return textwrap.wrap(value, width=width, break_long_words=False)[:count]


def svg_text(value: str, x: int, y: int, width: int, count: int, size: int, color: str, weight: int = 400) -> str:
    parts = lines(value, width, count)
    return "".join(
        f'<text x="{x}" y="{y + offset * (size + 9)}" fill="{color}" '
        f'font-family="Arial,sans-serif" font-size="{size}" font-weight="{weight}">{xml_escape(part)}</text>'
        for offset, part in enumerate(parts)
    )


def build_diagram(project: dict) -> str:
    background, accent, panel = PALETTES[project["category"]]
    title = svg_text(project["title"], 70, 105, 32, 2, 46, "#fff", 700)
    boxes = []
    for index, step in enumerate(project["workflow"][:4]):
        column, row = index % 2, index // 2
        x, y = 70 + column * 545, 207 + row * 207
        boxes.append(
            f'<rect x="{x}" y="{y}" width="515" height="178" rx="18" fill="{panel}" stroke="{accent}" stroke-opacity=".42"/>'
            f'<text x="{x + 26}" y="{y + 41}" fill="{accent}" font-family="Arial,sans-serif" font-size="16" font-weight="700">STEP {index + 1:02}</text>'
            + svg_text(step["title"], x + 26, y + 86, 29, 1, 25, "#fff", 700)
            + svg_text(step["detail"], x + 26, y + 122, 44, 2, 17, "#d9e4ef")
        )
    return (
        '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="720" viewBox="0 0 1200 720" role="img">'
        f'<rect width="1200" height="720" fill="{background}"/>'
        f'<circle cx="1150" cy="-30" r="290" fill="{accent}" opacity=".08"/>'
        f'<text x="70" y="53" fill="{accent}" font-family="Arial,sans-serif" font-size="16" font-weight="700" letter-spacing="3">PROCESS MAP / ILLUSTRATIVE</text>'
        + title
        + "".join(boxes)
        + f'<text x="70" y="665" fill="{accent}" font-family="Arial,sans-serif" font-size="16">How the workflow is designed · no private records shown</text>'
        + "</svg>\n"
    )


def demo_label(href: str) -> str:
    host = urlsplit(href).netloc
    if host == "script.google.com":
        return "Live App"
    if host == "kylejbonachita.github.io":
        return "Live Demo"
    if host:
        return "Live Site"
    return "Walkthrough" if href.startswith("demo/walkthrough.html") else "Try Demo"


def render_card(project: dict, index: int) -> str:
    esc = html.escape
    image = project["images"][0]
    detail = "./" + project["detail"]
    external_demo = bool(urlsplit(project["demo"]["href"]).scheme)
    demo = project["demo"]["href"] if external_demo else "./" + project["demo"]["href"]
    demo_target = ' target="_blank" rel="noopener noreferrer"' if external_demo else ""
    demo_icon = ICONS["Eye"] if external_demo else ICONS["Play"]
    address = f"https://kylejbonachita.github.io/kylebonachita-va-portfolio/{project['detail']}"
    stack = "".join(f'<li class="tech-chip">{esc(skill)}</li>' for skill in project["stack"])
    if project.get("video"):
        video_link = f'<a class="project-btn is-small" href="{esc(project["video"])}" target="_blank" rel="noopener noreferrer" title="Watch the real tool on YouTube">{ICONS["Play"]}Video</a>'
    else:
        video_link = f'<span class="project-btn is-small is-disabled" aria-disabled="true" title="No video of the real tool yet">{ICONS["Play"]}Video</span>'
    shots = project.get("shots") or []
    if shots:
        shots_link = (
            f'<button type="button" class="project-btn is-small" data-shots="{esc(json.dumps(shots))}" data-shots-title="{esc(project["title"])}" '
            f'title="{len(shots)} real screenshots of the tool">{ICONS["Images"]}Screenshots<span class="media-count">{len(shots)}</span></button>'
        )
    else:
        shots_link = f'<span class="project-btn is-small is-disabled" aria-disabled="true" title="No shareable screenshots yet">{ICONS["Images"]}Screenshots</span>'
    if project.get("code_url"):
        code_link = f'<a class="project-btn is-small" href="{esc(project["code_url"])}" target="_blank" rel="noopener noreferrer" title="View the code on GitHub">{ICONS["SiGithub"]}{esc(project.get("code_label", "Code"))}</a>'
    else:
        note = project.get("code_note", "Private repository: the code isn't public")
        code_link = f'<span class="project-btn is-small is-disabled" role="img" aria-label="{esc(note)}" title="{esc(note)}">{ICONS["SiGithub"]}Private{ICONS["Lock"]}</span>'
    return (
        f'          <article class="project-card reveal" data-category="{project["category"]}" style="--i: {index % 3}">\n'
        f'            <div class="project-card-header"><span class="project-tag"><span class="tag-dot" aria-hidden="true"></span>{AREAS[project["category"]]}</span>'
        f'<span class="project-badge">{esc(project["badge"])}</span></div>\n'
        f'            <a class="project-mockup" href="{esc(detail)}" aria-label="Read the case study: {esc(project["title"])}">'
        f'<span class="mockup-bar" aria-hidden="true"><span class="mockup-dot red"></span><span class="mockup-dot yellow"></span><span class="mockup-dot green"></span>'
        f'<span class="mockup-url">{esc(address)}</span></span>'
        f'<span class="mockup-img-container"><img src="./{esc(image["src"])}" alt="" class="mockup-img" loading="lazy" decoding="async" width="1200" height="720">'
        f'<span class="mockup-overlay" aria-hidden="true"><span class="mockup-overlay-link"><span>Read Case Study</span>{ICONS["ExternalLink"]}</span></span></span></a>\n'
        f'            <h3>{esc(project["title"])}</h3>\n'
        f'            <dl class="project-origin"><div><dt>{ICONS["ListChecks"]}Type</dt><dd>{esc(project["meta"][0])}</dd></div>'
        f'<div><dt>{ICONS["FileText"]}Focus</dt><dd>{esc(project["meta"][1])}</dd></div></dl>\n'
        f'            <p>{esc(project["summary"])}</p>\n'
        f'            <ul class="project-tech-stack" aria-label="{esc(project["title"])} tools">{stack}</ul>\n'
        f'            <div class="project-links"><a class="project-btn is-primary" href="{esc(detail)}">{ICONS["FileText"]}Case Study</a>'
            f'<a class="project-btn" href="{esc(demo)}"{demo_target}>{demo_icon}{demo_label(project["demo"]["href"])}</a></div>\n'
        f'            <div class="project-media">{video_link}{shots_link}{code_link}</div>\n'
        '          </article>'
    )


def replace_cards(document: str, cards: str) -> str:
    start_marker = "<!-- PROJECT-CARDS:all:START -->"
    end_marker = "<!-- PROJECT-CARDS:all:END -->"
    if start_marker not in document or end_marker not in document:
        raise ValueError("index.html needs the PROJECT-CARDS:all markers inside the project grid")
    before, remainder = document.split(start_marker, 1)
    _, after = remainder.split(end_marker, 1)
    return before + start_marker + "\n" + cards + "\n          " + end_marker + after


def main() -> None:
    source = json.loads(SOURCE.read_text(encoding="utf-8"))
    projects = source["projects"]
    if not projects:
        raise ValueError("projects.json needs at least one project")
    identifiers: set[str] = set()
    GALLERY_DIR.mkdir(parents=True, exist_ok=True)

    for project in projects:
        identifier = project["id"]
        if not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", identifier) or identifier in identifiers:
            raise ValueError(f"Project ID must be unique and lowercase: {identifier}")
        identifiers.add(identifier)
        if project["category"] not in CATEGORIES:
            raise ValueError(f"Unknown category for {identifier}")
        if len(project["meta"]) != 2 or len(project["workflow"]) < 2 or len(project["workflow"]) > 4:
            raise ValueError(f"{identifier}: use two metadata labels and two to four workflow steps")
        if not project.get("badge") or len(project["badge"]) > 14:
            raise ValueError(f"{identifier}: add a short badge (14 characters at most)")
        if not safe_local_path(project["detail"]).is_file():
            raise ValueError(f"{identifier}: detail page does not exist")
        for image in project["images"]:
            if not image["src"].startswith("assets/") or not safe_local_path(image["src"]).is_file():
                raise ValueError(f"{identifier}: image missing or outside assets: {image['src']}")

        diagram = GALLERY_DIR / f"{identifier}-workflow.svg"
        diagram.write_text(build_diagram(project), encoding="utf-8")
        project["slides"] = project["images"] + [{
            "src": f"assets/gallery/{identifier}-workflow.svg",
            "alt": f"Illustrative process map for {project['title']}",
            "caption": "Illustrative process map based on the case study; no private records shown.",
        }]
        if "demo" not in project:
            project["demo"] = {
                "href": f"demo/walkthrough.html?project={identifier}",
                "label": "Try demo",
                "note": "Guided sample with invented data, not the live system",
            }
        demo = urlsplit(project["demo"]["href"])
        if demo.scheme or demo.netloc:
            prefix = EXTERNAL_DEMOS.get(demo.netloc)
            if demo.scheme != "https" or prefix is None or not demo.path.startswith(prefix):
                raise ValueError(f"{identifier}: external demo links must point to an approved live site")
        elif not safe_local_path(project["demo"]["href"]).is_file():
            raise ValueError(f"{identifier}: demo page does not exist")
        if project.get("code_url"):
            code = urlsplit(project["code_url"])
            if code.scheme != "https" or code.netloc != "github.com" or not code.path.startswith("/KyleJBonachita/"):
                raise ValueError(f"{identifier}: code_url must link to Kyle's GitHub repository")

    page = INDEX.read_text(encoding="utf-8")
    ordered = sorted(projects, key=lambda project: not project.get("featured", False))
    page = replace_cards(page, "\n".join(render_card(project, index) for index, project in enumerate(ordered)))
    INDEX.write_text(page, encoding="utf-8")
    DATA_JS.write_text(
        "/* Generated from projects.json by scripts/build_portfolio.py. */\n"
        + "window.PORTFOLIO_PROJECTS = " + json.dumps(projects, ensure_ascii=True, separators=(",", ":")) + ";\n",
        encoding="utf-8",
    )
    print(f"Built {len(projects)} cards, gallery data, and workflow slides.")


if __name__ == "__main__":
    main()
