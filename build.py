#!/usr/bin/env python3
"""KIT DESIGNA website builder.
Edit KITS / QUEUE / VOTE below, then run:  python3 build.py
Writes index.html, kit-*.html and js/kits-data.js (showroom textures).
"""
import base64, glob, html, json, os, re

ROOT = os.path.dirname(os.path.abspath(__file__))
os.chdir(ROOT)

SOCIAL = {
    'instagram': 'https://www.instagram.com/kit_designa/',
    'tiktok': 'https://www.tiktok.com/@kit.designa',
    'youtube': 'https://www.youtube.com/@kit_designa',
}

# what is being designed now + this week's queue (shown under the vote)
DESK = {'club': 'Celtic', 'day': 34}
QUEUE = [('Celtic', 34), ('Olympiacos', 35), ('Napoli', 36)]

# contact for the legal page (name + e-mail are required in CH/EU for the privacy notice)
LEGAL = dict(name='Nevio Donzé', country='Switzerland', email='donze.nevio@gmail.com')

# weekly vote. change "id" every week so the counts start fresh.
VOTE = dict(id='2026-w51', options=['Hajduk Split', 'Feyenoord', 'Rapid Wien', 'Club Brugge'])

# one entry per kit. files: assets/kits/ID.webp (cutout 904x1100, transparent),
# assets/studio/ID-studio.jpg, assets/x/ID-*.jpg (key visuals), assets/reels/ID.mp4 + ID-poster.jpg (optional)
KITS = [
    dict(id='aek', name='AEK Athens', short='AEK', day=1, color='#f2c200', league='greece', supplier='Nike', sponsor='Stoiximan',
         line='black with thin gold pinstripes, yellow cuffs, gold crest. classic aek, just sharper.'),
    dict(id='real', name='Real Madrid', short='Real', day=2, color='#e8e000', league='laliga', supplier='adidas', sponsor='Emirates',
         line='neon yellow away kit, black sleeves, three stripes on the shoulder. shot in the city at night.'),
    dict(id='france', name='France', short='France', day=3, color='#2f6bff', league='countries', supplier='Nike', sponsor='none',
         line='black and clean, tricolore on the sleeves and the hem. for the second place nobody wanted.'),
    dict(id='auxerre', name='AJ Auxerre', short='Auxerre', day=4, color='#6fb6ff', league='ligue1', supplier='Macron', sponsor='none',
         line='sky blue fading down, white stripes on one side, a brush stroke on the shoulder.'),
    dict(id='paok', name='PAOK', short='PAOK', day=5, color='#c9a24a', league='greece', supplier='Macron', sponsor='none',
         line='white with a black chest band and the double-headed eagle. gold cuffs on top.'),
    dict(id='city', name='Man City', short='City', day=6, color='#8ad0ff', league='premier', supplier='Puma', sponsor='Etihad',
         line='a pastel fade from lemon to sky blue. sunrise over the clouds, so that is where it got shot.'),
    dict(id='city-02', name='Man City Third', short='City III', day=7, color='#c79a3e', league='premier', supplier='Puma', sponsor='Etihad',
         line='the third kit. all black, gold details, one colourful stripe across the chest.'),
    dict(id='torcy', name='US Torcy', short='Torcy', day=8, color='#ff7a2f', league='national3', supplier='Puma', sponsor='none',
         line='yellow into orange into red, plus one big leaf. autumn, but as a kit.'),
    dict(id='botafogo', name='Botafogo-PB', short='Botafogo', day=9, color='#d8202a', league='seriec', supplier='Kappa', sponsor='Cimed',
         line='red and black stripes, kappa, the star in the crest. a lot of smoke.'),
    dict(id='manu', name='Man United', short='United', day=10, color='#ff5a1f', league='premier', supplier='adidas', sponsor='Snapdragon',
         line='yellow melting into red. looks like fire, so the visuals got actual fire.'),
    dict(id='schalke', name='Schalke 04', short='Schalke', day=11, color='#1f4fd8', league='bundesliga', supplier='adidas', sponsor='Beumer Group',
         line='white with blue sleeves, a big s04 down the side, sponsor in the blue band.'),
    dict(id='bvb', name='Borussia Dortmund', short='Dortmund', day=12, color='#ffd400', league='bundesliga', supplier='Puma', sponsor='Vodafone',
         line='yellow and white diagonal stripes, black accents. loud like the südtribüne.'),
    dict(id='juve', name='Juventus', short='Juve', day=13, color='#ff7ad1', league='seriea', supplier='adidas', sponsor='Jeep',
         line='pink zebra waves, black details, the j clean on the chest. yes or no?'),
    dict(id='besiktas', name='Beşiktaş', short='Beşiktaş', day=14, color='#d9902e', league='superlig', supplier='Nike', sponsor='none',
         line='black with an eagle across the whole shirt. gold eyes, gold cuffs.'),
    dict(id='leipzig', name='RB Leipzig', short='Leipzig', day=15, color='#5fb8ff', league='bundesliga', supplier='Puma', sponsor='Red Bull',
         line='diagonal split in sky blue and white, the bull big on the chest, the crest small and clean.'),
    dict(id='fortaleza', name='Fortaleza', short='Fortaleza', day=17, color='#d8232a', league='serieb', supplier='none', sponsor='none',
         line='white with a red and blue v running down to the hem. clean, nothing on the chest.'),
    dict(id='st-pauli', name='FC St. Pauli', short='St. Pauli', day=18, color='#7a4a2a', league='bundesliga2', supplier='Puma', sponsor='congstar',
         line='brown and white, with the church from the crest drawn across the front.'),
    dict(id='persebaya', name='Persebaya', short='Persebaya', day=19, color='#1fa36a', league='indonesia', supplier='none', sponsor='Kapal Api, Indomie',
         line='green water texture all over, kapal api on the chest, indomie up top.'),
    dict(id='lens', name='RC Lens', short='Lens', day=20, color='#d42a1f', league='ligue1', supplier='adidas', sponsor='Auchan',
         line='red with a yellow sash coming down from the shoulder.'),
    dict(id='bahia', name='EC Bahia', short='Bahia', day=21, color='#2f6bff', league='seriea_br', supplier='Puma', sponsor='none',
         line='black on top, then red and white stripes melting out of it.'),
    dict(id='vitoria', name='Vitória SC', short='Vitória', day=22, color='#d6d6d6', league='portugal', supplier='hummel', sponsor='none',
         line='black shirt, white dots spilling down from a clean chest band.'),
    dict(id='partizan', name='Partizan', short='Partizan', day=23, color='#e3262b', league='serbia', supplier='Kappa', sponsor='none',
         line='black, with red smoke and a star burning through it.'),
    dict(id='union', name='Union Berlin', short='Union', day=24, color='#e2001a', league='bundesliga', supplier='adidas', sponsor='raisin',
         line='scratched black fading into red at the hem, yellow cuffs.'),
    dict(id='porto', name='FC Porto', short='Porto', day=25, color='#2f5fa8', league='portugal', supplier='New Balance', sponsor='Betano',
         line='blue satin glow, with the dragon rising out of the light at the bottom.'),
    dict(id='kaiserslautern', name='1. FC Kaiserslautern', short='Kaiserslautern', day=26, color='#e1251b', league='bundesliga2', supplier='Castore', sponsor='NovoLine',
         line='black, scribbled over in red until it looks like the betze at night.'),
    dict(id='rayo', name='Rayo Vallecano', short='Rayo', day=27, color='#e30613', league='laliga', supplier='umbro', sponsor='Digi',
         line='white, with little red lightning bolts raining down at an angle, gold trim.'),
    dict(id='sporting', name='Sporting CP', short='Sporting', day=29, color='#00a651', league='portugal', supplier='Nike', sponsor='Betano',
         line='black smoke, a silver lion climbing up from the hem, green cuffs.'),
    dict(id='dinamo', name='Dinamo Zagreb', short='Dinamo', day=30, color='#c9a24a', league='croatia', supplier='Castore', sponsor='Favbet',
         line='black checkerboard, thin gold piping, zagreb 1945 across the hem.'),
    dict(id='frankfurt', name='Eintracht Frankfurt', short='Frankfurt', day=31, color='#e1000f', league='bundesliga', supplier='adidas', sponsor='indeed',
         line='white, with red veins running all over it like a heat map, black trim.'),
    dict(id='benfica', name='SL Benfica', short='Benfica', day=32, color='#e2001a', league='portugal', supplier='adidas', sponsor='none',
         line='red, with white light rays bursting out of the crest. a nod to the estádio da luz.'),
    dict(id='hajduk-split', name='HNK Hajduk Split', short='Hajduk', day=33, color='#2440c8', league='croatia', supplier='adidas', sponsor='none',
         line='blue and white checks waving like a flag, falling into the red šahovnica at the hem. old-school trefoil.'),
]

