import sys, json, os, time
from multiprocessing import Pool
from themes import TH
from ecriture import *
FICHIERS=[('fond',s) for s in 'ABCD']+[('chant',s) for s in 'ABCD']+[('autre',s) for s in 'AB']
def fini(y,th,stem):
    y=ph(y,34,2)
    if stem=='fond':
        y=cloche(cloche(y,2800,-2.5,.8),220,-3,.8); z=y
        for dose,sh,gr in ((.6,3.5,0),(.8,4.5,-2),(1,5.5,-3.5),(1.2,6,-5)):   # jusqu'à rester audible au téléphone
            y=etagere(presence(cloche(z,150,gr,.6),900,dose),1300,sh)
            if lufs(telephone(y))-lufs(y)>-4.3: break
        y=largeur(y,.85)
    else: y=ph(y,45,1); y=etagere(presence(y,1300,.3),2200,1.5); y=largeur(y,.62)
    if th.get('bande'): y=bande(y)
    return compresse(y,-26 if stem=='fond' else -24,1.7)
def un_boss(cle):
    from boss import B
    th=B[cle]; Y={}; t=time.time()
    for stem in ('fond','chant','fureur'):
        for s in 'ABC': y,d=rendre(th,s,th[stem],graine={'fond':1,'chant':2,'fureur':3}[stem]); Y[stem,s]=(fini(y,th,stem),d)
    info={'titre':th['titre'],'bpm':th['bpm'],'ton':th['ton']%12,'sections':{}}; os.makedirs(f'musique/{cle}',exist_ok=True)
    for stem,cible in (('fond',-22.5),('chant',-21),('fureur',-23)):
        l={s:lufs(Y[stem,s][0][:int(Y[stem,s][1]*SR)]) for s in 'ABC'}; m=np.mean(list(l.values()))
        for s in 'ABC':
            y,d=Y[stem,s]; y=limiteur(y*10**((cible-m-.6*(l[s]-m))/20),.62); sf.write(f'musique/{cle}/{stem}-{s}.wav',y.astype('float32'),SR,subtype='PCM_24'); info['sections'][f'{stem}-{s}']=round(d,4)
    json.dump(info,open(f'musique/{cle}/info.json','w'),ensure_ascii=False); return cle,round(time.time()-t,1)
def un(cle):
    if cle.startswith('boss'): return un_boss(cle)
    th=TH[cle]; Y={}; t=time.time()
    for stem,s in FICHIERS:
        c=th['fond'] if stem=='fond' else th['rythme']+th[stem]
        y,d=rendre(th,s,c,graine={'fond':1,'chant':2,'autre':3}[stem]); Y[stem,s]=(fini(y,th,stem),d)
    info={'titre':th['titre'],'bpm':th['bpm'],'ton':th['ton']%12,'sections':{}}
    for groupe,cible in ((('fond',),-24.5),(('chant','autre'),-22.5)):
        ks=[k for k in Y if k[0] in groupe]; l={k:max(-70,lufs(Y[k][0][:int(Y[k][1]*SR)])) for k in ks}; norm=[l[k] for k in ks if not (k[0]!='fond' and k[1]=='D')]; m=np.mean(norm)
        gm=[]
        for k in sorted(ks,key=lambda k:k[1]=='D' and k[0]!='fond'):
            if k[1]=='D' and k[0]!='fond': g=np.mean(gm)
            else: g=cible-m-.6*(l[k]-m); gm.append(g)
            Y[k]=(limiteur(Y[k][0]*10**(g/20),.62),Y[k][1])
    os.makedirs(f'musique/{cle}',exist_ok=True)
    for (stem,s),(y,d) in Y.items():
        sf.write(f'musique/{cle}/{stem}-{s}.wav',y.astype('float32'),SR,subtype='PCM_24'); info['sections'][f'{stem}-{s}']=round(d,4)
    json.dump(info,open(f'musique/{cle}/info.json','w'),ensure_ascii=False); return cle,round(time.time()-t,1)
if __name__=='__main__':
    from boss import B; L=sys.argv[1:] or list(TH)+list(B)
    with Pool(2) as p:
        for r in p.imap_unordered(un,L): print(*r,flush=True)
