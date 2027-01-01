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
CORDES=('violons','altos','celli','violonstrem')
def faire_note(inst,m,d,v,**k):
    if inst in ('vibra','celesta'): return celesta(m,d,v) if inst=='celesta' else vibra(m,d,v)
    if inst=='cristal': return nappe2('voile',m,d,v*1.6)
    if inst=='nappe': return nappe2('soie',m,d,v*.62,graine=k.get('graine',0),att=k.get('att',1.1),rel=k.get('rel',1.8))
    if inst in PADS: return nappe2(inst,m,d,v)
    if inst=='sous': return sousbasse(m,d,v*.8)
    if inst in ('pulse','fm','rhodes'): return touche('rhodes',m,d,v*(.9 if inst!='pulse' else 1.3))
    if inst in ('piano','feutre'): return touche('steinway',m,d,v,feutre=True,rel=k.get('rel'))
    if inst in ('pianoclair','steinway'): return touche('steinway',m,d,v,rel=k.get('rel'))
    if inst=='timbale': return timbale(m,v)
    lo,hi=min(ZONES.setdefault(inst,__import__('studio')._zones(inst))),max(ZONES[inst])
    while m<lo-7: m+=12
    while m>hi+7: m-=12
    if inst in CORDES and d>.3: return archets(inst,m,d,v,**{x:y for x,y in k.items() if x in('att','rel','cresc')})
    return note(inst,m,d,v,**{x:y for x,y in k.items() if x in('att','rel')})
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
            dd=(tenue or pas*1.6)
            if inst in ('piano','steinway','feutre','rhodes','fm'): dd=max(dd,next((x+y-t for x,y,_ in s.ac if x<=t+1e-6<x+y),dd))
            joue(T_,s,faire_note(inst,m,dd*s.b,vv),t,pan=pan+.25*np.sin(k*1.7),rev=rev,dly=dly)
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
    hauts=[m for _,m,_,_ in N]; h0,h1=min(hauts),max(hauts)+.1
    for i,(t,m,d,a) in enumerate(N):
        lie_=lie+(.06 if i+1<len(N) and abs(N[i+1][0]-t-d)<.01 and inst in CORDES+('flute','clar','hautbois','basson','cor','trompsourd') else 0)
        vv=v*a*(.82+.26*(m-h0)/(h1-h0))*s.rng.uniform(.94,1.04)*(1.04 if t%s.tm<.01 else .97)
        joue(T_,s,faire_note(inst,m+oct_,d*s.b*lie_,vv),t,pan=pan,rev=rev,dly=dly)
        if double: joue(T_,s,faire_note(double[0],m+oct_+double[1],d*s.b*lie_,vv*double[2]),t,pan=-pan+.2,rev=rev*1.2)
    return N
LONG=lambda inst,taux=1.,maxi=3.,gn=1.:(lambda v,g:coup(inst,v,g,taux,maxi)*gn)
BAT={'k':LONG('kick_snoff',1.,1.5,1.0),'K':LONG('kick_snon',1.,1.5,1.15),'s':LONG('snare_center',1.,1.5,.9),'g':LONG('snare_offcenter',1.,1.,.55),'b':LONG('snare_offcenter',1.,1.2,.7),'r':LONG('snare_crossstick',1.,1.,.85),
 'h':LONG('hh_closed',1.,.6,.5),'H':LONG('hh_half',1.,.8,.3),'o':LONG('hh_open',1.,1.6,.55),'p':LONG('hh_pedal',1.,.6,.45),'d':LONG('ride_ride',1.,2.6,1.0),'D':LONG('ride_bell',1.,2.6,.9),'f':LONG('flatride_ride',1.,2.6,1.1),'z':LONG('crash_crash',1.,4.,.55),'y':LONG('crash_sizzle',1.,4.,.5),
 't':LONG('ltom_center',1.,2.,.9),'T':LONG('ltom_center',.62,3.,1.1),'m':LONG('htom_center',1.,2.,.9),'x':lambda v,g:coup(('LShaker_Shake1D','LShaker_Shake1U')[g%2],v,g,1.,.5)*.32,'q':LONG('Cabasa1_Rub',1.,.5,.35),
 'n':LONG('Conga_22_HitN_1_50',1.35,1.5,.75),'N':LONG('Tumba_24_HitN_41_70',1.2,1.5,.75),'B':LONG('BongoH_Hit1',1.,1.,.6),'b2':LONG('BongoL_Hit1',1.,1.,.6),'c':LONG('Claves1_Hit',1.,.6,.3),'w':LONG('Cowbell1_Normal',1.,.8,.3),'i':LONG('Triangle1_Hit',1.,2.5,.22),'u':LONG('Sleighbells_Hit',1.,1.,.3),'v':LONG('Tamb1_Shake',1.,.7,.32),
 'j':lambda v,g:pas_accorde('Cajon_hit2_mp',g,1,3*v,.5),'J':lambda v,g:pas_accorde('Cajon_hit1_mp',g,1,3*v,.6),'e':lambda v,g:pas_accorde('Brake Drum/BrakeDrum1_YarnM_v2',0,1.5,.8*v,.5),'a':lambda v,g:pas_accorde('Anvil_Hit2_v1',0,1.2,6*v,.6)}
