"""Studio de MicroSwipe : échantillonneur, synthèse, espace et mixage (tout en numpy, 44,1 kHz)."""
import json, re, numpy as np, soundfile as sf
from functools import lru_cache
from scipy.signal import butter, sosfilt, sosfiltfilt, fftconvolve
from scipy.ndimage import map_coordinates, maximum_filter1d, uniform_filter1d
import pyloudnorm as pyln
SR=44100; I='/home/claude/instruments'
IDX=json.load(open(I+'/index.json'))
NOMS={'C':0,'D':2,'E':4,'F':5,'G':7,'A':9,'B':11}
def midi(n):
    m=re.match(r'([A-G])([#b]?)(-?\d)',n); return 12*(int(m[3])+1)+NOMS[m[1]]+{'#':1,'b':-1,'':0}[m[2]]
hz=lambda m:440*2**((np.asarray(m,float)-69)/12)
# --- filtres
def filtre(x,typ,fc,ordre=2,aller_retour=False):
    s=butter(ordre,np.clip(np.asarray(fc,float)/(SR/2),1e-4,.98),typ,output='sos')
    return (sosfiltfilt if aller_retour else sosfilt)(s,x,axis=0)
pb=lambda x,f,o=2:filtre(x,'low',f,o); ph=lambda x,f,o=2:filtre(x,'high',f,o); pbande=lambda x,a,b,o=2:filtre(x,'band',[a,b],o)
def etagere(x,f,db):  # étagère aiguë douce
    a=ph(x,f,1); return x+a*(10**(db/20)-1)
def cloche(x,f,db,q=1.):
    A=10**(db/40); w=2*np.pi*f/SR; al=np.sin(w)/(2*q); c=np.cos(w)
    b=np.array([1+al*A,-2*c,1-al*A]); a=np.array([1+al/A,-2*c,1-al/A]); 
    return sosfilt(np.r_[b/a[0],a/a[0]][None],x,axis=0)
# --- échantillons
F={ # nom : (fragment de famille, filtre de nom, décalage d'octave, gain, passe-bas, attaque, relâche)
 'piano':('Upright Piano, Knight','',12,.9,3200,.002,.35),'pianoclair':('Upright Piano, Knight','',12,.8,7500,.002,.35),
 'marimba':('Marimba','',12,.8,5200,.001,.5),'balafon':('Balafon','',12,.7,5000,.001,.4),'kalimba':('Kalimba','',12,.75,6000,.001,.6),
 'glock':('Glockenspiel','soft',12,.45,8000,.001,.9),'carillon':('Hand Chimes','',12,.6,6500,.003,1.2),'harpe':('Concert Harp','',0,.8,7000,.001,.9),
 'fm':('FM Piano','',0,.7,4200,.002,.3),'luth':('Harpsichord','',12,.5,5200,.001,.25),'psalterion':('Psaltery','',12,.5,6500,.001,.6),
 'verre':('Wine Glasses','',12,.55,5000,.6,1.2),'orgue':('Renaissance Organ','',12,.4,2600,.06,.25),
 'violons':('Violin Section/susVib','',12,.6,5200,.22,.6),'violonspizz':('Violin Section/Pizz','',12,.75,7000,.001,.4),'violonsspic':('Violin Section/Spic','',12,.65,7500,.001,.25),'violonstrem':('Violin Section/Trem','',12,.5,5500,.2,.5),
 'altos':('Viola Section/susvib','',12,.6,4600,.22,.6),'altospizz':('Viola Section/pizz','',12,.75,6500,.001,.4),
 'celli':('Cello Section/susvib','',12,.7,4200,.2,.6),'cellipizz':('Cello Section/pizz','',12,.8,5500,.001,.5),'cellispic':('Cello Section/spic','',12,.7,6500,.001,.25),
 'cbpizz':('Contrabass/Pizz','',12,.95,3000,.001,.3),'cb':('Contrabass/SusVib','',12,.8,2600,.15,.4),
 'basson':('Bassoon/sus','',12,.55,4200,.05,.2),'bassonst':('Bassoon/stac','',12,.65,5500,.001,.15),'clar':('Clarinet/susLong','',12,.55,4600,.05,.25),'clarst':('Clarinet/stac','',12,.6,6000,.001,.15),
 'flute':('Flute/susvib','',12,.55,6500,.05,.25),'flutest':('Flute/stac','',12,.6,8000,.001,.15),'hautbois':('Oboe/Sus','',12,.42,5000,.05,.2),'hautboisst':('Oboe/Stacc','',12,.5,6500,.001,.15),
 'cor':('F Horn/sus','_v1_',12,.6,3200,.06,.3),'corst':('F Horn/stac','',12,.65,4800,.001,.2),'tromb':('Trombone/sus','',12,.5,3600,.05,.25),'trombst':('Trombone/stac','',12,.6,5500,.001,.2),
 'tubast':('Tuba/stac','',12,.75,3600,.001,.2),'trompst':('Trumpet/stac','',12,.45,6500,.001,.2),'trompsourd':('harmonM','',12,.35,6000,.04,.2),'picst':('Piccolo/Stac','',12,.4,9000,.001,.15),'flbec':('Recorder/Staccato','',12,.5,7000,.001,.15)}
