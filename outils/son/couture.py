"""Rejoue l'enchaînement du jeu à partir des MP3 livrés : niveau d'ensemble, crêtes, raccords, départ des sections."""
import subprocess,sys,json
from studio import *
import arrangements,mondes_suite,boss2; from themes import TH; from boss import B
S='/home/claude/microswipe/sons/musique/'
def dec(f): r=subprocess.run(['ffmpeg','-v','error','-i',f,'-f','f32le','-ac','2','-ar','44100','-'],capture_output=True).stdout; return np.frombuffer(r,'<f4').reshape(-1,2)
def tension(x,t,l=.02):  # saut d'énergie large bande autour du raccord, comparé au reste du morceau
    k=ph(x,3000,2); e=np.sqrt(np.maximum(0,uniform_filter1d((k**2).mean(1),int(l*SR))))+1e-7; i=int(t*SR); return 20*np.log10(e[i-2000:i+2000].max()/np.percentile(e,97))
out=[]
for c in sys.argv[1:] or list(TH)+list(B):
    I=json.load(open(f'musique/{c}/info.json'))['sections']; ordre=[('A','chant'),('B','chant'),('C','chant')]+([('E','chant')] if 'fond-E' in I else [])+[('A','autre' if 'autre-A' in I else 'chant')]+([('D','chant')] if 'fond-D' in I else [])+([('F','chant'),('E','autre')] if 'fond-F' in I else [])
    n=int((sum(I['fond-'+l] for l,_ in ordre)+5)*SR); m=np.zeros((n,2)); q=np.zeros((n,2)); t=0; R=[]
    for l,k in ordre:
        i=int(t*SR); f=dec(f'{S}{c}/fond-{l}.mp3'); g=dec(f'{S}{c}/{k}-{l}.mp3'); a=min(len(f),n-i); m[i:i+a]+=f[:a]; q[i:i+a]+=f[:a]; a=min(len(g),n-i); m[i:i+a]+=g[:a]; 
        if t: R.append(t)
        t+=I['fond-'+l]
        assert len(f)/SR>I['fond-'+l]+2, c
    print(*(c,round(lufs(m),1),round(lufs(q),1),round(float(np.abs(m).max()),2),[round(tension(m,x)) for x in R],[round(tension(q,x)) for x in R]),flush=True)

