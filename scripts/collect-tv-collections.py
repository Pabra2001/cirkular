"""Discover reusable editions from institutional open film collections."""

from concurrent.futures import ThreadPoolExecutor
from html import unescape
import json
import re
import sys
from urllib.parse import urlencode, urlsplit
from urllib.request import Request, urlopen
from xml.etree import ElementTree

OPEN_IMAGES = "https://www.openbeelden.nl"
OAI = OPEN_IMAGES + "/feeds/oai/"
COMMONS = "https://commons.wikimedia.org/w/api.php"
AGENT = "CircularTV/1.0 (+https://cirkular.pages.dev/tv/)"
LANG = "{http://www.w3.org/XML/1998/namespace}lang"

EYE_PROGRAM = [
    ("LABOR", r"child labou?r|strike|steenkool|mineworkers|mijnwerkers|vrouwenarbeid|colonial|kolon|java|sumatra|tandjong|plantation"),
    ("EXPERIMENTAL", r"animation|animated|stop.motion|trick film|trucage|magic trick|trucfilm|hand.colou?r|stencil.colou?r|abstract film"),
    ("DESIGN", r"architect|city planning|bridge|railway|railroad|architecture|urban|metropolis|housebuilding|woningbouw|railroad|fashion"),
    ("PERFORMANCE", r"choreograph|music hall|dance|dancer|variety entertainment|vaudeville|shakespeare"),
    ("IDENTITY", r"emancipat|suffrag|poverty|immigran|racis|cross.dress|disguis|dressed as a (man|woman)|divorce"),
    ("CONFLICT", r"liberation|bevrijding|war ruin|propaganda|world war"),
    ("CINEMA", r"mabel normand|lois weber|alice guy|chaplin|mack sennett|winsor mccay|bessie love|mary pickford|edwin s[.]? porter|georges m[eé]li[eè]s|zecca|path[eé]|lumi[eè]re"),
]
SOUND_PROGRAM = [
    ("PROTEST", r"maagdenhuis|protest|provo\b|kraak(beweging|panden|actie)|staking|stakings|klassenstrijd|anti.apartheid|kiesrecht|vrouwenbeweging"),
    ("PERFORMANCE", r"jazz|hiphop|popfestival|rock.?n.?roll|choreograf|ballet|mode(show|ontwerp)|couture|dansvoorstell|mime|electronic music|elektronische muziek"),
    ("DESIGN", r"rietveld|berlage|mondriaan|bauhaus|coBrA\b|straatkunst|kunstenaars.*exposi|architectuur|woningnood|woningbouw|stadsvernieuw|stadsplanning|bijlmer"),
    ("MEDIA", r"pirate broadcast|piratenzender|rem.eiland|videodisc|beeldplaat|kleurentelev|kleurentelevisie|computeranimatie"),
    ("IDENTITY", r"onafhankelijkheid|kolonia|dekoloni|surina|indones|gastarbeider|burgerrechten|vrouwenemancipatie|migranten"),
]
NON_FEATURE = re.compile(r"\b(?:trailer|fragment|extr(a|as) footage|montage test|promo|test upload|part \d|acte \d|untitled)\b|bits\s*&\s*pieces", re.I)
FEEDS = [
    ("eye", "eye", 6),
    ("nimk", "media-art-institute", 2),
    ("euscreen", "sound-and-vision", 2),
    ("celluloidremix", "celluloid-remix", 6),
]


def get(url, params):
    request = Request(url + "?" + urlencode(params), headers={"User-Agent": AGENT})
    with urlopen(request, timeout=12) as response:
        return response.read()


def plain(value):
    return " ".join(unescape(re.sub(r"<[^>]*>", " ", value or "")).split())


def field(record, tag):
    elements = record.findall("{*}" + tag)
    for element in sorted(elements, key=lambda element: element.get(LANG) != "en"):
        if element.text:
            return plain(element.text)
    return ""


def program_for(entries, clues):
    return next((theme for theme, pattern in entries if re.search(pattern, clues, re.I)), "")


def images_record(header, record, source):
    identifier = header.findtext("{*}identifier", "").removeprefix("oai:openimages.eu:")
    if not identifier.isascii() or not identifier.isdecimal() or field(record, "type") != "Moving Image":
        return None
    title = field(record, "title")
    license_url = field(record, "license")
    creator = field(record, "creator") or field(record, "attributionName")
    description = field(record, "abstract") or field(record, "description")
    subjects = " ".join(plain(item.text) for item in record.findall("{*}subject"))
    duration = re.fullmatch(r"PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?", field(record, "extent"))
    if not duration or not title or not creator or NON_FEATURE.search(title):
        return None
    hours, minutes, seconds = (int(part or 0) for part in duration.groups())
    length = hours * 3600 + minutes * 60 + seconds
    clues = f"{title} {subjects} {description} {creator}"
    if source == "eye":
        theme = program_for(EYE_PROGRAM, clues)
        if length < 75 or not theme:
            return None
    elif source == "sound-and-vision":
        theme = program_for(SOUND_PROGRAM, clues)
        if length < 60 or not theme:
            return None
    elif source == "celluloid-remix":
        if not 45 <= length <= 180 or "Celluloid Remix inzending" not in subjects or len(description) < 40:
            return None
        theme = "FOUND FOOTAGE"
    else:
        if "blender foundation" in title.lower():
            return None
        theme = "VIDEO ART"

    for quality in ("hd", "sd"):
        for medium in record.findall("{*}medium"):
            media = (medium.text or "").strip()
            if medium.get("format") != quality or not media.startswith(OPEN_IMAGES + "/files/") or not urlsplit(media).path.lower().endswith(".mp4"):
                continue
            return {
                "id": f"oi-{identifier}", "title": title, "creator": creator, "theme": theme,
                "sourceKind": source, "sourceUrl": OPEN_IMAGES + "/media/" + identifier,
                "license": license_url, "media": media,
            }
    return None


