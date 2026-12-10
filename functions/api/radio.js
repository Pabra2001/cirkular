const CHANNELS = {
  // === AFRICA ===
  oroko: {
    id: "oroko",
    name: "OROKO RADIO",
    city: "ACCRA, GHANA",
    country: "GH",
    region: "africa",
    url: "https://oroko.live/",
    streams: ["https://oroko-radio.radiocult.fm/stream"],
  },
  thiossane: {
    id: "thiossane",
    name: "RADIO THIOSSANE",
    city: "DAKAR, SENEGAL",
    country: "SN",
    region: "africa",
    url: "https://radiothiossane.net/",
    streams: [
      "https://listen.senemultimedia.net:8112/stream",
      "https://stream-154.zeno.fm/t8gcyq6ts0quv",
    ],
  },
  amapiano: {
    id: "amapiano",
    name: "AMAPIANO FM",
    city: "JOHANNESBURG, SOUTH AFRICA",
    country: "ZA",
    region: "africa",
    url: "https://radiosa.org/amapiano/",
    streams: ["https://stream.zeno.fm/xs6zeac1ts8uv"],
  },
  ubuntu: {
    id: "ubuntu",
    name: "UBUNTUFM",
    city: "CAPE TOWN, SOUTH AFRICA",
    country: "ZA",
    region: "africa",
    url: "https://www.ubuntu.fm/radio",
    streams: ["https://streaming.coollective.nl:8443/UbuntuFM"],
  },
  gangan: {
    id: "gangan",
    name: "GANGAN RADIO",
    city: "LAGOS, NIGERIA",
    country: "NG",
    region: "africa",
    url: "https://liveonlineradio.net/gangan-radio",
    streams: [
      "https://stream.zeno.fm/9reuhyz8up8uv",
    ],
  },
  nairobi: {
    id: "nairobi",
    name: "EASY FM 101.5",
    city: "NAIROBI, KENYA",
    country: "KE",
    region: "africa",
    url: "https://zeno.fm/",
    streams: ["https://stream.zeno.fm/wvw02zaqpxquv"],
  },
  mars: {
    id: "mars",
    name: "RADIO MARS",
    city: "CASABLANCA, MOROCCO",
    country: "MA",
    region: "africa",
    url: "https://www.radiomars.ma/",
    streams: ["https://radiomars.ice.infomaniak.ch/radiomars-128.mp3"],
  },

  // === SWANA / MIDDLE EAST & NORTH AFRICA ===
  alhara: {
    id: "alhara",
    name: "RADIO ALHARA",
    city: "BETHLEHEM, PALESTINE",
    country: "PS",
    region: "swana",
    url: "https://radioalhara.net/",
    streams: ["https://stream.radioalhara.net/ra"],
  },
  mosaique: {
    id: "mosaique",
    name: "MOSAIQUE TARAB",
    city: "TUNIS, TUNISIA",
    country: "TN",
    region: "swana",
    url: "https://www.mosaiquefm.net/",
    streams: ["https://radio.mosaiquefm.net/mosatarab"],
  },
  nogoum: {
    id: "nogoum",
    name: "NOGOUM FM",
    city: "CAIRO, EGYPT",
    country: "EG",
    region: "swana",
    url: "https://www.nogoumfm.net/",
    streams: ["https://audio.nrpstream.com/listen/nogoumfm/radio.mp3"],
  },
  siran: {
    id: "siran",
    name: "RADYO ŞİRAN",
    city: "ISTANBUL, TURKEY",
    country: "TR",
    region: "swana",
    url: "https://live.radyositesihazir.com/8078/stream",
    streams: ["https://live.radyositesihazir.com/8078/stream"],
  },

  // === EAST, SOUTHEAST & SOUTH ASIA ===
  citypop: {
    id: "citypop",
    name: "JAPAN CITY POP",
    city: "TOKYO, JAPAN",
    country: "JP",
    region: "asia",
    url: "https://boxradio.net/",
    streams: [
      "https://play.streamafrica.net/japancitypop",
      "https://jenny.torontocast.com:8062/stream",
    ],
  },
  moonmission: {
    id: "moonmission",
    name: "MOON MISSION",
    city: "TOKYO, JAPAN",
    country: "JP",
    region: "asia",
    url: "https://www.moonmission.jp/",
    streams: ["https://uk5.internet-radio.com/proxy/mmr?mp=/stream;"],
  },
  seoul: {
    id: "seoul",
    name: "BIG B SEOUL",
    city: "SEOUL, SOUTH KOREA",
    country: "KR",
    region: "asia",
    url: "https://www.bigbradio.net/",
    streams: [
      "https://antares.dribbcast.com/proxy/kpop?mp=/s",
      "https://lhttp-hw.qtfm.cn/live/15318233/64k.mp3",
    ],
  },
  taipei: {
    id: "taipei",
    name: "VOS TAIPEI",
    city: "TAIPEI, TAIWAN",
    country: "TW",
    region: "asia",
    url: "https://www.vos.com.cn/",
    streams: [
      "https://stream.zeno.fm/w66d3dp6ynhvv",
      "https://lhttp-hw.qtfm.cn/live/20500139/64k.mp3",
    ],
  },
  bangkok: {
    id: "bangkok",
    name: "COOL FAHRENHEIT",
    city: "BANGKOK, THAILAND",
    country: "TH",
    region: "asia",
    url: "https://www.coolism.net/",
    streams: [
      "https://coolism-web3rd.cdn.byteark.com/stream/1/",
      "https://c14.radioboss.fm:8369/stream",
    ],
  },
  jakarta: {
    id: "jakarta",
    name: "I-RADIO 101.4",
    city: "JAKARTA, INDONESIA",
    country: "ID",
    region: "asia",
    url: "https://iradiofm.com/",
    streams: [
      "https://stream.radiojar.com/4ywdgup3bnzuv",
      "https://stream.zeno.fm/d16n50mkzhhvv",
    ],
  },
  mumbai: {
    id: "mumbai",
    name: "HINDI GOLD",
    city: "MUMBAI, INDIA",
    country: "IN",
    region: "asia",
    url: "https://vibesounds.in/",
    streams: [
      "https://azuracast.vibesounds.in:8010/radio.mp3",
      "https://stream.zeno.fm/6n6ewddtad0uv",
    ],
  },

  // === LATIN AMERICA & CARIBBEAN ===
  mpb: {
    id: "mpb",
    name: "RÁDIO JOLI MPB",
    city: "SÃO PAULO, BRAZIL",
    country: "BR",
    region: "latam",
    url: "https://zeno.fm/jolimpb",
    streams: [
      "https://stream-163.zeno.fm/mrutsyhkc3quv",
      "https://servidor32-3.brlogic.com:8230/live",
    ],
  },
  ibero: {
    id: "ibero",
    name: "IBERO 90.9",
    city: "MEXICO CITY, MEXICO",
    country: "MX",
    region: "latam",
    url: "https://ibero909.fm/",
    streams: ["https://noasrv.caster.fm:10182/live"],
  },
  fonografo: {
    id: "fonografo",
    name: "EL FONÓGRAFO",
    city: "MEXICO CITY, MEXICO",
    country: "MX",
    region: "latam",
    url: "https://www.elfonografo.mx/",
    streams: ["https://26283.live.streamtheworld.com:443/XEJP_AM_SC"],
  },
  salsa: {
    id: "salsa",
    name: "LA SALSA MAESTRA",
    city: "LIMA, PERU",
    country: "PE",
    region: "latam",
    url: "https://www.facebook.com/lasalsamaestra/",
    streams: ["https://stream.zeno.fm/c1skkw28pfeuv", "https://stream.zeno.fm/bg1x7btnekeuv"],
  },
  cumbia: {
    id: "cumbia",
    name: "RADIO CUMBIA",
    city: "LA PAZ, BOLIVIA",
    country: "BO",
    region: "latam",
    url: "https://cumbia90.emisora.info/",
    streams: ["https://emiteradio.com/proxy/cumbia90s?mp=/stream"],
  },
  fyah: {
    id: "fyah",
    name: "FYAH 105",
    city: "KINGSTON, JAMAICA",
    country: "JM",
    region: "latam",
    url: "https://fyah105.com/",
    streams: [
      "https://listen.radioking.com/radio/459389/stream/514595",
      "https://streamer.radio.co/s830ce6f36/listen",
    ],
  },
  la100: {
    id: "la100",
    name: "LA 100",
    city: "BUENOS AIRES, ARGENTINA",
    country: "AR",
    region: "latam",
    url: "https://la100.cienradios.com/",
    streams: ["https://playerservices.streamtheworld.com/api/livestream-redirect/FM999_56.mp3"],
  },
  medellin: {
    id: "medellin",
    name: "BRUTAL 91.9",
    city: "MEDELLÍN, COLOMBIA",
    country: "CO",
    region: "latam",
    url: "https://www.brutalfm.com.co/",
    streams: ["https://streamingmediaradio.live/8086/stream"],
  },

  // === EUROPE (PAN-EUROPEAN) ===
  batida: {
    id: "batida",
    name: "BATIDA FM",
    city: "LISBON, PORTUGAL",
    country: "PT",
    region: "europe",
    url: "https://batida.fm/",
    streams: ["https://stream-icy.rayo.pt/batidafm.mp3?direct=true"],
  },
  quantica: {
    id: "quantica",
    name: "RÁDIO QUÂNTICA",
    city: "LISBON, PORTUGAL",
    country: "PT",
    region: "europe",
    url: "https://www.radioquantica.com/",
    streams: ["https://libretime.radioquantica.com/main.mp3"],
  },
  fado: {
    id: "fado",
    name: "FADO DE COIMBRA",
    city: "COIMBRA, PORTUGAL",
    country: "PT",
    region: "europe",
    url: "https://www.radiofadodecoimbra.pt/",
    streams: ["https://nl.digitalrm.pt:8048/stream"],
  },
  raheem: {
    id: "raheem",
    name: "RADIO RAHEEM",
    city: "MILAN, ITALY",
    country: "IT",
    region: "europe",
    url: "https://www.radioraheem.it/",
    streams: [
      "https://radioraheem.out.airtime.pro/radioraheem_a",
    ],
  },
  kosmos: {
    id: "kosmos",
    name: "ERT KOSMOS 93.6",
    city: "ATHENS, GREECE",
    country: "GR",
    region: "europe",
    url: "https://www.ertecho.gr/radio/kosmos/",
    streams: [
      "https://radiostreaming.ert.gr/ert-kosmos",
    ],
  },
  srp3: {
    id: "srp3",
    name: "SVERIGES RADIO P3",
    city: "STOCKHOLM, SWEDEN",
    country: "SE",
    region: "europe",
    url: "https://sverigesradio.se/p3",
    streams: ["https://live1.sr.se/p3-mp3-96"],
  },
  refuge: {
    id: "refuge",
    name: "REFUGE WORLDWIDE",
    city: "BERLIN, GERMANY",
    country: "DE",
    region: "europe",
    url: "https://refugeworldwide.com/",
    streams: ["https://streaming.radio.co/s3699c5e49/listen"],
  },
  cashmere: {
    id: "cashmere",
    name: "CASHMERE",
    city: "BERLIN, GERMANY",
    country: "DE",
    region: "europe",
    url: "https://cashmereradio.com/",
    streams: ["https://cashmereradio.out.airtime.pro/cashmereradio_b"],
  },
  nova: {
    id: "nova",
    name: "RADIO NOVA",
    city: "PARIS, FRANCE",
    country: "FR",
    region: "europe",
    url: "https://www.nova.fr/",
    streams: ["https://novazz.ice.infomaniak.ch/novazz-128.mp3"],
  },
  fipmonde: {
    id: "fipmonde",
    name: "FIP MONDE",
    city: "PARIS, FRANCE",
    country: "FR",
    region: "europe",
    url: "https://www.radiofrance.fr/fip/radio-monde",
    streams: ["https://icecast.radiofrance.fr/fipworld-midfi.mp3?id=radiofrance"],
  },
  nts1: {
    id: "nts1",
    name: "NTS 1",
    city: "LONDON, UK",
    country: "GB",
    region: "europe",
    url: "https://www.nts.live/1",
    ntsChannel: "1",
    streams: ["https://stream-relay-geo.ntslive.net/stream"],
  },
  subcity: {
    id: "subcity",
    name: "SUBCITY RADIO",
    city: "GLASGOW, SCOTLAND",
    country: "GB",
    region: "europe",
    url: "https://www.subcity.org/",
    streams: ["https://stream.subcity.org/listen"],
  },

  // === OCEANIA ===
  fbi: {
    id: "fbi",
    name: "FBI RADIO 94.5",
    city: "SYDNEY, AUSTRALIA",
    country: "AU",
    region: "oceania",
    url: "https://fbiradio.com/",
    streams: ["https://streamer.fbiradio.com/stream"],
  },
  badradio: {
    id: "badradio",
    name: "BAD RADIO",
    city: "AUCKLAND, NEW ZEALAND",
    country: "NZ",
    region: "oceania",
    url: "https://badradio.nz/",
    streams: ["https://s2.radio.co/s2b2b68744/listen"],
  },

  // === NORTH AMERICA ===
  ckut: {
    id: "ckut",
    name: "CKUT 90.3",
    city: "MONTREAL, CANADA",
    country: "CA",
    region: "namerica",
    url: "https://ckut.ca/",
    streams: ["https://delray.ckut.ca:8001/ckut-live-128"],
  },
  dublab: {
    id: "dublab",
    name: "DUBLAB",
    city: "LOS ANGELES, USA",
    country: "US",
    region: "namerica",
    url: "https://www.dublab.com/",
    streams: ["https://dublab.out.airtime.pro/dublab_a"],
  },
  wfmu: {
    id: "wfmu",
    name: "WFMU",
    city: "NEW YORK, USA",
    country: "US",
    region: "namerica",
    url: "https://wfmu.org/",
    streams: ["https://stream0.wfmu.org/freeform-128k"],
  },
  kexp: {
    id: "kexp",
    name: "KEXP 90.3",
    city: "SEATTLE, USA",
    country: "US",
    region: "namerica",
    url: "https://www.kexp.org/",
    streams: ["https://kexp-mp3-128.streamguys1.com/kexp128.mp3"],
  },

  // === EXPANDED CURATED INDEPENDENT, COMMUNITY & UNDERGROUND CULTURAL STATIONS ===
  // AFRICA
  afrobeat: {
    id: "afrobeat",
    name: "AFROBEAT RADIO",
    city: "LAGOS / LONDON",
    country: "NG",
    region: "africa",
    url: "https://zeno.fm/",
    streams: ["https://stream.zeno.fm/0r0xa792kwzuv"],
  },
  ahenfie: {
    id: "ahenfie",
    name: "AHENFIE HIGHLIFE",
    city: "ACCRA, GHANA",
    country: "GH",
    region: "africa",
    url: "https://radio.localstreamgh.com/",
    streams: ["https://radio.localstreamgh.com/listen/ahenfie_radio_/radio.mp3"],
  },
  // SWANA
  omkalthom: {
    id: "omkalthom",
    name: "UMM KULTHUM ARCHIVE",
    city: "CAIRO, EGYPT",
    country: "EG",
    region: "swana",
    url: "https://en.wikipedia.org/wiki/Umm_Kulthum",
    streams: ["https://stream.zeno.fm/zsgrfxg71s8uv"],
  },
  // ASIA
  casiopea: {
    id: "casiopea",
    name: "NONSTOP CASIOPEA",
    city: "TOKYO, JAPAN",
    country: "JP",
    region: "asia",
    url: "https://en.wikipedia.org/wiki/Casiopea_(band)",
    streams: ["https://nonstopcasiopea.radioca.st/;"],
  },
  retroko: {
    id: "retroko",
    name: "RETRO-KO RADIO",
    city: "TOKYO, JAPAN",
    country: "JP",
    region: "asia",
    url: "https://radio.retroko.com/",
    streams: ["https://radio.retroko.com/listen/retroko/radio.mp3"],
  },
  somagoa: {
    id: "somagoa",
    name: "SUBURBS OF GOA",
    city: "GOA / SF",
    country: "IN",
    region: "asia",
    url: "https://somafm.com/suburbsofgoa/",
    streams: ["https://ice1.somafm.com/suburbsofgoa-128-mp3"],
  },
  // LATIN AMERICA
  unisinos: {
    id: "unisinos",
    name: "RÁDIO UNISINOS",
    city: "PORTO ALEGRE, BRAZIL",
    country: "BR",
    region: "latam",
    url: "https://www.unisinos.br/",
    streams: ["https://servidor16-5.brlogic.com:7064/live"],
  },
  nofm: {
    id: "nofm",
    name: "NOFM RADIO",
    city: "MEXICO CITY, MEXICO",
    country: "MX",
    region: "latam",
    url: "https://nofm-radio.com/",
    streams: ["https://securestreams7.autopo.st/?uri=https://s2.voscast.com:8163/stream"],
  },
  // EUROPE
  nts2: {
    id: "nts2",
    name: "NTS 2",
    city: "LONDON, UK",
    country: "GB",
    region: "europe",
    url: "https://www.nts.live/2",
    ntsChannel: "2",
    streams: ["https://stream-relay-geo.ntslive.net/stream2"],
  },
  kiosk: {
    id: "kiosk",
    name: "KIOSK RADIO",
    city: "BRUSSELS, BELGIUM",
    country: "BE",
    region: "europe",
    url: "https://kioskradio.com/",
    streams: ["https://kioskradiobxl.out.airtime.pro/kioskradiobxl_a"],
  },
  lyl: {
    id: "lyl",
    name: "LYL RADIO",
    city: "LYON, FRANCE",
    country: "FR",
    region: "europe",
    url: "https://lyl.live/",
    streams: ["https://icecast.lyl.live/live"],
  },
  resonance: {
    id: "resonance",
    name: "RESONANCE 104.4FM",
    city: "LONDON, UK",
    country: "GB",
    region: "europe",
    url: "https://www.resonancefm.com/",
    streams: ["https://stream.resonance.fm/resonance"],
  },
  netil: {
    id: "netil",
    name: "NETIL RADIO",
    city: "LONDON, UK",
    country: "GB",
    region: "europe",
    url: "https://www.netilradio.com/",
    streams: ["https://netilradio.out.airtime.pro/netilradio_a"],
  },
  clydebuilt: {
    id: "clydebuilt",
    name: "CLYDE BUILT RADIO",
    city: "GLASGOW, SCOTLAND",
    country: "GB",
    region: "europe",
    url: "https://clydebuiltradio.com/",
    streams: ["https://clydebuiltradio.out.airtime.pro/clydebuiltradio_a"],
  },
  radio80k: {
    id: "radio80k",
    name: "RADIO 80000",
    city: "MUNICH, GERMANY",
    country: "DE",
    region: "europe",
    url: "https://radio80k.de/",
    streams: ["https://radio80k.out.airtime.pro/radio80k_a"],
  },
  bytefm: {
    id: "bytefm",
    name: "BYTEFM",
    city: "HAMBURG, GERMANY",
    country: "DE",
    region: "europe",
    url: "https://www.byte.fm/",
    streams: ["https://bytefm.cast.addradio.de/bytefm/main/mid/stream"],
  },
  tilos: {
    id: "tilos",
    name: "TILOS RÁDIÓ 90.3",
    city: "BUDAPEST, HUNGARY",
    country: "HU",
    region: "europe",
    url: "https://tilos.hu/",
    streams: ["https://stream.tilos.hu/tilos_128.mp3"],
  },
  neuradio: {
    id: "neuradio",
    name: "NEU RADIO",
    city: "BOLOGNA, ITALY",
    country: "IT",
    region: "europe",
    url: "https://www.neuradio.it/",
    streams: ["https://nr9.newradio.it/proxy/ebaruffa?mp=/stream"],
  },
  radiomeuh: {
    id: "radiomeuh",
    name: "RADIO MEUH",
    city: "LA CLUSAZ, FRANCE",
    country: "FR",
    region: "europe",
    url: "https://www.radiomeuh.com/",
    streams: ["https://radiomeuh.ice.infomaniak.ch/radiomeuh-128.mp3"],
  },
  rinsefr: {
    id: "rinsefr",
    name: "RINSE FRANCE",
    city: "PARIS, FRANCE",
    country: "FR",
    region: "europe",
    url: "https://rinse.fr/",
    streams: ["https://radio10.pro-fhi.net/flux-trmqtiat/stream"],
  },
  fipgroove: {
    id: "fipgroove",
    name: "FIP GROOVE",
    city: "PARIS, FRANCE",
    country: "FR",
    region: "europe",
    url: "https://www.radiofrance.fr/fip/radio-groove",
    streams: ["https://icecast.radiofrance.fr/fipgroove-midfi.mp3?id=radiofrance"],
  },
  fipjazz: {
    id: "fipjazz",
    name: "FIP JAZZ",
    city: "PARIS, FRANCE",
    country: "FR",
    region: "europe",
    url: "https://www.radiofrance.fr/fip/radio-jazz",
    streams: ["https://icecast.radiofrance.fr/fipjazz-midfi.mp3?id=radiofrance"],
  },
  fipelectro: {
    id: "fipelectro",
    name: "FIP ELECTRO",
    city: "PARIS, FRANCE",
    country: "FR",
    region: "europe",
    url: "https://www.radiofrance.fr/fip/radio-electro",
    streams: ["https://icecast.radiofrance.fr/fipelectro-midfi.mp3?id=radiofrance"],
  },
  fipreggae: {
    id: "fipreggae",
    name: "FIP REGGAE",
    city: "PARIS, FRANCE",
    country: "FR",
    region: "europe",
    url: "https://www.radiofrance.fr/fip/radio-reggae",
    streams: ["https://icecast.radiofrance.fr/fipreggae-midfi.mp3?id=radiofrance"],
  },
  fiphiphop: {
    id: "fiphiphop",
    name: "FIP HIP-HOP",
    city: "PARIS, FRANCE",
    country: "FR",
    region: "europe",
    url: "https://www.radiofrance.fr/fip/radio-hip-hop",
    streams: ["https://icecast.radiofrance.fr/fiphiphop-midfi.mp3?id=radiofrance"],
  },
  // OCEANIA
  pbs: {
    id: "pbs",
    name: "PBS 106.7FM",
    city: "MELBOURNE, AUSTRALIA",
    country: "AU",
    region: "oceania",
    url: "https://www.pbsfm.org.au/",
    streams: ["https://playerservices.streamtheworld.com/api/livestream-redirect/3PBS_FMAAC.aac"],
  },
  rtrfm: {
    id: "rtrfm",
    name: "RTRFM 92.1",
    city: "PERTH, AUSTRALIA",
    country: "AU",
    region: "oceania",
    url: "https://rtrfm.com.au/",
    streams: ["https://live.rtrfm.com.au/stream1"],
  },
  bfm95: {
    id: "bfm95",
    name: "95BFM",
    city: "AUCKLAND, NEW ZEALAND",
    country: "NZ",
    region: "oceania",
    url: "https://95bfm.com/",
    streams: ["https://streams.95bfm.com/stream128"],
  },
  // NORTH AMERICA
  wkcr: {
    id: "wkcr",
    name: "WKCR 89.9",
    city: "NEW YORK, USA",
    country: "US",
    region: "namerica",
    url: "https://www.cc-seas.columbia.edu/wkcr/",
    streams: ["https://wkcr.streamguys1.com/live"],
  },
  wfmudrum: {
    id: "wfmudrum",
    name: "WFMU DRUMMER",
    city: "NEW YORK, USA",
    country: "US",
    region: "namerica",
    url: "https://wfmu.org/",
    streams: ["https://stream0.wfmu.org/drummer"],
  },
  wfmusheena: {
    id: "wfmusheena",
    name: "WFMU SHEENA'S",
    city: "NEW YORK, USA",
    country: "US",
    region: "namerica",
    url: "https://wfmu.org/",
    streams: ["https://stream0.wfmu.org/sheena"],
  },
  kxlu: {
    id: "kxlu",
    name: "KXLU 88.9",
    city: "LOS ANGELES, USA",
    country: "US",
    region: "namerica",
    url: "https://kxlu.com/",
    streams: ["https://kxlu.streamguys1.com/kxlu-hi"],
  },
  kalx: {
    id: "kalx",
    name: "KALX 90.7",
    city: "BERKELEY, USA",
    country: "US",
    region: "namerica",
    url: "https://www.kalx.berkeley.edu/",
    streams: ["https://stream.kalx.berkeley.edu:8443/kalx-128.mp3"],
  },
  wprb: {
    id: "wprb",
    name: "WPRB 103.3",
    city: "PRINCETON, USA",
    country: "US",
    region: "namerica",
    url: "https://wprb.com/",
    streams: ["https://wprb.streamguys1.com/listen.mp3"],
  },
  cjsw: {
    id: "cjsw",
    name: "CJSW 90.9",
    city: "CALGARY, CANADA",
    country: "CA",
    region: "namerica",
    url: "https://cjsw.com/",
    streams: ["https://cjsw.leanstream.co/CJSWFM-MP3"],
  },
  n10as: {
    id: "n10as",
    name: "N10.AS RADIO",
    city: "MONTREAL, CANADA",
    country: "CA",
    region: "namerica",
    url: "https://n10.as/",
    streams: ["https://n10as.radiocult.fm/stream"],
  },
  kcrw: {
    id: "kcrw",
    name: "KCRW ECLECTIC24",
    city: "LOS ANGELES, USA",
    country: "US",
    region: "namerica",
    url: "https://www.kcrw.com/",
    streams: ["https://streams.kcrw.com/e24_mp3"],
  },
  somagroove: {
    id: "somagroove",
    name: "SOMAFM GROOVE",
    city: "SAN FRANCISCO, USA",
    country: "US",
    region: "namerica",
    url: "https://somafm.com/groovesalad/",
    streams: ["https://ice1.somafm.com/groovesalad-128-mp3"],
  },
  somalush: {
    id: "somalush",
    name: "SOMAFM LUSH",
    city: "SAN FRANCISCO, USA",
    country: "US",
    region: "namerica",
    url: "https://somafm.com/lush/",
    streams: ["https://ice1.somafm.com/lush-128-mp3"],
  },
  // NTS Infinite Mixtapes feature shows from around the world.
  "nts-poolside": {
    id: "nts-poolside",
    name: "NTS POOLSIDE",
    city: "WORLDWIDE",
    country: "GB",
    region: "worldwide",
    url: "https://www.nts.live/infinite-mixtapes/mixtapes/poolside",
    streams: ["https://stream-mixtape-geo.ntslive.net/mixtape4"],
  },
  "nts-slow-focus": {
    id: "nts-slow-focus",
    name: "NTS SLOW FOCUS",
    city: "WORLDWIDE",
    country: "GB",
    region: "worldwide",
    url: "https://www.nts.live/infinite-mixtapes/mixtapes/slow-focus",
    streams: ["https://stream-mixtape-geo.ntslive.net/mixtape"],
  },
  "nts-low-key": {
    id: "nts-low-key",
    name: "NTS LOW KEY",
    city: "WORLDWIDE",
    country: "GB",
    region: "worldwide",
    url: "https://www.nts.live/infinite-mixtapes/mixtapes/100-percent-hip-hop",
    streams: ["https://stream-mixtape-geo.ntslive.net/mixtape2"],
  },
  "nts-memory-lane": {
    id: "nts-memory-lane",
    name: "NTS MEMORY LANE",
    city: "WORLDWIDE",
    country: "GB",
    region: "worldwide",
    url: "https://www.nts.live/infinite-mixtapes/mixtapes/memory-lane",
    streams: ["https://stream-mixtape-geo.ntslive.net/mixtape6"],
  },
  "nts-4-to-the-floor": {
    id: "nts-4-to-the-floor",
    name: "NTS 4 TO THE FLOOR",
    city: "WORLDWIDE",
    country: "GB",
    region: "worldwide",
    url: "https://www.nts.live/infinite-mixtapes/mixtapes/4-to-the-floor",
    streams: ["https://stream-mixtape-geo.ntslive.net/mixtape5"],
  },
  "nts-island-time": {
    id: "nts-island-time",
    name: "NTS ISLAND TIME",
    city: "WORLDWIDE",
    country: "GB",
    region: "worldwide",
    url: "https://www.nts.live/infinite-mixtapes/mixtapes/island-time",
    streams: ["https://stream-mixtape-geo.ntslive.net/mixtape21"],
  },
  "nts-the-tube": {
    id: "nts-the-tube",
    name: "NTS THE TUBE",
    city: "WORLDWIDE",
    country: "GB",
    region: "worldwide",
    url: "https://www.nts.live/infinite-mixtapes/mixtapes/the-tube",
    streams: ["https://stream-mixtape-geo.ntslive.net/mixtape26"],
  },
  "nts-sheet-music": {
    id: "nts-sheet-music",
    name: "NTS SHEET MUSIC",
    city: "WORLDWIDE",
    country: "GB",
    region: "worldwide",
    url: "https://www.nts.live/infinite-mixtapes/mixtapes/sheet-music",
    streams: ["https://stream-mixtape-geo.ntslive.net/mixtape35"],
  },
  "nts-feelings": {
    id: "nts-feelings",
    name: "NTS FEELINGS",
    city: "WORLDWIDE",
    country: "GB",
    region: "worldwide",
    url: "https://www.nts.live/infinite-mixtapes/mixtapes/feelings",
    streams: ["https://stream-mixtape-geo.ntslive.net/mixtape27"],
  },
  "nts-expansions": {
    id: "nts-expansions",
    name: "NTS EXPANSIONS",
    city: "WORLDWIDE",
    country: "GB",
    region: "worldwide",
    url: "https://www.nts.live/infinite-mixtapes/mixtapes/expansions",
    streams: ["https://stream-mixtape-geo.ntslive.net/mixtape3"],
  },
  "nts-rap-house": {
    id: "nts-rap-house",
    name: "NTS RAP HOUSE",
    city: "WORLDWIDE",
    country: "GB",
    region: "worldwide",
    url: "https://www.nts.live/infinite-mixtapes/mixtapes/rap-house",
    streams: ["https://stream-mixtape-geo.ntslive.net/mixtape22"],
  },
  "nts-labyrinth": {
    id: "nts-labyrinth",
    name: "NTS LABYRINTH",
    city: "WORLDWIDE",
    country: "GB",
    region: "worldwide",
    url: "https://www.nts.live/infinite-mixtapes/mixtapes/labyrinth",
    streams: ["https://stream-mixtape-geo.ntslive.net/mixtape31"],
  },
  "nts-sweat": {
    id: "nts-sweat",
    name: "NTS SWEAT",
    city: "WORLDWIDE",
    country: "GB",
    region: "worldwide",
    url: "https://www.nts.live/infinite-mixtapes/mixtapes/sweat",
    streams: ["https://stream-mixtape-geo.ntslive.net/mixtape24"],
  },
  "nts-otaku": {
    id: "nts-otaku",
    name: "NTS OTAKU",
    city: "WORLDWIDE",
    country: "GB",
    region: "worldwide",
    url: "https://www.nts.live/infinite-mixtapes/mixtapes/otaku",
    streams: ["https://stream-mixtape-geo.ntslive.net/mixtape36"],
  },
  "nts-the-pit": {
    id: "nts-the-pit",
    name: "NTS THE PIT",
    city: "WORLDWIDE",
    country: "GB",
    region: "worldwide",
    url: "https://www.nts.live/infinite-mixtapes/mixtapes/the-pit",
    streams: ["https://stream-mixtape-geo.ntslive.net/mixtape34"],
  },
  "nts-field-recordings": {
    id: "nts-field-recordings",
    name: "NTS FIELD RECORDINGS",
    city: "WORLDWIDE",
    country: "GB",
    region: "worldwide",
    url: "https://www.nts.live/infinite-mixtapes/mixtapes/field-recordings",
    streams: ["https://stream-mixtape-geo.ntslive.net/mixtape23"],
  },
};