LEAGUES = [('all', 'all'), ('bundesliga', 'Bundesliga'), ('bundesliga2', '2. Bundesliga'), ('premier', 'Premier League'), ('laliga', 'LaLiga'), ('seriea', 'Serie A'),
           ('ligue1', 'Ligue 1'), ('superlig', 'Süper Lig'), ('greece', 'Super League Greece'), ('seriea_br', 'Brasileirão Série A'), ('serieb', 'Brasileirão Série B'), ('seriec', 'Brasileirão Série C'),
           ('portugal', 'Liga Portugal'), ('serbia', 'Serbian SuperLiga'), ('croatia', 'SuperSport HNL'), ('indonesia', 'Super League Indonesia'),
           ('national3', 'National 3'), ('countries', 'countries')]
LEAGUE_NAME = dict(LEAGUES)

for k in KITS:
    k['visuals'] = sorted((p for p in glob.glob('assets/x/%s-*.jpg' % k['id'])
                           if re.fullmatch(re.escape(k['id']) + r'-(\d+|neon-\d|ice|can)\.jpg', os.path.basename(p))),
                          key=lambda p: (len(p), p))
    k['reel'] = os.path.exists('assets/reels/%s.mp4' % k['id'])
    k['page'] = 'kit-%s.html' % k['id']
    k['dd'] = '%02d' % k['day']

