"""Build W&W data files for the web app.

Usage:  python tools/build_data.py <source_dir> <out_dir>
source_dir must contain: core.txt (text of the core PDF, made with PyMuPDF),
spells.xlsx, potions.xlsx, monsters.xlsx, compendio.md
"""
import sys, re, json, os
import openpyxl

SRC = sys.argv[1] if len(sys.argv) > 1 else '.'
OUT = sys.argv[2] if len(sys.argv) > 2 else 'data'
os.makedirs(OUT, exist_ok=True)

L = [l.rstrip('\r\n') for l in open(os.path.join(SRC, 'core.txt'), encoding='utf-8')]

JUNK = [re.compile(p) for p in [
    r'^=== PAGE', r'^Part \d \|', r'^Appendix [A-C] \|', r'^Glossary$', r'^This is unofficial Fan Content',
    r'^are property of Wizards', r'^Art by', r'^©', r'^\\columnbreak', r'^\\pagebreak', r'^Wands & Wizards$',
]]


def is_junk(i):
    s = L[i].strip()
    if any(p.match(s) for p in JUNK):
        return True
    # page number right after a "Part x |" footer
    if re.fullmatch(r'\d{1,3}', s) and i > 0 and re.match(r'^(Part \d \||Appendix|Glossary)', L[i - 1].strip()):
        return True
    return False


def find(pattern, start=0):
    rx = re.compile(pattern)
    for i in range(start, len(L)):
        if rx.match(L[i].strip()):
            return i
    raise ValueError(pattern)


def clean_lines(a, b):
    out = []
    for i in range(a, b):
        if is_junk(i):
            continue
        out.append(L[i].strip())
    return out


def to_blocks(lines):
    """Turn raw PDF lines into blocks: {'h':..} headings, {'p':..} paragraphs, {'t':[..]} raw tables."""
    blocks = []
    para = []
    table = []

    def flush_para():
        nonlocal para
        if para:
            txt = ' '.join(para)
            txt = re.sub(r'(\w)- (\w)', lambda m: m.group(1) + '-' + m.group(2), txt)
            txt = re.sub(r'\s+', ' ', txt).strip()
            if txt:
                blocks.append({'p': txt})
        para = []

    def flush_table():
        nonlocal table
        if table:
            if len(table) >= 6:
                blocks.append({'t': table})
            else:
                para.extend(table)
                flush_para()
        table = []

    i = 0
    n = len(lines)
    while i < n:
        s = lines[i]
        if not s:
            i += 1
            continue
        # duplicated heading
        if i + 1 < n and lines[i + 1] == s and len(s) < 70 and (len(re.findall(r'[A-Za-z]', s)) < 3 or s.startswith('www.') or s.startswith('Limited') or s.startswith('@')):
            i += 2
            continue
        if i + 1 < n and lines[i + 1] == s and len(s) < 70:
            flush_table(); flush_para()
            # collapse multiline duplicated headings ("The Willpower","The Willpower","Caster","Caster")
            h = s
            i += 2
            while i + 1 < n and lines[i] and lines[i + 1] == lines[i] and (h.endswith((':', ',', 'Ability')) or h == 'The' or (h.startswith('The ') and len(h) < 20) or lines[i].startswith('(')):
                h += ' ' + lines[i]
                i += 2
            blocks.append({'h': h.strip()})
            continue
        # drop cap
        if len(s) == 1 and s.isupper() and i + 1 < n and lines[i + 1][:1].islower():
            lines[i + 1] = s + lines[i + 1]
            i += 1
            continue
        short = len(s) < 28 and not s.endswith(('.', ',', ';')) and not re.search(r'[a-z]{3,} [a-z]{3,} [a-z]{3,}', s)
        if short and not para:
            table.append(s)
            i += 1
            continue
        if table:
            flush_table()
        para.append(s)
        # paragraph end heuristic
        if s.endswith(('.', '!', '?', ':', '."', '.”')) and len(s) < 52:
            flush_para()
        elif i + 1 < n and re.match(r'^[A-Z][\w\'’ -]{2,40}\. ', lines[i + 1]) and s.endswith(('.', '!', '?', '"', '”')):
            flush_para()
        i += 1
    flush_table(); flush_para()
    return blocks


