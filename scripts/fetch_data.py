#!/usr/bin/env python3
"""Fetch curated key characters, all story arcs, and live sitemap stats from one-piece.com."""

import datetime
import html as html_lib
import json
import os
import re
import urllib.request
import xml.etree.ElementTree as ET
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path
from urllib.parse import urlparse

ROOT = Path(__file__).resolve().parent.parent
HEADERS = {"User-Agent": "Mozilla/5.0 (compatible; OnePieceAtlas/1.0)"}

DEFAULT_STORY_SLUGS = [
    "east_blue",
    "alabasta",
    "skypiea",
    "davy_back_fight",
    "water_seven",
    "enies_lobby",
    "thriller_bark",
    "sabaody",
    "amazon_lily",
    "impel_down",
    "marineford",
    "fishman_island",
    "punk_hazard",
    "dressrosa",
    "zou",
    "wholecakeisland",
    "levely",
    "land_of_wano",
    "egghead",
    "elbaph",
]

CHARACTER_SLUGS = [
    # Straw Hat Pirates
    "luffy", "zoro", "nami", "usopp", "sanji", "chopper", "robin", "franky", "brook", "Jinbe",
    # Straw Hat Allies / Key Companions
    "Nefeltari_Vivi", "Kouduki_momonosuke", "YAMATO", "carrot", "Laboon",
    # Four Emperors (Current & Former) + Legends
    "Shanks", "Buggy", "Marshall_D_Teech", "Kaido", "CharlotteLinlin", "edward_newgate",
    "Gold_Roger", "Silvers_Rayleigh", "Kozuki_Oden",
    # Red Hair / Blackbeard / Whitebeard / Big Mom / Beast Commanders
    "Ben_Beckman", "UTA", "Shiryu", "marco", "ace", "Charlotte_Katakuri",
    # Revolutionary Army
    "Monkey_D_Dragon", "sabo", "Emporio_Ivankov", "Koala", "Bartholomew_Kuma",
    # Marines
    "Monkey_D_Garp", "Sengoku", "Sakazuki", "Borsalino", "kuzan", "fujitora", "Aramaki",
    "Coby", "smoker", "tashigi",
    # World Government / Five Elders / Holy Knights / CP0 / Science
    "Imu", "St_Jaygarcia_Saturn", "St_Figarland_Garling", "Saint_Figarland_Shamrock",
    "Rob_Lucci", "Vegapunk",
    # Worst Generation & Former Warlords
    "law", "kid", "Jewelry_Bonney", "Dracule_Mihawk", "Boa_Hancock", "Crocodile",
    "doflamingo", "Gecko_Moria", "Eneru",
    # Elbaph
    "loki", "Harald",
]


def fetch_html(url: str) -> str:
    req = urllib.request.Request(url, headers=HEADERS)
    with urllib.request.urlopen(req, timeout=20) as resp:
        return resp.read().decode("utf-8", errors="ignore")


def clean_text(raw: str) -> str:
    text = re.sub(r"<[^>]+>", " ", raw)
    text = html_lib.unescape(text)
    return re.sub(r"\s+", " ", text).strip()


def discover_from_sitemap() -> tuple[list[str], dict]:
    """Fetch sitemap.xml to get live site counts and discover any new story arcs."""
    story_slugs = list(DEFAULT_STORY_SLUGS)
    stats = {
        "synced_at": datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "total_characters": 0,
        "total_anime": 0,
        "total_comics": 0,
        "total_figures": 0,
        "total_news": 0,
        "total_stories": len(story_slugs),
    }
    try:
        xml_text = fetch_html("https://one-piece.com/sitemap.xml")
        root = ET.fromstring(xml_text)
        ns = {"sm": "http://www.sitemaps.org/schemas/sitemap/0.9"}
        urls = [el.text for el in root.findall(".//sm:loc", ns) if el.text]

        for u in urls:
            path = urlparse(u).path
            if path.startswith("/character/") and not any(
                x in path for x in ("/character/index.html", "/birthday/", "/syllabary/")
            ):
                stats["total_characters"] += 1
            elif path.startswith("/anime/") and path != "/anime/index.html":
                stats["total_anime"] += 1
            elif path.startswith("/comics/") and path != "/comics/index.html":
                stats["total_comics"] += 1
            elif path.startswith("/figure/") and path != "/figure/index.html":
                stats["total_figures"] += 1
            elif path.startswith("/news/") and path != "/news/index.html":
                stats["total_news"] += 1
            elif path.startswith("/story/") and path != "/story/index.html":
                parts = path.strip("/").split("/")
                if len(parts) >= 2 and parts[1] not in story_slugs:
                    story_slugs.append(parts[1])

        stats["total_stories"] = len(story_slugs)
    except Exception as e:
        print(f"[WARN] Sitemap discovery failed: {e}")

    return story_slugs, stats