E = html.escape
TOTAL = len(KITS)
REELS = sum(1 for k in KITS if k['reel'])




SITE = 'https://kitdesigna.github.io/'


def head(title, desc, path='', image='assets/og.jpg', ld=None, og_type='website'):
    import json as _json
    url = SITE + path
    img = SITE + image
    ld_html = ''
    if ld:
        ld_html = '<script type="application/ld+json">' + _json.dumps(ld, ensure_ascii=False) + '</script>\n'
    return f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="p:domain_verify" content="2fdbddffa27d0cec1c9fa4a7f0051b46"/>
<title>{E(title)}</title>
<meta name="claude:search" content="Portfolio website for KIT DESIGNA, a designer of concept football kits. Dark one-pager with the latest kits, a 3D jersey rail, a kit wall, a weekly club vote, club requests, free phone wallpapers and a page per kit with rating, mockup and reel.">
<meta name="description" content="{E(desc)}">
<link rel="canonical" href="{url}">
<meta name="robots" content="index, follow, max-image-preview:large">
<meta property="og:site_name" content="KIT DESIGNA">
<meta property="og:type" content="{og_type}">
<meta property="og:url" content="{url}">
<meta property="og:title" content="{E(title)}">
<meta property="og:description" content="{E(desc)}">
<meta property="og:image" content="{img}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{E(title)}">
<meta name="twitter:description" content="{E(desc)}">
<meta name="twitter:image" content="{img}">
<meta name="theme-color" content="#0a0a0a">
<link rel="icon" href="assets/favicon.svg" type="image/svg+xml">
<link rel="preload" href="assets/fonts/fraunces-latin-full-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="css/style.css">
<script data-goatcounter="https://kitdesigna.goatcounter.com/count" async src="js/vendor/count.js"></script>
{ld_html}</head>
'''


def home_ld():
    return [
        {'@context': 'https://schema.org', '@type': 'WebSite', 'name': 'KIT DESIGNA', 'url': SITE,
         'description': 'concept football kits, a new one most days'},
        {'@context': 'https://schema.org', '@type': 'Organization', 'name': 'KIT DESIGNA', 'url': SITE,
         'logo': SITE + 'assets/og.jpg', 'sameAs': list(SOCIAL.values())},
        {'@context': 'https://schema.org', '@type': 'ItemList', 'name': 'concept football kits',
         'itemListElement': [{'@type': 'ListItem', 'position': i + 1, 'url': SITE + k['page'], 'name': k['name'] + ' concept kit'}
                             for i, k in enumerate(sorted(KITS, key=lambda k: -k['day']))]},
    ]


def kit_ld(k):
    return [
        {'@context': 'https://schema.org', '@type': 'VisualArtwork', 'name': k['name'] + ' concept kit',
         'artform': 'football kit design', 'url': SITE + k['page'],
         'image': [SITE + 'assets/kits/%s.webp' % k['id'], SITE + 'assets/wallpapers/%s.jpg' % k['id']],
         'description': k['line'], 'creator': {'@type': 'Organization', 'name': 'KIT DESIGNA', 'url': SITE},
         'about': {'@type': 'SportsTeam', 'name': k['name'], 'sport': 'Football'}},
        {'@context': 'https://schema.org', '@type': 'BreadcrumbList', 'itemListElement': [
            {'@type': 'ListItem', 'position': 1, 'name': 'kits', 'item': SITE + '#kits'},
            {'@type': 'ListItem', 'position': 2, 'name': k['name'], 'item': SITE + k['page']}]},
    ]


def sitemap():
    import datetime, os
    def lm(f):
        return datetime.date.fromtimestamp(os.path.getmtime(f)).isoformat() if os.path.exists(f) else datetime.date.today().isoformat()
    urls = [(SITE, 'daily', '1.0', datetime.date.today().isoformat())]
    for k in sorted(KITS, key=lambda k: -k['day']):
        urls.append((SITE + k['page'], 'monthly', '0.8', lm('assets/kits/%s.webp' % k['id'])))
    urls.append((SITE + 'legal.html', 'yearly', '0.2', lm('legal.html')))
    out = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">']
    for u, cf, pr, d in urls:
        out.append(f'  <url><loc>{u}</loc><lastmod>{d}</lastmod><changefreq>{cf}</changefreq><priority>{pr}</priority>')
        if u.endswith('.html') and 'legal' not in u:
            kid = [k for k in KITS if SITE + k['page'] == u][0]['id']
            out.append(f'    <image:image><image:loc>{SITE}assets/wallpapers/{kid}.jpg</image:loc></image:image>')
        out.append('  </url>')
    out.append('</urlset>')
    return '\n'.join(out) + '\n'


def logo_svg(cls='kd-logo'):
    return f'''<span class="{cls}" aria-label="Kit Designa"><span class="{cls}__kit">KIT</span><span class="{cls}__des">DESIGNA</span></span>'''


def chrome(home=True):
    pre = '' if home else 'index.html'
    return f'''<canvas class="kd-bgliquid" data-liquid data-liquid-tint data-liquid-fixed data-liquid-quality=".6" data-liquid-dim=".2" data-liquid-scale="1.7" aria-hidden="true"></canvas>
