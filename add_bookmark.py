#!/usr/bin/env python3
import json
import sys
from urllib.parse import urlparse

JSON_PATH = "/home/alfred420/git_starters/p/bookmarks/bookmarks.json"


def is_valid_url(url):
    try:
        result = urlparse(url)
        return all([result.scheme in ("http", "https"), result.netloc])
    except (ValueError, TypeError, AttributeError):
        return False


def load_bookmarks():
    try:
        with open(JSON_PATH, "r") as f:
            return json.load(f)
    except FileNotFoundError:
        print(f"Error: File not found at {JSON_PATH}")
        sys.exit(1)
    except json.JSONDecodeError:
        print("Error: Invalid JSON file")
        sys.exit(1)


def save_bookmarks(bookmarks):
    with open(JSON_PATH, "w") as f:
        json.dump(bookmarks, f, indent=2)


def add_bookmark():
    bookmarks = load_bookmarks()

    print("\n>> add bookmark\n")

    title = input("title: ").strip()
    if not title:
        print("error: title cannot be empty")
        return

    if len(title) > 200:
        print("error: title too long (max 200 chars)")
        return

    url = input("url: ").strip()
    if not url:
        print("error: url cannot be empty")
        return

    if not is_valid_url(url):
        print("error: invalid url (must be http or https)")
        return

    if len(url) > 2000:
        print("error: url too long (max 2000 chars)")
        return

    category = input("category: ").strip()
    if not category:
        print("error: category cannot be empty")
        return

    if len(category) > 100:
        print("error: category too long (max 100 chars)")
        return

    new_bookmark = {"category": category, "title": title, "url": url}

    bookmarks.append(new_bookmark)
    bookmarks.sort(key=lambda x: (x["category"], x["title"]))

    save_bookmarks(bookmarks)
    print(f"\n✓ added: {title}\n")


if __name__ == "__main__":
    add_bookmark()
