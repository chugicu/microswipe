"""Écriture musicale de MicroSwipe : accords, mélodies en degrés, motifs d'accompagnement, rendu par couches."""
import re, numpy as np
from studio import *
PC={'C':0,'C#':1,'Db':1,'D':2,'D#':3,'Eb':3,'E':4,'F':5,'F#':6,'Gb':6,'G':7,'G#':8,'Ab':8,'A':9,'A#':10,'Bb':10,'B':11,'Cb':11}
QUAL={'':[0,4,7],'m':[0,3,7],'maj7':[0,4,7,11],'m7':[0,3,7,10],'7':[0,4,7,10],'maj9':[0,4,7,11,14],'m9':[0,3,7,10,14],'9':[0,4,7,10,14],'6':[0,4,7,9],'m6':[0,3,7,9],'69':[0,4,7,9,14],
 'sus2':[0,2,7],'sus4':[0,5,7],'add9':[0,4,7,14],'madd9':[0,3,7,14],'7sus4':[0,5,7,10],'9sus4':[0,5,7,10,14],'dim':[0,3,6],'dim7':[0,3,6,9],'m7b5':[0,3,6,10],'5':[0,7],'maj7#11':[0,4,7,11,18],'aug':[0,4,8],'m11':[0,3,7,10,17],'mmaj7':[0,3,7,11],'7b9':[0,4,7,10,13],'6sus2':[0,2,7,9]}
MODES={'maj':[0,2,4,5,7,9,11],'min':[0,2,3,5,7,8,10],'dor':[0,2,3,5,7,9,10],'lyd':[0,2,4,6,7,9,11],'mix':[0,2,4,5,7,9,10],'harm':[0,2,3,5,7,8,11],'phr':[0,1,3,5,7,8,10]}
def accord(s):
    s,_,b=s.partition('/'); m=re.match(r'([A-G][#b]?)(.*)',s); r=PC[m[1]]; q=QUAL[m[2]]; return r,[(r+x)%12 for x in q],(PC[b] if b else r)
def melodie(txt,ton,mode):
    """'1 5 6 3' :2' en degrés ; ' monte d'une octave, , descend ; # b altèrent ; . silence ; défaut 1 temps"""
    out=[]; t=0.
    for tok in txt.replace('|',' ').split():
        m=re.match(r"([#b]?)([1-7.])([',]*)(?::([\d.]+))?(!?)$",tok); assert m,tok
        d=float(m[4] or 1)
        if m[2]!='.':
            n=ton+MODES[mode][int(m[2])-1]+12*(m[3].count("'")-m[3].count(','))+{'#':1,'b':-1,'':0}[m[1]]; out.append((t,n,d,1.18 if m[5] else 1.))
        t+=d
    return out,t
def voix(pcs,lo,hi,prec,n):
    """accord voisin du précédent : chaque voix bouge le moins possible"""
    cand=[m for m in range(lo,hi+1) if m%12 in pcs]
    if prec is None:
        c=(lo+hi)/2; base=sorted(cand,key=lambda m:abs(m-c)); ch=[]
        for m in base:
            if all(abs(m-x)>2 for x in ch) and (m%12 not in [x%12 for x in ch] or len(set(pcs))<n): ch.append(m)
            if len(ch)==n: break
        return sorted(ch)
    ch=[]
    for p in prec:
        L=[m for m in cand if m not in ch and all(abs(m-x)>1 for x in ch)]
        if not L: continue
        ch.append(min(L,key=lambda m:abs(m-p)+(2.5 if m%12 in [x%12 for x in ch] else 0)))
    return sorted(ch)
class Section:
    def __init__(s,th,nom,graine=0):
        s.th=th; s.nom=nom; s.b=60/th['bpm']; s.tm=th.get('temps',4); s.ac=[]; 
        for i,bar in enumerate(th['accords'][nom].split()):
            L=bar.split(','); [s.ac.append(((i+j/len(L))*s.tm,s.tm/len(L),accord(a))) for j,a in enumerate(L)]
        s.mes=len(th['accords'][nom].split()); s.duree=s.mes*s.tm*s.b; s.rng=np.random.default_rng(graine+sum(map(ord,th['cle']+nom)))
        s.sw=th.get('swing',0)
    def temps(s,bt):  # swing sur les croches + humain
        f=bt%1; return (bt+(s.sw*.33 if abs(f-.5)<.01 else s.sw*.16 if abs(f-.75)<.01 or abs(f-.25)<.01 else 0))*s.b
    def h(s,ms=7): return float(np.clip(s.rng.normal(0,ms/1000/2),-.012,.02))+.012
    def a(s,bt):
        for t,d,c in s.ac:
            if t<=bt+1e-6<t+d: return c
        return s.ac[-1][2]
