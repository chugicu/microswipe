"""Bruitages des boss : entrées, coups, scènes de défaite, ambiances."""
from bruits import *
from boss import B as BOSS
serie('boss-coup',3,'boss',True,-18)(lambda i:Sc(.9,.8)(sourd(.9,100+12*i,.2))(claire(.7,i),0,1,0,.12)(clic(900,.6,i))(verre(2093,.2,.4,i,.5),.01).n('timbale' ,48+(0,2,7)[i],0,.4,.4).n('marimba',(72,74,79)[i],.07,.2,.6).n('celesta',(79,84,91)[i],.14,.6,.7).fin(.35))
serie('boss-riposte',2,'boss',True,-17.5)(lambda i:Sc(1.2,.9)(souffle(.2,300,1400,.5,i,.7)).n('tubast',(43,41)[i],.17,.15,.55).n('bassonst',(55,53)[i],.17,.15,.5).n('tubast',(38,36)[i],.36,.3,.55).n('bassonst',(50,48)[i],.36,.3,.5).n('marimba',(67,65)[i],.17,.15,.75).n('marimba',(62,60)[i],.36,.3,.8).fin(.35))
def rire(i):
    s=Sc(1.1,.8); N=((67,64,60,67,64),(62,67,62,67,58))[i]
    for k,m in enumerate(N): s.n(('bassonst','trompsourd')[i],m-(12 if i==0 else 0),.115*k,.08,.6-.05*k,rel=.05)
    return s.fin(.3)
