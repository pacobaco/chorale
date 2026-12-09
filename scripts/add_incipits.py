"""For chorales without a title in music21's ChoraleList, take the first words of the soprano's own lyric (text incipit)."""
import json, os, sys
from music21 import corpus, text
D = sys.argv[1]
ix = json.load(open(os.path.join(D, 'index.json')))
for e in ix:
    if e['title']: continue
    try:
        s = corpus.parse('bach/bwv' + e['bwv'])
        t = text.assembleLyrics(s.parts[0]) or ''
        words = t.replace('\n', ' ').split()
        inc = ' '.join(words[:6]).strip(' ,;:.')
        inc = __import__("re").sub(r"^\d+\.\s*", "", inc)
        if inc:
            e['incipit'] = inc + '…'
            p = os.path.join(D, e['id'] + '.json')
            d = json.load(open(p)); d['incipit'] = e['incipit']
            json.dump(d, open(p, 'w'), separators=(',', ':'), ensure_ascii=False)
        print(e['bwv'], e.get('incipit'))
    except Exception as ex:
        print('ERR', e['bwv'], ex)
json.dump(ix, open(os.path.join(D, 'index.json'), 'w'), separators=(',', ':'), ensure_ascii=False)