def _zones(nom):
    fam,flt,oct_,*_=F[nom]; Z={}
    for k,v in IDX.items():
        if fam in v['fam'] and flt in v['nom'] and 'ecrit' in v:
            m=midi(v['ecrit'])+oct_; d=v.get('cents',0) if v.get('midi')==m else 0
            if v['pk']<.002: continue
            if m not in Z or v['pk']>2*Z[m][2] or (abs(d)<abs(Z[m][1]) and v['pk']>.5*Z[m][2]): Z[m]=(k,d if abs(d)<.45 else 0,v['pk'])
    return {m:z[:2] for m,z in Z.items()}
def _portillon(y):
    # efface le souffle d'enregistrement à la fin des sons qui s'éteignent
    B=1024; n=len(y)//B
    if n<20: return y
    r=np.sqrt((y[:n*B].reshape(n,B,2)**2).mean((1,2)))+1e-9; pl=np.percentile(r,6)
    if r.max()/pl<25: return y
    g=np.clip(r/(pl*2.2)-.6,0,1); i=int(np.argmax(r)); g[:i]=1; g=np.minimum.accumulate(uniform_filter1d(g,5)); g[:i]=1
    return y*np.interp(np.arange(len(y)),np.arange(n)*B+B/2,g)[:,None]
ZONES={}
@lru_cache(maxsize=4000)
def _hauteur(nom,m16):
    m=m16/16; Z=ZONES.setdefault(nom,_zones(nom)); r=min(Z,key=lambda z:(abs(z-m),z)); k,d=Z[r]
    x,_=sf.read(f'{I}/son/{k}',dtype='float32',always_2d=True)
    if x.shape[1]==1: x=np.repeat(x,2,1)
    q=2**((m-r-d)/12); n=int(len(x)/q)-2; pos=np.arange(n)*q
    y=np.stack([map_coordinates(x[:,c],[pos],order=3,mode='constant') for c in (0,1)],1)
    # égalise le niveau ressenti d'une note à l'autre
    y=_portillon(y); y=pb(y,F[nom][4],2); w=ph(y[:int(.6*SR)],300,1)+.35*y[:int(.6*SR)]; e=np.sqrt((w**2).mean())+1e-7; y=y*np.clip(.1/e,.05,80); return y.astype('float32')
def note(nom,m,dur,vel=.7,att=None,rel=None):
    x=_hauteur(nom,int(round(m*16))); _,_,_,g,_,a0,r0=F[nom]; a=a0 if att is None else att; r=r0 if rel is None else rel
    n=min(len(x),int((dur+r)*SR)); y=x[:n].copy(); e=np.ones(n)
    na=max(8,min(int(a*SR),n)); e[:na]*=np.sin(np.linspace(0,np.pi/2,na))**1.5
    nr=min(int(r*SR),n); e[-nr:]*=np.cos(np.linspace(0,np.pi/2,nr))**2
    y*=e[:,None]*g*vel
    if vel<.75: y=pb(y,max(900,F[nom][4]*(.6+.55*vel)),1)  # plus doux = plus feutré
    return y
def pas_accorde(frag,i=0,taux=1.,gain=1.,maxi=3.):
    L=sorted(k for k,v in IDX.items() if frag in (v['fam']+'/'+v['nom'])); assert L,frag
    x,_=sf.read(f'{I}/son/{L[i%len(L)]}',dtype='float32',always_2d=True); 
    if x.shape[1]==1: x=np.repeat(x,2,1)
    if taux!=1:
        pos=np.arange(int(len(x)/taux)-2)*taux; x=np.stack([map_coordinates(x[:,c],[pos],order=3) for c in (0,1)],1)
    n=min(len(x),int(maxi*SR)); x=x[:n].copy(); k=min(n,int(.08*SR)); x[-k:]*=np.linspace(1,0,k)[:,None]; return x*gain
