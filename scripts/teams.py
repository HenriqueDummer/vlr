"""VLR tag -> (team name as on VLR, region). Tags not listed (showmatch teams) are skipped."""
_T = {
 "Americas": {"100T":"100 Thieves","C9":"Cloud9","ENVY":"ENVY","EG":"Evil Geniuses","FUR":"FURIA","G2":"G2 Esports","KRÜ":"KRÜ Esports",
   "LEV":"LEVIATÁN","LOUD":"LOUD","MIBR":"MIBR","NRG":"NRG","OPTC":"OpTic Gaming","SEN":"Sentinels","SHK":"Sharks Esports","TGRD":"The Guard",
   "V1":"Version1","VKS":"Team Vikings","XSET":"XSET","LBR":"Liberty"},
 "EMEA": {"ACE":"Acend","BBL":"BBL Esports","FNC":"FNATIC","FPX":"FunPlus Phoenix","FUT":"FUT Esports","GIA":"Giants Gaming","GX":"GIANTX","GLD":"Guild Esports",
   "GMB":"Gambit Esports","KC":"Karmine Corp","M8":"Gentle Mates","MKOI":"MAD Lions KOI","NAVI":"Natus Vincere","SUP":"SuperMassive Blaze",
   "TH":"Team Heretics","TL":"Team Liquid","VIT":"Team Vitality"},
 "Pacific": {"BME":"BOOM Esports","CR":"Crazy Raccoon","DFM":"DetonatioN FocusMe","F4Q":"F4Q","FS":"FULL SENSE","GE":"Global Esports","GEN":"Gen.G",
   "KRX":"KIWOOM DRX","NS":"Nongshim RedForce","NTH":"NORTHEPTION","NU":"NUTURN","PRX":"Paper Rex","RRQ":"Rex Regum Qeon","T1":"T1",
   "TLN":"TALON","TS":"Team Secret","VS":"Vision Strikers","X10":"X10 Esports","XIA":"XERXIA","ZETA":"ZETA DIVISION"},
 "China": {"AG":"All Gamers","ASE":"Attacking Soul Esports","BLG":"Bilibili Gaming","DRG":"Dragon Ranger Gaming","EDG":"EDward Gaming",
   "TE":"Trace Esports","WOL":"Wolves Esports","XLG":"Xi Lai Gaming"},
}
TEAMS = {tag: (name, region) for region, d in _T.items() for tag, name in d.items()}
# VLR shows one wrong tag: cNed's LOCK//IN 2023 row carries a showmatch team.
TAG_FIX = {(1188, "cned"): "NAVI"}
RENAMES = {"FiNESSE": "FNS"}  # VLR shows current nicknames; use the one fans know
CHINA_FPX_FROM = 2023  # FunPlus Phoenix was an EMEA roster until the end of 2022

def display_name(tag, name, year):
    return "DRX" if tag == "KRX" and year <= 2025 else name

# From memory, NOT on VLR stats pages: (player, first year, last year). Needs human review.
IGL_YEARS = [("boaster",2021,2026),("fns",2021,2023),("saadhak",2021,2024),("johnqt",2023,2026),("stax",2021,2025),("valyn",2023,2026),
 ("boo",2023,2026),("redgar",2021,2023),("shahzam",2021,2021),("ange1",2021,2024),("kingg",2023,2024),("vanity",2021,2023),
 ("laz",2021,2023),("haodong",2022,2025),("boostio",2023,2024),("nitr0",2021,2022),("bonecold",2021,2022),("munchkin",2024,2024),
 ("klaus",2021,2023),("ethan",2024,2026)]
def is_igl(name, year): return any(n == name.lower() and a <= year <= b for n, a, b in IGL_YEARS)
