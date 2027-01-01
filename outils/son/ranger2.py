"""Range les trois banques de la deuxième version : Steinway, Rhodes, batterie (44,1 kHz, stéréo, niveau ramené à 1, niveau d'origine noté)."""
import os,re,json,numpy as np,soundfile as sf
from scipy.signal import resample_poly
P='/home/claude/prospect/'; D='/home/claude/instruments/v2/'; I={}
def lis(p):
    x,sr=sf.read(p,always_2d=True,dtype='float64')
    if x.shape[1]==1: x=np.repeat(x,2,1)
    if sr==48000: x=resample_poly(x,147,160,axis=0)
    return x
def pose(nom,x,**k):
    pk=np.abs(x).max()+1e-12; m=np.abs(x).max(1); i0=max(0,int(np.argmax(m>pk*.012))-60); x=x[i0:]; 
    sf.write(D+nom+'.flac',(x/pk*.98).astype('float32'),44100,format='FLAC',subtype='PCM_24'); I[nom]=dict(pk=round(float(pk),5),dur=round(len(x)/44100,2),**k)
for c,f in enumerate(('PP','MP','MF','FF')):
    for l in open(f'{P}SplendidGrandPiano/Data/{f}.txt'):
        m=re.search(r'pitch_keycenter=0*(\d+).*?sample=(.+?)\.\$EXT(.*)',l)
        if not m: continue
        nom=m[2]; cand=[g for g in os.listdir(P+'SplendidGrandPiano/Samples') if g.lower()==(nom+'.flac').lower()]
        if not cand: print('absent',nom); continue
        o=re.search(r'offset=(\d+)',l); x=lis(P+'SplendidGrandPiano/Samples/'+cand[0])[int(o[1]) if o else 0:]
        t=re.search(r'tune=(-?\d+)',l); pose(f'steinway-{c}-{int(m[1]):03d}',x,inst='steinway',couche=c,midi=int(m[1]),cents=int(t[1]) if t else 0)
for g in sorted(os.listdir(P+'jlearman.jRhodes3d/jRhodes3d-mono')):
    m=re.match(r'A_(\d+)__\S+_(\d)\.flac',g)
    if m: pose(f'rhodes-{int(m[2])-1}-{int(m[1]):03d}',lis(P+'jlearman.jRhodes3d/jRhodes3d-mono/'+g),inst='rhodes',couche=int(m[2])-1,midi=int(m[1]),cents=0)
S=P+'virtuosity_drums/Samples/'
for d in ('kick','hh','snare','htom','ltom','ride','flatride','crash'):
    for g in sorted(os.listdir(S+'oh/'+d)):
        n=g[3:-5]; x=lis(S+'oh/'+d+'/'+g)*.9
        for mic,k in (('mid',.8),('kickmic',1.1)):
            p=f'{S}{mic}/{d}/{mic}_{n}.flac'
            if os.path.exists(p): y=lis(p); L=max(len(x),len(y)); x=np.pad(x,((0,L-len(x)),(0,0)))+np.pad(y,((0,L-len(y)),(0,0)))*k
        m=re.match(r'([a-z]+_[a-z]+)_vl(\d+)(?:_rr(\d+))?',n)
        if not m: print('?',n); continue
        pose('bat-'+n,x,inst=m[1],couche=int(m[2]),rr=int(m[3] or 1))
for d in sorted(os.listdir(S+'perc/mid')):
    for g in sorted(os.listdir(S+'perc/mid/'+d)):
        m=re.match(r'(.+?)_(?:v(\d+)_)?rr(\d+)',g); 
        if m: pose('perc-'+g[:-4],lis(S+'perc/mid/'+d+'/'+g),inst=m[1],couche=int(m[2] or 1),rr=int(m[3]))
        else: pose('perc-'+g[:-4],lis(S+'perc/mid/'+d+'/'+g),inst=g[:-4],couche=1,rr=1)
json.dump(I,open('/home/claude/instruments/index2.json','w'),indent=0)
import collections; c=collections.Counter(v['inst'] for v in I.values()); print(len(I),dict(c))