# --- synthèse
def T(d): return np.arange(int(d*SR))/SR
def env(n,a,r):
    e=np.ones(n); na=min(n,max(2,int(a*SR))); nr=min(n,max(2,int(r*SR))); e[:na]*=np.sin(np.linspace(0,np.pi/2,na))**2; e[-nr:]*=np.cos(np.linspace(0,np.pi/2,nr))**2; return e
def modal(f,parts,d,rng=None,frappe=.004):
    """parts : (rapport, amplitude, durée -60 dB)"""
    t=T(d); y=np.zeros_like(t)
    for r,a,q in parts:
        if f*r<SR*.45: y+=a*np.sin(2*np.pi*f*r*t+(0 if rng is None else rng.uniform(0,.6)))*np.exp(-6.9*t/q)
    n=max(4,int(frappe*SR)); y[:n]*=np.linspace(0,1,n); k=min(len(y),int(.03*SR)); y[-k:]*=np.linspace(1,0,k); return y
def vibra(m,dur,vel=.7):
    d=min(6,dur+2.2); t=T(d); y=modal(hz(m),[(1,1,5.5),(4,.16*vel,1.6),(10,.05*vel,.35)],d); tr=1-.16*(1-np.cos(2*np.pi*4.6*t))/2
    y*=tr*env(len(y),.002,.9); return np.stack([y*(1+.08*np.sin(2*np.pi*4.6*t)),y*(1-.08*np.sin(2*np.pi*4.6*t))],1)*.34*vel
def nappe(m,dur,vel=.6,coul=900,larg=.09,graine=0,att=1.1,rel=1.6):
    """nappe chaude : trois oscillateurs riches légèrement désaccordés, filtre qui respire"""
    rng=np.random.default_rng(int(m*7+graine)); d=dur+rel; t=T(d); out=np.zeros((len(t),2))
    for i,dt in enumerate((-larg,0,larg)):
        f=hz(m+dt); s=np.zeros(len(t)); ph0=rng.uniform(0,6.28)
        drift=.0012*np.sin(2*np.pi*rng.uniform(.07,.2)*t+ph0)
        phi=2*np.pi*np.cumsum(f*(1+drift))/SR+ph0
        for h in range(1,14):
            if f*h>7000: break
            amp=h**-.8*np.exp(-(f*h/(coul*1.9))**1.1); 
            if amp<2e-3: continue
            s+=amp*np.sin(h*phi+rng.uniform(0,6.28))*(1+.25*np.sin(2*np.pi*rng.uniform(.05,.17)*t+h))
        p=(-.6,0,.6)[i]; out[:,0]+=s*np.sqrt((1-p)/2); out[:,1]+=s*np.sqrt((1+p)/2)
    return out*env(len(t),min(att,dur*.6),rel)[:,None]*.16*vel
def cristal(m,dur,vel=.5,graine=0):
    """verre frotté : partiels purs qui battent"""
    rng=np.random.default_rng(int(m*3+graine)); d=dur+1.8; t=T(d); f=hz(m); L=np.zeros(len(t)); R=L.copy()
    for r,a in ((1,1),(2.003,.22),(3.01,.07),(4.2,.02)):
        w=.5+.5*np.sin(2*np.pi*rng.uniform(.12,.4)*t+rng.uniform(0,6)); s=a*np.sin(2*np.pi*f*r*t+rng.uniform(0,6)+.5*np.sin(2*np.pi*4.1*t)*.05)
        L+=s*(.6+.4*w); R+=s*(1-.4*w)
    return np.stack([L,R],1)*env(len(t),min(1.4,dur*.5),1.8)[:,None]*.13*vel
def sousbasse(m,dur,vel=.7):
    d=dur+.25; t=T(d); f=hz(m); y=np.sin(2*np.pi*f*t)+.42*np.sin(4*np.pi*f*t)*np.exp(-t*1.2)+.24*np.sin(6*np.pi*f*t)*np.exp(-t*1.8)+.1*np.sin(8*np.pi*f*t)*np.exp(-t*2.5)
    y*=env(len(t),.018,.22)*np.exp(-t*.35); return np.stack([y,y],1)*.36*vel
def pulse(m,dur,vel=.5,coul=1400):
    d=dur+.25; t=T(d); f=hz(m); y=np.zeros(len(t))
    for h in range(1,24):
        if f*h>9000: break
        y+=np.sin(2*np.pi*f*h*t)*(1/h)*np.exp(-(f*h/coul)*(.35+t*5))
    y*=env(len(t),.004,.2)*np.exp(-t*3.2); return np.stack([y,y],1)*.3*vel
