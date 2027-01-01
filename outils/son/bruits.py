"""Bruitages de MicroSwipe : matières du labo (verre, eau, papier, plastique) accordées à la musique.
Tout son accordé est écrit en do ; le moteur le transpose dans le ton du morceau en cours. On évite la tierce : il marche en majeur comme en mineur."""
import sys, json, os, numpy as np
from studio import *
from ecriture import faire_note
R=lambda g:np.random.default_rng(g)
st=lambda y:np.stack([y,y],1) if y.ndim==1 else y
C4=60
class Sc:
    """petite scène : on pose des sons à des instants, puis l'espace"""
    def __init__(s,d,t60=1.1,sombre=5200): s.d=d; s.t=Table(d,0); s.t60=t60; s.so=max(sombre,2000)
    def __call__(s,y,t=0,g=1.,pan=0,rev=.18,dly=0): s.t.pose(st(y),t+.004,pan=pan,gain=g,rev=rev,dly=dly); return s
    def n(s,inst,m,t=0,d=.4,v=.6,pan=0,rev=.3,dly=0,**k): return s(faire_note(inst,m,d,v,**k),t,1,pan,rev,dly)
    def fin(s,q=.25):
        y=s.t.rendu(s.t60,s.so,dt=.16,fb=.3); k=int(q*SR); y[-k:]*=(np.cos(np.linspace(0,np.pi/2,k))**2)[:,None]; return y
# --- matières
def bruit(d,g=0): return R(g).normal(size=(int(d*SR),2))
def expo(n,tau): return np.exp(-np.arange(n)/SR/tau)
def goutte(f=900,d=.16,mont=1.6,v=.5,g=0,clap=.25):
    t=T(d); fr=f*(1+(mont-1)*(t/d)**.8); y=np.sin(2*np.pi*np.cumsum(fr)/SR)*np.exp(-t*26)*np.minimum(1,t/.0025)
    c=pbande(R(g).normal(size=len(t)),1800,7000,1)*np.exp(-t*260)*clap; return (y+c)*env(len(t),.001,.03)*v
def bulles(n,d,a=350,b=1500,v=.3,g=0,dens=None):
    r=R(g); o=np.zeros((int((d+.3)*SR),2))
    for i in range(n):
        x=(dens(r.random()) if dens else r.random())*d; f=np.exp(r.uniform(np.log(a),np.log(b))); y=goutte(f,r.uniform(.05,.14),r.uniform(1.15,1.7),v*r.uniform(.25,1)*(500/f)**.25,g+i,.06); p=r.uniform(-.7,.7); k=int(x*SR); o[k:k+len(y),0]+=y*np.sqrt((1-p)/2); o[k:k+len(y),1]+=y*np.sqrt((1+p)/2)
    return o
def coule(d,v=.3,g=0,deb=1.):
    r=R(g); n=int(d*SR); lfo=uniform_filter1d(r.normal(size=n),int(.05*SR)); lfo=lfo/np.abs(lfo).max(); x=pbande(bruit(d,g),300,2600,1)*(1+.7*lfo)[:,None]*.10; y=bulles(int(60*d*deb),d,320,1900,.34,g); y[:n]+=x; return y*v*2
def verre(f=2100,v=.5,d=.9,g=0,dur=1.):
    r=R(g); y=modal(f,[(1,1,.75*dur),(2.32,.55,.42*dur),(4.25,.28,.24*dur),(6.63,.14,.12*dur),(1.006,.5,.7*dur)],d,r,.0006); c=ph(r.normal(size=len(y)),5000)*expo(len(y),.0012)*.35; return (y+c)*.3*v
def casse(i=0,v=.6,taux=1.,coupe=7500,d=2.): 
    x=pas_accorde('glass_break',i,taux,1,d); x=x/np.abs(x).max(); return pb(x,coupe,1)*v*.7
def clic(f=1500,v=.5,g=0,corps=.35):
    r=R(g); y=modal(f,[(1,1,.035),(1.83,.5,.02),(3.1,.25,.012)],.07,r,.0004); y[:]+=pbande(r.normal(size=len(y)),1500,9000,1)*expo(len(y),.0022)*.55; y+=modal(f*.18,[(1,1,.05)],.07,frappe=.001)*corps; return y*.4*v
def souffle(d,a=400,b=2400,v=.4,g=0,forme=.5):
    """air déplacé : bande qui glisse de a vers b"""
    n=int(d*SR); x=bruit(d,g); K=10; o=np.zeros((n,2)); t=np.linspace(0,1,n)
    for i in range(K):
        f=a*(b/a)**(i/(K-1)); w=np.maximum(0,1-np.abs(t*(K-1)-i)); o+=pbande(x,f*.6,min(f*1.7,15000),1)*w[:,None]
    e=np.where(t<forme,np.sin(t/forme*np.pi/2)**2,np.cos((t-forme)/(1-forme)*np.pi/2)**2); return o*e[:,None]*.5*v
def papier(d,v=.4,g=0,grain=90,a=1400,b=9000):
    r=R(g); n=int(d*SR); x=pbande(bruit(d,g),a,b,1); m=np.interp(np.arange(n),np.linspace(0,n,max(3,int(d*grain))),r.uniform(0,1,max(3,int(d*grain)))**2.2); return x*(m*env(n,.02,min(.12,d*.4)))[:,None]*.55*v