const LEGACY_MAP = {
  drone: "alhara",
  dub: "fyah",
  punk: "wfmu",
  jazz: "kosmos",
  rap: "batida",
  club: "quantica",
  expansions: "kosmos",
  lowkey: "citypop",
  poolside: "raheem",
  slowfocus: "alhara",
  islandtime: "fyah",
  tsfjazz: "fipjazz",
  somasonic: "ubuntu",
  wfmudrummer: "wfmudrum",
};

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
  "Access-Control-Allow-Headers": "Range, Content-Type",
};

function decodeEntities(str) {
  return String(str || "")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .trim();
}

async function fetchNtsLiveShows() {
  try {
    const res = await fetch("https://www.nts.live/api/v2/live", {
      headers: { "User-Agent": "CIRKULAR-RADIO/3.0", Accept: "application/json" },
    });
    if (!res.ok) return {};
    const data = await res.json();
    const shows = {};
    for (const item of data?.results || []) {
      const ch = String(item?.channel_name || "");
      const title = decodeEntities(item?.now?.broadcast_title || "");
      const details = item?.now?.embeds?.details || {};
      const showAlias = details.show_alias || "";
      const epAlias = details.episode_alias || "";
      const showUrl = showAlias
        ? (epAlias ? `https://www.nts.live/shows/${showAlias}/episodes/${epAlias}` : `https://www.nts.live/shows/${showAlias}`)
        : "https://www.nts.live/";
      if (ch && title) shows[ch] = { title, url: showUrl };
    }
    return shows;
  } catch {
    return {};
  }
}

