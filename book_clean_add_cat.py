import json
import re
from datetime import datetime

# Change these to match your files
input_file = "x-bookmarks-2026-02-05.json"  # ← your downloaded JSON file
output_file = "x_bookmarks.json"

# Nitter prefix – change this if you want a different instance later
NITTER_PREFIX = "https://nitter.net/"

with open(input_file, "r", encoding="utf-8") as f:
    data = json.load(f)

cleaned = []
for item in data:
    new_item = {}

    # category first (empty string, user will fill in)
    new_item["category"] = ""

    # text (preserves newlines/spacing)
    new_item["text"] = item.get("text", "")

    # tweetUrl
    new_item["tweetUrl"] = item.get("tweetUrl", "")

    # nitterUrl right after tweetUrl
    new_item["nitterUrl"] = ""
    if new_item["tweetUrl"]:
        new_item["nitterUrl"] = re.sub(
            r"^https?://(x\.com|twitter\.com)/", NITTER_PREFIX, new_item["tweetUrl"]
        )

    # authorName
    new_item["authorName"] = item.get("authorName", "")

    # authorHandle
    new_item["authorHandle"] = item.get("authorHandle", "")

    # date – make it readable
    date_str = item.get("date", "")
    if date_str:
        try:
            iso_clean = date_str.replace("Z", "+00:00").strip()
            dt = datetime.fromisoformat(iso_clean)
            new_item["date"] = dt.strftime("%b %d, %Y %I:%M %p")
        except (ValueError, TypeError):
            # Fallback to original if parsing fails
            new_item["date"] = date_str
    else:
        new_item["date"] = ""

    cleaned.append(new_item)

with open(output_file, "w", encoding="utf-8") as f:
    json.dump(cleaned, f, indent=2, ensure_ascii=False)

print(f"Done. Processed {len(cleaned)} bookmarks.")
print(f"Saved to: {output_file}")