# ---------------------------------------------------------------- chapters
marks = {
    'intro': find(r'^Introduction$', 200),
    'ch1': find(r'^Chapter 1: Houses \(Races\)$'),
    'ch2': find(r'^Chapter 2: Casting Styles \(Classes\)$'),
    'ch3': find(r'^Chapter 3: Schools of Magic$', 2000),
    'ch4': find(r'^Chapter 4: Wands \(Backgrounds\)$'),
    'ch5': find(r'^Chapter 5: Wizarding Equipment$', 4000),
    'ch6': find(r'^Chapter 6: Wizarding Feats$', 6000),
    'ch7': find(r'^Chapter 7:$', 6600),
    'ch8': find(r'^Chapter 8: Dark Magic Corruption$', 6800),
    'ch9': find(r'^Chapter 9: Spells$', 7000),
    'spelllist': find(r'^Spell List$', 7600),
    'spelldesc': find(r'^Spell Descriptions$', 7900),
    'appA': find(r'^Appendix A: Potion Brewing$', 10000),
    'appB': find(r'^Appendix B', 11000),
    'appC': find(r'^Appendix C', 11500),
    'gloss': find(r'^Glossary$', 12400),
}
print(marks)

chapters = [
    ('intro', 'Introduzione', 'intro', 'ch1'),
    ('houses', 'Cap. 1 · Casate', 'ch1', 'ch2'),
    ('styles', 'Cap. 2 · Stili di Lancio', 'ch2', 'ch3'),
    ('schools', 'Cap. 3 · Scuole di Magia', 'ch3', 'ch4'),
    ('wands', 'Cap. 4 · Bacchette e Background', 'ch4', 'ch5'),
    ('equipment', 'Cap. 5 · Equipaggiamento, Pozioni, Animali', 'ch5', 'ch6'),
    ('feats', 'Cap. 6 · Talenti', 'ch6', 'ch7'),
    ('skills', 'Cap. 7 · Abilità magiche', 'ch7', 'ch8'),
    ('corruption', 'Cap. 8 · Corruzione Oscura', 'ch8', 'ch9'),
    ('spellcasting', 'Cap. 9 · Lanciare Incantesimi', 'ch9', 'spelllist'),
    ('brewing', 'Appendice A · Preparare Pozioni', 'appA', 'appB'),
    ('patronus', 'Appendice B · Patronus', 'appB', 'appC'),
    ('frogs', 'Appendice C · Figurine delle Cioccorane', 'appC', 'gloss'),
]
rules = []
for cid, title, a, b in chapters:
    rules.append({'id': cid, 'title': title, 'lang': 'en', 'blocks': to_blocks(clean_lines(marks[a], marks[b]))})
rules.append({'id': 'glossary', 'title': 'Glossario', 'lang': 'en', 'blocks': to_blocks(clean_lines(marks['gloss'], len(L)))})

# Italian compendium (markdown)
md = open(os.path.join(SRC, 'compendio.md'), encoding='utf-8').read()
md = re.sub(r'\n\[image\d+\]:.*', '', md)
md = re.sub(r'!\[\]\[image\d+\]', '', md)
md = md.replace('\\+', '+').replace('\\-', '-').replace('\\&', '&').replace('\\.', '.').replace('\\)', ')').replace('\\!', '!')
cblocks = []
for line in md.split('\n'):
    s = line.strip()
    if not s or s == '---' or s in ('#', '##', '###'):
        continue
    m = re.match(r'^(#+)\s*(.*)$', s)
    if m:
        t = m.group(2).replace('**', '').strip()
        if t:
            cblocks.append({'h': t, 'lvl': len(m.group(1))})
        continue
    s = re.sub(r'^\*\s+', '• ', s)
    s = re.sub(r'\*\*(.+?)\*\*', r'\1', s)
    s = re.sub(r'\*(.+?)\*', r'\1', s)
    cblocks.append({'p': s})
rules.insert(0, {'id': 'compendio', 'title': 'Compendio (IT) · Classi e Scuole', 'lang': 'it', 'blocks': cblocks})

