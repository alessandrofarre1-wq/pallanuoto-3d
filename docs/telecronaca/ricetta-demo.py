"""Ricostruisce i due confronti dai quattro originali; nessun servizio AI o costo.
Eseguire dalla radice del repository: python docs/telecronaca/ricetta-demo.py
Richiede ffmpeg/ffprobe. I confini documentati vengono dall'ASR e dal minimo RMS
nel silenzio tra parole complete; non modifica testo, velocità o pronunce.
"""
import hashlib
import json
from pathlib import Path
import subprocess

ROOT = Path(__file__).resolve().parents[2]
META = ROOT / 'docs/telecronaca/demo.json'
AUDIO = ROOT / 'public/audio/telecronaca/v101/demo'
ORDER = ['A1', 'A2', 'B1', 'A3', 'B2', 'A4', 'A5', 'A6', 'B3']
INTRO, GAP, OUTRO = .5, 1.2, 1.0


def measure(source):
    p = subprocess.run(['ffmpeg', '-hide_banner', '-i', str(source), '-af',
                        'loudnorm=I=-18:LRA=11:TP=-1.5:print_format=json',
                        '-f', 'null', '-'], text=True, capture_output=True, check=True)
    return json.JSONDecoder().raw_decode(p.stderr[p.stderr.rfind('{'):])[0]


def main():
    data = json.loads(META.read_text())
    demos = []
    for pair in [1, 2]:
        sources = {s['role']: s for s in data['sources'] if s['pair'] == pair}
        filters, role_segments = [], {}
        loudness = {}
        for input_index, role in enumerate(['A', 'B']):
            source = sources[role]
            assert hashlib.sha256((AUDIO/source['file']).read_bytes()).hexdigest() == source['sha256'], 'Originale modificato'
            assert all(c['withinAsrGap'] and c['local5msRmsDbfs'] < -50 for c in source['semanticBoundaries']['cuts']), 'Confine non verificato'
            loudness[role] = m = measure(AUDIO / source['file'])
            normalizer = ('loudnorm=I=-18:LRA=11:TP=-1.5:'
                          f'measured_I={m["input_i"]}:measured_TP={m["input_tp"]}:'
                          f'measured_LRA={m["input_lra"]}:measured_thresh={m["input_thresh"]}:'
                          f'offset={m["target_offset"]}:linear=true:print_format=summary')
            cuts = [0] + [c['time'] for c in source['semanticBoundaries']['cuts']] + [source['effectiveDecodedDurationSeconds']]
            n = len(cuts) - 1
            labels = ''.join(f'[{role}raw{i+1}]' for i in range(n))
            filters.append(f'[{input_index}:a]{normalizer},aresample=24000,asplit={n}{labels}')
            role_segments[role] = []
            for i, (start, end) in enumerate(zip(cuts, cuts[1:]), 1):
                duration = end - start
                label = f'{role}{i}'
                filters.append(f'[{role}raw{i}]atrim=start={start:.6f}:end={end:.6f},asetpts=PTS-STARTPTS,'
                               f'afade=t=in:st=0:d=0.003,afade=t=out:st={duration-.003:.6f}:d=0.003[{label}]')
                role_segments[role].append({'id': label, 'role': role, 'source': source['file'],
                                            'sourceStart': start, 'sourceEnd': end, 'duration': duration,
                                            'text': source['paragraphs'][i-1]})
        filters.append(f'anullsrc=r=24000:cl=mono,atrim=duration={INTRO}[intro]')
        filters.append(f'anullsrc=r=24000:cl=mono,atrim=duration={OUTRO}[outro]')
        timeline, concat, current = [], ['[intro]'], INTRO
        by_id = {s['id']: s for segments in role_segments.values() for s in segments}
        for index, label in enumerate(ORDER):
            segment = by_id[label]
            concat.append(f'[{label}]')
            timeline.append({**segment, 'start': round(current, 6), 'end': round(current + segment['duration'], 6)})
            current += segment['duration']
            if index < len(ORDER)-1:
                filters.append(f'anullsrc=r=24000:cl=mono,atrim=duration={GAP}[gap{index}]')
                concat.append(f'[gap{index}]')
                current += GAP
        concat.append('[outro]')
        filters.append(''.join(concat) + f'concat=n={len(concat)}:v=0:a=1[out]')
        target = AUDIO / f'coppia{pair}-confronto.mp3'
        subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y',
                        '-i', str(AUDIO/sources['A']['file']), '-i', str(AUDIO/sources['B']['file']),
                        '-filter_complex', ';'.join(filters), '-map', '[out]', '-ac', '1', '-ar', '24000',
                        '-c:a', 'libmp3lame', '-b:a', '96k', str(target)], check=True)
        duration = float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration',
                                                 '-of','default=noprint_wrappers=1:nokey=1',str(target)]))
        assert 60 <= duration <= 90, f'Durata fuori obiettivo: {duration}'
        assert all(timeline[i]['end'] <= timeline[i+1]['start'] for i in range(len(timeline)-1))
        output_measurement = measure(target)
        demos.append({'pair': pair, 'file': target.name, 'bytes': target.stat().st_size,
                      'sha256': hashlib.sha256(target.read_bytes()).hexdigest(),
                      'containerDurationSeconds': duration, 'expectedDecodedDurationSeconds': round(current+OUTRO,6),
                      'turns': timeline, 'voiceOverlap': False, 'gapSeconds': GAP,
                      'loudnessTargetLufs': -18, 'loudnessTruePeakTargetDbtp': -1.5,
                      'sourceLoudnessFirstPass': loudness,
                      'outputLoudnessMeasured': {'integratedLufs': float(output_measurement['input_i']),
                                                'truePeakDbtp': float(output_measurement['input_tp']),
                                                'loudnessRangeLu': float(output_measurement['input_lra']),
                                                'method': 'ffmpeg loudnorm analysis; input_* reports encoded MP3 before any new normalization'},
                      'editingMethod': 'whole-paragraph trims + inserted silence + concat; no mixing or word splices',
                      'audioAuditionVerified': False, 'pronunciationApproved': False, 'userApproved': False})
        print(target.name, duration, target.stat().st_size)
    data['demos'] = demos
    data['status'] = 'two-dialogue-comparisons-assembled-asr-assisted-not-user-approved'
    data['constraints'] = [
        'Nessun riferimento vocale umano o nome di telecronista reale nei prompt.',
        'I quattro originali sono byte-identici ai download.',
        'Montaggio di paragrafi completi: ancoraggio ASR e minimo RMS tra parole; nessuna concatenazione interna di cognomi, numeri o parole.',
        'Le pause1,8secondi richieste a Qwen non sono state rispettate; pause del montaggio esplicite1,2secondi.',
        'ASR non equivale ad ascolto umano: Nagy è riconosciuto come Negri/Negy/Nagi/Naji e va verificato.',
        'Copione inventato, non acquisizione di una vera sequenza del motore; queste tracce non sono asset di telecronaca attivi nel gioco.',
        'Due confronti di60–90secondi pronti all’ascolto; naturalezza, pronunce e preferenza delle voci restano da approvare.'
    ]
    data['ffmpegVersion'] = subprocess.check_output(['ffmpeg','-version'], text=True).splitlines()[0]
    META.write_text(json.dumps(data, ensure_ascii=False, indent=2)+'\n')


if __name__ == '__main__':
    main()
