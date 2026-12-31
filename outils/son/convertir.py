"""Range les échantillons en mono/stéréo 44,1 kHz FLAC et mesure leur hauteur réelle."""
import os,re,json,sys,numpy as np,soundfile as sf
from scipy.signal import resample_poly
from math import gcd
S='/home/claude/sgossner'; D='/home/claude/instruments/son'
N={'C':0,'C#':1,'D':2,'D#':3,'E':4,'F':5,'F#':6,'G':7,'G#':8,'A':9,'A#':10,'B':11}
def freq(x,sr,attendu):
    # autocorrélation normalisée autour de la classe de hauteur attendue, toutes octaves
    n=len(x); a=int(np.argmax(np.abs(x))); seg=x[a+int(.03*sr):a+int(.03*sr)+16384]
    if len(seg)<4096: seg=x[a:a+16384]
    if len(seg)<2048: return None
    w=np.hanning(len(seg)); X=np.abs(np.fft.rfft(seg*w,1<<17)); f=np.fft.rfftfreq(1<<17,1/sr)
    best=None
    for o in range(0,10):
        m0=12*o+attendu
        if not 24<=m0<=112: continue
        for d in np.arange(-.6,.61,.03):
            ff=440*2**((m0+d-69)/12); s=0
            for h,wt in ((1,1),(2,.55),(3,.4),(4,.25)):
                i=int(round(ff*h/f[1])); 
                if i<len(X): s+=wt*np.sqrt(X[max(0,i-2):i+3].max())
            # pénalise le choix d'une octave trop basse (fondamentale absente)
            i=int(round(ff/f[1])); fond=X[max(0,i-3):i+4].max()/X.max()
            s*= (.25+min(1,fond*6)*.75)
            if best is None or s>best[0]: best=(s,m0,d)
    return best[1],round(float(best[2]),2)
index={}
for r in ('vcsl','vsco-2-ce'):
    for d,_,fs in os.walk(f'{S}/{r}'):
        if '.git' in d: continue
        for g in sorted(fs):
            if not g.lower().endswith('.wav'): continue
            p=os.path.join(d,g); rel=os.path.relpath(p,S)
            try: x,sr=sf.read(p,always_2d=True)
            except Exception as e: print('illisible',rel); continue
            if sr!=44100:
                k=gcd(sr,44100); x=resample_poly(x,44100//k,sr//k,axis=0)
            x=x[:int(44100*14)]; m=x.mean(1); pk=np.abs(m).max()+1e-9
            i0=max(0,int(np.argmax(np.abs(m)>pk*.02))-90); x=x[i0:]
            q=re.findall(r'(?<![A-Za-z])([A-G]#?)(-?\d)(?![0-9])',g); fam=os.path.dirname(rel)
            out=re.sub(r'[^A-Za-z0-9]+','_',rel[:-4])+'.flac'
            info={'fam':fam,'nom':g,'dur':round(len(x)/44100,2),'pk':round(float(pk),4)}
            if q:
                info['ecrit']=q[0][0]+q[0][1]; h=freq(x.mean(1),44100,N[q[0][0]])
                if h: info['midi'],info['cents']=int(h[0]),h[1]
            sf.write(f'{D}/{out}',(x/max(1,np.abs(x).max()*1.02)).astype('float32'),44100,format='FLAC',subtype='PCM_16'); index[out]=info
json.dump(index,open('/home/claude/instruments/index.json','w'),indent=0,ensure_ascii=False); print(len(index))