def scotch(d=.5,v=.4,g=0,acc=1.4):
    r=R(g); n=int(d*SR); o=np.zeros(n); t=0.; 
    while t<d-.01:
        k=int(t*SR); L=min(n-k,int(.012*SR)); o[k:k+L]+=r.normal(size=L)*expo(L,.0024)*r.uniform(.4,1); t+=r.uniform(.004,.011)/(1+(t/d)*acc)
    x=pbande(st(o),900,8500,1)*np.linspace(.5,1,n)[:,None]; x+=pbande(bruit(d,g+1),2500,9000,1)*.05; return x*env(n,.01,.04)[:,None]*.6*v
def flamme(d,v=.4,g=0,f=420):
    r=R(g); n=int(d*SR); m=uniform_filter1d(r.normal(size=n),int(.03*SR)); m=1+.9*m/np.abs(m).max(); return pb(bruit(d,g),f,1)*(m*env(n,.12,.3))[:,None]*.55*v
def metal(f=900,v=.5,d=1.2,g=0): return modal(f,[(1,1,.9),(1.51,.7,.7),(2.23,.55,.5),(2.98,.4,.4),(4.1,.3,.25),(5.4,.2,.18)],d,R(g),.0007)*.24*v
def bouchon(v=.5,f=420):
    t=T(.14); y=np.sin(2*np.pi*np.cumsum(f*(1+1.1*t/.14))/SR)*np.exp(-t*32)*np.minimum(1,t/.0015); y+=pbande(R(3).normal(size=len(t)),700,4000,1)*expo(len(t),.004)*.5; return y*.6*v
def sourd(v=.5,f=95,d=.22): t=T(d); return (np.sin(2*np.pi*np.cumsum(f*(1+.8*np.exp(-t*40)))/SR)*np.exp(-t*17)+pb(R(5).normal(size=len(t)),700)*np.exp(-t*60)*.4)*env(len(t),.002,.04)*.6*v
def frotte(d,v=.3,g=0,a=900,b=4500): return pbande(bruit(d,g),a,b,1)*(env(int(d*SR),d*.35,d*.5)*(1+.3*np.sin(2*np.pi*31*T(d)[:int(d*SR)])))[:,None]*.3*v
def glisse(f1,f2,d,v=.4,vib=0,forme='sin'):
    t=T(d); f=f1*(f2/f1)**(t/d)*(1+vib*np.sin(2*np.pi*6.5*t)); p=2*np.pi*np.cumsum(f)/SR; y=np.sin(p)+.2*np.sin(2*p); return y*env(len(t),.01,.05)*.4*v
