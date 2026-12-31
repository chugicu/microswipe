"""Un thème propre à chaque boss. La plupart citent « la question », déformée (toutes les entrées de boss la citent) ; la couche « fureur » arrive quand le boss faiblit."""
from studio import midi
from themes import L
B={}
def boss(cle,**k): B[cle]=dict(cle=cle,**k)
# 1 — la gélose qui se contamine : quelque chose pousse, visqueux
boss('boss-01',titre='Ça pousse',ton=midi('C4'),mode='harm',bpm=112,swing=.5,t60=1.6,
 accords=dict(A='Cm Cm Ab6 G7 Cm Cm Fm6 G7',B='Fm6 Fm6 Cm Cm Dm7b5 G7 Cm Cm',C='Ab6 Ab6 Cm Cm Fm6 Fm6 G7 G7'),
 fond=[L('arp',inst='cellipizz',motif='0 . 1 0 2 . 1 .',pas=.5,lo=38,hi=57,v=.5,tenue=.5),L('basse',inst='tubast',motif='1:0:.6 5:2:.6',lo=34,hi=46,v=.42),L('nappe',lo=52,hi=70,v=.3,coul=600),L('batterie',motifs=dict(J='X..x..X.',j='...x...x',c='..-...-.'),pas=.5,v=.3)],
 chant=[L('chant',inst='bassonst',v=.6,oct_=-12,double=('marimba',12,.5),texte=dict(A="1 5 6 3' | 2':2 . . | 1':.5 6:.5 1' 3' . | 2':.5 7:.5 5 2 . | 1 5 6 3' | 5':2 . . | 4':.5 3':.5 1' 6 . | 5:2 . .",B="4 6 1' . | 6 4 2 . | 3 5 1' . | 5 3 1 . | 4:.5 2:.5 1 4 6 | 5:.5 7:.5 2' 5 . | 1' 5 3 5 | 1:2 . .",C="1':2 6:2 | 3':2 1':2 | 5' 3' 1' 5 | 1':2 . . | 4' 1' 6 4 | 1':2 . . | 2' 7 5 4 | 2:2 . ."))],
 fureur=[L('batterie',motifs=dict(K='X...X...X...X.x.',s='....x.......x...',h='x-x-x-x-x-x-x-x-'),pas=.25,v=.4),L('arp',inst='violonspizz',motif='0 1 2 1',pas=.25,lo=67,hi=84,v=.36,tenue=.3)])
# 2 — la cheffe de bande : marche insolente
boss('boss-02',titre='La cheffe de bande',ton=midi('D4'),mode='min',bpm=122,t60=1.4,
 accords=dict(A='Dm Dm Bb C Dm Dm Gm A7',B='Bb F Gm Dm Bb F A7 A7',C='Gm Gm Dm Dm Bb Bb A7 A7'),
 fond=[L('basse',inst='tubast',motif='1:0:.5 1:1:.4 5:2:.5 1:3:.4',lo=34,hi=46,v=.48),L('accords',inst='altospizz',rythme='.5:.3 1.5:.3 2.5:.3 3.5:.3',lo=57,hi=74,v=.4),L('batterie',motifs=dict(k='X.x.X.x.',r='.x.x.x.x'),pas=.5,v=.34),L('nappe',lo=53,hi=70,v=.24,coul=600)],
 chant=[L('chant',inst='clarst',v=.6,oct_=0,double=('trompst',0,.55),texte=dict(A="1:.5 5:.5 6 3' . | 2':.5 1':.5 5 . . | 6:.5 1':.5 3' 1' . | 2':.5 7:.5 5 . . | 1:.5 5:.5 6 3' . | 5':.5 4':.5 3' 1' . | 4' 3' 1' 6 | #7:2 . .",B="3' . 1' 6 | 5 . 1' 3' | 4' 2' 1' 6 | 5:2 . . | 3' . 1' 6 | 5 . 3' 5' | 5' 4' 3' 2' | #7:2 . .",C="4':.5 1':.5 4' . . | 6:.5 4:.5 6 . . | 5':.5 1':.5 5' . . | 3':.5 1':.5 3' . . | 6 1' 3' 6' | 5':2 3':2 | 2':2 5':2 | #7':2 . ."))],
 fureur=[L('batterie',motifs=dict(s='x.xxx.xxx.xxx.xx',K='X.......X.......',h='..x...x...x...x.'),pas=.25,v=.3),L('chant',inst='corst',v=.45,texte=dict(A="1 . 1 . | 1 . . . | 3 . 1 . | 2 . . . | 1 . 1 . | 1 . . . | 4 . 4 . | 5:2 . .",B="3 . 3 . | 3 . . . | 4 . 4 . | 1 . . . | 3 . 3 . | 3 . . . | 5 . 5 . | 5:2 . .",C="4 . . 4 | 4 . . . | 1 . . 1 | 1 . . . | 6, . . 6, | 1 . . . | 2 . . 2 | 5:2 . ."))])
