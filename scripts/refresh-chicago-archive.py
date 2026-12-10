"""Build the Archive snapshot from the Art Institute's weekly Open Access dump."""

import json
import re
import sys
import tarfile
import unicodedata
from collections import defaultdict
from pathlib import Path, PurePosixPath

SERIES = {
    "photo": ("Alfred Stieglitz", "Julia Margaret Cameron", "Eugène Atget", "Gertrude Käsebier", "Edward Steichen"),
    "visual": ("José Guadalupe Posada", "Suzanne Valadon", "Käthe Kollwitz", "Henri de Toulouse-Lautrec",
               "Odilon Redon", "Katsushika Hokusai", "Utagawa Hiroshige", "Utagawa Kuniyoshi", "Kitagawa Utamaro",
               "Tsukioka Yoshitoshi", "Louis Sullivan", "Frank Lloyd Wright", "William Morris",
               "Charles Rennie Mackintosh"),
    "painting": ("Piet Mondrian", "Wassily Kandinsky", "Lyubov Popova", "Marsden Hartley", "Arthur Dove", "Juan Gris"),
}
VISUAL_TYPES = {"photograph", "print", "painting", "drawing", "architectural drawing", "textile", "design", "watercolor"}


def normalize(value):
    return "".join(char for char in unicodedata.normalize("NFKD", value.casefold())
                   if not unicodedata.combining(char))


def collect(dump):
    artists = {normalize(name): medium for medium, names in SERIES.items() for name in names}
    by_artist = defaultdict(list)
    with tarfile.open(dump, mode="r|bz2") as archive:
        for member in archive:
            path = PurePosixPath(member.name)
            if not member.isfile() or path.parent.name != "artworks" or path.suffix != ".json":
                continue
            payload = json.load(archive.extractfile(member))
            work = payload.get("data", payload)
            artist = work.get("artist_title") or ""
            identity = normalize(artist)
            title, image_id, identifier = (work.get(key) for key in ("title", "image_id", "id"))
            kind = (work.get("artwork_type_title") or "").lower()
            if (work.get("is_public_domain") is not True or not title or not isinstance(identifier, int)
                    or not re.fullmatch(r"[a-fA-F0-9-]{36}", image_id or "") or kind not in VISUAL_TYPES):
                continue
            source_artist = next((name for name in artists if name in identity), None)
            if not source_artist:
                continue
            medium = artists[source_artist]
            if medium == "painting" and kind not in {"painting", "watercolor"}:
                medium = "visual"
            base = f"https://www.artic.edu/iiif/2/{image_id}/full/"
            by_artist[source_artist].append({
                "id": f"aic:{identifier}", "source": "Art Institute of Chicago", "medium": medium, "title": title,
                "artist": artist, "date": work.get("date_display"), "url": f"https://www.artic.edu/artworks/{identifier}",
                "src": base + "600,/0/default.jpg", "detailSrc": base + "843,/0/default.jpg",
            })
    # Keep large series from crowding out artists with shorter catalog runs.
    return [work for works in by_artist.values() for work in
            sorted(works, key=lambda work: int(work["id"].split(":")[1]), reverse=True)[:24]]


def main():
    dump, target = sys.argv[1:]
    records = collect(dump)
    if len(records) < 36:
        raise SystemExit(f"Chicago returned only {len(records)} eligible works. Keeping the previous snapshot.")
    Path(target).write_text(json.dumps(records, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    print(f"Chicago Open Access: {len(records)} eligible works from the official bulk dataset.")


if __name__ == "__main__":
    main()