def parse_character(slug: str) -> dict:
    url = f"https://one-piece.com/character/{slug}/index.html"
    raw = fetch_html(url)

    h1 = re.search(r"<h1[^>]*>(.*?)</h1>", raw, re.S)
    name_jp = clean_text(h1.group(1)) if h1 else slug

    og_img = re.search(
        r'<meta[^>]+property=["\']og:image["\'][^>]+content=["\']([^"\']+)["\']', raw
    )
    img_url = og_img.group(1) if og_img else ""

    portrait_url = ""
    for m in re.finditer(r'<img[^>]+src=["\'](/o/assets/images/anime/character/data/[^"\']+)["\']', raw):
        cand = m.group(1)
        if f"/{slug.lower()}/" in cand.lower() or slug.lower() in cand.lower().split("/")[-1]:
            portrait_url = f"https://one-piece.com{cand}"
            break

    fields = {}
    prof_match = re.search(
        r'<div[^>]+data-column=["\']profile["\'][^>]*>(.*?)<!--\s*/el-list-term\s*-->',
        raw,
        re.S,
    )
    prof_html = prof_match.group(1) if prof_match else ""
    for dt, dd in re.findall(r"<dt[^>]*>(.*?)</dt>\s*<dd[^>]*>(.*?)</dd>", prof_html, re.S):
        k = clean_text(dt)
        v = clean_text(dd)
        if k and v and k not in fields:
            fields[k] = v

    haki_detected = []
    if "覇王色" in raw:
        haki_detected.append("conqueror")
    if "武装色" in raw:
        haki_detected.append("armament")
    if "見聞色" in raw:
        haki_detected.append("observation")

    return {
        "slug": slug,
        "official_url": url,
        "name_jp": name_jp,
        "image_url": portrait_url or img_url,
        "face_url": img_url,
        "nickname_jp": fields.get("通称", ""),
        "devil_fruit_jp": fields.get("悪魔の実", ""),
        "bounty_jp": fields.get("懸賞金", ""),
        "age_jp": fields.get("年齢", ""),
        "birthday_jp": fields.get("誕生日", ""),
        "height_jp": fields.get("身長", ""),
        "origin_jp": fields.get("出身地", ""),
        "favorite_food_jp": fields.get("好物", ""),
        "affiliations_jp": fields.get("組織", ""),
        "haki_detected": haki_detected,
    }


def parse_story(idx: int, slug: str) -> dict:
    url = f"https://one-piece.com/story/{slug}/index.html"
    raw = fetch_html(url)

    h1 = re.search(r"<h1[^>]*>(.*?)</h1>", raw, re.S)
    title_jp = clean_text(h1.group(1)) if h1 else slug

    og_img = re.search(
        r'<meta[^>]+property=["\']og:image["\'][^>]+content=["\']([^"\']+)["\']', raw
    )
    img_url = og_img.group(1) if og_img else ""

    headings = []
    for h in re.findall(r"<h2[^>]*>(.*?)</h2>", raw, re.S):
        t = clean_text(h)
        if t and t not in {"オススメコンテンツ", "作品概要", "麦わらの一味とは", "SNS", "関連コンテンツ"}:
            headings.append(t)

    return {
        "order": idx + 1,
        "slug": slug,
        "official_url": url,
        "title_jp": title_jp,
        "image_url": img_url,
        "highlights_jp": headings[:6],
    }


def main():
    (ROOT / "data").mkdir(parents=True, exist_ok=True)
    story_slugs, official_stats = discover_from_sitemap()
    characters = []
    stories = []

    print(f"Fetching {len(CHARACTER_SLUGS)} characters and {len(story_slugs)} story arcs...")
    with ThreadPoolExecutor(max_workers=12) as pool:
        char_futs = {pool.submit(parse_character, s): s for s in CHARACTER_SLUGS}
        story_futs = {pool.submit(parse_story, i, s): s for i, s in enumerate(story_slugs)}

        for fut in as_completed(char_futs):
            slug = char_futs[fut]
            try:
                characters.append(fut.result())
            except Exception as e:
                print(f"[WARN] Character {slug}: {e}")

        for fut in as_completed(story_futs):
            slug = story_futs[fut]
            try:
                stories.append(fut.result())
            except Exception as e:
                print(f"[WARN] Story {slug}: {e}")

    char_order = {s: i for i, s in enumerate(CHARACTER_SLUGS)}
    characters.sort(key=lambda c: char_order.get(c["slug"], 999))
    stories.sort(key=lambda s: s["order"])

    out = {
        "source": "https://one-piece.com/",
        "official_stats": official_stats,
        "characters": characters,
        "stories": stories,
    }
    out_path = ROOT / "data" / "raw_official.json"
    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, indent=2)

    print(f"Saved {len(characters)} characters, {len(stories)} stories, stats={official_stats}")


if __name__ == "__main__":
    main()