# ---------------------------------------------------------------- spells (PDF)
desc_lines = clean_lines(marks['spelldesc'] + 3, marks['appA'])
spells = []
i = 0
n = len(desc_lines)
LEVEL_RX = re.compile(r'^(?P<sub>.+?) - (?:(?P<lvl>\d)(?:st|nd|rd|th)-level (?P<school>[A-Za-z ]+?)|(?P<school0>[A-Za-z ]+?) [Cc]antrip)(?P<rit> \(ritual\))?\s*$')
while i < n:
    if i + 2 < n and desc_lines[i] == desc_lines[i + 1] and LEVEL_RX.match(desc_lines[i + 2]):
        name = desc_lines[i]
        m = LEVEL_RX.match(desc_lines[i + 2])
        sp = {
            'name': name,
            'sub': m.group('sub').strip(),
            'level': int(m.group('lvl')) if m.group('lvl') else 0,
            'school': (m.group('school') or m.group('school0')).strip(),
            'ritual': bool(m.group('rit')),
        }
        i += 3
        body = []
        while i < n and not (i + 2 < n and desc_lines[i] == desc_lines[i + 1] and LEVEL_RX.match(desc_lines[i + 2])):
            body.append(desc_lines[i]); i += 1
        # header fields
        fields = {}
        j = 0
        cur = None
        while j < len(body):
            mm = re.match(r'^(Casting Time|Range|Duration|Tags):\s*(.*)$', body[j])
            if mm:
                cur = mm.group(1); fields[cur] = mm.group(2).strip(); j += 1; continue
            if cur and cur != 'Tags' and fields.get(cur, '').endswith((' a', ' or', ' you', 'which you take when you or a', ' of', ' the')) :
                fields[cur] += ' ' + body[j]; j += 1; continue
            break
        sp['time'] = fields.get('Casting Time', '')
        sp['range'] = fields.get('Range', '')
        sp['duration'] = fields.get('Duration', '')
        sp['tags'] = fields.get('Tags', '')
        rest = body[j:]
        # paragraphs
        paras, cur_p = [], []
        for k, s in enumerate(rest):
            if re.match(r'^At Higher Levels\.', s) and cur_p:
                paras.append(' '.join(cur_p)); cur_p = []
            cur_p.append(s)
            nxt = rest[k + 1] if k + 1 < len(rest) else ''
            if s.endswith(('.', '!', '?', ':', '"', '”')) and (len(s) < 52 or re.match(r'^(At Higher Levels|[A-Z][\w ]{2,30}\.)', nxt)):
                paras.append(' '.join(cur_p)); cur_p = []
        if cur_p:
            paras.append(' '.join(cur_p))
        sp['desc'] = [re.sub(r'\s+', ' ', p).strip() for p in paras if p.strip()]
        spells.append(sp)
    else:
        i += 1
print('spells from pdf:', len(spells))

# merge spreadsheet
wb = openpyxl.load_workbook(os.path.join(SRC, 'spells.xlsx'), data_only=True)
ws = wb['Spells']
rows = list(ws.iter_rows(values_only=True))
hdr = rows[0]
sheet = {}
for r in rows[1:]:
    if not r[0]:
        continue
    d = dict(zip(hdr, r))
    sheet[str(d['Name']).strip().lower()] = d
matched = 0
for sp in spells:
    d = sheet.get(sp['name'].lower())
    if d:
        matched += 1
        def g(k):
            v = d.get(k)
            if v in (None, '-', ''):
                return ''
            return str(v)
        sp['conc'] = g('Conc.')
        sp['targets'] = g('Targets')
        sp['save'] = g('Save')
        sp['onSave'] = g('On Save')
        sp['damage'] = g('Damage')
        sp['dmgType'] = g('Damage Type')
        sp['condition'] = g('Condition')
        sp['scaling'] = g('Scaling')
print('matched with sheet:', matched)
print('sheet spells missing in pdf:', sorted(set(sheet) - {s['name'].lower() for s in spells}))

# ---------------------------------------------------------------- houses & backgrounds
def sheet_dicts(wb, name, key):
    ws = wb[name]
    rows = list(ws.iter_rows(values_only=True))
    hdr = rows[0]
    out = []
    for r in rows[1:]:
        d = {str(h): v for h, v in zip(hdr, r) if h}
        if d.get(key):
            out.append(d)
    return out