<div class="kd-curtain" id="curtain" aria-hidden="true">{logo_svg('kd-clogo')}</div>
<header class="kd-top">
  <a class="kd-top__logo" href="{pre or '#top'}">{logo_svg()}</a>
  <nav class="kd-top__nav" aria-label="Main"><a href="{pre}#kits">kits</a><a href="{pre}#wallpapers">wallpapers</a><a href="{pre}#vote">vote</a></nav>
  <button class="kd-burger" id="burger" aria-label="Open menu" aria-expanded="false"><span></span><span></span></button>
</header>
<nav class="kd-menu" id="menu" aria-label="Menu" data-liquid-host>
  <canvas class="kd-menu__gl" data-liquid data-liquid-dim=".42" data-liquid-scale="1.3" data-liquid-when="menu" aria-hidden="true"></canvas>
  <ul class="kd-menu__list">
    <li><a href="{pre}#kits">kits</a></li>
    <li><a href="{pre}#wallpapers">wallpapers</a></li>
    <li><a href="{pre}#vote">vote</a></li>
  </ul>
  <div class="kd-menu__foot">
    <a href="{SOCIAL['instagram']}" target="_blank" rel="noopener">instagram</a>
    <a href="{SOCIAL['tiktok']}" target="_blank" rel="noopener">tiktok</a>
    <a href="{SOCIAL['youtube']}" target="_blank" rel="noopener">youtube</a>
  </div>
</nav>
'''


def lightboxes():
    return '''<div class="kd-lb" id="lightbox" aria-hidden="true">
  <button class="kd-lb__close" id="lbClose" aria-label="Close">×</button>
  <button class="kd-lb__prev" id="lbPrev" aria-label="Previous">←</button>
  <figure class="kd-lb__fig"><img id="lbImg" alt=""><video id="lbVid" playsinline controls></video><figcaption id="lbCap"></figcaption></figure>
  <button class="kd-lb__next" id="lbNext" aria-label="Next">→</button>
</div>
'''


def footer():
    return f'''<footer class="kd-foot" data-liquid-host>
  <canvas class="kd-foot__gl" data-liquid data-liquid-text="KIT DESIGNA" data-liquid-dim=".3" data-liquid-y=".87" aria-hidden="true"></canvas>
  <p class="kd-foot__word" aria-hidden="true">KIT DESIGNA</p>
  <div class="kd-foot__inner">
    <a class="kd-foot__cta" href="index.html#vote">your club<br>could be next.</a>
    <div class="kd-foot__cols">
      <div><h3>menu</h3><a href="index.html#kits">kits</a><a href="index.html#wallpapers">wallpapers</a><a href="index.html#vote">vote</a></div>
      <div><h3>follow</h3><a href="{SOCIAL['instagram']}" target="_blank" rel="noopener">instagram</a><a href="{SOCIAL['tiktok']}" target="_blank" rel="noopener">tiktok</a><a href="{SOCIAL['youtube']}" target="_blank" rel="noopener">youtube</a></div>
      <div><h3>now</h3><span>day {DESK['day']}</span><span>{E(DESK['club'])} on the desk</span><span><span data-clock>--:--</span> in switzerland</span></div>
    </div>
  </div>
  <p class="kd-foot__copy">© 2026 KIT DESIGNA · fan concepts, not affiliated with any club or brand · <a href="legal.html">legal &amp; privacy</a></p>
</footer>
'''


SCRIPTS = '''<script src="js/vendor/gsap.min.js"></script>
<script src="js/vendor/ScrollTrigger.min.js"></script>
<script src="js/vendor/lenis.min.js"></script>
<script src="js/config.js?v=6"></script>
<script src="js/live.js?v=6"></script>
<script src="js/liquid.js?v=6"></script>
'''


def kit_card(k):
    return f'''<a class="kd-kit" href="{k['page']}" data-league="{k['league']}" data-kit="{k['id']}" style="--kc:{k['color']}"><img src="assets/kits/{k['id']}.webp" alt="{E(k['name'])} concept kit" draggable="false" width="904" height="1100" loading="lazy" decoding="async"><span class="kd-kit__name"><span>{E(k['name'])}</span><span class="kd-kit__score" data-score="{k['id']}"></span></span></a>'''


def latest_cards():
    """newest first, kits with a reel get a play card next to them"""
    out = []
    for k in sorted(KITS, key=lambda k: -k['day']):
        out.append(f'''<a class="kd-card kd-card--kit" style="--kc:{k['color']}" href="{k['page']}">
      <img src="assets/kits/{k['id']}.webp" alt="{E(k['name'])} concept kit" loading="lazy" width="904" height="1100">
      <span class="kd-card__meta"><b>{E(k['name'])}</b><span>day {k['day']}</span></span></a>''')
        if k['reel'] and len(out) < 14:
            out.append(f'''<button class="kd-card kd-card--reel" data-video="assets/reels/{k['id']}.mp4" data-cap="{E(k['name'])}" aria-label="play the {E(k['name'])} reel">
      <img src="assets/reels/{k['id']}-poster.jpg" alt="" loading="lazy"><span class="kd-play">play</span></button>''')
    return '\n    '.join(out)


def hero_classic():
    return f'''<section class="kd-hero" id="hero">
  <div class="kd-hero__bg"><img src="assets/hero.jpg" alt="" fetchpriority="high"></div>
  <div class="kd-hero__light" aria-hidden="true"></div>
  <canvas class="kd-hero__dust" id="dust" aria-hidden="true"></canvas>
  <div class="kd-hero__inner">
    <h1 class="kd-hero__title">Kit Designa</h1>
    <nav class="kd-hero__nav" aria-label="Sections"><a href="#kits">kits</a><a href="#wallpapers">wallpapers</a><a href="#vote">vote</a></nav>
  </div>
  <p class="kd-hero__tag">designing kits until a club uses one. day {DESK['day']}.</p>
  <a class="kd-scroll" href="#kits" aria-label="scroll down"><i></i></a>