# 3 — le chevalier : cavalcade
boss('boss-03',titre='Le chevalier vert',ton=midi('E4'),mode='dor',bpm=204,temps=6,t60=1.8,echo=1.5,
 accords=dict(A='Em Em D D Em Em C D',B='G D Em Bm C G D D',C='Am Am Em Em C C Bm D'),
 fond=[L('arp',inst='cellispic',motif='0 1 1 2 1 1',pas=1,lo=40,hi=59,v=.5,tenue=.5),L('basse',inst='cellipizz',motif='1:0:1.5 5:3:1.5',lo=36,hi=48,v=.45),L('batterie',motifs=dict(J='X..x.x',j='..-..x'),pas=1,v=.34),L('nappe',lo=52,hi=71,v=.24,coul=700)],
 chant=[L('chant',inst='corst',v=.58,lie=1.3,double=('hautboisst',12,.6),texte=dict(A="1:2 5 6:2 3' | 2':3 .:3 | 4:2 5 6:2 2' | 7:3 .:3 | 1:2 5 5:2 3' | 5':3 4':3 | 3':2 2' 1':2 5 | 4:3 .:3",B="3':2 3' 3':2 5' | 4':3 2':3 | 3':2 2' 1':2 7 | 5:3 .:3 | 3':2 3' 3':2 5' | 2':3 5':3 | 4':2 3' 2':2 1' | 2':3 .:3",C="4':3 1':3 | 3':2 1' 4:3 | 5':3 1':3 | 3':2 2' 1':3 | 3':3 5':3 | 3':2 1' 5:3 | 2':2 4' 5':2 4' | 2':3 .:3"))],
 fureur=[L('batterie',motifs=dict(t='X..X..',m='..x..x',s='x.xx.x'),pas=1,v=.34),L('arp',inst='violonsspic',motif='0 1 2 1 2 1',pas=1,lo=64,hi=83,v=.4,tenue=.5)])
# 4 — la tour : lourde, empilée
boss('boss-04',titre='La tour',ton=midi('G3'),mode='min',bpm=104,t60=2.4,
 accords=dict(A='Gm Gm Eb F Gm Gm Cm D7',B='Cm Cm Gm Gm Eb Eb D7 D7',C='Eb F Gm Gm Eb F D7 D7'),
 fond=[L('basse',inst='tubast',motif='1:0:.9 1:1.5:.4 5:2:.9 1:3.5:.4',lo=34,hi=46,v=.52),L('batterie',motifs=dict(T='X.......X...x...',e='....x.......x...'),pas=.25,v=.36),L('nappe',inst='tromb',lo=46,hi=64,v=.3),L('nappe',lo=55,hi=72,v=.22,coul=600)],
 chant=[L('chant',inst='trombst',v=.6,lie=1.3,double=('cellispic',0,.6),texte=dict(A="1 5 6 3' | 2':2 . . | 1:.5 3:.5 5 1' . | 7:2 . . | 1 5 6 3' | 5':2 3':2 | 3':.5 1':.5 6 4 . | 5:2 . .",B="4 4 6 1' | 6:2 4:2 | 5 5 1' 3' | 1':2 5:2 | 3 5 1' 3' | 3':2 1':2 | 2' 4' 2' #7 | 5:2 . .",C="6:2 5:2 | 7:2 4:2 | 1':2 3':2 | 2':2 1':2 | 6 1' 3' 6 | 7 2' 4' 7 | 5':2 2':2 | 5:2 . ."))],
 fureur=[L('batterie',motifs=dict(K='X.X...x.X.X...x.',a='....x.......x...',t='..............xx'),pas=.25,v=.4),L('arp',inst='violonsspic',motif='0 . 0 1 . 1 2 .',pas=.25,lo=62,hi=80,v=.36,tenue=.3)])