export async function onRequestOptions() {
  return new Response(null, { status: 204, headers: CORS_HEADERS });
}

export async function onRequestGet(context) {
  const url = new URL(context.request.url);

  if (url.searchParams.get("meta") === "1") {
    const ntsShows = await fetchNtsLiveShows();
    const list = Object.values(CHANNELS).map(({ streams, ntsChannel, ...rest }) => {
      const live = ntsChannel ? ntsShows[ntsChannel] : null;
      return {
        ...rest,
        nowPlaying: live ? live.title : null,
        nowPlayingUrl: live ? live.url : null,
      };
    });
    return new Response(JSON.stringify({ channels: list }), {
      headers: {
        ...CORS_HEADERS,
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "public, max-age=45",
      },
    });
  }

  const rawKey = (url.searchParams.get("ch") || "oroko").toLowerCase();
  const chKey = LEGACY_MAP[rawKey] || rawKey;
  const channel = CHANNELS[chKey] || CHANNELS.oroko;

  for (const streamUrl of channel.streams) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 3500);
    try {
      const upstream = await fetch(streamUrl, {
        signal: ctrl.signal,
        headers: {
          "User-Agent": "CIRKULAR-RADIO/3.0",
          Accept: "audio/mpeg, audio/*;q=0.9, */*;q=0.8",
        },
        redirect: "follow",
      });
      clearTimeout(timer);

      if (upstream.ok && upstream.body) {
        const rawType = (upstream.headers.get("content-type") || "").toLowerCase();
        // Reject dead/parked HTML or JSON error pages that return HTTP 200
        if (rawType.includes("text/html") || rawType.includes("application/json") || rawType.includes("text/plain") || rawType.includes("xml")) {
          try { upstream.body.cancel(); } catch {}
          continue;
        }
        const contentType = upstream.headers.get("content-type") || "audio/mpeg";
        return new Response(upstream.body, {
          status: 200,
          headers: {
            ...CORS_HEADERS,
            "Content-Type": contentType,
            "Cache-Control": "no-store, no-cache, must-revalidate",
            "X-Cirkular-Channel": channel.id,
          },
        });
      }
    } catch {
      clearTimeout(timer);
      // Try next fallback stream
    }
  }

  return new Response(JSON.stringify({ error: "Stream temporarily unavailable" }), {
    status: 502,
    headers: {
      ...CORS_HEADERS,
      "Content-Type": "application/json; charset=utf-8",
    },
  });
}
