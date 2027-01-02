import sys, json, os, time
from multiprocessing import Pool
from themes import TH
import arrangements, mondes_suite
from ecriture import *
FICHIERS=[('fond',s) for s in 'ABCDEF']+[('chant',s) for s in 'ABCDEF']+[('autre',s) for s in 'ABE']
def fini(y,th,stem):
    """console : on dégage l'aigu et le bas-médium, on serre à peine ; plus aucune distorsion"""
    y=ph(y,30,2)
    if stem=='fond': y=cloche(cloche(y,260,-2.,.8),85,-5. if 'boss' in th['cle'] else -3.5,.7); y=etagere(etagere(y,2600,3.2),7000,2.5); y=largeur(y,1.05)
    elif stem=='fureur': y=etagere(cloche(cloche(y,300,-1.5,.8),75,-6,.6),4000,2.5)
    else: y=etagere(cloche(cloche(y,280,-1.5,.8),70,-5.5,.6),4000,2.5); y=largeur(y,.95)
    return compresse(y,-22,1.5,.02,.18)
def un_boss(cle):
    import boss2; from boss import B
    th=B[cle]; Y={}; t=time.time()
    for stem in ('fond','chant','fureur'):
        for s in 'ABCD': y,d=rendre(th,s,th[stem],graine={'fond':1,'chant':2,'fureur':3}[stem]); Y[stem,s]=(fini(y,th,stem),d)
    for stem in {k[0] for k in Y}: equilibre(Y,stem)
    info={'titre':th['titre'],'bpm':th['bpm'],'ton':th['ton']%12,'sections':{}}; os.makedirs(f'musique/{cle}',exist_ok=True)
    for stem,cible in (('fond',-22.5),('chant',-21),('fureur',-23)):
        l={s:lufs(Y[stem,s][0][:int(Y[stem,s][1]*SR)]) for s in 'ABCD'}; m=np.mean(list(l.values()))
        for s in 'ABCD':
            y,d=Y[stem,s]; y=limiteur(y*10**((cible-m-.6*(l[s]-m))/20),.62); sf.write(f'musique/{cle}/{stem}-{s}.wav',y.astype('float32'),SR,subtype='PCM_24'); info['sections'][f'{stem}-{s}']=round(d,4)
    json.dump(info,open(f'musique/{cle}/info.json','w'),ensure_ascii=False); return cle,round(time.time()-t,1)
RELIEF={'A':-1.,'B':0.,'C':-.3,'E':2.,'F':-.6,'D':0}; RELIEF_FOND={'A':0,'B':0,'C':0,'D':-1.5,'E':.6,'F':-.5}
def equilibre(Y,stem,grave=-3.,haut=-15.5):
    """même correction pour toutes les sections d'une couche : vers un équilibre de disque (graves tenus, haut-médium présent)"""
    from analyse import bandes
    K=[k for k in Y if k[0]==stem and not (k[0]!='fond' and k[1]=='D' and len(Y)>12)]
    if not K: return
    b=np.mean([bandes(Y[k][0]) for k in K],0); h=float(np.clip(.6*(haut-b[3]),0,5)); g=float(np.clip(-1.1*(b[0]-grave),-4.5,0))
    for k in [k for k in Y if k[0]==stem]:
        y=Y[k][0]
        if h>.4: y=etagere(y,1900,h)
        if g<-.4: y=cloche(y,72,g,.6)
        Y[k]=(y,Y[k][1])
def un(cle):
    if cle.startswith('boss'): return un_boss(cle)
    th=TH[cle]; Y={}; t=time.time()
    for stem,s in FICHIERS:
        c=th['fond'] if stem=='fond' else th['rythme']+th[stem]
        y,d=rendre(th,s,c,graine={'fond':1,'chant':2,'autre':3}[stem]); Y[stem,s]=(fini(y,th,stem),d)
    for stem in {k[0] for k in Y}: equilibre(Y,stem)
    info={'titre':th['titre'],'bpm':th['bpm'],'ton':th['ton']%12,'sections':{}}
    for groupe,cible in ((('fond',),-23.5),(('chant','autre'),-21)):
        ks=[k for k in Y if k[0] in groupe]; l={k:max(-70,lufs(Y[k][0][:int(Y[k][1]*SR)])) for k in ks}; norm=[l[k] for k in ks if not (k[0]!='fond' and k[1]=='D')]; m=np.mean(norm)
        gm=[]
        for k in sorted(ks,key=lambda k:k[1]=='D' and k[0]!='fond'):
            if k[1]=='D' and k[0]!='fond': g=np.mean(gm)
            else: g=cible+(RELIEF_FOND if k[0]=='fond' else RELIEF)[k[1]]-m-.75*(l[k]-m); gm.append(g)
            Y[k]=(limiteur(Y[k][0]*10**(g/20),.72),Y[k][1])
    os.makedirs(f'musique/{cle}',exist_ok=True)
    for (stem,s),(y,d) in Y.items():
        sf.write(f'musique/{cle}/{stem}-{s}.wav',y.astype('float32'),SR,subtype='PCM_24'); info['sections'][f'{stem}-{s}']=round(d,4)
    json.dump(info,open(f'musique/{cle}/info.json','w'),ensure_ascii=False); return cle,round(time.time()-t,1)
if __name__=='__main__':
    import boss2; from boss import B; L=sys.argv[1:] or list(TH)+list(B)
    with Pool(2) as p:
        for r in p.imap_unordered(un,L): print(*r,flush=True)