def images_collection(feed):
    name, source, pages = feed
    params = {"verb": "ListRecords", "metadataPrefix": "oai_oi", "set": name}
    films = []
    for _ in range(pages):
        document = None
        for endpoint in (OAI, "https://www.openimages.eu/feeds/oai/"):
            try:
                document = ElementTree.fromstring(get(endpoint, params))
                break
            except (OSError, ElementTree.ParseError) as error:
                print(f"{name} feed: {error}", file=sys.stderr)
        if document is None:
            break
        for entry in document.findall(".//{*}record"):
            header = entry.find("{*}header")
            record = entry.find("{*}metadata/{*}oi")
            if header is None or record is None or name not in [tag.text for tag in header.findall("{*}setSpec")]:
                continue
            film = images_record(header, record, source)
            if film:
                films.append(film)
        token = document.findtext(".//{*}resumptionToken")
        if not token:
            break
        params = {"verb": "ListRecords", "resumptionToken": token}
    return films


def sound_vision_ids(program):
    query = {
        "action": "query", "list": "search", "srnamespace": "6", "srlimit": "20",
        "srsearch": f"filetype:video deepcat:Polygoonjournaal ({program})",
        "format": "json",
    }
    try:
        hits = json.loads(get(COMMONS, query)).get("query", {}).get("search", [])
    except (OSError, ValueError) as error:
        print(f"Sound & Vision search: {error}", file=sys.stderr)
        return []
    return [
        ending[1] for row in hits
        if (ending := re.search(r"[- ](\d{4,7})\.(?:ogv|webm)$", row["title"], re.I))
    ]


def sound_vision_record(identifier):
    params = {"verb": "GetRecord", "metadataPrefix": "oai_oi", "identifier": "oai:openimages.eu:" + identifier}
    try:
        doc = ElementTree.fromstring(get(OAI, params))
    except (OSError, ElementTree.ParseError):
        return None
    header = doc.find(".//{*}header")
    record = doc.find(".//{*}metadata/{*}oi")
    if header is None or record is None or "beeldengeluid" not in [x.text for x in header.findall("{*}setSpec")]:
        return None
    return images_record(header, record, "sound-and-vision")


def sound_vision_collection(workers):
    themes = [
        "protest OR staking OR provo OR woningnood",
        "jazz OR ballet OR modeontwerp OR popfestival",
        "Rietveld OR architectuur OR stadsvernieuwing OR bijlmer",
        "suriname emancipatie OR suriname onafhankelijkheid OR antillen OR gastarbeiders",
        "kunstenaars OR tentoonstelling OR museum OR beeldhouwkunst",
        "spoorwegen OR luchtvaart OR haven OR schiphol",
        "televisie OR computer OR elektronica OR techniek",
        "film OR bioscoop OR theater OR circus OR muziek",
    ]
    ids = dict.fromkeys(identifier for batch in workers.map(sound_vision_ids, themes) for identifier in batch)
    return [film for film in workers.map(sound_vision_record, ids) if film]


def blender_collection():
    # Wikimedia's "Blender movies" category contains complete releases and their alternate encodes.
    params = {
        "action": "query", "generator": "categorymembers", "gcmtitle": "Category:Blender movies",
        "gcmtype": "file", "gcmlimit": "100", "prop": "videoinfo",
        "viprop": "url|mime|size|extmetadata|derivatives", "format": "json", "formatversion": "2",
    }
    films = []
    try:
        pages = json.loads(get(COMMONS, params)).get("query", {}).get("pages", [])
    except (OSError, ValueError) as error:
        print(f"Blender collection: {error}", file=sys.stderr)
        return films
    videos = [page for page in pages if page.get("videoinfo")]
    for page in sorted(videos, key=lambda page: page["videoinfo"][0].get("size", 0)):
        info = page["videoinfo"][0]
        data = info.get("extmetadata", {})
        license_url = data.get("LicenseUrl", {}).get("value", "")
        credit = plain(data.get("Artist", {}).get("value"))
        derivatives = {item["transcodekey"]: item["src"] for item in info.get("derivatives", []) if item.get("transcodekey")}
        media = derivatives.get("720p.vp9.webm") or derivatives.get("480p.vp9.webm") or info.get("url", "").split("?")[0]
        if not credit or data.get("Restrictions", {}).get("value") or info.get("mime") != "video/webm":
            continue
        if not re.search(r"blender|elephants dream", f"{page['title']} {credit}", re.I):
            continue
        name = page["title"].removeprefix("File:").removesuffix(".webm")
        name = re.split(r"\s*[-–,—]\s*(?:blender foundation|blender open movie|official blender)", name, maxsplit=1, flags=re.I)[0]
        name = re.sub(r"\s*\(2006\)(?:\s+\d+p\d*)?$", "", name)
        name = re.sub(r"\s+(?:in )?4K$", "", name, flags=re.I)
        films.append({
            "id": f"wm-{page['pageid']}", "title": name, "creator": credit, "theme": "ANIMATION",
            "sourceKind": "blender", "sourceUrl": info.get("descriptionurl", ""),
            "license": license_url, "media": media,
        })
    return films


def main():
    with ThreadPoolExecutor(max_workers=7) as workers:
        feeds = workers.map(images_collection, FEEDS)
        blender = workers.submit(blender_collection)
        unique = {}
        for films in feeds:
            for film in films:
                unique.setdefault(film["id"], film)
        for film in sound_vision_collection(workers):
            unique.setdefault(film["id"], film)
        print(json.dumps([*unique.values(), *blender.result()]))


if __name__ == "__main__":
    main()
