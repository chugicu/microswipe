import sys,json,glob,os,numpy as np,soundfile as sf
from studio import *
def bandes(x):
    X=np.abs(np.fft.rfft(x.mean(1)*np.hanning(len(x))))**2; f=np.fft.rfftfreq(len(x),1/SR); t=X[(f>30)].sum(); 
    return [10*np.log10(X[(f>=a)&(f<b)].sum()/t+1e-9) for a,b in ((30,120),(120,400),(400,1500),(1500,5000),(5000,16000))]
def chroma(x):
    X=np.abs(np.fft.rfft(x.mean(1)*np.hanning(len(x))))**2; f=np.fft.rfftfreq(len(x),1/SR); k=(f>110)&(f<2200); m=69+12*np.log2(f[k]/440); pc=np.round(m).astype(int)%12; c=np.bincount(pc,X[k],12); ec=(m-np.round(m)); w=X[k]
    return c/c.sum(), float((ec*w).sum()/w.sum()*100), float(w[np.abs(ec)<.2].sum()/w.sum())
if __name__=='__main__':
    from ecriture import MODES; import arrangements,mondes_suite,boss2; from themes import TH; from boss import B; TH={**TH,**B}
    for d in sys.argv[1:] or sorted(TH):
        I=json.load(open(f'musique/{d}/info.json')); g=TH[d]['ton']%12; sc=set((g+i)%12 for i in MODES[TH[d]['mode']]); print(d,I['titre'])
        for k,L in I['sections'].items():
            x,_=sf.read(f'musique/{d}/{k}.wav'); y=x[:int(L*SR)]; c,e,j=chroma(y)
            print('  %-8s LU%5.1f tel%+.0f pk%.2f |'%(k,lufs(y),lufs(telephone(y))-lufs(y),np.abs(x).max()),' '.join('%4.0f'%b for b in bandes(y)),'| gamme %.0f%% cents%+.0f net%.0f%% mono%.2f'%(100*sum(c[i] for i in sc),e,j*100,np.corrcoef(y.T)[0,1]))