def motif(s,inst,degs,t0,pas,v=.6,base=C4,d=.5,**k):
    maj=[0,2,4,5,7,9,11]
    for i,x in enumerate(degs):
        if x is None: continue
        m=base+maj[(x-1)%7]+12*((x-1)//7); s.n(inst,m,t0+i*pas,d,v*(.9+.1*(i==len(degs)-1)),**k)
B={}; META={}
def son(nom,cat,accorde=False,niv=-20,**k):
    def deco(f): B[nom]=f; META[nom]=dict(cat=cat,accorde=accorde,niv=niv,**k); return f
    return deco
def serie(nom,n,*a,**k):
    def deco(f):
        for i in range(n): son(f'{nom}-{i+1}',*a,**k)((lambda i:lambda:f(i))(i))
        return f
    return deco
# ================= INTERFACE
serie('toucher',3,'interface',True,-27)(lambda i:Sc(.35,.5)(clic(1350+90*i,.7,i))(verre(2093*(1,1.122,.944)[i],.22,.25,i,.35),.004).fin(.1))
son('retour','interface',True,-28)(lambda:Sc(.35,.5)(clic(820,.7,4))(verre(1568,.16,.25,2,.3),.012).fin(.1))
son('onglet','interface',True,-28)(lambda:Sc(.45,.6)(frotte(.09,.5,2))(clic(1050,.5,6),.06).n('kalimba',72,.06,.15,.22).fin(.12))
son('valider','interface',True,-23)(lambda:Sc(.8,.8)(sourd(.5,120,.12))(clic(1100,.7,8),.0).n('marimba',67,.02,.2,.5).n('kalimba',72,.085,.4,.5).fin(.25))
son('choix-coche','interface',True,-26)(lambda:Sc(.4,.5)(bouchon(.45,520)).n('kalimba',74,.03,.15,.3).fin(.12))
son('choix-decoche','interface',True,-28)(lambda:Sc(.35,.5)(bouchon(.35,360)).n('kalimba',67,.03,.12,.22).fin(.12))
son('bascule-oui','interface',True,-26)(lambda:Sc(.45,.5)(clic(900,.6,1))(clic(1500,.7,2),.055).n('glock',84,.06,.2,.3).fin(.15))
son('bascule-non','interface',True,-28)(lambda:Sc(.4,.5)(clic(1500,.6,2))(clic(800,.7,1),.055).n('marimba',60,.05,.1,.3).fin(.15))
son('indisponible','interface',False,-29)(lambda:Sc(.35,.5)(sourd(.6,150,.1))(sourd(.45,130,.1),.09).fin(.1))
son('fiche-ouvre','interface',True,-25)(lambda:Sc(.8,.8)(papier(.3,.8,3,70))(souffle(.32,300,1500,.35,2,.6))(sourd(.25,140,.1),.27).n('harpe',67,.2,.4,.2).fin(.25))
son('fiche-ferme','interface',True,-27)(lambda:Sc(.55,.7)(papier(.22,.7,5,70))(souffle(.25,1300,280,.3,3,.3))(sourd(.35,110,.12),.2).fin(.18))
son('dialogue','interface',True,-24)(lambda:Sc(.9,.9)(scotch(.12,.5,2))(sourd(.35,140,.1),.1).n('vibra',67,.1,.2,.3).n('vibra',74,.19,.3,.3).fin(.3))
son('notification','interface',True,-24)(lambda:Sc(1.4,1.4).n('carillon',79,0,.5,.45).n('carillon',86,.14,.8,.4).fin(.4))
serie('cran',3,'interface',False,-33)(lambda i:Sc(.12,.4)(clic(1700+160*i,.5,i,.1),rev=.05).fin(.04))
son('appli-prete','interface',False,-21)(lambda:(lambda s:(motif(s,'kalimba',[1,5,6,10,9],.05,.15,.5,d=.7),s(verre(4186,.2,1.2,1),.8),s(nappe(60,1.6,.3,900),.05),s(nappe(67,1.6,.25,900),.05))and s.fin(.9))(Sc(3.,2.4)))
son('synchro','interface',True,-31)(lambda:Sc(.7,.9)(bulles(5,.3,600,1500,.4,4)).n('glock',84,.28,.2,.2).fin(.25))
# ================= JEU
serie('carte-arrive',3,'jeu',False,-35)(lambda i:Sc(.5,.5)(souffle(.2,500,1700,.45,i,.6))(papier(.1,.6,i+10,120),.13)(sourd(.3,150,.08),.17).fin(.15))
serie('glisse',3,'jeu',False,-35)(lambda i:Sc(.34,.4)(souffle(.2,500+70*i,1900,.6,20+i,.3))(papier(.1,.3,i+30,120),.0).fin(.14))
son('carte-revient','jeu',False,-29)(lambda:Sc(.4,.5)(souffle(.2,1500,500,.4,9,.3))(clic(700,.35,3),.16).fin(.14))
son('saisie','jeu',False,-30)(lambda:Sc(.25,.4)(papier(.06,.7,4,200))(clic(1900,.3,3,.1),.02).fin(.08))
son('depose','jeu',True,-26)(lambda:Sc(.45,.5)(sourd(.45,135,.12))(clic(900,.5,5)).n('marimba',60,.0,.12,.3).fin(.15))
son('scotch','jeu',False,-26)(lambda:Sc(.6,.5)(scotch(.34,.8,1))(sourd(.35,160,.08),.33)(papier(.08,.4,8,160),.34).fin(.12))
# juste : deux notes qui montent, claires et proches ; faux : deux notes de bois qui descendent, aussi fortes, jamais un buzzer.
# Toutes deux vivent entre 500 et 3000 Hz : c'est ce que rend un haut-parleur de téléphone.
def juste(i):
    s=Sc(1.5,1.4,7000); a,b=((67,74),(72,79),(74,81),(79,84),(84,91))[i]
    s.n('marimba',a,0,.22,.75,rev=.16).n('celesta',a,0,.3,.6,rev=.2).n('marimba',b,.095,.3,.75,rev=.18).n('celesta',b,.095,.9,.85,rev=.3).n('glock',b if b>=79 else b+12,.1,.7,.34,rev=.4,pan=.15)(verre(hz(b)*2,.12,.6,i),.1)
    if i>1: s.n('harpe',b-12,.095,.8,.4,rev=.3)
    if i>2: s.n('celesta',b+(5 if b<88 else -7),.19,.8,.5,rev=.4,pan=-.25)
    if i>3: s.n('glock',96,.27,.7,.34,pan=.3).n('glock',98,.34,.7,.26,pan=-.3)(bulles(5,.25,1200,2600,.14,3),.12)
    return s.fin(.5)
serie('juste',5,'jeu',True,-17)(juste)
def faux(i):
    a,b=((77,74),(79,74))[i]; s=Sc(.95,.8,5200)
    s(boisclic(76,.55),0)(boisclic(71,.6),.15).n('marimba',a,0,.14,.85,rev=.12).n('marimba',a-12,0,.14,.22,rev=.12).n('marimba',b,.15,.35,.85,rev=.18).n('marimba',b-12,.15,.35,.26,rev=.18).n('cellipizz',b-24,.15,.4,.5,rev=.15); return s.fin(.35)
serie('faux',2,'jeu',True,-17.5)(faux)
son('partiel','jeu',True,-18.5)(lambda:Sc(1.,1.).n('marimba',67,0,.25,.45).n('kalimba',74,.1,.5,.42)(clic(900,.3,2)).fin(.4))
def lame_brise():
    s=Sc(1.5,1.,6000); s(sourd(.5,130,.15))(clic(1900,.8,2))(casse(2,.55,.95,6500,1.1),.03,pan=-.1)(casse(5,.3,1.15,6000,1.),.11,pan=.2); [s(verre(f,.2,.5,i,.6),.12+.09*i,pan=(-.5,.4,-.2,.5)[i]) for i,f in enumerate((2350,3140,2790,3730))]; return s.fin(.4)
son('lame-se-brise','jeu',False,-19.5)(lame_brise)
def lame_eclats():
    s=Sc(4.3,1.1,6500); r=R(12); ts=np.array([.25,.62,.95,1.3,1.62,1.98,2.35,2.7,3.1,3.55])
    for i,t in enumerate(ts):
        f=r.uniform(2100,4300); s(verre(f,.34*r.uniform(.6,1),.6,i,.7),t,pan=r.uniform(-.6,.6))(verre(f*1.19,.16,.4,i+20,.5),t+.07+.02*r.random(),pan=r.uniform(-.6,.6))
        if i%3==1: s(pb(pas_accorde('glass_break',i,1.35,.16,.4),6000,1),t+.02,pan=r.uniform(-.4,.4))
    return s.fin(.5)
son('lame-eclats','jeu',False,-29)(lame_eclats)
son('lame-rangee','jeu',True,-19)(lambda:Sc(1.1,1.)(frotte(.16,.6,3,1800,7000))(verre(2637,.35,.6,2,.8),.15)(sourd(.3,170,.08),.15).n('marimba',67,.16,.25,.4).n('kalimba',72,.25,.5,.5).fin(.4))
serie('etiquette-prise',2,'jeu',False,-29)(lambda i:Sc(.3,.4)(papier(.08,.8,50+i,180))(clic(1600+200*i,.35,i,.1),.03).fin(.1))
serie('etiquette-posee',2,'jeu',True,-26)(lambda i:Sc(.45,.5)(sourd(.35,150,.08))(papier(.07,.4,60+i,160)).n('marimba',(60,62)[i],.01,.12,.32).fin(.15))
serie('case',3,'jeu',True,-27)(lambda i:Sc(.35,.5)(bouchon(.35,430+60*i)).n('kalimba',(72,74,79)[i],.02,.14,.3).fin(.12))
son('relie','jeu',True,-25)(lambda:Sc(.7,.8)(frotte(.16,.4,8)).n('harpe',67,.08,.3,.35).n('harpe',74,.17,.4,.35).fin(.25))
son('correction','jeu',True,-29)(lambda:Sc(.6,.7)(papier(.2,.7,12,80))(sourd(.2,150,.08),.17).fin(.2))
son('question-suivante','jeu',False,-35)(lambda:Sc(.35,.4)(papier(.16,.8,15,100)).fin(.12))
son('intercalaire','jeu',True,-25)(lambda:Sc(1.6,1.6)(papier(.25,.5,17,70)).n('piano',60,.1,.6,.35).n('piano',67,.28,.6,.35).n('piano',74,.46,.9,.32).fin(.5))
son('tampon','jeu',False,-24)(lambda:Sc(.5,.6)(souffle(.1,900,400,.3,4,.7))(sourd(.8,105,.16),.09)(clic(600,.6,3),.09)(papier(.06,.5,18,150),.1).fin(.2))
serie('tic',2,'jeu',False,-33)(lambda i:Sc(.12,.4)(boisclic((86,81)[i],.8),rev=.08).fin(.03))
serie('temps-presse',2,'jeu',True,-28)(lambda i:Sc(.3,.4)(boisclic(86,.6),rev=.05).n('marimba',(67,72)[i],0,.12,.5).fin(.1))
son('temps-fini','jeu',True,-19)(lambda:Sc(1.5,1.4).n('marimba',79,0,.12,.5).n('marimba',74,.11,.12,.5).n('marimba',67,.22,.4,.55).n('vibra',55,.24,.8,.35).fin(.5))
son('vie-perdue','jeu',True,-20)(lambda:Sc(1.1,.9)(bouchon(.6,300))(goutte(520,.2,.55,.5,2),.06).n('cellipizz',50,.05,.5,.5).fin(.4))
serie('serie',3,'jeu',True,-20)(lambda i:(lambda s:([s.n('kalimba',m,.055*k,.4,.42,pan=-.4+.2*k) for k,m in enumerate(((67,72,74,79),(72,74,79,84),(74,79,84,86,91))[i])],s(verre(4186*(1,1.122,1.5)[i],.18,.9,i),.24))and s.fin(.5))(Sc(1.4,1.5)))
son('erreur-reprise','jeu',True,-25)(lambda:Sc(1.,1.).n('harpe',62,0,.3,.35).n('harpe',67,.12,.5,.38)(papier(.12,.3,22,90)).fin(.35))
# ================= PROGRESSION
serie('etoile',3,'progression',True,-19)(lambda i:(lambda s:(s(verre(hz((84,86,91)[i])*2,.28,1.2,i)),s.n('glock',(84,86,91)[i],0,.8,.6).n('celesta',(84,86,91)[i],0,.9,.7),s.n('marimba',(60,62,67)[i],0,.3,.42),i==2 and s(bulles(8,.4,1500,3200,.16,9),.05))and s.fin(.6))(Sc(1.6,1.7)))
def reussi(parfait):
    """levée de caisse, motif de la question en rafale, puis deux accords syncopés et l'accord d'arrivée tenu"""
    s=Sc(5.6 if parfait else 4.4,2.,6500); p=.115
    [s(claire(.22+.05*k,k),.0+.0575*k,rev=.12) for k in range(6)]
    motif(s,'steinway',[1,5,6,10],.0,p,.8,d=.3); motif(s,'steinway',[8,12,13,17],.0,p,.7,d=.3); motif(s,'violonsspic',[8,12,13,17],.0,p,.55,d=.2,pan=-.25); motif(s,'celesta',[8,12,13,17],.0,p,.6,d=.4,pan=.3)
    def plein(t,b,N,d,v,cuivre=True):
        s.n('steinway',b,t,d,v).n('steinway',b-12,t,d,v*.9).n('cbpizz',b-12 if b>45 else b,t,.4,.7)(gcaisse(.75),t,rev=.06)(claire(.55,int(t*50)),t,rev=.15)
        for m in N: s.n('steinway',m,t,d,v*.85).n('violons' if d>.5 else 'violonsspic',m+12 if m<72 else m,t,d,v*.55,pan=-.3)
        if cuivre:
            for m in N[:3]: s.n('cor' if d>.5 else 'corst',m,t,d,v*.55,pan=.15)
    t=4*p+.0; plein(t,53,(65,69,72),.18,.7); t+=.27; plein(t,55,(67,71,74),.18,.75); T1=t+.4
    plein(T1,48,(64,67,72,79),2.2 if parfait else 1.5,.72); s(cymbale(2.6 if parfait else 1.9,.6),T1)
    motif(s,'celesta',[15,17,19,22],T1+.1,.1,.6,d=.9,pan=.25); [s.n('harpe',m,T1+.02+.028*k,.9,.42,pan=-.5+.11*k) for k,m in enumerate((55,60,64,67,72,76,79,84,88))]
    if parfait:
        for i,m in (('trompst',72),('trompst',76)): s.n(i,m,4*p,.16,.5).n(i,m+3 if i else m,4*p+.27,.16,.5)
        for i,m in (('tromb',48),('tromb',55),('cor',64),('celli',48),('altos',64),('violons',84)): s.n(i,m,T1,2.3,.42)
        s(timbale(48,.7),T1)(montee_cymbale(.9,.4),0); motif(s,'glock',[15,19,20,24,23,22],T1+.35,.115,.42,d=.7,pan=-.2); motif(s,'celesta',[15,19,20,24,23,22],T1+.35,.115,.6,d=.7,pan=.2)
    return s.fin(1.3)
son('niveau-reussi','progression',True,-17)(lambda:reussi(0)); son('niveau-parfait','progression',True,-16)(lambda:reussi(1))
def rate():
    s=Sc(3.2,2.2,3400); motif(s,'piano',[1,5,6,5],.02,.22,.42,d=.7); s.n('celli',43,.02,2.,.3).n('celli',55,.68,1.4,.28)(nappe(62,1.6,.26,700),.6); return s.fin(1.)
son('niveau-rate','progression',True,-22)(rate)
son('niveau-ouvert','progression',True,-22)(lambda:Sc(1.8,1.6)(clic(700,.6,3))(metal(1900,.18,.5,2),.02)(souffle(.4,400,2200,.3,3,.6),.05).n('kalimba',67,.12,.4,.42).n('kalimba',74,.24,.4,.42).n('kalimba',79,.36,.7,.45).fin(.6))
son('strie','progression',False,-28)(lambda:(lambda s:([s(frotte(.17,.7*(1-.06*k),30+k,1500+140*k,5200+200*k),.0+.15*k,pan=(-1)**k*.35) for k in range(6)],)and s.fin(.25))(Sc(1.3,.6)))
serie('colonie',3,'progression',True,-25)(lambda i:Sc(.7,.8)(goutte(430*(1,1.122,1.335)[i],.22,2.1,.6,i,.1)).n('marimba',(60,62,67)[i],.07,.25,.42).fin(.25))
def monde_ouvert():
    s=Sc(7.4,3.,5200); s(frotte(.9,.7,40,300,1500),0)(verre(1150,.35,1.4,3,1.4),.85)(sourd(.6,80,.3),.86)(souffle(1.3,250,2600,.5,6,.7),.35)
    for k,m in enumerate((48,55,60,62,67,72,74,79,84,86)): s.n('harpe',m,1.35+.055*k,1.2,.42,pan=-.5+.1*k)
    t=2.0; motif(s,'cor',[1,5,6,10],t,.36,.5,d=.42); motif(s,'violons',[8,12,13,17],t,.36,.32,d=.45); s.n('cor',74,t+1.44,.5,.5).n('violons',86,t+1.44,.5,.32)
    T1=t+1.98
    for i,m in (('cb',36),('celli',48),('celli',55),('altos',64),('violons',72),('violons',79),('cor',60),('piano',48),('piano',60),('piano',67)): s.n(i,m,T1,1.9,.42)
    s(cymbale(1.6,.6,True),T1-1.55)(cymbale(3,.7),T1)(timbale(48,.7),T1); [s.n('glock',m,T1+.08*k,.8,.4,pan=.5-.2*k) for k,m in enumerate((84,88,91,96,98))]; return s.fin(1.4)
son('monde-ouvert','progression',False,-17.5)(monde_ouvert)
def maitrise():
    s=Sc(6.,3.); [s.n('glock',m,.05+.07*k,.9,.38,pan=np.sin(k)*.6) for k,m in enumerate((79,84,86,91,96,98,103))]
    s(souffle(.9,800,6000,.25,8,.7)); t=.62; motif(s,'carillon',[8,12,13,17,16,15],t,.24,.5,d=1.1); motif(s,'harpe',[1,5,6,10,9,8],t,.24,.5,d=.9); T1=t+1.2
    for i,m in (('celli',36),('celli',48),('altos',55),('violons',64),('violons',72),('piano',48),('piano',67),('piano',76)): s.n(i,m,T1,1.8,.38)
    s(cymbale(2.6,.5),T1)(verre(4186,.3,2,2,2),T1+.1); return s.fin(1.4)
son('monde-maitrise','progression',False,-18)(maitrise)
son('contamination','progression',False,-29)(lambda:Sc(1.5,1.2,2600)(papier(.9,.5,33,45,500,3000))(goutte(240,.4,.7,.4,5),.2)(goutte(190,.4,.75,.35,6),.55).n('celli',37,.1,.8,.2).fin(.5))
son('decontamination','progression',True,-24)(lambda:Sc(1.5,1.3)(coule(.55,.35,4))(souffle(.5,700,3800,.35,9,.4),.1).n('kalimba',67,.42,.3,.4).n('kalimba',72,.52,.3,.4).n('glock',86,.62,.5,.35).fin(.5))
def revelation():
    s=Sc(4.4,2.8,4400); s(nappe(50,2.6,.5,500),0).n('violonstrem',62,.05,1.5,.2).n('violonstrem',69,.05,1.5,.18)(cymbale(1.5,.5,True),.15); t=1.65
    for i,m in (('piano',48),('piano',55),('vibra',76),('altos',64),('violons',71),('celli',48),('harpe',60)): s.n(i,m,t,1.6,.42)
    [s.n('harpe',m,t+.06*k,.9,.34,pan=-.4+.15*k) for k,m in enumerate((64,67,71,74,79,83))]; return s.fin(1.2)
son('revelation','progression',False,-20)(revelation)
son('badge','progression',True,-21)(lambda:Sc(2.2,1.8)(metal(1050,.35,.7,3))(sourd(.35,170,.08)).n('vibra',67,.05,.5,.42).n('vibra',74,.17,.5,.42).n('glock',91,.3,.8,.42).fin(.8))
son('bacterie-decouverte','progression',True,-23)(lambda:Sc(1.7,1.4)(bouchon(.6,420))(bulles(7,.4,500,1500,.4,8),.06).n('clarst',67,.1,.2,.42).n('clarst',74,.24,.35,.42).n('glock',86,.4,.5,.3).fin(.6))
# ================= CARTES (instants des révélations : spec 712 § 6.3)
def retourne(s,t,d=.38,g=.6): s(souffle(d,500,2400,g*.7,int(t*100),.5),t)(papier(d*.5,g*.6,int(t*77)+3,130),t+d*.3); return s
son('carte-tirage','cartes',False,-24)(lambda:(lambda s:([s(papier(.07,.7,70+k,220),.045*k,pan=-.4+.13*k) for k in range(6)],s(souffle(.3,500,1800,.4,3,.6),.25),s(sourd(.4,150,.1),.5))and s.fin(.2))(Sc(.85,.6)))
son('carte-fremit','cartes',False,-29)(lambda:(lambda s:[s(papier(.05,.7,80+k,240),.06*k,pan=(-1)**k*.3) for k in range(5)]and s.fin(.12))(Sc(.5,.5)))
son('carte-tourne','cartes',False,-26)(lambda:retourne(Sc(.6,.6),0).fin(.15))
def commune():
    s=Sc(1.8,1.4); s(souffle(.24,400,1100,.35,2,.6)); retourne(s,.26); s.n('celesta',79,.5,.5,.6).n('celesta',86,.6,.9,.65).n('harpe',62,.5,.8,.35).n('harpe',67,.6,.8,.35)(verre(3136,.12,.8,2),.62); return s.fin(.6)
son('carte-commune','cartes',True,-22)(commune)
def rare():
    s=Sc(3.6,2.,5600); s(souffle(.35,300,1300,.4,4,.6)); [s(papier(.05,.6,90+k,240),.4+.075*k,pan=(-1)**k*.3) for k in range(5)]; s(nappe(62,.7,.4,700,att=.5),.38).n('violonstrem',74,.4,.45,.2)
    retourne(s,.8,.48,.8); t=1.24
    [s.n('harpe',m,1.0+.035*k,.6,.34,pan=-.5+.14*k) for k,m in enumerate((60,62,67,72,74,79,84))]
    for i,m,v in (('harpe',48,.6),('steinway',60,.5),('steinway',67,.45),('celesta',79,.7),('celesta',86,.6),('violons',74,.34),('violons',79,.3)): s.n(i,m,t,1.1,v)
    [s.n('glock',m,t+.07+.06*k,.6,.34,pan=np.sin(k*2)*.7) for k,m in enumerate((86,91,84,96,98,91))]; motif(s,'celesta',[12,15,16,19],t+.3,.12,.6,d=.8); s(cymbale(1.8,.45),t)(souffle(.6,2500,8000,.16,5,.5),1.7); return s.fin(1.)
son('carte-rare','cartes',True,-19.5)(rare)
def legendaire():
    s=Sc(6.6,3.4,5600); s(souffle(.7,160,800,.45,6,.7)); s(nappe(36,2.1,.5,300,att=1.),0)(nappe(43,2.1,.4,400,att=1.2),.1)
    for k,t in enumerate((.6,1.1,1.66)):
        s(timbale(36,.55+.18*k),t)(timbale(36,.3+.12*k),t+.13)(casse((3,6,1)[k],.10+.07*k,1.25,5200,.7),t+.03,pan=(-.3,.3,0)[k])(verre((2350,2790,3320)[k],.22,.7,k),t+.04)
    for m,v in ((60,.2),(67,.2),(74,.18),(79,.16)): s.n('violonstrem',m,.7,1.3,v*1.5)
    s(cymbale(1.45,.8,True),.6)
    t=2.06; [s.n('harpe',m,t-.02+.03*k,.9,.4,pan=-.6+.11*k) for k,m in enumerate((48,55,60,62,67,72,74,79,84,86,91,96))]
    s(gcaisse(.9),t)(timbale(48,.8),t)(cymbale(3.6,.9),t)
    for i,m,v in (('cb',36,.5),('celli',48,.45),('celli',55,.4),('altos',62,.4),('violons',72,.4),('violons',79,.36),('cor',60,.5),('cor',67,.5),('tromb',48,.42),('piano',36,.5),('piano',48,.45)): s.n(i,m,t,.95,v)
    p=.245; motif(s,'cor',[5,8,12],t+.05,p,.5,d=.26); motif(s,'violons',[12,15,19],t+.05,p,.36,d=.26)
    T1=3.04
    for i,m,v in (('cb',36,.5),('celli',48,.45),('celli',55,.42),('altos',64,.4),('violons',76,.4),('violons',84,.36),('cor',64,.5),('cor',72,.5),('tromb',55,.42),('tromb',60,.42),('piano',36,.5),('piano',60,.4),('piano',67,.4),('carillon',84,.5)): s.n(i,m,T1,1.9,v)
    s(timbale(36,.8),T1)(cymbale(3.4,.7),T1); [s.n('glock',m,T1+.05+.075*k,.8,.4,pan=np.sin(k*2.1)*.8) for k,m in enumerate((84,91,88,96,103,98,100,108))]; s(verre(4186,.3,2,3,2),3.3)(souffle(.9,3000,9000,.14,7,.5),3.3); return s.fin(1.5)
son('carte-legendaire','cartes',False,-16.5)(legendaire)
def collection_ouvre():
    s=Sc(2.4,2.6,7000); [s.n('harpe',m,.03*k,.9,.4,pan=-.5+.12*k) for k,m in enumerate((55,60,62,67,72,74,79,84))]
    [s.n('celesta',m,.3+.09*k,.9,.6,pan=.3*(-1)**k) for k,m in enumerate((84,86,91,98))]; return s.fin(.9)
son('collection-ouvre','cartes',True,-25)(collection_ouvre)
son('carte-double','cartes',True,-26)(lambda:Sc(.8,.8)(papier(.1,.7,95,160))(sourd(.3,160,.08),.08).n('marimba',67,.1,.15,.35).n('marimba',67,.22,.25,.3).fin(.25))
son('carte-echange','cartes',True,-24)(lambda:Sc(1.3,1.1)(souffle(.3,500,2000,.4,3,.5),pan=-.5)(souffle(.3,2000,500,.4,4,.5),.22,pan=.5)(papier(.1,.5,96,150),.45).n('kalimba',67,.45,.3,.4).n('kalimba',74,.56,.5,.4).fin(.4))
son('carte-range','cartes',False,-28)(lambda:Sc(.4,.5)(papier(.1,.7,97,160))(sourd(.35,170,.08),.09).fin(.12))
# ================= LABO, EAU
serie('goutte',4,'eau',True,-27)(lambda i:Sc(.8,1.)(goutte(523*(1,1.122,1.498,2)[i],.17,1.7,.6,i,.2)).fin(.3))
serie('remous',3,'eau',False,-26)(lambda i:Sc(1.5,.8)(coule(.75,.42,50+i,.8)*env(int(1.05*SR),.15,.5)[:,None])(souffle(.7,350,900,.25,30+i,.4)).fin(.35))
son('verser','eau',False,-25)(lambda:(lambda n:Sc(2.5,.8)(pbande(coule(1.8,.5,60,1.3),300,5000,1)*np.linspace(.7,1,n)[:,None]*env(n,.08,.35)[:,None])(glisse(420,900,1.6,.05),.1)(goutte(900,.16,1.6,.4,3),2.0)(goutte(1200,.14,1.6,.25,4),2.2).fin(.3))(int(2.1*SR)))
serie('bulles',3,'eau',False,-27)(lambda i:Sc(1.2,.7)(bulles((6,10,15)[i],.7,(380,420,300)[i],(1100,1500,1700)[i],.5,70+i)).fin(.25))
son('bouillon','eau',False,-25)(lambda:Sc(2.4,.7)(bulles(75,1.9,220,1000,.42,80))(pb(bruit(2.,3),500,1)*env(int(2.*SR),.4,.6)[:,None]*.06).fin(.4))
son('petille','eau',False,-28)(lambda:(lambda s:s(bulles(120,1.9,1800,5200,.16,90,lambda x:x**1.6))(ph(bruit(2.1,5),5200,1)*(expo(int(2.1*SR),.8)*env(int(2.1*SR),.03,.4))[:,None]*.045)and s.fin(.4))(Sc(2.4,.6)))
son('pipette','eau',True,-26)(lambda:Sc(.9,.6)(clic(700,.5,2))(frotte(.16,.3,12,800,3000),.05)(goutte(784,.15,1.7,.55,6),.33).fin(.25))
son('eau-traverse','eau',False,-26)(lambda:(lambda n:Sc(2.2,1.)(coule(1.5,.5,64,1.1)*env(n,.4,.7)[:,None])(souffle(1.6,250,1300,.35,14,.5)).fin(.5))(int(1.8*SR)))
son('verre-tinte','labo',True,-26)(lambda:Sc(1.4,1.2)(verre(1568,.5,1.2,2,1.3)).fin(.5))
son('verre-trinque','labo',True,-26)(lambda:Sc(1.4,1.2)(verre(1568,.4,1.,2),pan=-.3)(verre(2349,.35,1.,3),.05,pan=.3).fin(.5))
son('petri-ouvre','labo',False,-25)(lambda:Sc(.8,.8)(frotte(.22,.6,14,900,3600))(modal(620,[(1,1,.12),(2.4,.6,.08),(3.9,.4,.05)],.2)*.25,.2).fin(.25))
son('petri-ferme','labo',False,-25)(lambda:Sc(.6,.7)(modal(560,[(1,1,.12),(2.4,.6,.08),(3.9,.4,.05)],.2)*.35)(modal(600,[(1,1,.1),(2.4,.6,.06)],.15)*.2,.07)(sourd(.3,150,.1)).fin(.2))
son('capuchon','labo',False,-26)(lambda:Sc(.4,.5)(bouchon(.7,480)).fin(.12))
son('stylo','labo',False,-30)(lambda:(lambda s:[s(frotte(.07+.02*(k%2),.7,100+k,2200,7500),.085*k,pan=.05*k-.2) for k in range(6)]and s.fin(.1))(Sc(.7,.4)))
# objets vivants : seulement au toucher, jamais en boucle
son('objet-bec-bunsen','objets',False,-25)(lambda:Sc(2.2,.7)(flamme(1.9,.8,3,900))(souffle(.3,300,1200,.4,3,.6)).fin(.4))
son('objet-cafe','objets',False,-27)(lambda:Sc(1.8,.7)(verre(1250,.3,.6,2,.4))(verre(1180,.25,.6,3,.4),.22)(verre(1290,.22,.6,4,.4),.43)(ph(bruit(1.2,4),3000,1)*env(int(1.2*SR),.3,.7)[:,None]*.025,.4).fin(.4))
son('objet-tubes','objets',True,-26)(lambda:(lambda s:[s(bulles(9,1.,(420,640,900)[k],(900,1300,1900)[k],.42,110+k),.08*k,pan=(-.5,0,.5)[k]) for k in range(3)]and s.n('kalimba',72,.1,.3,.2).fin(.35))(Sc(1.6,.7)))
son('objet-bougie','objets',False,-29)(lambda:Sc(1.5,.6)(souffle(.35,500,200,.6,5,.4))(flamme(1.1,.6,6,500),.25).fin(.35))
son('objet-ballon','objets',False,-25)(lambda:Sc(2.2,.7)(bulles(60,1.7,200,800,.5,120)).fin(.4))
son('objet-carboglace','objets',False,-29)(lambda:Sc(2.4,1.2)(ph(bruit(2.,7),1500,1)*env(int(2.*SR),.6,1.)[:,None]*.05)(bulles(16,1.4,260,700,.3,130),.1).fin(.6))
son('objet-colorant','objets',True,-27)(lambda:Sc(2.2,1.8)(goutte(523,.2,1.8,.6,3,.2))(goutte(784,.2,1.8,.4,4,.2),.4)(goutte(587,.2,1.8,.35,5,.2),.8)(nappe(72,1.,.2,900),.1).fin(.7))
son('objet-lampe','objets',True,-28)(lambda:Sc(2.4,1.6,2600)(goutte(130,.6,1.5,.7,3,.02))(goutte(196,.55,1.5,.5,4,.02),.5)(goutte(146,.6,1.5,.5,5,.02),1.)(nappe(48,1.6,.25,400),0).fin(.7))
son('objet-agitateur','objets',False,-28)(lambda:(lambda n:(lambda t:Sc(2.2,.7)(pb(bruit(2.,8),900,1)*((1+np.sin(2*np.pi*np.cumsum(4+5*np.minimum(1,t/1.2))/SR))*env(n,.2,.5))[:,None]*.09)(st(clic(500,.2,2)),0).fin(.4))(T(2.)[:n]))(int(2.*SR)))
son('objet-sablier','objets',False,-31)(lambda:(lambda n:Sc(2.1,.5)(ph(bruit(1.8,9),3500,1)*(env(n,.15,.4)*(1+.4*R(4).random(n)))[:,None]*.05).fin(.4))(int(1.8*SR)))
son('objet-ventilateur','objets',False,-30)(lambda:(lambda n:(lambda t:Sc(2.6,.5)(pb(bruit(2.3,10),700,1)*((1+.6*np.sin(2*np.pi*np.cumsum(9+13*np.minimum(1,t))/SR))*env(n,.4,.8))[:,None]*.09)(papier(1.8,.3,140,40),.3).fin(.5))(T(2.3)[:n]))(int(2.3*SR)))
son('objet-fiole-lumiere','objets',True,-26)(lambda:Sc(2.8,2.6)(cristal(84,1.3,.6),0)(cristal(91,1.1,.5),.2)(verre(4186,.14,1.,2),.35).fin(.9))
son('objet-poisson','objets',True,-27)(lambda:Sc(1.2,.7)(coule(.35,.45,145,.7))(goutte(392,.18,1.9,.6,3),.28)(goutte(523,.16,1.9,.45,4),.42)(goutte(784,.14,1.9,.35,5),.54).fin(.3))
son('objet-comprime','objets',False,-27)(lambda:(lambda s:s(goutte(480,.2,.7,.5,3))(bulles(150,1.9,1500,4800,.17,150,lambda x:x**1.4),.12)(ph(bruit(2.,11),4800,1)*(expo(int(2.*SR),.7)*env(int(2.*SR),.05,.4))[:,None]*.05,.12)and s.fin(.4))(Sc(2.5,.6)))
son('objet-boule-neige','objets',True,-26)(lambda:(lambda s:([s.n('glock',m,.16*k,.6,.3,pan=np.sin(k*2)*.5) for k,m in enumerate((84,91,86,96,91,98))],s(ph(bruit(1.6,12),4000,1)*env(int(1.6*SR),.5,.8)[:,None]*.02))and s.fin(.8))(Sc(2.8,2.4)))
son('objet-telephone','objets',True,-26)(lambda:(lambda s:[s.n('vibra',m,t,.12,.34) for t,m in ((0,79),(.13,84),(.26,79),(.39,84),(.95,79),(1.08,84),(1.21,79),(1.34,84))]and s.fin(.4))(Sc(2.1,.9)))
son('objet-stethoscope','objets',False,-26)(lambda:(lambda s:[s(sourd(v,f,.18),t) for t,f,v in ((0,62,.9),(.27,76,.6),(.92,62,.9),(1.19,76,.6),(1.84,62,.85),(2.11,76,.55))]and s.fin(.25))(Sc(2.5,.5,1200)))