# 5 — l'increvable : musique qui s'arrête et repart
boss('boss-05',titre='L’increvable',ton=midi('F4'),mode='min',bpm=128,t60=1.3,
 accords=dict(A='Fm Fm Db Eb Fm Fm Bbm C7',B='Db Ab Bbm Fm Db Ab C7 C7',C='Bbm Bbm Fm Fm Gm7b5 Gm7b5 C7 C7'),
 fond=[L('arp',inst='pulse',motif='0 . 0 1 . 0 2 .',pas=.25,lo=41,hi=60,v=.32,tenue=.3),L('basse',inst='sous',motif='1:0:.8 1:1.5:.4 1:2.5:.4',v=.44),L('batterie',motifs=dict(K='X.....X...X.....',h='..x...x...x...x.'),pas=.25,v=.36),L('nappe',lo=53,hi=70,v=.26,coul=700)],
 chant=[L('chant',inst='marimba',v=.6,double=('balafon',12,.35),texte=dict(A="1:.5 5:.5 6:.5 3':.5 2' . | . . 5 5 | 1':.5 3:.5 5:.5 1':.5 3' . | . . 2' 2' | 1:.5 5:.5 6:.5 3':.5 2' . | . . 1' 3' | 4':.5 2':.5 1':.5 6:.5 4 . | 5:2 . .",B="3' . 1' . | 5:.5 1':.5 3' . . | 4' . 1' . | 5:.5 3:.5 1 . . | 3' . 1' . | 5:.5 1':.5 5' . . | 4' 2' 5 4 | 5:2 . .",C="4':.5 6:.5 4' . . | 1':.5 6:.5 4 . . | 5':.5 1':.5 5' . . | 3':.5 5:.5 1 . . | 4' 2' b2'... | 1:4 | 1:4 | 1:4"))],
 fureur=[L('batterie',motifs=dict(k='X...X...X...X...',s='....X.......X..x',H='..x...x...x...x.'),pas=.25,v=.42),L('arp',inst='pulse',motif='3 2 1 2',pas=.25,lo=60,hi=79,v=.26,coul=2200,tenue=.3)])
B['boss-05']['chant'][0]['texte']['C']="4':.5 6:.5 4' . . | 1':.5 6:.5 4 . . | 5':.5 1':.5 5' . . | 3':.5 5:.5 1 . . | 4':.5 2':.5 4' . . | 6:.5 4:.5 2 . . | 5 5 5 5 | 5':2 . ."
# 6 — le légionnaire : pas cadencé, vapeur
boss('boss-06',titre='Le légionnaire',ton=midi('A3'),mode='dor',bpm=108,t60=1.9,
 accords=dict(A='Am Am G G Am Am F E',B='C G Am Em C G E E',C='Dm Dm Am Am F F E E'),
 fond=[L('batterie',motifs=dict(s='x.-x-.x.x.-x-.xx',T='X.......X.......'),pas=.25,v=.26),L('basse',inst='cellipizz',motif='1:0:.8 5:1:.8 1:2:.8 5:3:.8',lo=36,hi=50,v=.5),L('accords',inst='bassonst',rythme='.5:.3 1.5:.3 2.5:.3 3.5:.3',lo=52,hi=67,n=2,v=.3),L('nappe',lo=52,hi=69,v=.22,coul=600)],
 chant=[L('chant',inst='trompst',v=.52,oct_=0,lie=1.2,double=('flutest',12,.5),texte=dict(A="1:.5 1:.5 5 6 3' | 2':1.5 1':.5 5 . | 4:.5 4:.5 7 2' 4' | 2':2 . . | 1:.5 1:.5 5 5 3' | 5':1.5 4':.5 3' . | b6':.5 5':.5 3' 1' . | #7:2 . .",B="3':1.5 3':.5 5' 3' | 2':1.5 2':.5 4' . | 3' 2' 1' 5 | 2':2 . . | 3':1.5 3':.5 5' 3' | 2':1.5 4':.5 7' . | 5' 3'... | 1:4",C="4':1.5 3':.5 1' 4 | 6:2 . . | 5':1.5 3':.5 1' 5 | 3:2 . . | 1':1.5 3':.5 5' 3' | b6:2 . . | 5:.5 5:.5 #7 2' #5' | 5':2 . ."))],
 fureur=[L('batterie',motifs=dict(K='X...X...X...X...',a='....-.......-...',t='x..x..x.x..x..x.'),pas=.25,v=.36),L('arp',inst='violonsspic',motif='0 0 1 0 2 0 1 0',pas=.25,lo=60,hi=79,v=.32,tenue=.3)])
