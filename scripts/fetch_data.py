#!/usr/bin/env python3
"""Fetch curated key characters and all 20 story arcs from one-piece.com."""

import json
import os
import re
import html as html_lib
import urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed

HEADERS = {"User-Agent": "Mozilla/5.0 (compatible; OnePieceAtlas/1.0)"}

STORY_SLUGS = [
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
    with urllib.request.urlopen(req, timeout=15) as resp:
        return resp.read().decode("utf-8", errors="ignore")


def clean_text(raw: str) -> str:
    text = re.sub(r"<[^>]+>", " ", raw)
    text = html_lib.unescape(text)
    return re.sub(r"\s+", " ", text).strip()


def parse_character(slug: str) -> dict:
    url = f"https://one-piece.com/character/{slug}/index.html"
    raw = fetch_html(url)

    # Title / Japanese Name
    h1 = re.search(r"<h1[^>]*>(.*?)</h1>", raw, re.S)
    name_jp = clean_text(h1.group(1)) if h1 else slug

    # og:image is always the canonical character portrait/thumbnail
    og_img = re.search(
        r'<meta[^>]+property=["\']og:image["\'][^>]+content=["\']([^"\']+)["\']', raw
    )
    img_url = og_img.group(1) if og_img else ""

    # Only use /data/<slug>/img.jpg if it actually belongs to this character (not related carousel)
    portrait_url = ""
    for m in re.finditer(r'<img[^>]+src=["\'](/o/assets/images/anime/character/data/[^"\']+)["\']', raw):
        cand = m.group(1)
        if f"/{slug.lower()}/" in cand.lower() or slug.lower() in cand.lower().split("/")[-1]:
            portrait_url = f"https://one-piece.com{cand}"
            break

    # Extract profile <dt>/<dd> pairs strictly from the main profile container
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

    # Extract character overview paragraphs
    overview_match = re.search(r"キャラクター概要(.*?)(?:<h2[^>]*>.*?関連|<footer|class=\"p-character-detail__related)", raw, re.S)
    subheadings = []
    if overview_match:
        subheadings = [clean_text(h) for h in re.findall(r"<h[23][^>]*>(.*?)</h[23]>", overview_match.group(1), re.S)]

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
        "story_highlights_jp": subheadings[:5],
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

    # Headings inside main story section (excluding "オススメコンテンツ" etc.)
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
    os.makedirs("/Users/subhibhat/Desktop/onepiece/data", exist_ok=True)
    characters = []
    stories = []

    print(f"Fetching {len(CHARACTER_SLUGS)} characters and {len(STORY_SLUGS)} story arcs...")
    with ThreadPoolExecutor(max_workers=12) as pool:
        char_futs = {pool.submit(parse_character, s): s for s in CHARACTER_SLUGS}
        story_futs = {pool.submit(parse_story, i, s): s for i, s in enumerate(STORY_SLUGS)}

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

    # Preserve canonical order
    char_order = {s: i for i, s in enumerate(CHARACTER_SLUGS)}
    characters.sort(key=lambda c: char_order.get(c["slug"], 999))
    stories.sort(key=lambda s: s["order"])

    out = {
        "source": "https://one-piece.com/",
        "characters": characters,
        "stories": stories,
    }
    out_path = "/Users/subhibhat/Desktop/onepiece/data/raw_official.json"
    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, indent=2)

    print(f"Saved {len(characters)} characters and {len(stories)} stories to {out_path}")


if __name__ == "__main__":
    main()
