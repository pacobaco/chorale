"""Build Chorale's data from the music21 corpus (Bach chorales, Riemenschneider numbering).
Outputs public/chorales/index.json, public/chorales/<id>.json and <id>.musicxml.
All harmony labels come from music21's automatic analysis (chordify + key.analyze + romanNumeralFromChord)."""
import json, os, sys, traceback, copy
from music21 import corpus, roman, expressions, key as m21key, note as m21note, chord as m21chord
from music21.corpus import chorales

OUT = sys.argv[1]
LIMIT = int(sys.argv[2]) if len(sys.argv) > 2 else 10**6
os.makedirs(OUT, exist_ok=True)
NAMES = ['Soprano', 'Alto', 'Tenor', 'Bass']

def fermata_offsets(sop):
    offs = []
    for n in sop.flatten().notes:
        if any(isinstance(e, expressions.Fermata) for e in n.expressions):
            offs.append(float(n.getOffsetInHierarchy(sop)))
    return offs

def classify(pen, fin):
    if pen is None or fin is None: return None
    pd, fd = pen.scaleDegree, fin.scaleDegree
    pq, fq = pen, fin
    def is_tonic(r): return r.scaleDegree == 1 and r.isTriad() and r.secondaryRomanNumeral is None
    def is_dom(r): return r.scaleDegree == 5 and r.secondaryRomanNumeral is None and r.isMajorTriad() or (r.scaleDegree == 5 and r.isDominantSeventh() and r.secondaryRomanNumeral is None)
    if is_tonic(fin) and is_dom(pen): return 'authentic'
    if is_tonic(fin) and pen.scaleDegree == 4 and pen.isTriad() and pen.secondaryRomanNumeral is None: return 'plagal'
    if is_dom(fin) and fin.isTriad() and fin.inversion() == 0 and not is_dom(pen): return 'half'
    if is_dom(pen) and fin.scaleDegree == 6 and fin.isTriad() and fin.secondaryRomanNumeral is None: return 'deceptive'
    return None

def good(c):
    return (c.isTriad() or c.isSeventh()) and c.quarterLength >= 0.5