B['boss-06']['chant'][0]['texte']['B']="3':1.5 3':.5 5' 3' | 2':1.5 2':.5 4' . | 3' 2' 1' 5 | 2':2 . . | 3':1.5 3':.5 5' 3' | 2':1.5 4':.5 7' . | 5':.5 4':.5 2' #7 2' | 5:2 . ."
B['boss-06']['chant'][0]['texte']['C']="4':1.5 3':.5 1' 4 | #6:0.5 4:.5 1 . . | 5':1.5 3':.5 1' 5 | 3:2 . . | 1':1.5 3':.5 5' 3' | 1':2 . . | 5:.5 5:.5 #7 2' 5 | 5':2 . .".replace('#6:0.5','4:.5')
# 7 — née comme ça : folk têtue, saisons
boss('boss-07',titre='Née comme ça',ton=midi('D4'),mode='dor',bpm=116,swing=.3,t60=1.7,
 accords=dict(A='Dm C Dm C F C Dm Dm',B='F C G Dm F C G G',C='G G Dm Dm F F C C'),
 fond=[L('arp',inst='psalterion',motif='0 1 2 1 0 2 1 2',pas=.5,lo=62,hi=79,v=.36,tenue=.8),L('basse',inst='cbpizz',motif='1:0:.9 5:1.5:.4 1:2:.9 5:3.5:.4',v=.46),L('batterie',motifs=dict(J='X..x..x.',q='.x.x.x.x'),pas=.5,v=.3),L('nappe',lo=53,hi=70,v=.24,coul=700)],
 chant=[L('chant',inst='flbec',v=.6,oct_=12,double=('violonspizz',0,.6),texte=dict(A="1 5 6 3' | 2':1.5 1':.5 7 . | 1' 7 5 3 | 4:2 . . | 1' 3' 5' 3' | 2':1.5 1':.5 7 . | 5 4 3 2 | 1:2 . .",B="5':1.5 3':.5 1' 3' | 2':2 7:2 | 4':1.5 2':.5 1' 6 | 5:2 . . | 5':1.5 3':.5 5' 1'' | 7':2 5' . | 4' 6' 4' 2' | 4':2 . .",C="4' 2' 4' 6' | 4':2 2':2 | 3' 1' 3' 5' | 3':2 1':2 | 5 1' 3' 5' | 3':2 1':2 | 2' 7 5 4 | 2':2 . ."))],
 fureur=[L('batterie',motifs=dict(t='X.x.X.x.',r='..x...x.',h='xxxxxxxx'),pas=.5,v=.34),L('arp',inst='kalimba',motif='0 1 2 3 2 1',pas=.25,lo=65,hi=83,v=.34,tenue=.4)])