</section>'''


def hero_liquid():
    return f'''<section class="kd-hero kd-hero--liquid" id="hero" data-liquid-host>
  <canvas class="kd-hero__gl" data-liquid data-liquid-scale="1.25" data-liquid-dim=".62" aria-hidden="true"></canvas>
  <h1 class="kd-sr">KIT DESIGNA, concept football kits</h1>
  <canvas class="kd-hero__txt" data-liquid data-liquid-textonly data-liquid-scale="1.25" data-liquid-text="KIT DESIGNA" data-liquid-y=".955" aria-hidden="true"></canvas>
  <p class="kd-hero__mega" aria-hidden="true">KIT DESIGNA</p>
  <div class="kd-hero__kit"><img src="assets/kitdesigna-kit.webp" alt="the kit designa kit, black with liquid silver" width="1300" height="1580" fetchpriority="high"></div>
  <p class="kd-hero__intro">concept football kits for clubs that never asked. a new one most days.<br><span>day {DESK['day']}</span></p>
  <a class="kd-scroll" href="#kits" aria-label="scroll down"><i></i></a>
</section>'''


def index(variant=False):
    wall = '\n        '.join(kit_card(k) for k in KITS)
    chips = ''.join(f'<button class="kd-chip{" is-on" if v == "all" else ""}" data-filter="{v}">{l}</button>' for v, l in LEAGUES)
    queue = ''.join(f'<li><b>{E(c)}</b><span>day {d}</span></li>' for c, d in QUEUE)
    opts = ''.join(f'<button class="kd-opt" data-option="{E(o)}"><span class="kd-opt__bar"></span><span class="kd-opt__name">{E(o)}</span><span class="kd-opt__pct"></span></button>' for o in VOTE['options'])
    walls = ''.join(f'''<a class="kd-wp" href="assets/wallpapers/{k['id']}.jpg" download="kitdesigna-{k['id']}-wallpaper.jpg" style="--kc:{k['color']}"><img src="assets/wallpapers/{k['id']}-thumb.jpg" alt="{E(k['name'])} phone wallpaper" loading="lazy" width="360" height="780"><span>{E(k['name'])}<i>download</i></span></a>''' for k in sorted(KITS, key=lambda k: -k['day']))
    HERO = hero_liquid() if variant else hero_classic()
    return head('KIT DESIGNA · concept football kits, designing kits until a club uses one',
                'concept football kits by kit designa. a new one most days, a weekly club vote and free phone wallpapers.',
                path='', ld=home_ld()) + f'''<body class="kd-page kd-liquid is-loading" id="top">
<div class="kd-loader" id="loader" aria-hidden="true"><canvas class="kd-loader__gl" data-liquid data-liquid-dim="1" data-liquid-scale="1.2"></canvas>{logo_svg('kd-llogo')}<span class="kd-loader__pct" id="pct">0%</span></div>
{chrome()}
<main>

{HERO}

<section class="kd-kits" id="kits">
  <div class="kd-head"><h2>all kits</h2><p>drag the rail, tap a shirt to open it.</p></div>
  <div class="kd-showroom" id="showroom">
    <div class="kd-showroom__stage" data-liquid-host>
      <canvas id="showroomGL"></canvas>
      <div class="kd-showroom__ui">
        <div class="kd-showroom__label"><span id="srIdx">1 / {TOTAL}</span><b id="srName">{E(KITS[0]['name'])}</b><span id="srDay">day 1</span></div>
        <div class="kd-showroom__ctrl"><button id="srPrev" aria-label="previous kit">←</button><button id="srNext" aria-label="next kit">→</button></div>
      </div>
    </div>
  </div>
  <div class="kd-wall">
    <div class="kd-wall__head"><div class="kd-chips" id="chips">{chips}</div></div>
    <div class="kd-wall__scroll" id="kitscroll"><div class="kd-wall__row" id="kitrow">
        {wall}
    </div></div>
  </div>
</section>