PANB={'h':.3,'H':.3,'o':.3,'p':.3,'x':-.4,'q':-.4,'c':.45,'r':-.1,'e':.3,'a':-.35,'t':-.3,'m':.25,'w':.4,'d':-.3,'D':-.3,'f':-.3,'n':.35,'N':-.35,'B':.3,'i':.5,'v':.4,'u':-.4,'z':.2,'y':-.2}
def c_batterie(T_,s,motifs=None,pas=.25,v=.6,rev=.10,depuis=0,fin=None,crash=False,**_):
    """motifs : {'k':'X...x...'} ; X fort, x normal, o moyen, - fantôme, . rien. `fin` : motif de relance joué dans la dernière mesure."""
    n=s.mes*s.tm/pas; par=s.tm/pas
    for l,m in motifs.items():
        m=m.replace(' ',''); k=int(depuis*par); g=int(s.rng.integers(0,50))
        while k<n-1e-6:
            der=fin is not None and k>=n-par/2
            c=(fin.get(l,'').replace(' ','').ljust(int(par/2),'.')[int(k-(n-par/2))] if der else m[k%len(m)])
            if c!='.':
                g+=1; joue(T_,s,BAT[l](min(.97,{'X':1.05,'x':.78,'o':.6,'-':.38}[c]*v*s.rng.uniform(.9,1.06)),g),k*pas,pan=PANB.get(l,0),rev=rev*(.35 if l in 'kK' else 1),hu=6)
            k+=1
        if fin:
            for l2 in set(fin)-set(motifs):
                for q,c in enumerate(fin[l2].replace(' ','')):
                    if c!='.': joue(T_,s,BAT[l2]({'X':1.,'x':.78,'o':.6,'-':.38}[c]*v,q+3),(n-par/2+q)*pas,pan=PANB.get(l2,0),rev=rev,hu=5)
            fin={k_:v_ for k_,v_ in fin.items() if k_ in motifs}
    if crash: joue(T_,s,BAT['z'](v*.95,len(s.nom)),0,pan=.15,rev=rev*1.5)
def c_montee(T_,s,temps=3,v=.4,**_): joue(T_,s,montee_cymbale(temps*s.b,v,len(s.nom)),s.mes*s.tm-temps,rev=.15,hu=0)
def c_gliss(T_,s,t=0,sens=1,lo=55,hi=96,v=.36,duree=1.,**_):
    c=s.a(min(t+duree,s.mes*s.tm-.1)); L=[m for m in range(lo,hi) if m%12 in c[1] or m%12==(c[0]+2)%12][::sens]
    for i,m in enumerate(L): joue(T_,s,faire_note('harpe',m,1.2,v*(.6+.5*i/len(L))),t+duree*(i/len(L))**.9,pan=-.6+1.2*i/len(L),rev=.4,hu=3)