# 8 — la déchaînée : industriel, surchauffe
boss('boss-08',titre='La déchaînée',ton=midi('B3'),mode='phr',bpm=136,t60=1.3,
 accords=dict(A='Bm Bm C C Bm Bm Am C',B='G G Bm Bm G A Bm Bm',C='Em Em Bm Bm C C F#m F#m'),
 fond=[L('arp',inst='pulse',motif='0 0 . 0 1 . 0 .',pas=.25,lo=47,hi=62,v=.34,tenue=.25,coul=1800),L('basse',inst='sous',motif='1:0:.4 1:.75:.4 1:1.5:.4 1:2.5:.6',v=.46),L('batterie',motifs=dict(K='X..x..X.X..x..X.',e='....x.......x...',h='..x...x...x...x.'),pas=.25,v=.36),L('nappe',lo=52,hi=69,v=.22,coul=700)],
 chant=[L('chant',inst='cellispic',v=.6,oct_=12,double=('trombst',-12,.5),texte=dict(A="1:.5 1:.5 5 6 5 | 1:.5 1:.5 3 1 . | 2:.5 2:.5 6 1' 6 | 4:2 . . | 1:.5 1:.5 5 5 3' | 1':1.5 7:.5 5 . | 4:.5 4:.5 7 2'... | 1:4",B="3':1.5 1':.5 6 1' | 3':2 6:2 | 5':1.5 3':.5 1' 3' | 5:2 . . | 3' 1' 6 3 | 7 #2' ... | 1:4 | 1:4",C="4':.5 4:.5 4' 1' . | 6:.5 4:.5 6 . . | 5':.5 5:.5 5' 1' . | 3':.5 1':.5 3' . . | 4' 6 4' 6' | 4':2 6:2 | 5 7 #2' 5' | 5':2 . ."))],
 fureur=[L('batterie',motifs=dict(k='X.X.X.X.X.X.X.X.',s='....X.......X.x.',a='x.....x.....x...'),pas=.25,v=.4),L('arp',inst='violonsspic',motif='0 1 0 2 0 1 0 2',pas=.25,lo=62,hi=80,v=.38,tenue=.25)])
B['boss-08']['chant'][0]['texte'].update(A="1:.5 1:.5 5 5 3 | 1:.5 1:.5 3 1 . | 2:.5 2:.5 6 2' 6 | 4:2 . . | 1:.5 1:.5 5 5 3' | 1':1.5 7:.5 5 . | 7:.5 7:.5 4' 7 . | 6:2 . .",B="3':1.5 1':.5 6 1' | 3':2 6:2 | 5':1.5 3':.5 1' 3' | 5:2 . . | 3' 1' 6 3 | 7 4' 7' 4' | 5':2 3':2 | 1':2 . .",C="4':.5 4:.5 4' 1' . | 6:.5 4:.5 6 . . | 5':.5 5:.5 5' 1' . | 3':.5 1':.5 3' . . | 4' 2' 4' 6' | 4':2 6:2 | 5 7 5 5' | 7:2 . .")
# 9 — le bricoleur : bric-à-brac funky
boss('boss-09',titre='Le bricoleur',ton=midi('C4'),mode='mix',bpm=110,swing=.45,t60=1.2,
 accords=dict(A='C7 C7 F9 F9 C7 C7 G9sus4 F9',B='F9 F9 C7 C7 D9 D9 G9sus4 G9',C='Eb6 F6 C7 C7 Eb6 F6 G7 G7'),
 fond=[L('basse',inst='cbpizz',motif='1:0:.5 1:1.5:.3 5:2:.4 3:3:.4 1:3.5:.3',v=.52),L('accords',inst='luth',rythme='.5:.2 1.75:.2 2.5:.3',lo=58,hi=75,v=.36),L('batterie',motifs=dict(J='X.....x.X.x.....',e='....x.......x...',c='..x.x..x..x.x..-',w='........-.......'),pas=.25,v=.34),L('nappe',lo=55,hi=72,v=.18,coul=700)],
 chant=[L('chant',inst='clarst',v=.6,oct_=0,double=('bassonst',-12,.6),texte=dict(A="1:.5 5:.5 6 b3':.5 2':.5 . | 1':.5 5:.5 3 . . | 4:.5 6:.5 1' b3':.5 1':.5 . | 6:.5 4:.5 2 . . | 1:.5 5:.5 6 b3':.5 2':.5 . | 1' . 5' . | 2':.5 4':.5 2' 7 5 | 6:2 . .",B="1':.5 6:.5 4 6 . | b3':.5 1':.5 6 . . | 3':.5 1':.5 5 3 . | 7:.5 5:.5 3 . . | #4':.5 2':.5 6 #4 . | 2':.5 1':.5 6 . . | 5':.5 4':.5 2' 7 . | 5:2 . .",C="b3' . 1' 5 | 4' . 1' 6 | 5' 3' 1' 7 | 5:2 . . | b3' . 1' 5 | 4' . 6' 4' | 5':.5 4':.5 2' 5 4 | 5:2 . ."))],
 fureur=[L('batterie',motifs=dict(k='X..x..x.X..x..x.',s='....X..-.-..X...',h='x-x-x-x-x-x-x-x-',a='..........x.....'),pas=.25,v=.38),L('arp',inst='marimba',motif='3 . 2 3 . 1 2 .',pas=.25,lo=64,hi=83,v=.36,tenue=.3)])