serie('boss-rire',2,'boss',False,-22)(rire)
son('boss-ombre','boss',False,-29)(lambda:(lambda n:Sc(8.2,3.2,1800)(nappe(36,5.4,.6,240,att=2.4,rel=2.),0)(nappe(37,3.,.16,240,att=1.6,rel=2.),2.2)(pb(bruit(6.5,5),300,1)*env(n,2.6,3.)[:,None]*.16).n('cb',29,1.2,3.6,.2,att=1.2,rel=1.5).fin(1.5))(int(6.5*SR)))
son('boss-silhouette','boss',False,-27)(lambda:Sc(1.8,1.8,2400)(sourd(.6,60,.35))(goutte(160,.5,.7,.4,2,.02),.1).n('celli',36,.1,.9,.3).fin(.6))
son('boss-gelule','boss',False,-23)(lambda:Sc(1.7,1.2)(souffle(1.25,240,2600,.7,8,.85))(glisse(300,880,1.2,.14,.02),.05)(cymbale(1.25,.4,True),0).fin(.3))
son('boss-impact','boss',False,-17)(lambda:Sc(2.6,2.4)(gcaisse(1.,40,150,.7))(timbale(36,1.))(casse(6,.5,.85,6000,1.4),.01)(cymbale(2.4,.8))(sourd(1.,70,.4)).fin(.8))
son('boss-aspiration','boss',False,-23)(lambda:Sc(1.6,.9)(souffle(1.3,3200,260,.8,12,.8)[::1])(glisse(900,130,1.25,.22,.03))(bouchon(.9,260),1.3).fin(.2))
son('boss-medaille','boss',False,-20)(lambda:Sc(2.8,2.2)(sourd(1.,85,.25))(metal(520,.7,1.4,2))(metal(1046,.5,1.6,4),.01).n('carillon',72,.02,1.2,.5).n('carillon',79,.02,1.2,.45).n('glock',91,.5,.8,.3).fin(.9))
son('boss-accessoire','boss',False,-26)(lambda:Sc(1.1,.8)(sourd(.5,190,.1))(metal(1250,.3,.4,3))(sourd(.35,210,.08),.17)(metal(1250,.18,.3,3),.17)(sourd(.22,220,.07),.28)(metal(1250,.1,.3,3),.28).fin(.3))
son('boss-perdu','boss',True,-18)(lambda:Sc(4.2,2.2,3000).n('bassonst',55,0,.25,.5).n('bassonst',53,.3,.25,.5).n('bassonst',51,.6,.25,.48).n('basson',50,.9,1.1,.45).n('celli',38,.9,1.3,.36).n('timbale',38,.9,.8,.4).n('piano',62,1.9,.4,.3).n('piano',67,2.2,1.,.34).fin(1.2))
def vaincu():
    s=Sc(7.6,2.8); t=.0
    for k,(d,x) in enumerate(((1,0),(5,.2),(6,.4),(10,.6))): 
        m=60+[0,2,4,5,7,9,11][(d-1)%7]+12*((d-1)//7); s.n('trompst',m,x,.16,.55).n('corst',m-12,x,.18,.6).n('violonsspic',m+12 if m<75 else m,x,.15,.5)(claire(.5,k),x)
    t=.85; s(claire(.6,9),t-.12)(claire(.5,8),t-.06)
    def tutti(T1,ch,d,v):
        for i,m in (('cb',ch[0]-12),('celli',ch[0]),('tromb',ch[1]),('tromb',ch[2]),('cor',ch[2]),('cor',ch[3]),('violons',ch[3]+12),('violons',ch[4]+12),('piano',ch[0]),('piano',ch[3])): s.n(i,m,T1,d,v)
        s(timbale(ch[0] if ch[0]>40 else ch[0]+12,.7),T1)(cymbale(2.2,.6),T1)
    tutti(t,(41,53,57,60,65),.5,.42); s.n('trompst',74,t,.4,.5); tutti(t+.6,(43,55,59,62,67),.5,.42); s.n('trompst',79,t+.6,.4,.5)
    T1=t+1.25; s(cymbale(1.2,.6,True),T1-1.2); tutti(T1,(36,55,60,64,67),2.4,.46); motif(s,'carillon',[8,12,13,17,16,15],T1+.25,.2,.45,d=.9); motif(s,'glock',[15,19,20,24,23,22],T1+.25,.2,.34,d=.6,pan=.3)
    [s.n('harpe',m,T1+.03*k,.9,.36,pan=-.6+.12*k) for k,m in enumerate((48,55,60,64,67,72,76,79,84,88))]; return s.fin(1.6)
son('boss-vaincu','boss',False,-15.5)(vaincu)
son('boss-reveil','boss',False,-25)(lambda:Sc(1.2,.8)(glisse(260,620,.16,.5,.02))(bouchon(.5,350),.1).n('bassonst',50,.24,.1,.5).n('bassonst',45,.4,.3,.5).fin(.3))
son('boss-cache','boss',False,-26)(lambda:Sc(1.,.7)(glisse(700,240,.3,.35,.02))(frotte(.2,.5,7),.2)(sourd(.4,150,.1),.4).fin(.25))
son('boss-etourdi','boss',False,-29)(lambda:(lambda s:[s.n('glock',m,.13*k,.3,.26,pan=np.sin(k*1.2)*.7) for k,m in enumerate((91,94,91,88,91,94,91,88))]and s.fin(.5))(Sc(1.9,1.6)))
def entree(i):
    th=BOSS[f'boss-{i:02d}']; c=[x for x in th['chant'] if x['c']=='chant'][0]; ins=c['inst']; o=c.get('oct_',0); ton=th['ton']; b=ton
    while b>47: b-=12
    minr=th['mode'] not in('maj','mix'); q=[0,7,8 if th['mode'] in('min','harm','phr') else 9,15 if minr else 16,14]
    s=Sc(4.4,2.4,4400); s(cymbale(.9,.6,True),0); [s(timbale(b,.10+.022*k),.06*k) for k in range(14)]
    for k,x in enumerate(q): s.n(ins,ton+o+x,.92+.24*k,.2 if k<4 else 1.2,1.0).n('cellispic',b+12 if k%2 else b,.92+.24*k,.2,.5)
    t=.92+.96
    for ii,m in (('tromb',b+12),('tromb',b+19),('tubast',b),('cb',b)): s.n(ii,m,t,1.1,.45)
    s(timbale(b,.45),t)(cymbale(2.,.6),t); return s.fin(1.)
for i in range(1,13): son(f'boss-entree-{i:02d}','boss',False,-19)((lambda i:lambda:entree(i))(i))
# ---- douze scènes de défaite (le milieu seulement ; gélule, impact, aspiration, médaille et accessoire sont communs)
def monte(y): return y*(env(len(y),.3,.4)*np.linspace(.4,1,len(y)))[:,None]
def d1():
    s=Sc(5.,1.); [s(frotte(.06,.6,k,2000,7000),.12*k,pan=-.6+.24*k)(sourd(.45,190-8*k,.08),.05+.12*k,pan=-.6+.24*k) for k in range(6)]; [s(goutte(500+90*k,.12,1.8,.5,k),.95+.09*k,pan=np.sin(k)*.6) for k in range(9)]; s(papier(1.1,.7,8,40,400,3500),1.8)(modal(560,[(1,1,.12),(2.4,.6,.08)],.2)*.5,3.0)(sourd(.6,120,.15),3.0)(scotch(.6,.9,4),3.35)(sourd(.5,150,.1),3.98); return s.fin(.4)
def d2():
    s=Sc(5.,.9); s(clic(2200,.8,1)); r=R(4); n=int(3.*SR); t=T(3.)[:n]; f=420+260*np.sin(2*np.pi*(1.1*t+.45*t*t))+120*np.sin(2*np.pi*5*t); y=np.tanh(1.6*np.sin(2*np.pi*np.cumsum(f)/SR))*.13*(1-.55*t/3)*env(n,.02,.3); L=np.sin(2*np.pi*.8*t); s(np.stack([y*(1-.6*L),y*(1+.6*L)],1)*.7,.05)(ph(bruit(3.,3),2500,1)*(env(n,.02,.5)*(1-t/4))[:,None]*.07,.05)(glisse(260,90,.4,.35,.05),3.05)(sourd(.8,85,.25),3.45)(papier(.2,.6,9,60),3.5); return s.fin(.4)
def d3():
    s=Sc(5.2,1.6); [s(metal((820,1130,960,1410,700)[k],.35+.06*k,.8,k),(0,.32,.55,.72,.86)[k],pan=(-.4,.3,-.2,.5,0)[k]) for k in range(5)]; s(sourd(.9,75,.3),1.15); [s(metal(600+170*k,.45,1.1,10+k),1.15+.03*k,pan=np.sin(k*2)*.8) for k in range(8)]; [s(metal(900+90*k,.22,.4,20+k),1.6+.13*k+.02*(k%3),pan=np.sin(k*3)*.7) for k in range(7)]; s(metal(1480,.6,1.6,33),2.75)(glisse(1480,1440,.5,.05,.06),2.76); s.n('bassonst',55,3.4,.12,.5).n('bassonst',50,3.6,.12,.5).n('bassonst',43,3.8,.3,.55); return s.fin(.5)
def d4():
    s=Sc(5.,1.4,3800); s(frotte(.5,.8,3,150,900))(sourd(.6,110,.2),.5); [s(sourd(.6+.05*k,120-7*k,.25),1.1+.17*k-.006*k*k,pan=(-1)**k*.4)(pb(bruit(.2,k),900,1)*expo(int(.2*SR),.05)[:,None]*.2,1.1+.17*k-.006*k*k) for k in range(8)]; s(pb(bruit(1.1,40),700,1)*env(int(1.1*SR),.05,.8)[:,None]*.25,2.1); [s(bouchon(.9,(300,380,480)[k]),3.3+.32*k,pan=(-.5,0,.5)[k])(bulles(8,.3,500,1500,.3,60+k),3.32+.32*k) for k in range(3)]; return s.fin(.4)
def d5():
    s=Sc(5.4,1.1); 
    for k,(t,m) in enumerate(((0,60),(1.05,67))): s(bouchon(.7,340),t)(glisse(200*(1+.35*k),520*(1+.35*k),.4,.35,.02),t+.25)(sourd(.6,120+30*k,.15),t+.72); s.n('marimba',m,t+.66,.2,.5)
    s(metal(420,.6,.8,2),2.1)(sourd(.7,90,.2),2.1)(ph(bruit(1.1,5),2200,1)*env(int(1.1*SR),.08,.5)[:,None]*.09,2.25); r=R(6); [s(bouchon(.55*r.uniform(.6,1),r.uniform(480,900)),3.35+x,pan=r.uniform(-.7,.7)) for x in np.sort(r.beta(2,2.2,13)*1.3)]; return s.fin(.4)
def d6():
    s=Sc(5.4,1.1); s(sourd(.8,130,.2))(casse(1,.35,.7,4500,.8),.02)(metal(480,.45,.9,3)); n=int(2.4*SR); s(ph(bruit(2.4,8),1200,1)*env(n,.2,.4)[:,None]*.07,.6)(monte(coule(2.1,.5,66,1.4)),.7); t=T(1.5); f=180+520*(t/1.5)**2+40*np.sin(2*np.pi*9*t); s(st(np.sin(2*np.pi*np.cumsum(f)/SR)*(.5+.5*np.sin(2*np.pi*13*t))*env(len(t),.1,.1)*.2),3.1)(bulles(30,1.4,200,800,.5,140),3.1)(bouchon(.9,230),4.62); return s.fin(.3)
def d7():
    s=Sc(5.4,2.2); s(souffle(2.2,400,1500,.6,11,.4)); [s(papier(.09,.45,150+k,170),.25+.16*k,pan=np.sin(k*2)*.7).n('psalterion',(81,79,76,74,72,69,67,64)[k],.3+.2*k,.6,.3,pan=np.sin(k)*.5) for k in range(8)]; s(cristal(79,1.4,.4),2.1)(ph(bruit(1.2,9),4500,1)*env(int(1.2*SR),.4,.6)[:,None]*.03,2.1); [s(clic(300-20*k,.7,k,.6),3.2+(.0,.3,.5,.64,.74)[k]) for k in range(5)]; s(frotte(.7,.6,5,120,700),3.55)(sourd(1.,62,.4),4.25)(papier(.4,.5,170,60),4.27); return s.fin(.5)
def d8():
    s=Sc(5.6,1.6); [s(metal(1000+130*k,.5,.4,k),.13*k,pan=(-1)**k*.5) for k in range(4)]; s(sourd(.7,110,.2),.52); t=T(1.6); s(st(np.tanh(np.sin(2*np.pi*np.cumsum(90*(4.5**(t/1.6)))/SR)*2)*env(len(t),.1,.05)*.12*(.6+.4*np.sin(2*np.pi*(6+10*t)*t))),.75)(ph(bruit(1.6,4),2500,1)*np.linspace(0,1,int(1.6*SR))[:,None]**2*.08,.75)(souffle(1.,300,4200,.8,17,.3),2.35)(glisse(320,2100,.8,.12,.01),2.4)
    for k,(x,p) in enumerate(((3.35,0),(3.75,-.6),(4.1,.55),(4.3,-.1))): s(gcaisse(.7,50,140),x,pan=p)(cymbale(1.,.5,g=k),x,pan=p); [s(clic(R(k*9+j).uniform(2500,5200),.35,j,.05),x+.08+.05*j,pan=p) for j in range(8)]; s.n('glock',(91,96,98,103)[k],x+.03,.6,.35,pan=p)
    return s.fin(.6)
def d9():
    s=Sc(5.2,1.); [s(clic(700+110*k,.7,k,.6),.16*k,pan=np.sin(k)*.6)(metal(1300+200*k,.2,.3,k),.16*k+.09,pan=np.sin(k)*.6) for k in range(7)]; r=R(8); [s(pb(st(np.sign(np.sin(2*np.pi*110*T(.05)))*expo(int(.05*SR),.02)*.18)+ph(bruit(.05,k),3000)*.08,7000,1),1.35+x,pan=r.uniform(-.5,.5)) for k,x in enumerate(np.sort(r.uniform(0,.8,9)))]; s(verre(3500,.5,.5,3,.5),2.3)(casse(3,.2,1.4,6500,.5),2.3); [s(sourd(.5,140-6*k,.15),2.75+.09*k,pan=np.sin(k*2)*.6)(metal(500+140*k,.28,.5,40+k),2.76+.09*k,pan=np.sin(k*2)*.6) for k in range(9)]; s(glisse(900,420,.35,.18,.02),3.9)(sourd(.35,170,.1),4.25); return s.fin(.35)
def d10():
    s=Sc(5.4,2.); s(goutte(300,.4,.8,.8,2,.05))(glisse(240,520,.3,.3,.05),.05)(souffle(.5,400,1800,.4,5,.4),.15)(goutte(360,.35,.8,.7,3,.05),.75)(bouchon(1.,520),1.35)(coule(.3,.4,160,1.),1.38); r=R(3); [s(verre(r.uniform(2400,4200),.3*(1-k/24),.35,k,.4),1.65+.055*k+.0035*k*k,pan=np.sin(k*1.3)*.8) for k in range(20)]; t=T(1.4); s(st(np.sin(2*np.pi*np.cumsum(330*np.exp(-t*.9)*(1+.03*np.sin(2*np.pi*4*t)))/SR)*env(len(t),.1,.5)*.16),3.4)(bulles(14,1.2,180,520,.5,171),3.5); return s.fin(.5)
def d11():
    s=Sc(5.,1.1); 
    for k in range(6): s.n(('flutest','bassonst')[k%2],((79,55),(83,57),(86,59))[k//2][k%2],.17*k,.1,.6,pan=(-.5,.5)[k%2])
    t=T(1.1); s(st(np.sin(2*np.pi*np.cumsum(180*(2.6**(t/1.1))*(1+.02*np.sin(2*np.pi*17*t)))/SR)*env(len(t),.05,.02)*.22),1.15)(frotte(1.,.5,7,300,1200),1.2); s(clic(900,1.,2),2.26)(glisse(700,120,.14,.4),2.26)(sourd(1.,110,.2),2.42).n('xylo' if False else 'marimba',84,2.42,.1,.6)(verre(1800,.3,.5,3),2.43); s(bulles(60,1.6,400,2200,.32,180),2.9)(ph(bruit(1.6,6),4000,1)*env(int(1.6*SR),.3,.9)[:,None]*.03,2.9).n('flute',79,3.0,.5,.3,pan=-.3).n('basson',55,3.0,.5,.3,pan=.3).n('flute',72,3.6,.7,.24,pan=-.3).n('basson',48,3.6,.7,.24,pan=.3); return s.fin(.5)
def d12():
    s=Sc(5.4,1.7); s(clic(1300,1.,2))(sourd(.8,170,.1)); r=R(5); [s(clic(r.uniform(900,1600),.65*(1-k/16),k,.5),.07+.02*k*k**.45*1.1,pan=r.uniform(-.8,.8)) for k in range(12)]; [s(glisse(900-40*k,260,.22,.1),1.7+.13*k,pan=np.sin(k*2)*.6)(sourd(.55,150-5*k,.12),1.9+.13*k,pan=np.sin(k*2)*.6) for k in range(8)]; s(gcaisse(1.,45,160,.5),3.15)(cymbale(1.8,.6),3.15); [s(metal(r.uniform(1900,3600),.34*r.uniform(.5,1),.5,60+k),3.25+x,pan=r.uniform(-.8,.8)) for k,x in enumerate(np.sort(r.beta(1.3,2.4,26)*1.7))]; return s.fin(.6)
for i,f in enumerate((d1,d2,d3,d4,d5,d6,d7,d8,d9,d10,d11,d12)): son(f'boss-defaite-{i+1:02d}','boss',False,-20)(f)
# ---- ambiances (respirations entre deux morceaux), bouclées par recouvrement
def amb(nuit):
    d=30.; n=int((d+4)*SR); r=R(77+nuit); o=np.zeros((n,2)); t=np.arange(n)/SR
    o+=pb(bruit(d+4,3+nuit),(420,260)[nuit],1)[:n]*(1+.25*np.sin(2*np.pi*.07*t))[:,None]*(.05,.045)[nuit]; o+=st(np.sin(2*np.pi*100*t)*.0025+np.sin(2*np.pi*150*t+1)*.0015)
    T_=Table(d+4,0)
    for k in range((9,5)[nuit]): x=r.uniform(1,d-1); y=[goutte(r.uniform(420,900),.17,1.7,.10,k),verre(r.choice([1568,2093,2349]),.035,1.,k),bulles(5,.5,400,1200,.08,k),papier(.25,.035,k)][k%4]; T_.pose(st(y),x,pan=r.uniform(-.8,.8),rev=.9)
    for k,m in enumerate((67,74,79,72)[:4]): T_.pose(cristal(m+(12,0)[nuit],3.,.10),3+7*k,pan=(-1)**k*.5,rev=1.)
    o+=T_.rendu(3.2,2600)[:n]; k=int(4*SR); e=np.ones(n); e[:k]=np.sin(np.linspace(0,np.pi/2,k)); e[-k:]=np.cos(np.linspace(0,np.pi/2,k)); return o*e[:,None]
son('ambiance-jour','ambiance',False,-38,boucle=30.)(lambda:amb(0)); son('ambiance-nuit','ambiance',False,-39,boucle=30.)(lambda:amb(1))
def loud(y):
    """niveau ressenti du moment le plus fort (400 ms), pondération K"""
    z=np.pad(y,((SR//5,SR//2),(0,0))); w=[]; h=int(.05*SR); k=ph(etagere(z,1500,4),60,1); e=np.convolve((k**2).sum(1),np.ones(int(.4*SR))/int(.4*SR),'valid')[::h]; return -.691+10*np.log10(e.max()+1e-12)
def fab(n):
    try: y=np.asarray(B[n](),float)
    except Exception as e: import traceback; return n,'ERREUR '+traceback.format_exc().splitlines()[-1]+' | '+traceback.format_exc().splitlines()[-4]
    y=y-y.mean(0); y=ph(y,40,1); m=META[n]; y=largeur(y,.8); z=y
    if m['cat']!='ambiance':
        for dose in (.25,.5,.9,1.4,2.):   # un son trop grave disparaît sur un téléphone : on lui ajoute ses harmoniques
            if loud(telephone(y))-loud(y)>-5: break
            b=pbande(z,55,480,1); e=np.abs(b).max()*.35+1e-9; y=z*(1-.12*dose)+pb(ph(np.tanh(b/e)*e,480,2),3200,1)*dose
    if not np.isfinite(y).all(): return n,None
    ref=loud(telephone(y))+2. if n.startswith(('juste','faux','partiel','boss-coup','boss-riposte')) else loud(y)   # une réponse se règle sur ce qu'un téléphone en rend
    g=10**((m['niv']-ref)/20); y=y*g; pk=np.abs(y).max(); y=limiteur(y,.8,.05)
    if m.get('boucle') is None:
        a=np.abs(y).max(1); i=np.where(a>max(3e-4,pk*.0012))[0][-1]+1; y=y[:min(len(y),i+int(.02*SR))]; q=min(len(y)//3,int(.03*SR)); y[-q:]*=np.linspace(1,0,q)[:,None]
    sf.write(f'bruits/{n}.wav',y.astype('float32'),SR,subtype='PCM_24'); return n,(round(len(y)/SR,3),round(float(pk),2),round(float(loud(y)),1),[round(b) for b in __import__('analyse').bandes(y)],round(float(loud(telephone(y))-loud(y)),1))
if __name__=='__main__':
    from multiprocessing import Pool
    L=[n for n in B if not sys.argv[1:] or any(n.startswith(a) for a in sys.argv[1:])]
    with Pool(2) as p: res=dict(p.map(fab,L,chunksize=2))
    old=json.load(open('bruits/meta.json')) if os.path.exists('bruits/meta.json') else {}
    for n in L:
        print(n,res[n]); 
        if res[n] and not isinstance(res[n],str): old[n]={**META[n],'duree':res[n][0]}
    json.dump({k:old[k] for k in B if k in old},open('bruits/meta.json','w'),ensure_ascii=False,indent=0)