def c_contre(T_,s,inst='violons',lo=67,hi=84,v=.34,pan=-.2,rev=.45,cresc=.4,oct2=None,**_):
    """contrechant lié : la tierce ou la septième de chaque accord, au plus près de la précédente"""
    p=None; L=[]
    for t,d,(r,pcs,b) in s.ac:
        g=[pcs[1]]+([pcs[3]] if len(pcs)>3 else [])+([pcs[4]] if len(pcs)>4 else [pcs[2]]); C=[m for m in range(lo,hi+1) if m%12 in g]; c=(lo+hi)/2 if p is None else p
        m=min(C,key=lambda m:abs(m-c)+(.8 if m==p else 0)); 
        if L and L[-1][1]==m: L[-1][2]+=d
        else: L.append([t,m,d])
        p=m
    for t,m,d in L:
        joue(T_,s,faire_note(inst,m,d*s.b*1.04,v,att=.3,rel=.5,cresc=cresc),t,pan=pan,rev=rev,hu=12)
        if oct2: joue(T_,s,faire_note(oct2,m-12,d*s.b*1.04,v*.8,att=.3,rel=.5),t,pan=-pan,rev=rev,hu=12)
def c_marche(T_,s,v=.5,lo=28,hi=46,**_):
    """basse marchante : une note par temps, chromatisme d'approche sur le dernier"""
    p=None; n=s.mes*s.tm
    for t in range(int(n)):
        r,pcs,b=s.a(t); deb=any(abs(t-x)<.01 for x,_,_ in s.ac); suiv=s.a((t+1)%n); ap=any(abs(t+1-x)<.01 for x,_,_ in s.ac)
        if deb: C=[m for m in range(lo,hi+1) if m%12==b]
        elif ap: C=[m for m in range(lo,hi+1) if (m-suiv[2])%12 in (1,11)]
        else: C=[m for m in range(lo,hi+1) if m%12 in pcs[:4]]
        m=min(C,key=lambda m:abs(m-(p if p else 36))+(4 if m==p else 0)+s.rng.uniform(0,2.)); p=m
        joue(T_,s,faire_note('cbpizz',m,s.b*.92,v*s.rng.uniform(.88,1.06)),t,rev=.07,hu=6)
def c_gratte(T_,s,inst='psalterion',rythme='0 1.5 2 3.5',lo=57,hi=80,n=4,v=.3,pan=.3,rev=.2,**_):
    p=None
    for bar in range(s.mes):
        for i,t0 in enumerate(map(float,rythme.split())):
            t=bar*s.tm+t0; c=s.a(t); p=voix(c[1],lo,hi,p if p and len(p)==n else None,n); L=p if i%2==0 else p[::-1]
            for j,m in enumerate(L): T_.pose(faire_note(inst,m,.9*s.b,v*(1 if t0==0 else .78)*s.rng.uniform(.88,1.05)),LEAD+s.temps(t)+s.h(5)+j*.014,pan=pan,rev=rev)
def c_eclats(T_,s,inst='glock',nb=7,lo=79,hi=98,v=.3,rev=.6,dly=.3,**_):
    for t in sorted(s.rng.choice(np.arange(1,s.mes*s.tm*2-2),nb,replace=False)/2):
        L=[m for m in range(lo,hi) if m%12 in s.a(t)[1]]; joue(T_,s,faire_note(inst,int(s.rng.choice(L)),1.5,min(1.,v*1.7)*s.rng.uniform(.6,1)),t,pan=s.rng.uniform(-.7,.7),rev=rev,dly=dly,hu=25)
COUCHES={k[2:]:f for k,f in globals().items() if k.startswith('c_')}
def rendre(th,nom,couches,graine=0):
    s=Section(th,nom,graine); T_=Table(s.duree+LEAD,QUEUE)
    for c in couches:
        c=dict(c); f=c.pop('c'); 
        if 'sec' in c and nom[0] not in c.pop('sec'): continue
        if 'sauf' in c and nom[0] in c.pop('sauf'): continue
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