# 10 — l'intouchable : glissante, sous sa bulle
boss('boss-10',titre='L’intouchable',ton=midi('F#4'),mode='harm',bpm=98,temps=3,t60=2.6,echo=.5,
 accords=dict(A='F#m F#m D D Bm Bm C#7 C#7 F#m F#m D C#7',B='D D A A Bm Bm F#m F#m G#m7b5 G#m7b5 C#7 C#7',C='Bm Bm F#m F#m D D Bm C#7 D D C#7 C#7'),
 fond=[L('arp',inst='harpe',motif='0 1 2 3 2 1',pas=.5,lo=54,hi=76,v=.42,tenue=1),L('basse',inst='cellipizz',motif='1:0:.9',lo=36,hi=50,v=.5),L('batterie',motifs=dict(T='X.....',h='..x.x.',b='..-.-.'),pas=.5,v=.32),L('nappe',inst='cristal',lo=74,hi=86,n=2,v=.24),L('nappe',lo=54,hi=71,v=.26,coul=600)],
 chant=[L('chant',inst='violons',v=.42,double=('glock',24,.35),texte=dict(A="1 5 6 | 3':3 | 1':2 6 | 3:3 | 4 6 1' | 4':3 | 2' 7 5 | 7:3 | 1 5 6 | 5':2 3' | 1' 6 3 | 5:3",B="3':2 1' | 6:3 | 5:2 3' | 5':3 | 4':2 1' | 6:3 | 5:2 1' | 3':3 | 2':2 1' | 6:3 | 5 7 2' | 5:3",C="4':2 6' | 4':3 | 3':2 5' | 3':3 | 1' 3' 6' | 3':3 | 4' 1' 6 | 7:3 | 6 1' 3' | 6':3 | 5' 4' 2' | 7:3"))],
 fureur=[L('batterie',motifs=dict(K='X..x..',s='..x.x.',h='xxxxxx'),pas=.5,v=.36),L('arp',inst='violonsspic',motif='0 1 2 1',pas=.25,lo=66,hi=85,v=.34,tenue=.3)])
# 11 — les jumeaux : deux voix qui se coupent la parole
boss('boss-11',titre='Les jumeaux',ton=midi('G4'),mode='maj',bpm=126,t60=1.3,
 accords=dict(A='G Em Am D7 G Em Am D7',B='C G Am Em C G D7 D7',C='Em Em Bm Bm C C D7 D7'),
 fond=[L('arp',inst='altospizz',motif='0 2 1 2',pas=.5,lo=55,hi=74,v=.44,tenue=.5),L('basse',inst='cellipizz',motif='1:0:.6 5:2:.6',lo=36,hi=50,v=.5),L('batterie',motifs=dict(c='x.x.x.xx',J='X...x...'),pas=.5,v=.28),L('nappe',lo=55,hi=72,v=.2,coul=800)],
 chant=[L('chant',inst='flutest',v=.58,oct_=12,pan=-.45,texte=dict(A="1:.5 5:.5 6 . . | 5:.5 3:.5 1 . . | 2:.5 4:.5 6 . . | 5:.5 4:.5 2 . . | 1:.5 5:.5 6 . . | 5:.5 3:.5 1 . . | 6:.5 4:.5 2 . . | 5 4 2 .",B="1' . 6 . | 5 . 3 . | 1' . 6 . | 7 . 5... | 1:4 | 1:4 | 1:4 | 1:4",C="3 . 1 . | 3 . 6 . | 5 . 7 . | 5 . 2 . | 4 . 6 . | 1' . 4 . | 5 5 5 . | 2 . . .")),
  L('chant',inst='bassonst',v=.6,oct_=-12,pan=.45,texte=dict(A=". . 3':.5 2':.5 1' | . . 6:.5 5:.5 3 | . . 1':.5 6:.5 4 | . . 4':.5 2':.5 7 | . . 3':.5 2':.5 1' | . . 5:.5 3:.5 1 | . . 2:.5 4:.5 6 | . . . 5",B="1:4 | 1:4 | 1:4 | 1:4 | 1:4 | 1:4 | 1:4 | 1:4",C=". 1' . 5 | . 6 . 3 | . 2' . 7 | . 7 . 3 | . 1' . 4 | . 6 . 1 | . . . 7 | . 5 5 ."))],
 fureur=[L('batterie',motifs=dict(k='X...X...X...X...',s='..x...x...x...xx',h='x.x.x.x.x.x.x.x.'),pas=.25,v=.36),L('arp',inst='luth',motif='0 1 2 3 2 1 2 1',pas=.25,lo=60,hi=80,v=.34,tenue=.3)])
