#!/usr/bin/env python3
"""Генерация картинок через Gemini API (Nano Banana).

Ключ берётся из переменной GEMINI_API_KEY или из файла .env рядом с проектом
(строка GEMINI_API_KEY=...). Сам ключ в коде и в git не хранится.

Примеры:
  python3 tools/gemini_image.py "ночной парк Караганды, колесо обозрения" -o assets/bg/park.webp --aspect 16:9
  python3 tools/gemini_image.py "та же сцена, но с сырным троном" -r assets/bg/park.webp -o assets/bg/park2.webp
  python3 tools/gemini_image.py --list
"""
import argparse, base64, json, mimetypes, os, re, sys, urllib.error, urllib.request

API = 'https://generativelanguage.googleapis.com/v1beta/models'
DEFAULT_MODEL = 'gemini-3.1-flash-image'


def find_key():
    k = os.environ.get('GEMINI_API_KEY')
    if k:
        return k.strip()
    d = os.path.abspath(os.getcwd())
    for _ in range(6):
        p = os.path.join(d, '.env')
        if os.path.exists(p):
            m = re.search(r'^\s*GEMINI_API_KEY\s*=\s*["\']?([^"\'\s]+)', open(p, encoding='utf-8-sig').read(), re.M)
            if m:
                return m.group(1)
        nd = os.path.dirname(d)
        if nd == d:
            break
        d = nd
    sys.exit('Нет ключа: задай GEMINI_API_KEY или положи .env с GEMINI_API_KEY=... в папку проекта')


def call(url, body=None):
    req = urllib.request.Request(url, data=json.dumps(body).encode() if body else None,
                                 headers={'Content-Type': 'application/json'})
    try:
        with urllib.request.urlopen(req, timeout=180) as r:
            return json.load(r)
    except urllib.error.HTTPError as e:
        msg = e.read().decode('utf-8', 'ignore')
        try:
            msg = json.loads(msg)['error']['message']
        except Exception:
            pass
        sys.exit(f'Gemini API {e.code}: {msg[:400]}')


def save(data, out):
    os.makedirs(os.path.dirname(os.path.abspath(out)) or '.', exist_ok=True)
    ext = os.path.splitext(out)[1].lower()
    if ext in ('.webp', '.jpg', '.jpeg'):
        try:
            from PIL import Image
            import io
            im = Image.open(io.BytesIO(data))
            if ext != '.webp':
                im = im.convert('RGB')
            im.save(out, quality=86)
            return
        except ImportError:
            out = os.path.splitext(out)[0] + '.png'
            print('Pillow не установлен, сохраняю PNG:', out)
    open(out, 'wb').write(data)


def main():
    ap = argparse.ArgumentParser(description='Картинка из Gemini')
    ap.add_argument('prompt', nargs='?', help='что нарисовать')
    ap.add_argument('-o', '--out', default='gemini.png', help='куда сохранить (.png/.webp/.jpg)')
    ap.add_argument('-r', '--ref', action='append', default=[], help='картинка-референс, можно несколько')
    ap.add_argument('-a', '--aspect', default=None, help='1:1, 16:9, 9:16, 4:3, 3:4, 21:9…')
    ap.add_argument('-m', '--model', default=DEFAULT_MODEL)
    ap.add_argument('-n', '--count', type=int, default=1, help='сколько вариантов')
    ap.add_argument('--list', action='store_true', help='показать модели, умеющие картинки')
    a = ap.parse_args()
    key = find_key()
    if a.list:
        d = call(f'{API}?pageSize=200&key={key}')
        for m in d.get('models', []):
            if 'image' in m['name'] or 'imagen' in m['name']:
                print(m['name'].split('/')[-1], '-', m.get('displayName', ''))
        return
    if not a.prompt:
        ap.error('нужен промпт')
    parts = [{'text': a.prompt}]
    for r in a.ref:
        mt = mimetypes.guess_type(r)[0] or 'image/png'
        parts.append({'inline_data': {'mime_type': mt, 'data': base64.b64encode(open(r, 'rb').read()).decode()}})
    cfg = {'responseModalities': ['TEXT', 'IMAGE']}
    if a.aspect:
        cfg['imageConfig'] = {'aspectRatio': a.aspect}
    body = {'contents': [{'role': 'user', 'parts': parts}], 'generationConfig': cfg}
    base, ext = os.path.splitext(a.out)
    for i in range(a.count):
        d = call(f'{API}/{a.model}:generateContent?key={key}', body)
        imgs, texts = [], []
        for c in d.get('candidates', []):
            for p in c.get('content', {}).get('parts', []):
                blob = p.get('inlineData') or p.get('inline_data')
                if blob:
                    imgs.append(base64.b64decode(blob['data']))
                elif p.get('text'):
                    texts.append(p['text'])
        if not imgs:
            reason = d.get('promptFeedback') or [c.get('finishReason') for c in d.get('candidates', [])]
            sys.exit(f'Картинки нет. Ответ модели: {" ".join(texts)[:300]} {reason}')
        for j, img in enumerate(imgs):
            out = a.out if a.count == 1 and j == 0 else f'{base}_{i + 1}{"_" + str(j + 1) if j else ""}{ext}'
            save(img, out)
            print('saved', out)


if __name__ == '__main__':
    main()