def timbale(m,vel=.7,d=2.4):
    rng=np.random.default_rng(int(m)); y=modal(hz(m),[(1,1,2.2),(1.5,.6,1.7),(1.98,.35,1.3),(2.44,.2,.9),(.62,.35,.25)],d); n=rng.normal(size=len(y))*np.exp(-T(d)*60)[:len(y)]; y+=pb(n,900)*.5
    return np.stack([y,y],1)*.38*vel
def gcaisse(vel=.7,f0=46,f1=105,d=.42):
    t=T(d); f=f0+(f1-f0)*np.exp(-t*38); y=np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t*9)*env(len(t),.003,.08); return np.stack([y,y],1)*.62*vel
def tom(m,vel=.7,d=.9):
    t=T(d); f=hz(m)*(1+.25*np.exp(-t*30)); y=np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t*6)+.3*np.sin(2*np.pi*np.cumsum(f*1.55)/SR)*np.exp(-t*11)
    y+=pb(np.random.default_rng(3).normal(size=len(t)),1800)*np.exp(-t*90)*.5; y*=env(len(t),.002,.1); return np.stack([y,y],1)*.42*vel
def balai(vel=.6,d=.24,g=0):
    rng=np.random.default_rng(100+g); t=T(d); n=rng.normal(size=(len(t),2)); y=pbande(n,900,6500,1); return y*(np.exp(-t*17)*np.minimum(1,t/.006))[:,None]*.17*vel
def claire(vel=.6,g=0,d=.28):
    rng=np.random.default_rng(200+g); t=T(d); n=pbande(rng.normal(size=(len(t),2)),700,8000,1)*np.exp(-t*20)[:,None]*.26; c=(np.sin(2*np.pi*186*t)+.6*np.sin(2*np.pi*331*t))*np.exp(-t*28)*.34; return (n+c[:,None])*env(len(t),.001,.05)[:,None]*vel
def frise(vel=.5,d=.05,g=0,f=6500):
    rng=np.random.default_rng(300+g); t=T(d+.03); y=ph(rng.normal(size=(len(t),2)),f,2)*np.exp(-t/d*3.2)[:,None]; return y*env(len(t),.001,.01)[:,None]*.13*vel
def boisclic(m=84,vel=.5):
    y=modal(hz(m),[(1,1,.09),(2.7,.4,.05),(5.1,.15,.03)],.16,frappe=.0008); return np.stack([y,y],1)*.35*vel
def cymbale(d=2.5,vel=.5,montee=False,g=0):
    rng=np.random.default_rng(400+g); t=T(d); n=ph(rng.normal(size=(len(t),2)),2600,1); n=pb(n,11000,1); mod=sum(np.sin(2*np.pi*f*t+rng.uniform(0,6)) for f in rng.uniform(3000,9000,14))*.12; y=n*.5+mod[:,None]*.5
    e=(t/d)**2.6*env(len(t),.02,.06) if montee else np.exp(-t*3.1/d*1.4)*env(len(t),.003,.2); return y*e[:,None]*.15*vel
# --- espace
@lru_cache(None)
def salle(t60=2.2,pre=.018,sombre=4200,graine=5):
    rng=np.random.default_rng(graine); n=int((t60*1.15+pre)*SR); t=np.arange(n)/SR; x=rng.normal(size=(n,2)); 
    b1=pb(x,350,1)*np.exp(-6.9*t/(t60*1.05))[:,None]; b2=pbande(x,350,1800,1)*np.exp(-6.9*t/t60)[:,None]; b3=pbande(x,1800,sombre,1)*np.exp(-6.9*t/(t60*.55))[:,None]
    y=b1*.75+b2+b3*.8; k=int(.03*SR); y[:k]*=np.linspace(0,1,k)[:,None]; o=np.zeros((n+int(pre*SR),2)); o[int(pre*SR):]=y
    for dt,g,p in ((.011,.5,-.7),(.017,.42,.6),(.023,.36,-.3),(.031,.3,.8),(.041,.22,-.9)):
        i=int((dt+pre)*SR); o[i,0]+=g*(1-p)*3; o[i,1]+=g*(1+p)*3
    return ph(o,140,1)/np.sqrt((o**2).sum(0).mean())
def reverbe(x,t60=2.2,sombre=4200,pre=.018):
    ir=salle(t60,pre,sombre); return np.stack([fftconvolve(x[:,c],ir[:,c]) for c in (0,1)],1)