index = []
files = list(chorales.Iterator(returnType='filename', numberingSystem='riemenschneider'))
CL = chorales.ChoraleList().byRiemenschneider
for rnum, fn in enumerate(files, start=1):
    if len(index) >= LIMIT: break
    try:
        s = corpus.parse(fn)
        if len(s.parts) != 4: continue
        if any(len(p.flatten().notes) == 0 for p in s.parts): continue
        md = s.metadata
        title = (CL.get(rnum) or {}).get('title') or ((md.title or '') if md else '')
        if title.endswith('.mxl') or title.endswith('.xml'): title = ''
        bwv = fn.split('/')[-1].replace('bwv', '')
        cid = 'bwv' + bwv.replace('.', '-')
        gkey = s.analyze('key')
        ts = s.recurse().getElementsByClass('TimeSignature')
        tsr = ts[0].ratioString if ts else '4/4'
        parts = []
        for p in s.parts:
            ns = []
            for n in p.flatten().stripTies().notes:
                if not isinstance(n, m21note.Note): n = n.notes[0] if hasattr(n, 'notes') else n
                fer = any(isinstance(e, expressions.Fermata) for e in n.expressions)
                ns.append([round(float(n.offset), 4), round(float(n.quarterLength), 4), n.pitch.midi] + ([1] if fer else []))
            parts.append(ns)
        end = max(x[0] + x[1] for pn in parts for x in pn)
        fers = sorted(set(fermata_offsets(s.parts[0])))
        if not fers or fers[-1] < end - 8: fers.append(parts[0][-1][0])
        # phrases: from previous fermata-end to this fermata note end
        sop_by_on = {x[0]: x for x in parts[0]}
        bounds = []
        start = 0.0
        for f in fers:
            fn_ = sop_by_on.get(f)
            fend = f + (fn_[1] if fn_ else 1.0)
            bounds.append((start, f, fend))
            start = fend
        ch = s.chordify()
        chords_all = list(ch.flatten().getElementsByClass('Chord'))
        chords = []
        phrases = []
        for pi, (a, f, b) in enumerate(bounds):
            seg = [c for c in chords_all if a - 1e-6 <= c.offset < b - 1e-6]
            if not seg: continue
            # local key of the phrase (music21 Krumhansl-Schmuckler on the phrase's notes)
            exc = s.measures(0, None) if False else None
            frag = ch.flatten().getElementsByOffset(a, b - 1e-6, includeEndBoundary=False).stream()
            try:
                lkey = frag.analyze('key') if len(frag.notes) >= 4 else gkey
            except Exception:
                lkey = gkey
            first = len(chords)
            for c in seg:
                rn = roman.romanNumeralFromChord(c, lkey)
                fig = rn.figure
                chords.append(dict(o=round(float(c.offset), 4), d=round(float(c.quarterLength), 4), rn=fig,
                                   q=c.commonName if good(c) else '', inv=c.inversion() if good(c) else -1,
                                   ok=1 if good(c) and rn.secondaryRomanNumeral is None and len(fig) <= 6 else 0,
                                   p=pi, midi=[pp.midi for pp in c.pitches]))
            # cadence
            fin_i = None
            for i in range(len(chords) - 1, first - 1, -1):
                if chords[i]['o'] <= f + 1e-6 and good(seg[i - first]): fin_i = i; break
            pen_i = None
            if fin_i is not None:
                frn = roman.romanNumeralFromChord(seg[fin_i - first], lkey)
                for i in range(fin_i - 1, first - 1, -1):
                    c = seg[i - first]
                    if not good(c): continue
                    r = roman.romanNumeralFromChord(c, lkey)
                    if r.figure != frn.figure: pen_i = i; break
            ctype = None
            if fin_i is not None and pen_i is not None:
                ctype = classify(roman.romanNumeralFromChord(seg[pen_i - first], lkey), roman.romanNumeralFromChord(seg[fin_i - first], lkey))
            phrases.append(dict(a=a, f=f, b=b, key=lkey.tonic.name.replace('-', '♭').replace('#', '♯') + (' major' if lkey.mode == 'major' else ' minor'),
                                cad=ctype, pen=pen_i, fin=fin_i))
        # add Roman numerals as lyrics under the bass for the score
        sx = copy.deepcopy(s)
        for p in sx.parts:
            for n in p.recurse().notes: n.lyrics = []
        bass = sx.parts[-1]
        onset = {}
        for n in bass.recurse().notes:
            onset[round(float(n.getOffsetInHierarchy(bass)), 4)] = n
        for c in chords:
            n = onset.get(c['o'])
            if n is not None and not n.tie or (n is not None and n.tie.type == 'start'):
                n.addLyric(c['rn'])
        for i, p in enumerate(sx.parts): p.partName = NAMES[i]
        xml_path = os.path.join(OUT, cid + '.musicxml')
        sx.write('musicxml', fp=xml_path)
        data = dict(id=cid, bwv=bwv, rnum=rnum, title=title, key=gkey.tonic.name.replace('-', '♭').replace('#', '♯') + (' major' if gkey.mode == 'major' else ' minor'),
                    ts=tsr, end=end, parts=[dict(name=NAMES[i], notes=parts[i]) for i in range(4)], chords=chords, phrases=phrases,
                    source=f'music21 corpus: {fn}')
        json.dump(data, open(os.path.join(OUT, cid + '.json'), 'w'), separators=(',', ':'), ensure_ascii=False)
        cads = {}
        for ph in phrases:
            if ph['cad']: cads[ph['cad']] = cads.get(ph['cad'], 0) + 1
        index.append(dict(id=cid, bwv=bwv, rnum=rnum, title=title, key=data['key'], ts=tsr, phrases=len(phrases), cads=cads,
                          chords=sum(c['ok'] for c in chords)))
        print(rnum, cid, title, data['key'], len(phrases), cads, flush=True)
    except Exception as e:
        print('SKIP', fn, repr(e), file=sys.stderr, flush=True)
json.dump(index, open(os.path.join(OUT, 'index.json'), 'w'), separators=(',', ':'), ensure_ascii=False)
print('TOTAL', len(index))
