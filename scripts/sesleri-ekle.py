#!/usr/bin/env python3
"""
Yetişkinin ses kayıtlarını siteye ekler (public/ses/<id>.mp3) ve src/data/voiceManifest.ts dosyasını günceller.

Kullanım:
  python3 scripts/sesleri-ekle.py tek  KAYIT.m4a        # tek uzun kayıt: cümleler arasındaki sessizliklerden bölünür
  python3 scripts/sesleri-ekle.py klasor KLASOR/         # her cümle ayrı dosya: adı numarayla başlar (1.m4a, 02-aferin.mp3 ...)

Seçenekler:
  --esik -35        sessizlik eşiği (dB)            --sessizlik 0.9   en kısa sessizlik (sn)
  --atla 5,12       tek kayıtta atlanacak parçalar (yanlış okunup tekrarlanan cümleler), 1'den sayılır
  --cikti DIZIN     çıktı klasörü (varsayılan public/ses)   --deneme  yalnızca parçaları say, dosya yazma
  --zamanlar J.json tek kayıtta sessizlik yerine hazır zamanları kullan: [{"id": "...", "s": 1.2, "e": 3.4}, ...]
                    (ör. konuşma tanımayla hizalanmış zamanlar)
Gerekenler: ffmpeg, ffprobe
"""
import argparse, json, os, re, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VOICE_TS = os.path.join(ROOT, 'src', 'data', 'voice.ts')
MANIFEST = os.path.join(ROOT, 'src', 'data', 'voiceManifest.ts')


def line_ids():
    src = open(VOICE_TS, encoding='utf-8').read()
    body = src[src.index('VOICE_LINES'):]
    return re.findall(r"\{ id: '([^']+)'", body)


def duration(path):
    out = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'json', path],
                         capture_output=True, text=True, check=True).stdout
    return float(json.loads(out)['format']['duration'])


def speech_segments(path, thresh, min_sil):
    """ffmpeg silencedetect ile konuşma parçalarını (başlangıç, bitiş) döndürür."""
    r = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', path, '-af',
                        f'highpass=f=80,silencedetect=noise={thresh}dB:d={min_sil}', '-f', 'null', '-'],
                       capture_output=True, text=True)
    starts = [float(x) for x in re.findall(r'silence_start: ([\d.]+)', r.stderr)]
    ends = [float(x) for x in re.findall(r'silence_end: ([\d.]+)', r.stderr)]
    total = duration(path)
    segs, cur = [], 0.0
    # sessizlikler arasında kalan bölümler konuşmadır
    sil = list(zip(starts, ends + [total] * (len(starts) - len(ends))))
    for s, e in sil:
        if s - cur > 0.25:
            segs.append((cur, s))
        cur = e
    if total - cur > 0.25:
        segs.append((cur, total))
    return segs


def encode(src, dst, start=None, end=None):
    cmd = ['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y']
    if start is not None:
        cmd += ['-ss', f'{max(0, start - 0.12):.3f}', '-to', f'{end + 0.18:.3f}']
    cmd += ['-i', src, '-ac', '1', '-ar', '44100',
            '-af', 'highpass=f=80,loudnorm=I=-18:TP=-2:LRA=11,afade=t=in:d=0.03',
            '-codec:a', 'libmp3lame', '-b:a', '64k', dst]
    subprocess.run(cmd, check=True)


def write_manifest(out_dir, ids):
    have = [i for i in ids if os.path.exists(os.path.join(out_dir, f'{i}.mp3'))]
    body = ',\n'.join(f"  '{i}'" for i in have)
    open(MANIFEST, 'w', encoding='utf-8').write(
        '/**\n * Siteyle birlikte yayımlanan ses dosyaları (public/ses/<id>.mp3).\n'
        ' * Bu dosya scripts/sesleri-ekle.py tarafından güncellenir.\n */\n'
        f"export const BUNDLED_VOICES: string[] = [{chr(10) + body + ',' + chr(10) if have else ''}];\n")
    return have


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('kip', choices=['tek', 'klasor'])
    ap.add_argument('girdi')
    ap.add_argument('--esik', type=float, default=-35)
    ap.add_argument('--sessizlik', type=float, default=0.9)
    ap.add_argument('--atla', default='')
    ap.add_argument('--cikti', default=os.path.join(ROOT, 'public', 'ses'))
    ap.add_argument('--deneme', action='store_true')
    ap.add_argument('--zamanlar')
    a = ap.parse_args()
    ids = line_ids()
    os.makedirs(a.cikti, exist_ok=True)

    if a.kip == 'tek' and a.zamanlar:
        times = json.load(open(a.zamanlar, encoding='utf-8'))
        known = set(ids)
        for t in times:
            if t['id'] not in known:
                sys.exit(f"bilinmeyen cümle: {t['id']}")
            print(f"  {t['id']:18s} {t['s']:7.2f}-{t['e']:7.2f} sn")
        if a.deneme:
            return
        for t in times:
            encode(a.girdi, os.path.join(a.cikti, f"{t['id']}.mp3"), t['s'], t['e'])
    elif a.kip == 'tek':
        segs = speech_segments(a.girdi, a.esik, a.sessizlik)
        skip = {int(x) for x in a.atla.split(',') if x.strip()}
        kept = [s for n, s in enumerate(segs, 1) if n not in skip]
        print(f'{len(segs)} parça bulundu, {len(skip)} atlandı → {len(kept)} parça; beklenen {len(ids)}.')
        for n, (s, e) in enumerate(segs, 1):
            mark = ' (atlandı)' if n in skip else ''
            print(f'  {n:2d}. {s:7.2f}-{e:7.2f} sn  ({e - s:4.1f} sn){mark}')
        if len(kept) != len(ids):
            print('\n⚠ Parça sayısı cümle sayısıyla eşleşmiyor. --esik / --sessizlik ya da --atla ile yeniden deneyin.')
            sys.exit(2)
        if a.deneme:
            return
        for i, (s, e) in zip(ids, kept):
            encode(a.girdi, os.path.join(a.cikti, f'{i}.mp3'), s, e)
    else:
        files = sorted(os.listdir(a.girdi))
        done = 0
        for f in files:
            m = re.match(r'^0*(\d+)', f)
            if not m:
                continue
            n = int(m.group(1))
            if not 1 <= n <= len(ids):
                print(f'  atlandı: {f} (numara 1-{len(ids)} arasında değil)')
                continue
            if not a.deneme:
                encode(os.path.join(a.girdi, f), os.path.join(a.cikti, f'{ids[n - 1]}.mp3'))
            print(f'  {n:2d}. {f} → {ids[n - 1]}.mp3')
            done += 1
        print(f'{done} dosya işlendi.')
        if a.deneme:
            return

    if os.path.abspath(a.cikti) == os.path.abspath(os.path.join(ROOT, 'public', 'ses')):
        have = write_manifest(a.cikti, ids)
        print(f'Manifest güncellendi: {len(have)}/{len(ids)} cümlenin sesi sitede.')


if __name__ == '__main__':
    main()