LEAD=.05; QUEUE=4.6
def joue(T_,sec,y,bt,**k): T_.pose(y,LEAD+sec.temps(bt)+sec.h(k.pop('hu',7)),**k)
def faire_note(inst,m,d,v,**k):
    if inst=='vibra': return vibra(m,d,v)
    if inst=='cristal': return cristal(m,d,v)
    if inst=='nappe': return nappe(m,d,v,**k)
    if inst=='sous': return sousbasse(m,d,v)
    if inst=='pulse': return pulse(m,d,v,**k)
    if inst=='timbale': return timbale(m,v)
    lo,hi=min(ZONES.setdefault(inst,__import__('studio')._zones(inst))),max(ZONES[inst])
    while m<lo-7: m+=12
    while m>hi+7: m-=12
    return note(inst,m,d,v,**k)
# ---- couches : chacune reçoit (Table, Section, options)
def c_nappe(T_,s,inst='nappe',lo=52,hi=72,n=3,v=.5,coul=900,pan=0,rev=.35,sauf=(),basse=False,recouvre=.25,**_):
    p=None
    for t,d,(r,pcs,b) in s.ac:
        q=[x for x in pcs if x!=r] if len(pcs)>=4 else pcs; p=voix(q,lo,hi,p,n)
        for i,m in enumerate(p):
            kw={'coul':coul,'graine':i} if inst=='nappe' else ({} if inst=='cristal' else {'att':.45,'rel':.9})
            joue(T_,s,faire_note(inst,m,d*s.b*(1+recouvre*.3),v*(1 if i<n-1 else .85),**kw),t,pan=pan+(i-(n-1)/2)*.35,rev=rev,hu=14)