def echo(x,dt,fb=.38,n=5,coul=2600):
    o=np.zeros((len(x)+int(dt*n*SR)+1,2)); y=x
    for i in range(1,n+1):
        y=pb(y,coul,1)*fb if i>1 else pb(y,coul,1); k=int(i*dt*SR); z=y[:,::-1] if i%2 else y; o[k:k+len(z)]+=z
    return o
def bande(x,wow=.0011,sat=1.15,coul=9500):
    """bande magnétique : léger pleurage, saturation douce"""
    n=len(x); t=np.arange(n)/SR; d=(wow*np.sin(2*np.pi*.55*t)+wow*.25*np.sin(2*np.pi*5.3*t))*SR*.35; p=np.clip(np.arange(n)-d-wow*SR,0,n-1)
    y=np.stack([map_coordinates(x[:,c],[p],order=1) for c in (0,1)],1); y=np.tanh(y*sat)/sat; return pb(y,coul,1)
# --- mixage
class Table:
    def __init__(s,duree,queue=4.5): s.n=int((duree+queue)*SR); s.sec=np.zeros((s.n,2)); s.env=np.zeros((s.n,2)); s.del_=np.zeros((s.n,2))
    def pose(s,y,t,pan=0,gain=1.,rev=.25,dly=0.):
        i=int(round(t*SR)); 
        if i<0: y=y[-i:]; i=0
        n=min(len(y),s.n-i)
        if n<=0: return
        l,r=np.cos((pan+1)*np.pi/4)*1.414,np.sin((pan+1)*np.pi/4)*1.414; z=y[:n]*np.array([min(l,1.25),min(r,1.25)])*gain
        s.sec[i:i+n]+=z
        if rev: s.env[i:i+n]+=z*rev
        if dly: s.del_[i:i+n]+=z*dly
    def rendu(s,t60=2.4,sombre=4200,dt=.4,fb=.36):
        d=echo(s.del_,dt,fb)[:s.n]; w=reverbe(s.env+d*.35,t60,sombre)[:s.n]; return s.sec+d*.8+w*.85
mesureur=pyln.Meter(SR)
def lufs(x): 
    if len(x)<SR*.5: x=np.pad(x,((0,int(SR*.5)-len(x)+10),(0,0)))
    return mesureur.integrated_loudness(x)
def limiteur(x,plafond=.84,rel=.09):
    pk=np.abs(x).max(1); g=np.minimum(1,plafond/np.maximum(maximum_filter1d(pk,int(.006*SR)*2+1),1e-9))
    if g.min()>=1: return x
    a=np.exp(-1/(rel*SR)); inv=1-g; o=np.empty_like(inv); v=0.
    # relâche exponentielle par blocs de 32 pour la vitesse
    B=32; m=len(inv)//B+1; blk=np.pad(inv,(0,m*B-len(inv))).reshape(m,B).max(1); ab=a**B; e=np.empty(m)
    for i in range(m): v=max(blk[i],v*ab); e[i]=v
    o=np.interp(np.arange(len(inv)),np.arange(m)*B+B/2,maximum_filter1d(e,3)); o=uniform_filter1d(o,int(.004*SR)); return x*np.minimum(1-o,1)[:,None]
def compresse(x,seuil=-22,ratio=1.8,att=.03,rel=.25):
    B=64; n=len(x)//B+1; p=np.pad(x,((0,n*B-len(x)),(0,0))); r=np.sqrt((p.reshape(n,B,2)**2).mean((1,2)))+1e-7; db=20*np.log10(r); g=np.minimum(0,(seuil-db)*(1-1/ratio)); v=0.; o=np.empty(n); ca,cr=np.exp(-B/SR/att),np.exp(-B/SR/rel)
    for i in range(n): c=ca if g[i]<v else cr; v=g[i]+(v-g[i])*c; o[i]=v
    return x*(10**(np.interp(np.arange(len(x)),np.arange(n)*B+B/2,o)/20))[:,None]

def largeur(x,k):
    m=x.mean(1,keepdims=True); return m+(x-m)*k
def presence(x,f=1100,dose=.5):
    """harmoniques douces au-dessus de f : la musique reste audible sur un haut-parleur de téléphone"""
    b=pbande(x,250,1400,1); e=np.sqrt((b**2).mean())+1e-9; return x+ph(np.tanh(b/e*.9)*e,f,2)*dose
def telephone(x): return ph(x.mean(1,keepdims=True).repeat(2,1),420,3)