houses = [{
    'name': d['House Name'], 'school': d.get('School'), 'asi': d.get('Ability Scores'),
    'mech': d.get('Mechanical Feature'), 'mechDesc': d.get('Mech. Description'),
    'flav': d.get('Flavor Feature'), 'flavDesc': d.get('Flav. Description'),
} for d in sheet_dicts(wb, 'Houses', 'House Name')]

backgrounds = [{
    'name': d['Background'], 'skills': d.get('Skill Profs') or '', 'other': d.get('Other Profs') or '',
    'desc': d.get('Description') or '', 'feature': d.get('Feature Name') or '', 'featureDesc': d.get('Feature') or '',
    'woods': d.get('Woods') or '', 'lengths': str(d.get('Lengths') or ''), 'flex': d.get('Flexibilities') or '',
} for d in sheet_dicts(wb, 'Backgrounds', 'Background') if d.get('Description')]

# random encounters
ws = wb['Random Encounters']
rows = list(ws.iter_rows(values_only=True))
areas = rows[0]; places = rows[1]
enc = {}
area = ''
for c, pl in enumerate(places):
    if not pl:
        continue
    if areas[c]:
        area = str(areas[c]).strip()
    key = f'{area} · {str(pl).strip()}'
    enc[key] = [str(r[c]).strip() for r in rows[2:] if c < len(r) and r[c]]

# ---------------------------------------------------------------- potions
pw = openpyxl.load_workbook(os.path.join(SRC, 'potions.xlsx'), data_only=True)
potions = []
for d in sheet_dicts(pw, 'Potions', 'Potion'):
    if not d.get('Effects'):
        continue
    potions.append({
        'name': str(d['Potion']).strip(), 'rarity': d.get('Rarity') or '', 'type': d.get('Type') or '',
        'year': d.get('Year') or '', 'effects': d.get('Effects') or '', 'flawed': d.get('Flawed') or '',
        'exceptional': d.get('Exceptional') or '', 'price': d.get('Galleon Price') or '',
    })
ingredients = [{'name': d['Name'], 'desc': d.get('Description') or '', 'type': d.get('Type') or '', 'rarity': d.get('Rarity') or ''}
               for d in sheet_dicts(pw, 'Ingredients', 'Name')]

# ---------------------------------------------------------------- monsters
mw = openpyxl.load_workbook(os.path.join(SRC, 'monsters.xlsx'), data_only=True)
ws = mw['Monster Blocks']
rows = list(ws.iter_rows(values_only=True))
labels = [r[0] for r in rows]
monsters = []
for c in range(2, len(rows[0])):
    name = rows[0][c]
    if not name:
        continue
    m = {}
    for r, lab in enumerate(labels):
        if not lab:
            continue
        v = rows[r][c] if c < len(rows[r]) else None
        if v not in (None, ''):
            if isinstance(v, float) and v.is_integer():
                v = int(v)
            m[str(lab)] = v
    if m.get('AC') is not None or m.get('HP') is not None or m.get('STR') is not None:
        monsters.append(m)
stats = sheet_dicts(mw, 'Stats', 'Creature')
print('monsters', len(monsters), 'stats', len(stats), 'labels', labels)

# ---------------------------------------------------------------- write
def dump(var, obj, fname):
    with open(os.path.join(OUT, fname), 'w', encoding='utf-8') as f:
        f.write(f'window.{var} = ')
        json.dump(obj, f, ensure_ascii=False, separators=(',', ':'), default=str)
        f.write(';\n')

dump('WW_SPELLS', spells, 'spells.js')
dump('WW_RULES', rules, 'rules.js')
dump('WW_REF', {'houses': houses, 'backgrounds': backgrounds, 'potions': potions, 'ingredients': ingredients}, 'reference.js')
dump('WW_GM', {'monsters': monsters, 'stats': stats, 'encounters': enc}, 'gm.js')
for r in rules:
    print(r['id'], len(r['blocks']), [b['h'] for b in r['blocks'] if 'h' in b][:60])