def c_arp(T_,s,inst='kalimba',motif='0 2 1 3',pas=.5,lo=60,hi=84,n=4,v=.45,pan=.2,rev=.3,dly=0.,tenue=None,trous=0.,accent=None,oct_=0,depuis=0,**_):
    P=motif.split(); p=None; k=0; t=0.; acc=None
    while t<s.mes*s.tm-1e-6:
        c=s.a(t)
        if c is not acc: p=voix(c[1],lo,hi,p if p and len(p)==n else None,n); acc=c
        x=P[k%len(P)]; k+=1
        if x!='.' and s.rng.random()>=trous and t>=depuis*s.tm:
            m=p[int(x)%len(p)]+12*(int(x)//len(p))+oct_; vv=v*s.rng.uniform(.8,1.06)*(1.12 if (t%s.tm)<.01 else 1)
            joue(T_,s,faire_note(inst,m,(tenue or pas*1.6)*s.b,vv),t,pan=pan+.25*np.sin(k*1.7),rev=rev,dly=dly)
        t+=pas
def c_basse(T_,s,inst='cbpizz',motif='1:0:1.5 5:2:1',lo=28,hi=43,v=.6,rev=.08,**_):
    """motif : degré(1,5,8,3):temps dans la mesure:durée"""
    for bar in range(s.mes):
        for tok in motif.split():
            g,t0,d=tok.split(':'); t=bar*s.tm+float(t0)
            if float(t0)>=s.tm: continue
            r,pcs,b=s.a(t); pc=b if g in '18' else (pcs[2] if g=='5' and len(pcs)>2 else pcs[1])%12
            m=[x for x in range(lo,hi+1) if x%12==pc]; m=(m[0] if m else lo)+(12 if g=='8' else 0)
            joue(T_,s,faire_note(inst,m,float(d)*s.b,v*s.rng.uniform(.9,1.05)),t,rev=rev,hu=5)
def c_accords(T_,s,inst='fm',rythme='0:1.5 2.5:1',lo=55,hi=74,n=3,v=.42,pan=-.15,rev=.22,egrene=.012,**_):
    p=None
    for bar in range(s.mes):
        for tok in rythme.split():
            t0,d=map(float,tok.split(':')); t=bar*s.tm+t0
            if t0>=s.tm: continue
            c=s.a(t); p=voix([x for x in c[1] if x!=c[0]] if len(c[1])>=4 else c[1],lo,hi,p,n)
            for i,m in enumerate(p): T_.pose(faire_note(inst,m,d*s.b,v*s.rng.uniform(.85,1.05)),LEAD+s.temps(t)+s.h(6)+i*egrene,pan=pan+(i-1)*.15,rev=rev)
def c_chant(T_,s,texte=None,inst='piano',v=.62,pan=0,rev=.35,dly=.12,oct_=0,lie=1.05,double=None,**_):
    N,tot=melodie(texte,s.th['ton'],s.th['mode']); assert abs(tot-s.mes*s.tm)<1e-6,(s.th['cle'],s.nom,inst,tot,s.mes*s.tm)
    for i,(t,m,d,a) in enumerate(N):
        vv=v*a*s.rng.uniform(.88,1.04)*(1.05 if t%s.tm<.01 else .97)
        joue(T_,s,faire_note(inst,m+oct_,d*s.b*lie,vv),t,pan=pan,rev=rev,dly=dly)
        if double: joue(T_,s,faire_note(double[0],m+oct_+double[1],d*s.b*lie,vv*double[2]),t,pan=-pan+.2,rev=rev*1.2)
    return N
BAT={'k':lambda v,g:gcaisse(v*.6),'K':lambda v,g:gcaisse(v*.6,50,150,.34),'b':lambda v,g:balai(v,g=g),'s':lambda v,g:claire(v,g),'h':lambda v,g:frise(v,g=g),'H':lambda v,g:frise(v,.16,g),
 'x':lambda v,g:pas_accorde('Shaker, Small/Mid_ShakerHighFaster',g,1,2.2*v,.3),'c':lambda v,g:boisclic(88-5*(g%2),v),'r':lambda v,g:pb(pas_accorde('Claves1_Hit_v2',0,.8,6*v,.3),4200),
 'j':lambda v,g:pb(pas_accorde('Cajon_hit2_mp',g,1,3*v,.5),3500),'J':lambda v,g:pb(pas_accorde('Cajon_hit1_mp',g,1,3*v,.6),2500),'t':lambda v,g:tom(45,v),'T':lambda v,g:tom(38,v),'m':lambda v,g:tom(52,v),
 'e':lambda v,g:pas_accorde('Brake Drum/BrakeDrum1_YarnM_v2',0,1.5,.8*v,.5),'a':lambda v,g:pas_accorde('Anvil_Hit2_v1',0,1.2,6*v,.6),'q':lambda v,g:pas_accorde('Cabasa',g,1,2*v,.3),'w':lambda v,g:pas_accorde('Cowbell',g,1,.5*v,.3),'y':lambda v,g:cymbale(2.2,v,g=g)}
def c_batterie(T_,s,motifs=None,pas=.5,v=.5,rev=.12,depuis=0,fin=None,**_):
    """motifs : {'k':'X...x...'} : X fort, x normal, - fantôme, . rien ; répété sur la section"""
    for l,m in motifs.items():
        m=m.replace(' ',''); k=int(depuis*s.tm/pas); g=0
        while k*pas<s.mes*s.tm-1e-6:
            c=m[k%len(m)]
            if c!='.' : g+=1; joue(T_,s,BAT[l]({'X':1.,'x':.72,'-':.38}[c]*v*s.rng.uniform(.88,1.05),g),k*pas,pan={'h':.35,'H':.35,'x':-.4,'q':-.4,'c':.45,'r':-.3,'e':.3,'a':-.35,'t':-.2,'m':.25,'w':.4}.get(l,0),rev=rev*(.3 if l in 'kK' else 1),hu=5)
            k+=1
def c_eclats(T_,s,inst='glock',nb=7,lo=79,hi=98,v=.3,rev=.6,dly=.3,**_):
    for t in sorted(s.rng.choice(np.arange(1,s.mes*s.tm*2-2),nb,replace=False)/2):
        L=[m for m in range(lo,hi) if m%12 in s.a(t)[1]]; joue(T_,s,faire_note(inst,int(s.rng.choice(L)),1.5,v*s.rng.uniform(.6,1)),t,pan=s.rng.uniform(-.7,.7),rev=rev,dly=dly,hu=25)
COUCHES={k[2:]:f for k,f in globals().items() if k.startswith('c_')}
def rendre(th,nom,couches,graine=0):
    s=Section(th,nom,graine); T_=Table(s.duree+LEAD,QUEUE)
    for c in couches:
        c=dict(c); f=c.pop('c'); 
        if 'sec' in c and nom[0] not in c.pop('sec'): continue
        if f=='chant' and isinstance(c.get('texte'),dict): 
            if nom not in c['texte']: continue
            c['texte']=c['texte'][nom]
        COUCHES[f](T_,s,**c)
    y=T_.rendu(th.get('t60',2.4),th.get('sombre',4200),dt=s.b*th.get('echo',.75),fb=th.get('fb',.34))
    k=int(1.2*SR); y[-k:]*=(np.cos(np.linspace(0,np.pi/2,k))**2)[:,None]; return y,s.duree
def frottements(th,nom,texte):
    """notes longues à un demi-ton au-dessus d'une note de l'accord : à revoir"""
    s=Section(th,nom); N,tot=melodie(texte,th['ton'],th['mode']); R=[]
    for t,m,d,_ in N:
        for u in {t,*(x for x,_,_ in s.ac if t<x<t+d-.5)}:
            r,pcs,b=s.a(u); reste=min(t+d,99)-u
            if m%12 not in pcs and reste>=1 and any((m-p)%12==1 for p in pcs): R.append(f'{nom} mes{int(u//s.tm)+1} t{u%s.tm:g} {m%12} sur {pcs}')
    return (tot,s.mes*s.tm),R
