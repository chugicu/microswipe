import os,json,subprocess,sys,shutil
from concurrent.futures import ThreadPoolExecutor
D=sys.argv[1]; shutil.rmtree(D,ignore_errors=True); os.makedirs(D+'/bruits'); J=[]
for c in sorted(os.listdir('musique')):
    os.makedirs(f'{D}/musique/{c}')
    for f in os.listdir('musique/'+c):
        if f.endswith('.wav'): J.append((f'musique/{c}/{f}',f'{D}/musique/{c}/{f[:-4]}.mp3','fond' if f.startswith('fond') else 'haut'))
META=json.load(open('bruits/meta.json'))
for n,m in META.items(): J.append((f'bruits/{n}.wav',f'{D}/bruits/{n}.mp3','mono' if m['cat'] in('interface','jeu') and not n.startswith('lame') else 'amb' if m['cat']=='ambiance' else 'st'))
def e(j):
    q={'mono':['-ac','1','-b:a','56k'],'st':['-q:a','6.5'],'amb':['-b:a','48k'],'fond':['-q:a','7.2'],'haut':['-q:a','6.6']}[j[2]]
    subprocess.run(['ffmpeg','-v','error','-y','-i',j[0],'-c:a','libmp3lame',*q,'-cutoff','15000','-map_metadata','-1','-id3v2_version','0',j[1]],check=True)
with ThreadPoolExecutor(3) as p: list(p.map(e,J))
T={}
for c in sorted(os.listdir('musique')): T[c]=json.load(open(f'musique/{c}/info.json'))
def js(o): return json.dumps(o,ensure_ascii=False)
L=["// Catalogue des sons (lot 713), écrit par l'atelier de composition : ne pas modifier à la main. `ton` : demi-tons au-dessus de do. Durées en secondes.","export const DOSSIER_DES_SONS = 'sons/';","","export const THEMES = Object.freeze({"]
for c,i in T.items(): L.append(f"  '{c}': {{ titre: {js(i['titre'])}, ton: {i['ton']}, tempo: {i['bpm']}, sections: {{ "+', '.join(f"'{k}': {v}" for k,v in i['sections'].items())+' } },')
L+=['});','','// `accorde` : transposé dans le ton du morceau en cours ; `grand` : la musique s\'efface pendant ce son.','export const BRUITS = Object.freeze({']
GRANDS=('niveau-reussi','niveau-parfait','monde-','revelation','carte-rare','carte-legendaire','boss-vaincu','boss-perdu','boss-impact','boss-defaite','boss-entree')
for n,m in META.items(): L.append(f"  '{n}': {{ sorte: '{m['cat']}', accorde: {'true' if m['accorde'] else 'false'}, grand: {'true' if n.startswith(GRANDS) else 'false'}, duree: {m['duree']} }},")
L+=['});','']
open(sys.argv[2],'w').write('\n'.join(L)); print(len(J),'fichiers')
