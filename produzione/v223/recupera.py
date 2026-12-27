import hashlib, json, re, subprocess, sys, tempfile, time, urllib.request, warnings
from urllib.parse import urlsplit
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import numpy as np
from scipy.io.wavfile import read, WavFileWarning
warnings.simplefilter('ignore', WavFileWarning)
def run(args): return subprocess.run(args,capture_output=True,check=True,text=True)
def digest(raw): return hashlib.sha256(raw).hexdigest()
dest=Path(sys.argv[2]); output=dest/'public/audio/telecronaca'/sys.argv[3]; output.mkdir(parents=True,exist_ok=True)
def process(r):
    loc = urlsplit(r['url'])
    if loc.scheme != 'https' or not (loc.hostname or '').endswith('.fal.media') or loc.query or loc.username or loc.password:
        raise ValueError('Origine non conforme per ' + r['id'])
    if not re.fullmatch(r'[A-Za-z0-9_-]+',r['id']): raise ValueError('ID non valido')
    with tempfile.TemporaryDirectory() as td:
        tmp=Path(td); p=tmp/'in.wav'
        for attempt in range(3):
            try:
                with urllib.request.urlopen(r['url'],timeout=40) as res: data=res.read()
                if data[:4] != b'RIFF': raise ValueError('bad wav')
                p.write_bytes(data); break
            except Exception:
                if attempt==2: raise
                time.sleep(2**attempt)
        rate,v=read(p); x=(v.mean(axis=1) if v.ndim>1 else v).astype(float)/32768
        n=round(rate*.005); env=np.sqrt((x[:len(x)//n*n].reshape(-1,n)**2).mean(axis=1)); idx=np.flatnonzero(env>max(.0003,max(env)*.008))
        if len(idx)==0: raise ValueError('silence')
        start=max(0,(idx[0]*n)/rate-.025); end=min(len(x)/rate,((idx[-1]+1)*n)/rate+.055)
        trim=f'atrim=start={start:.4f}:end={end:.4f},asetpts=N/SR/TB'; norm='loudnorm=I=-18:LRA=11:TP=-1.5'
        cmd=['ffmpeg','-hide_banner','-nostats','-nostdin','-threads','1','-filter_threads','1','-i',str(p)]
        log=run(cmd+['-af',trim+','+norm+':print_format=json','-f','null','-']).stderr
        meas=json.JSONDecoder().raw_decode(log[log.rfind('{'):])[0]
        params=''.join(':'+k+'='+meas[m] for k,m in [('measured_I','input_i'),('measured_LRA','input_lra'),('measured_TP','input_tp'),('measured_thresh','input_thresh'),('offset','target_offset')])
        f=output/(r['id']+'.mp3')
        run(cmd+['-af',trim+','+norm+params+':linear=true','-ar','24000','-ac','1','-map_metadata','-1','-b:a','96k','-y',str(f)])
        probe=json.loads(run(['ffprobe','-v','error','-select_streams','a:0','-show_entries','stream=duration,channels,sample_rate,codec_name','-of','json',str(f)]).stdout)['streams'][0]
        if probe['codec_name'] != 'mp3' or probe['channels'] != 1 or probe['sample_rate'] != '24000' or float(probe['duration'])<=0:
            raise ValueError('MP3 non valido: '+r['id'])
        return dict(**{k:v for k,v in r.items() if k not in ('url','requestId','duration')},
            phraseId=r['id'],duration=float(probe['duration']),url='./audio/telecronaca/'+sys.argv[3]+'/'+f.name,
            bytes=f.stat().st_size,sha256=digest(f.read_bytes()),channels=1,sampleRate=24000,codec='mp3',
            source=dict(provider='fal.ai',requestId=r['requestId'],sha256=digest(data)))
catalogue=json.loads(Path(sys.argv[1]).read_text())
rows=catalogue['records'] if isinstance(catalogue,dict) else catalogue
assert len(rows) == int(sys.argv[5])
with ThreadPoolExecutor(4) as pool: clips=list(pool.map(process,rows))
for k in ('url','sha256','id','text'): assert len(clips)==len(set(c[k] for c in clips)),k
Path(sys.argv[4]).write_text(json.dumps({'model':'google/gemini-3.8-flash-tts','clips':clips},ensure_ascii=False))