B['boss-11']['chant'][0]['texte']['B']="1' . 6 . | 5 . 3 . | 1' . 6 . | 6 . 3 . | 1' . 6 . | 5 . 3 . | 4 . 2 . | 5 5 5 ."
B['boss-11']['chant'][1]['texte']['B']=". 6 . 4 | . 5 . 1 | . 6 . 2 | . 3 . 1 | . 6 . 4 | . 5 . 3 | . 7 . 5 | . . . 5,"
# 12 — l'amas masqué : final, tout le monde
boss('boss-12',titre='L’amas masqué',ton=midi('D4'),mode='harm',bpm=132,t60=2.0,
 accords=dict(A='Dm Dm Bb Gm Dm Dm Em7b5 A7',B='Bb C F Dm Gm Dm A7 A7',C='Gm Gm Dm Dm Bb Gm A7 A7'),
 fond=[L('arp',inst='cellispic',motif='0 0 1 0 2 0 1 0',pas=.5,lo=38,hi=57,v=.52,tenue=.4),L('basse',inst='tubast',motif='1:0:.8 1:2:.5 5:3:.5',lo=34,hi=46,v=.44),L('batterie',motifs=dict(T='X...x...',J='..x...x.',a='....-...'),pas=.5,v=.36),L('nappe',lo=53,hi=70,v=.26,coul=700)],
 chant=[L('chant',inst='corst',v=.56,lie=1.4,double=('violonsspic',12,.7),texte=dict(A="1 5 6 3' | 5':1.5 3':.5 1' . | 6 1' 3' 6' | 4':1.5 1':.5 6 . | 1 5 5 3' | 5':1.5 6':.5 5' 3' | 4' 2' 4' 6' | 5':2 . .",B="3':1.5 1':.5 6 3' | 4':1.5 2':.5 b7... | 1:4 | 1:4 | 1:4 | 1:4 | 1:4 | 1:4",C="4' . 2' 4' | 6':2 4':2 | 5' . 3' 5' | 1'':2 5':2 | 6' 5' 3' 1' | 4' 2' 1' 6 | 5 7 2' 4' | 5':2 . ."))],
 fureur=[L('batterie',motifs=dict(K='X...X...X...X...',s='....X.......X.xx',h='..x...x...x...x.',t='x.......x.......'),pas=.25,v=.4),L('arp',inst='violonsspic',motif='0 1 2 1 2 3 2 1',pas=.25,lo=62,hi=84,v=.4,tenue=.3),L('nappe',inst='tromb',lo=50,hi=65,v=.22)])
B['boss-12']['chant'][0]['texte']['B']="3':1.5 1':.5 6 3' | 4':1.5 2':.5 4 . | 5':1.5 3':.5 5 3' | 5':2 . . | 6':1.5 4':.5 2' 4' | 5':1.5 3':.5 1' . | 7 2' 4' 5' | 7':2 . ."