<section class="kd-walls" id="wallpapers">
  <div class="kd-head"><h2>free wallpapers</h2><p>every kit as a phone wallpaper. tap to download, no sign-up.</p></div>
  <div class="kd-walls__grid" id="wallGrid">{walls}</div>
  <div class="kd-walls__more"><button class="kd-more" id="wallMore" hidden>load more</button></div>
</section>

<section class="kd-vote" id="vote">
  <div class="kd-vote__inner">
    <div class="kd-panel kd-vote__poll">
      <p class="kd-eyebrow">weekly vote</p>
      <h2>which club next?</h2>
      <p class="kd-panel__sub">one vote per person. the winner gets designed next week.</p>
      <div class="kd-poll" id="poll" data-poll="{E(VOTE['id'])}">{opts}</div>
      <p class="kd-note" id="pollNote"></p>
    </div>
    <div class="kd-vote__side">
      <div class="kd-panel">
        <p class="kd-eyebrow">request</p>
        <h3>your club isn't in the vote?</h3>
        <form class="kd-req" id="reqForm" autocomplete="off">
          <label class="kd-sr" for="reqClub">club name</label>
          <input id="reqClub" name="club" placeholder="type a club" maxlength="40" required>
          <button type="submit">send</button>
        </form>
        <p class="kd-note" id="reqNote"></p>
      </div>
      <div class="kd-vote__lists">
        <div class="kd-panel kd-top5"><p class="kd-eyebrow">most requested</p><ol id="reqTop"><li class="kd-muted">no requests yet</li></ol></div>
        <div class="kd-panel kd-queue"><p class="kd-eyebrow">this week</p><ul>{queue}</ul></div>
      </div>
    </div>
  </div>
</section>

<section class="kd-about" id="about">
  <p>one guy, photoshop and a new kit most days. no club asked for any of these. the counter keeps going until one does.</p>
</section>

</main>
{footer()}
{lightboxes()}
{SCRIPTS}<script src="js/vendor/three.min.js"></script>
<script src="js/kits-data.js"></script>
<script src="js/main.js?v=6"></script>
<script src="js/showroom.js?v=6"></script>
</body>
</html>
'''


def kit_page(i, k):
    nxt = KITS[(i + 1) % len(KITS)]
    vis = ''.join(f'<figure class="kd-fig"><img src="{p}" alt="{E(k["name"])} key visual" loading="lazy"></figure>' for p in k['visuals'])
    reel = (f'<div class="kd-kstage__reel"><video src="assets/reels/{k["id"]}.mp4" poster="assets/reels/{k["id"]}-poster.jpg" muted loop playsinline preload="none" data-autoplay></video></div>'
            if k['reel'] else '')
    stars = ''.join(f'<button data-v="{n}" aria-label="rate {n} out of 10">{n}</button>' for n in range(1, 11))
    return head(f'{k["name"]} concept kit (day {k["day"]}) · KIT DESIGNA',
                f'{k["name"]} concept football kit by kit designa, day {k["day"]}. {k["line"]} {LEAGUE_NAME.get(k["league"], "")}, {k["supplier"]}.',
                path=k['page'], image=f'assets/reels/{k["id"]}-poster.jpg', ld=kit_ld(k), og_type='article') + f'''<body class="kd-page kd-liquid kd-kitpage">
{chrome(False)}
<main id="top">
  <a class="kd-back" href="index.html#kits"><span>←</span> all kits</a>
  <section class="kd-phero" style="--kc:{k['color']}">
    <p class="kd-muted">concept kit · day {k['day']}</p>
    <h1 class="kd-phero__title">{E(k['name'])}</h1>
    <div class="kd-phero__row">
      <p class="kd-phero__intro">{E(k['line'])}</p>
      <dl class="kd-spec"><dt>league</dt><dd>{E(LEAGUE_NAME[k['league']])}</dd><dt>supplier</dt><dd>{E(k['supplier'])}</dd><dt>sponsor</dt><dd>{E(k['sponsor'])}</dd><dt>made in</dt><dd>photoshop</dd></dl>
    </div>
  </section>
  <div class="kd-pbody">
    <section class="kd-kstage{'' if k['reel'] else ' kd-kstage--solo'}" style="--kc:{k['color']}" data-liquid-host>
      <canvas class="kd-kstage__gl" data-liquid data-liquid-dim=".5" data-liquid-scale="1.1" aria-hidden="true"></canvas>
      <span class="kd-kstage__glow"></span>
      <div class="kd-kstage__cut"><img src="assets/kits/{k['id']}.webp" alt="{E(k['name'])} concept kit" width="904" height="1100"></div>
      {reel}
    </section>
    {'<div class="kd-pgrid">' + vis + '</div>' if vis else ''}
    <section class="kd-watch" style="--kc:{k['color']}">
      <h2>watch it</h2>
      <div class="kd-watch__links"><a href="{k.get('ig', SOCIAL['instagram'])}" target="_blank" rel="noopener"><b>instagram</b><span>reel</span></a><a href="{k.get('tt', SOCIAL['tiktok'])}" target="_blank" rel="noopener"><b>tiktok</b><span>video</span></a><a href="{k.get('yt', SOCIAL['youtube'] + '/shorts')}" target="_blank" rel="noopener"><b>youtube</b><span>short</span></a></div>
    </section>
    <section class="kd-rate" data-kit="{k['id']}">
      <div><h2>rate it</h2><p class="kd-rate__avg" id="rateAvg">no ratings yet</p></div>
      <div class="kd-rate__btns" id="rateBtns">{stars}</div>
      <p class="kd-note" id="rateNote"></p>
    </section>
    <a class="kd-wpdl" href="assets/wallpapers/{k['id']}.jpg" download="kitdesigna-{k['id']}-wallpaper.jpg"><img src="assets/wallpapers/{k['id']}-thumb.jpg" alt="{E(k['name'])} concept kit phone wallpaper" width="360" height="780" loading="lazy"><span><b>get it as a wallpaper</b>free, 1179×2556, tap to download</span></a>
    <p class="kd-disc">fan concept. not an official product of the club or the brands.</p>
  </div>
  <a class="kd-nextkit" href="{nxt['page']}" style="--kc:{nxt['color']}">
    <span class="kd-muted">next kit</span>
    <span class="kd-nextkit__title">{E(nxt['name'])} →</span>
  </a>
</main>
{footer()}
{lightboxes()}
{SCRIPTS}<script src="js/main.js?v=6"></script>
</body>
</html>
'''


def hanger_in_neck(im):
    """black hanger shoulders inside the collar, like in the reels (all kits share the same template neck)"""
    import numpy as np
    from PIL import Image
    a = np.array(im).astype(np.float32)
    # inner edge of the front collar, measured on the template (x -> y, 904px wide cutout)
    bx = np.array([338, 340, 355, 370, 385, 400, 415, 430, 445, 460, 475, 490, 505, 520, 535, 550, 565, 568], np.float32)
    by = np.array([20, 26, 48, 60, 68, 73, 77, 79, 81, 82, 80, 79, 76, 70, 63, 51, 29, 22], np.float32)
    H, W = a.shape[:2]
    S = 4  # supersample for clean edges
    ys, xs = np.mgrid[0:120 * S, 330 * S:575 * S].astype(np.float32) / S
    B = np.interp(xs, bx, by) + 1.5
    c = (xs - 452) / 118.0
    thick = 26 * np.clip(1 - np.abs(c) ** 3.2, 0, 1)
    T = B - thick
    inside = (ys >= T) & (ys <= B) & (thick > 1)
    m = inside.astype(np.float32).reshape(120, S, 245, S).mean((1, 3))
    depth = np.clip((ys - T) / np.maximum(thick, 1), 0, 1).reshape(120, S, 245, S).mean((1, 3))
    top_hl = (np.abs(ys - T) < 1.6) & (thick > 1)
    hl = top_hl.astype(np.float32).reshape(120, S, 245, S).mean((1, 3))
    shade = (np.clip((T - ys) / 7, 0, 1) * (np.clip(1 - (T - ys) / 7, 0, 1)) * (thick > 1)).reshape(120, S, 245, S).mean((1, 3))
    reg = a[0:120, 330:575, :3]
    reg *= (1 - 0.35 * shade)[..., None]                        # soft shadow on the inner neck above it
    plastic = 22 + 26 * (1 - depth) ** 2                        # black plastic, a touch lighter at the top
    col = plastic[..., None] * np.array([1.0, 1.0, 1.08])
    col = col * (1 - hl[..., None]) + np.array([92, 92, 100]) * hl[..., None]
    reg[:] = reg * (1 - m[..., None]) + col * m[..., None]
    # the wire runs from the middle of the plate up out of the neck
    xs1 = np.arange(575 - 330)
    wire = np.clip(1.6 - np.abs(xs1 + 330 - 452), 0, 1)[None, :] * (np.arange(120)[:, None] <= 82 - 26)
    reg[:] = reg * (1 - wire[..., None]) + np.array([24, 24, 28]) * wire[..., None]
    a[0:120, 330:575, :3] = reg
    a[0:60, 449:456, 3] = np.maximum(a[0:60, 449:456, 3], 255 * (np.abs(np.arange(449, 456) - 452) < 2)[None, :])
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))


def texture(kid):
    """small webp for the 3D texture (keeps js/kits-data.js light)"""
    import io
    from PIL import Image
    im = Image.open('assets/kits/%s.webp' % kid).convert('RGBA')
    im = hanger_in_neck(im)
    im = im.resize((640, round(640 * im.height / im.width)), Image.LANCZOS)
    buf = io.BytesIO(); im.save(buf, 'WEBP', quality=82, method=6)
    return buf.getvalue()


def kits_data():
    """embed cutouts as data URLs so the 3D showroom also works from file://"""
    src = open('js/_kit-height.js').read()  # window.KIT_HEIGHT + window.KIT_ASPECT
    arr = []
    for k in KITS:
        b = base64.b64encode(texture(k['id'])).decode()
        arr.append({'id': k['id'], 'name': k['name'], 'day': str(k['day']), 'color': k['color'], 'page': k['page'],
                    'src': 'data:image/webp;base64,' + b})
    return 'window.KITS=' + json.dumps(arr, ensure_ascii=False) + ';\n' + src


def legal_page():
    mail = LEGAL['email']
    contact = (f'<a href="mailto:{E(mail)}">{E(mail)}</a>' if mail
               else f'a direct message on <a href="{SOCIAL["instagram"]}" target="_blank" rel="noopener">instagram</a>')
    return head('legal & privacy · KIT DESIGNA', 'imprint, privacy notice and disclaimer of kitdesigna.github.io', path='legal.html') + f'''<body class="kd-page kd-liquid kd-legalpage">
{chrome(False)}
<main id="top" class="kd-legal">
  <a class="kd-back" href="index.html"><span>←</span> back</a>
  <h1>legal &amp; privacy</h1>
  <p class="kd-muted">last updated: december 2026</p>

  <h2>who runs this site</h2>
  <p>KIT DESIGNA is a private, non-commercial hobby project by {E(LEGAL['name'])}, {E(LEGAL['country'])}.<br>contact: {contact}</p>

  <h2>fan concepts, logos and brands</h2>
  <p>all kits on this site are unofficial fan concepts. KIT DESIGNA is not affiliated with, endorsed by or sponsored by any club, league, federation, kit supplier or sponsor shown. club names, crests, kit supplier and sponsor logos are trademarks of their respective owners and are only shown to illustrate the concept. nothing on this site is for sale.</p>
  <p>if you hold rights to something shown here and want it removed, write to the contact above and it will be taken down quickly.</p>

  <h2>wallpapers</h2>
  <p>the wallpapers are free for personal use on your own devices. please don't sell them, print them on products or re-upload them as your own.</p>

  <h2>privacy</h2>
  <p>this notice follows the Swiss Federal Act on Data Protection (revDSG) and, for visitors from the EU/EEA, the GDPR. the site uses no ads, no cookies and no tracking across sites. fonts and scripts are stored on this site itself, so no data goes to font or script services. to see how many people visit, we use GoatCounter (see below).</p>
  <h3>hosting</h3>
  <p>the site is hosted on GitHub Pages (GitHub, Inc., USA). when you open a page, GitHub processes technical data such as your IP address, browser and time of access in server logs to deliver the site and keep it secure. see the GitHub privacy statement for details. data may be processed in the USA; GitHub is certified under the EU-US and Swiss-US Data Privacy Framework.</p>
  <h3>visitor statistics</h3>
  <p>we count visits with GoatCounter (run by Martin Tournoij, Netherlands/EU), a privacy-friendly service without cookies. for each page view it stores the page, the referring site, the browser, the screen size and the country derived from your IP address. your IP address and full user agent are not stored, and visitors can't be tracked or recognised across days or sites. this is our legitimate interest in knowing which kits people look at. data is processed in the EU.</p>
  <h3>votes, ratings and club requests</h3>
  <p>if you vote, rate a kit or send a club request, only that choice (for example the club name or the score) and the time are stored in a database run by Supabase (Supabase, Inc.), hosted in the EU. no name, e-mail or account is needed and none is stored. your IP address is processed by Supabase only to deliver the request. please don't type personal data into the club request field.</p>
  <h3>local storage</h3>
  <p>to show "you already voted" and to limit spam, your browser stores a small note in its local storage (for example which option you picked). it stays on your device, is never sent to us, and you can delete it any time in your browser settings.</p>
  <h3>external links</h3>
  <p>links to instagram, tiktok and youtube open those sites. their own privacy rules apply there; nothing is loaded from them until you click.</p>
  <h3>your rights</h3>
  <p>you can ask what data about you is processed, and ask for it to be corrected or deleted, via the contact above. in Switzerland you can complain to the Federal Data Protection and Information Commissioner (FDPIC/EDÖB); in the EU to your local data protection authority.</p>

  <h2>liability</h2>
  <p>the content is made with care but comes without any guarantee. we are not responsible for the content of external sites we link to.</p>
</main>
{footer()}
{SCRIPTS}<script src="js/main.js?v=6"></script>
</body>
</html>
'''


if __name__ == '__main__':
    open('index.html', 'w').write(index(True))
    open('liquid.html', 'w').write('<!doctype html><meta charset="utf-8"><meta http-equiv="refresh" content="0; url=index.html"><link rel="canonical" href="https://kitdesigna.github.io/"><meta name="robots" content="noindex"><title>KIT DESIGNA</title>')
    for f in glob.glob('kit-*.html'):
        os.remove(f)
    for i, k in enumerate(KITS):
        open(k['page'], 'w').write(kit_page(i, k))
    open('legal.html', 'w').write(legal_page())
    open('js/kits-data.js', 'w').write(kits_data())
    open('sitemap.xml', 'w').write(sitemap())
    open('robots.txt', 'w').write('User-agent: *\nAllow: /\nDisallow: /liquid.html\n\nSitemap: ' + SITE + 'sitemap.xml\n')
    print('built index.html +', len(KITS), 'kit pages')
