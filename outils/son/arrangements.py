"""Deuxième version : chaque monde gagne un refrain (E) et un pont (F), un tempo plus vif et un orchestre à lui. `fond` reste calme : c'est lui qu'on entend pendant une question."""
from themes import TH, L
from studio import midi
def maj(cle,acc,chant,autre,**k):
    th=TH[cle]; th['accords'].update(acc); th.update(k); return chant,autre
def textes(cle,chant=None,autre=None):
    c=dict(TH[cle]['chant'][0]['texte']); a=dict(TH[cle]['autre'][0]['texte']); c.update(chant or {}); a.update(autre or {}); return c,a
FIN=dict(s='....x.xX',m='x.......',t='..x.....')          # relances, deux derniers temps
FIN2=dict(s='x.x.xxXX',k='x.......'); FINR=dict(r='..x...x.',k='x.......'); FINV=dict(m='x.x...',t='..x.x.')

# ---------------------------------------------------------------- monde 1 : folk lumineux, piano et marimba
TH['monde-01'].update(bpm=96,swing=.15,t60=2.1,echo=.75); TH['monde-01']['accords'].update(E='Fmaj7 G6 Am7 Cadd9/E Fmaj7 G9sus4 Cadd9 Cadd9',F='Am9 Am9 Dm9 Dm9 Fmaj9 Fmaj9 G9sus4 G7')
c,a=textes('monde-01',dict(E="3':1.5 2':.5 1' 3' | 2':2 5' 2' | 3':1.5 2':.5 1' 6 | 5:3 5 | 6 1' 3' 5' | 4':1.5 3':.5 2' 7 | 1':3 5 | 1':3 .",F="1' . 6 . | 5:2 3:2 | 4 . 6 . | 1':3 . | 3':2 1':2 | 6:3 . | 2':2 4':2 | 5':3 ."))
TH['monde-01'].update(
 fond=[L('arp',inst='steinway',motif='0 2 1 3 2 1 3 2',pas=.5,lo=55,hi=76,v=.3,sec='ABE',pan=-.1),L('arp',inst='steinway',motif='0 . 2 . 3 . 1 .',pas=.5,lo=55,hi=76,v=.3,sec='CDF',pan=-.1),L('arp',inst='marimba',motif='. 0 . 2 . 1 . 3',pas=.5,lo=60,hi=79,v=.24,sec='BE',pan=.35),L('nappe',lo=55,hi=74,v=.3),L('basse',inst='cbpizz',motif='1:0:1.8 5:2.5:1.2',v=.42,sauf='D'),L('basse',inst='sous',motif='1:0:2',v=.2,sauf='D')],
 rythme=[L('batterie',motifs=dict(k='X.....x.x.......',r='....x.......x..-',x='x.-.x.-.x.-.x.-.'),v=.55,sec='BC',fin=FINR),L('batterie',motifs=dict(x='x.-.x.-.x.-.x.-.',j='....-.......-...'),v=.5,sec='A'),L('batterie',motifs=dict(k='X..x..x.X..x..x.',s='....X.......X..-',h='x.x.x.x.x.x.x.xo'.replace('o','x'),v='....x.......x...'),v=.6,sec='E',fin=FIN,crash=True),L('batterie',motifs=dict(t='x.....-.........',x='-.-.-.-.-.-.-.-.'),v=.5,sec='F'),L('montee',sec='CF',temps=4,v=.34),L('eclats',inst='glock',nb=4,v=.22,sec='D')],
 chant=[L('chant',inst='steinway',v=.62,rev=.28,texte=c,double=('celesta',12,.3)),L('contre',inst='violons',sec='EF',v=.34),L('contre',inst='altos',lo=57,hi=72,sec='EC',v=.26,pan=.3)],
 autre=[L('chant',inst='kalimba',v=.52,dly=.25,pan=-.15,texte={k:v for k,v in a.items() if k in 'AB'}),L('chant',inst='flute',v=.46,texte=dict(E=c['E']),double=('steinway',-12,.5)),L('gratte',inst='harpe',sec='E',v=.26,lo=60,hi=84),L('contre',inst='violons',sec='E',v=.3)])

# ---------------------------------------------------------------- monde 2 : lo-fi, Rhodes et vraie batterie
TH['monde-02'].update(bpm=88,swing=.6,t60=1.5); TH['monde-02'].pop('bande',None); TH['monde-02']['accords'].update(E='Fmaj7 G6 Am9 Am9 Fmaj7 G6 Cmaj7 E7sus4',F='Dm9 Dm9 Am9 Am9 Fmaj7 Fmaj7 E7sus4 Em7')
c,a=textes('monde-02',dict(E="3':.5 3':.5 2' 1' 5 | 7:1.5 5:.5 4:2 | 3' 5' 3' 1' | 2':3 . | 3':.5 3':.5 2' 1' 5 | 7:1.5 2':.5 4':2 | 5' 3' 2' 7 | 1':2 7:2",F="4' . 3' . | 1':2 4:2 | 5' . 3' . | 2':3 . | 1':2 3:2 | 5:3 . | 4 5 7 2' | 5:3 ."))
TH['monde-02'].update(
 fond=[L('accords',inst='rhodes',rythme='0:1.7 2.5:1.3',lo=55,hi=74,n=4,v=.44,egrene=.016,sauf='D'),L('accords',inst='rhodes',rythme='0:3.7',lo=55,hi=74,n=4,v=.4,egrene=.06,sec='D'),L('basse',inst='cbpizz',motif='1:0:1.4 5:1.75:.3 8:2.5:.5 1:3.25:.6',v=.5,sauf='D'),L('nappe',inst='brume',lo=52,hi=69,v=.4,sec='CDF')],
 rythme=[L('batterie',motifs=dict(k='X..x..x.X.....x.',r='....X.......X..-',h='x-x.x-x-x-x.x-xx'),v=.56,sec='ABC',fin=FINR),L('batterie',motifs=dict(k='X..x..xxX..x..x.',s='....X..-.-..X..-',h='x-x-x-x-x-x-x-.-',o='..............o.'),v=.62,sec='E',fin=FIN,crash=True),L('batterie',motifs=dict(k='X.........x.....',r='........X.......',f='x...x.-.x...x.-.'),v=.55,sec='F'),L('batterie',motifs=dict(f='x...-...x...-...'),v=.45,sec='D'),L('montee',sec='BF',temps=2,v=.28)],
 chant=[L('chant',inst='clar',v=.5,oct_=12,texte=c,rev=.25),L('accords',inst='steinway',rythme='.5:.3 1.75:.3',lo=60,hi=77,n=3,v=.34,pan=.3,sec='E'),L('contre',inst='altos',lo=60,hi=76,sec='EF',v=.28)],
 autre=[L('chant',inst='harpe',v=.5,dly=.25,pan=.2,texte={k:v for k,v in a.items() if k in 'AB'}),L('chant',inst='trompsourd',v=.4,texte=dict(E=c['E']),pan=-.1),L('contre',inst='violons',sec='E',v=.26)])

# ---------------------------------------------------------------- monde 3 : grande valse
TH['monde-03'].update(bpm=112,t60=2.5); TH['monde-03']['accords'].update(E='Abmaj7 Bb9 Gm7 Cm9 Abmaj7 Bb9 Ebmaj7 Ebmaj7 Abmaj7 Gm7 Fm9 Bb9',F='Cbmaj7 Cbmaj7 Db6 Db6 Ebmaj7 Ebmaj7 Cm9 Cm9 Fm9 Fm9 Bb9sus4 Bb9')
c,a=textes('monde-03',dict(E="1' 3' 5' | 6':2 5' | 5' 3' 2' | 3':3 | 1' 3' 5' | 6':2 4' | 5':2 3' | 5:3 | 6' 5' 3' | 2':2 5' | 4' 1' 6 | 2':3",F="b3':2 b7 | b3':3 | 4' 2' b7 | 4':3 | 3':2 5 | 3':3 | 5' 3' 2' | 5:3 | 4' 1' 6 | 4:3 | 1':2 4' | 2':3"))
TH['monde-03'].update(
 fond=[L('arp',inst='harpe',motif='0 1 2 3 2 1',pas=.5,lo=51,hi=75,v=.38,sec='ABEF',tenue=1.6),L('arp',inst='steinway',motif='0 . 2 . 3 .',pas=.5,lo=51,hi=75,v=.3,sec='CD'),L('nappe',inst='altos',lo=55,hi=74,v=.2,sec='BCEF',rev=.5),L('nappe',lo=51,hi=70,v=.26),L('basse',inst='cbpizz',motif='1:0:1.6',v=.44,sauf='D'),L('basse',inst='cb',motif='1:0:2.8',v=.2,sec='CEF')],
 rythme=[L('batterie',motifs=dict(f='x...-.',r='..-.x.',k='x.....'),pas=.5,v=.5,sec='ABC'),L('batterie',motifs=dict(k='X.....x.....',s='..x.x...x.x.',f='x.-.x.-.x.-.',u='x...........'),pas=.5,v=.55,sec='E',crash=True),L('batterie',motifs=dict(i='x...........',t='-...........'),pas=.5,v=.5,sec='F'),L('montee',sec='BF',temps=3,v=.32),L('gliss',t=32,duree=2.5,sec='CF',v=.3),L('eclats',inst='celesta',nb=5,v=.3,sec='D',lo=72,hi=90)],
 chant=[L('chant',inst='clar',v=.5,oct_=0,texte={k:v for k,v in c.items() if k!='E'}),L('chant',inst='violons',v=.44,oct_=12,rev=.4,texte=dict(E=c['E']),double=('flute',0,.45)),L('contre',inst='celli',lo=48,hi=64,sec='EB',v=.4,pan=.25),L('accords',inst='altospizz',rythme='1:.4 2:.4',lo=58,hi=75,v=.34,sec='E')],
 autre=[L('chant',inst='flute',v=.44,oct_=12,pan=.15,texte={k:v for k,v in a.items() if k in 'AB'}),L('chant',inst='celli',v=.5,texte=dict(E=c['E']),oct_=-12),L('chant',inst='celesta',v=.5,texte=dict(E=c['E']),oct_=12),L('contre',inst='violons',sec='E',v=.3)])

# ---------------------------------------------------------------- monde 4 : rebond, congas et clochettes
TH['monde-04'].update(bpm=112,swing=.12,t60=1.4); TH['monde-04']['accords'].update(E='Bbmaj7 C6 F6 Dm7 Bbmaj7 C6 F6 F6',F='Gm9 Gm9 Am7 Am7 Bbmaj7 Bbmaj7 C9sus4 C7')
c,a=textes('monde-04',dict(E="3':.5 3':.5 4' 3' 1' | 2':1.5 1':.5 6 5 | 3':.5 5':.5 3' 1' 6 | 1':3 . | 3':.5 3':.5 4' 3' 1' | 2':1.5 3':.5 5':2 | 6' 5' 3' 1' | 1':3 .",F="2' . 4' . | 2':2 6:2 | 3' . 2' . | 7:3 . | 6 1' 3' 6' | 5':2 3':2 | 4' 2' 1' 5 | 2':3 ."))
TH['monde-04'].update(
 fond=[L('arp',inst='balafon',motif='0 2 . 1 3 . 2 .',pas=.5,lo=60,hi=79,v=.32,sec='ABE',pan=-.25),L('arp',inst='carillon',motif='3 . . . 1 . . .',pas=.5,lo=65,hi=84,v=.26,tenue=2.5,sec='CDF',dly=.2),L('accords',inst='steinway',rythme='0:.9 1.5:.4 2.5:.9',lo=57,hi=75,v=.28,sauf='D'),L('nappe',lo=53,hi=72,v=.22),L('basse',inst='cbpizz',motif='1:0:1 5:1.5:.5 8:2.5:.5 5:3.5:.4',v=.5,sauf='D')],
 rythme=[L('batterie',motifs=dict(n='..x.x..x..x.x.x.',N='x.....x.x.....x.',x='x-x-x-x-x-x-x-x-',k='X.......x.......'),v=.52,sec='ABC',fin=dict(n='xxx.x.xx')),L('batterie',motifs=dict(k='X..x..x.X..x..x.',s='....X.......X.-.',n='..x.x..x..x.x.x.',N='x.....x.x.....x.',h='x-x-x-x-x-x-x-x-',w='x...x...x...x...'),v=.56,sec='E',fin=FIN,crash=True),L('batterie',motifs=dict(x='x-x-x-x-x-x-x-x-',N='x.......x.......'),v=.45,sec='DF'),L('montee',sec='CF',temps=2,v=.3)],
 chant=[L('chant',inst='marimba',v=.6,dly=.12,double=('carillon',12,.2),texte=c),L('chant',inst='flute',v=.34,oct_=12,texte=dict(E=c['E']),pan=.25),L('contre',inst='violons',sec='EF',v=.28)],
 autre=[L('chant',inst='basson',v=.5,oct_=-12,pan=.1,texte={k:v for k,v in a.items() if k in 'AB'}),L('chant',inst='steinway',v=.58,texte=dict(E=c['E']),double=('marimba',-12,.5)),L('gratte',inst='harpe',sec='E',v=.24,rythme='.5 1.5 2.5 3.5')])

# ---------------------------------------------------------------- monde 5 : lent crescendo de cinéma
TH['monde-05'].update(bpm=70,t60=3.8,sombre=4200); TH['monde-05']['accords'].update(E='Bbmaj7 C Dm Dm Bbmaj7 C F F',F='Gm9 Gm9 Ebmaj7 Ebmaj7 Bbmaj7 Bbmaj7 A7sus4 A7')
c,a=textes('monde-05',dict(E="3':2 5':2 | 4':2 2':2 | 1':2 5':2 | 3':3 . | 3':2 6':2 | 5':1.5 4':.5 2':2 | 3':2 1':2 | 5:3 .",F="4 . 5 6 | 2':3 . | 3 . 4 b2' | 1':3 . | 6 . 1' 3' | 5':3 . | 4':2 2':2 | #7:3 ."))
TH['monde-05'].update(
 fond=[L('nappe',lo=50,hi=69,v=.36,rev=.5),L('nappe',inst='voile',lo=72,hi=86,n=2,v=.55,rev=.6,sec='ACDF'),L('basse',inst='cb',motif='1:0:3.6',lo=28,hi=42,v=.3,sauf='D'),L('basse',inst='sous',motif='1:0:3.4',lo=26,hi=40,v=.24),L('arp',inst='feutre',motif='0 . 2 . 3 . 2 .',pas=.5,lo=57,hi=77,v=.3,dly=.3,sec='BCEF'),L('arp',inst='harpe',motif='2 . . . . . 0 .',pas=.5,lo=62,hi=81,v=.28,dly=.4,tenue=2,sec='AD')],
 rythme=[L('batterie',motifs=dict(T='X.......-.......'),v=.5,sec='CF',rev=.3),L('batterie',motifs=dict(T='X.....x.X.....x.',t='..............-x',i='x...............'),v=.62,sec='E',rev=.3,crash=True),L('montee',sec='BCF',temps=4,v=.4),L('eclats',inst='celesta',nb=5,v=.3,lo=74,hi=93,sec='AD')],
 chant=[L('chant',inst='celli',v=.55,oct_=-12,rev=.45,texte={k:v for k,v in c.items() if k!='E'}),L('chant',inst='violons',v=.5,rev=.45,texte=dict(E=c['E']),double=('celli',-12,.8)),L('arp',inst='cellispic',motif='0 0 1 0 2 0 1 0',pas=.5,lo=45,hi=62,v=.3,tenue=.4,sec='E'),L('chant',inst='cor',v=.42,oct_=-12,texte=dict(E=c['E']))],
 autre=[L('chant',inst='feutre',v=.55,rev=.5,dly=.3,texte={k:v for k,v in a.items() if k in 'AB'}),L('chant',inst='steinway',v=.62,rev=.4,texte=dict(E=c['E']),double=('steinway',12,.5)),L('contre',inst='violons',sec='E',v=.4,oct2='altos')])

# ---------------------------------------------------------------- monde 6 : électrique, Rhodes en écho et batterie serrée
TH['monde-06'].update(bpm=114,t60=1.5,echo=.75,fb=.42); TH['monde-06']['accords'].update(E='Cadd9 D G Em7 Cadd9 D G G',F='Ebmaj7 F6 Gadd9 Gadd9 Ebmaj7 F6 D7sus4 D7')
c,a=textes('monde-06',dict(E="4' 4':.5 3':.5 1' 6 | 2':2 5' 2' | 3':1.5 2':.5 1' 5 | 6:3 . | 4' 4':.5 5':.5 6' 4' | 5':2 2':2 | 3' 2' 1' 5 | 1':3 .",F="b3' . 1' . | 4' . 2' . | 3' . 5' . | 2':3 . | b3' . 5' . | 4' . 5' . | 5' 4' 2' 1' | 2':3 ."))
TH['monde-06'].update(
 fond=[L('arp',inst='rhodes',motif='0 1 2 3 1 2 3 2',pas=.5,lo=55,hi=76,v=.4,sec='ABE',pan=-.15,dly=.45),L('arp',inst='rhodes',motif='0 . 2 . 3 . 1 .',pas=.5,lo=55,hi=76,v=.38,sec='CDF',pan=-.15,dly=.5),L('nappe',lo=55,hi=74,v=.26),L('basse',inst='cbpizz',motif='1:0:.9 1:1.5:.4 5:2.5:.5 1:3.5:.4',v=.46,sauf='D'),L('basse',inst='sous',motif='1:0:1.4 1:2.5:.9',v=.26,sauf='D')],
 rythme=[L('batterie',motifs=dict(k='X.......x..x....',r='....x.......x...',h='x-x-x-x-x-x-x-x-',c='......-.......-.'),v=.55,sec='ABC',fin=FIN2),L('batterie',motifs=dict(K='X...x...X...x...',s='....X.......X...',h='x-xxx-xxx-xxx-xx',o='..o...o...o...o.'),v=.6,sec='E',fin=FIN,crash=True),L('batterie',motifs=dict(h='x-x-x-x-x-x-x-x-',k='X...............'),v=.5,sec='F',fin=FIN2),L('batterie',motifs=dict(h='x...-...x...-...'),v=.4,sec='D'),L('montee',sec='CF',temps=4,v=.38)],
 chant=[L('chant',inst='celesta',v=.72,dly=.3,texte=c),L('chant',inst='steinway',v=.5,oct_=0,texte=dict(E=c['E'])),L('contre',inst='violons',sec='EF',v=.32),L('arp',inst='violonsspic',motif='0 1 2 1',pas=.5,lo=67,hi=86,v=.26,tenue=.4,sec='E',pan=.3)],
 autre=[L('chant',inst='carillon',v=.46,dly=.35,pan=.2,texte={k:v for k,v in a.items() if k in 'AB'}),L('chant',inst='marimba',v=.6,texte=dict(E=c['E']),oct_=12,dly=.2),L('contre',inst='altos',lo=60,hi=76,sec='E',v=.3)])

# ---------------------------------------------------------------- monde 7 : feu de camp
TH['monde-07'].update(bpm=102,swing=.2,t60=1.7); TH['monde-07']['accords'].update(E='Dmaj7 E6 C#m7 F#m7 Dmaj7 E6 Aadd9 Aadd9',F='Bm9 Bm9 C#m7 C#m7 Dmaj7 Dmaj7 E7sus4 E7')
c,a=textes('monde-07',dict(E="3':1.5 1':.5 6 1' | 2':2 7 5 | 3':1.5 2':.5 7 5 | 6:3 . | 1' 3' 6' 5' | 5':1.5 2':.5 7:2 | 3' 2' 1' 5 | 1':3 .",F="4' . 2' . | 6:3 . | 5' . 3' . | 7:3 . | 6 1' 3':2 | 5':3 . | 4':2 2':2 | 7:3 ."))
TH['monde-07'].update(
 fond=[L('arp',inst='kalimba',motif='0 1 3 2 1 3 2 3',pas=.5,lo=57,hi=78,v=.38,sec='ABE',tenue=1.2,trous=.06),L('arp',inst='kalimba',motif='0 . 3 . 2 . . .',pas=.5,lo=57,hi=78,v=.36,sec='CDF',tenue=1.5,dly=.3),L('gratte',inst='harpe',rythme='0 2',lo=52,hi=76,v=.24,sec='BCEF'),L('nappe',lo=52,hi=71,v=.24),L('basse',inst='cbpizz',motif='1:0:1.6 5:2:.9 5:3.5:.4',v=.46,sauf='D')],
 rythme=[L('batterie',motifs=dict(J='X.....-.x.......',j='....x.......x.-.',x='x-x-x-x-x-x-x-x-'),v=.5,sec='ABC'),L('batterie',motifs=dict(J='X..x..x.X..x..x.',j='....X.......X..x',x='x-x-x-x-x-x-x-x-',v='....x.......x...',t='X.......x.......'),v=.56,sec='E',fin=dict(t='x.x.xxx.'),crash=False),L('batterie',motifs=dict(x='x-x-x-x-x-x-x-x-',t='x...............'),v=.45,sec='F'),L('montee',sec='F',temps=3,v=.3),L('eclats',inst='psalterion',nb=4,lo=74,hi=88,v=.2,sec='D')],
 chant=[L('chant',inst='flute',v=.48,texte={k:v for k,v in c.items() if k!='E'}),L('chant',inst='violons',v=.42,texte=dict(E=c['E']),double=('flbec',0,.5)),L('gratte',inst='psalterion',sec='E',v=.3,rythme='0 1 1.5 2.5 3 3.5'),L('contre',inst='celli',lo=50,hi=66,sec='EB',v=.36,pan=.25)],
 autre=[L('chant',inst='psalterion',v=.42,oct_=-12,dly=.25,pan=-.2,texte={k:v for k,v in a.items() if k in 'AB'}),L('chant',inst='clar',v=.5,texte=dict(E=c['E'])),L('gratte',inst='psalterion',sec='E',v=.26,rythme='0 1 1.5 2.5 3 3.5'),L('contre',inst='violons',sec='E',v=.26)])

# ---------------------------------------------------------------- monde 8 : mystère, ostinato de cordes
TH['monde-08'].update(bpm=98,t60=2.5); TH['monde-08']['accords'].update(E='Gmaj7 A6 Bm9 Dadd9/F# Gmaj7 A6 Bm9 Bm9',F='Em9 Em9 F#m7 F#m7 Gmaj7 Gmaj7 F#7sus4 F#7')
c,a=textes('monde-08',dict(E="3':1.5 5':.5 3' 1' | 4':2 2' 7 | 1' 3' 5':2 | 5':1.5 4':.5 3':2 | 3':1.5 5':.5 6' 5' | 4':2 7':2 | 5' 3' 2' 1' | 5:3 .",F="4 . 5 7 | 2':3 . | 5 . 7 2' | 4':3 . | 3' . 1' 6 | 5:3 . | 4':2 1':2 | #7:3 ."))
TH['monde-08'].update(
 fond=[L('arp',inst='harpe',motif='0 1 2 3 4 3 2 1',pas=.5,lo=47,hi=71,n=4,v=.35,sec='ABE',tenue=1.8),L('arp',inst='steinway',motif='0 . 2 1 . 3 . .',pas=.5,lo=59,hi=78,v=.3,sec='CDF',dly=.3),L('nappe',inst='altos',lo=50,hi=68,v=.18,rev=.5,sec='BCF'),L('nappe',lo=50,hi=69,v=.24),L('basse',inst='cellipizz',motif='1:0:1.6 1:2.5:1',lo=36,hi=50,v=.42,sauf='D')],
 rythme=[L('batterie',motifs=dict(T='X.......-.......',r='...-......x.....',c='..x...x...x...x.'),v=.5,sec='BC'),L('arp',inst='violonsspic',motif='0 0 1 0 2 0 1 0',pas=.5,lo=59,hi=76,v=.24,tenue=.4,sec='AC',pan=.3),L('batterie',motifs=dict(T='X.....x.X..x....',s='-.--X.--.---X.-.',t='..........x.....'),v=.55,sec='E',crash=True,fin=dict(t='x.x.xxXX')),L('batterie',motifs=dict(c='x...x...x...x...'),v=.4,sec='F'),L('montee',sec='BCF',temps=4,v=.38),L('eclats',inst='celesta',nb=6,v=.3,lo=74,hi=94,sec='D')],
 chant=[L('chant',inst='violons',v=.46,oct_=12,rev=.42,texte=c,double=('hautbois',0,.3)),L('arp',inst='cellispic',motif='0 0 1 0 2 0 1 0',pas=.5,lo=45,hi=64,v=.42,tenue=.4,sec='E'),L('contre',inst='cor',lo=55,hi=69,sec='E',v=.34)],
 autre=[L('chant',inst='carillon',v=.44,oct_=12,dly=.3,texte={k:v for k,v in a.items() if k in 'AB'}),L('chant',inst='steinway',v=.6,oct_=12,texte=dict(E=c['E']),double=('celli',-12,.7)),L('arp',inst='violonsspic',motif='0 1 2 1 0 1 2 1',pas=.5,lo=62,hi=80,v=.3,tenue=.4,sec='E')])

# ---------------------------------------------------------------- monde 9 : rouages, gigue
TH['monde-09'].update(bpm=184,t60=1.4); TH['monde-09']['accords'].update(E='Cmaj7 D6 Em9 Em9 Cmaj7 D6 G6 Bm7',F='Am9 Am9 Bm7 Bm7 Cmaj7 Cmaj7 D6 Bm7')
c,a=textes('monde-09',dict(E="3':2 5' 3':2 1' | 4':2 2' 4':2 5' | 5':3 3':2 2' | 1':3 .:3 | 3':2 5' 3':2 5' | 4':2 5' 4':2 2' | 3':2 5' 3':2 1' | 2':3 7:3",F="4' . 4 4' . . | 3':3 1':3 | 5' . 5 5' . . | 4':3 2':3 | 3' . 1' 5' . . | 3':3 5:3 | 4':2 2' 7:2 4 | 5:3 .:3"))
TH['monde-09'].update(
 fond=[L('arp',inst='luth',motif='0 2 1 3 2 1',pas=1,lo=52,hi=74,v=.32,sec='ABE',tenue=1.4,pan=-.25),L('arp',inst='luth',motif='0 . 1 2 . 1',pas=1,lo=52,hi=74,v=.3,sec='CDF',tenue=1.6,pan=-.25),L('accords',inst='altospizz',rythme='2:.5 5:.5',lo=57,hi=74,v=.34,sec='BCEF',pan=.25),L('nappe',lo=52,hi=71,v=.2),L('basse',inst='cellipizz',motif='1:0:2 5:3:2',lo=36,hi=50,v=.46,sauf='D')],
 rythme=[L('batterie',motifs=dict(c='x.-x.-',J='x.....',r='...x..'),pas=1,v=.5,sec='ABC'),L('batterie',motifs=dict(k='X....x',s='...X.-',h='x-xx-x',v='...x..'),pas=1,v=.56,sec='E',crash=True,fin=dict(s='x-x',t='x.x')),L('batterie',motifs=dict(c='x--x--',t='x.....'),pas=1,v=.45,sec='F'),L('batterie',motifs=dict(c='-..-..'),pas=1,v=.45,sec='D'),L('montee',sec='CF',temps=6,v=.32)],
 chant=[L('chant',inst='violonspizz',v=.64,dly=.1,double=('marimba',0,.5),texte={k:v for k,v in c.items() if k!='E'}),L('chant',inst='flutest',v=.6,oct_=12,texte=dict(E=c['E']),double=('violonspizz',0,.9)),L('arp',inst='violonsspic',motif='0 1 2 1 2 1',pas=1,lo=64,hi=81,v=.3,tenue=.5,sec='E',pan=.3),L('contre',inst='celli',lo=48,hi=64,sec='EF',v=.36)],
 autre=[L('chant',inst='clarst',v=.52,pan=.2,double=('bassonst',-12,.6),texte={k:v for k,v in a.items() if k in 'AB'}),L('chant',inst='steinway',v=.6,texte=dict(E=c['E']),double=('steinway',-12,.7)),L('contre',inst='violons',sec='E',v=.28)])

# ---------------------------------------------------------------- monde 10 : club de jazz, trois heures du matin
TH['monde-10'].update(bpm=92,swing=.85,t60=1.6,sombre=4200); TH['monde-10'].pop('bande',None); TH['monde-10']['accords'].update(E='Bm9 E9 Amaj7 Dmaj7 G#m7b5 C#7 F#m9 F#m9',F='Dmaj9 Dmaj9 C#m7 C#m7 Bm9 Bm9 C#7sus4 C#7')
c,a=textes('monde-10',dict(E="4':1.5 5':.5 4' 1' | 7:2 4':2 | 3':1.5 2':.5 5 7 | b6:2 1':2 | 4':1.5 1':.5 2' b6 | 5:2 2':2 | 1':1.5 3':.5 5':2 | 1':3 .",F="3' . 1' . | 5:3 . | 2' . 7 . | 5:3 . | 4 . 1' 3' | 4':3 . | 5':2 4':2 | 2':3 ."))
TH['monde-10'].update(
 fond=[L('accords',inst='rhodes',rythme='0:1.4 1.5:2.3',lo=54,hi=73,n=4,v=.42,egrene=.02,sauf='D'),L('accords',inst='rhodes',rythme='0:3.6',lo=54,hi=73,n=4,v=.4,egrene=.05,sec='D'),L('basse',inst='cbpizz',motif='1:0:1.6 5:2:.9 3:3:.8',v=.5,sec='ABCF'),L('marche',sec='E',v=.52),L('nappe',inst='brume',lo=50,hi=67,v=.3,sec='CDF')],
 rythme=[L('batterie',motifs=dict(f='x...x.-.x...x.-.',p='....x.......x...',k='-.......-.......'),v=.55,sec='ABC'),L('batterie',motifs=dict(d='x...x.-.x...x.-.',p='....x.......x...',g='......-....-..-.',r='............x...',k='-...-...-...-...'),v=.62,sec='E',fin=dict(s='..x.-xx.')),L('batterie',motifs=dict(f='x.......x.-.....'),v=.45,sec='DF')],
 chant=[L('chant',inst='steinway',v=.6,dly=.1,rev=.2,texte=c),L('accords',inst='steinway',rythme='1.5:.3 3.5:.3',lo=57,hi=72,n=3,v=.3,pan=-.2,sec='E')],
 autre=[L('chant',inst='trompsourd',v=.44,rev=.35,pan=-.1,texte={**{k:v for k,v in a.items() if k in 'AB'},'E':c['E']}),L('accords',inst='steinway',rythme='1.5:.3 2.5:.4',lo=57,hi=73,n=3,v=.34,pan=.2,sec='E')])

# ---------------------------------------------------------------- monde 11 : ballade au piano
TH['monde-11'].update(bpm=76,t60=2.6,sombre=4400); TH['monde-11']['accords'].update(E='Ebmaj7 F6 Gm9 Bbadd9/D Ebmaj7 F6 Bbadd9 Bbadd9',F='Cm9 Cm9 Dm7 Dm7 Ebmaj7 Ebmaj7 F9sus4 F7')
c,a=textes('monde-11',dict(E="5':1.5 6':.5 5' 3' | 2':2 5':2 | 3':1.5 2':.5 1' 6 | 5:3 5 | 1' 3' 5' 1'' | 6':1.5 5':.5 2':2 | 3' 2' 1' 5 | 1':3 .",F="2' . 4' . | 1':3 . | 3' . 5' . | 2':3 . | 5' . 3' 1' | 5:3 . | 1' 2' 4' 5' | 2':3 ."))
TH['monde-11'].update(
 fond=[L('arp',inst='steinway',motif='0 1 2 1 3 1 2 1',pas=.5,lo=50,hi=72,v=.32,sec='ABE',pan=-.05),L('arp',inst='steinway',motif='0 . 2 . 3 . 2 .',pas=.5,lo=50,hi=72,v=.32,sec='CDF',dly=.15),L('basse',inst='steinway',motif='1:0:3.6',lo=29,hi=45,v=.4,sauf='D'),L('nappe',lo=53,hi=70,v=.26),L('basse',inst='cb',motif='1:0:3.6',v=.2,sec='BCEF')],
 rythme=[L('batterie',motifs=dict(k='x-......x-......'),v=.42,sec='BC'),L('batterie',motifs=dict(k='X.....x.x.......',b='....x.......x..-',f='x.-.x.-.x.-.x.-.'),v=.5,sec='E',crash=True,fin=dict(t='..x.x.xx')),L('montee',sec='BF',temps=4,v=.36),L('eclats',inst='celesta',nb=4,v=.26,lo=74,hi=91,sec='D')],
 chant=[L('chant',inst='steinway',v=.68,oct_=12,rev=.3,texte=c),L('contre',inst='violons',sec='CE',v=.4,cresc=.6,oct2='altos'),L('contre',inst='celli',lo=46,hi=62,sec='EBF',v=.42,pan=.25)],
 autre=[L('chant',inst='celli',v=.56,rev=.42,pan=.1,texte={k:v for k,v in a.items() if k in 'AB'}),L('chant',inst='violons',v=.5,oct_=12,rev=.42,texte=dict(E=c['E']),double=('celli',-12,.7))])

# ---------------------------------------------------------------- monde 12 : tout l'orchestre
TH['monde-12'].update(bpm=106,t60=2.3); TH['monde-12']['accords'].update(E='Gmaj7 A6 Bm9 Dadd9/F# Gmaj7 A6 Dadd9 Dadd9',F='Em9 Em9 F#m7 F#m7 Gmaj7 Gmaj7 A9sus4 A9sus4')
c,a=textes('monde-12',dict(E="1':.5 2':.5 3' 5' 3' | 6':2 5' 2' | 3':.5 4':.5 5' 3' 1' | 5:2 1' 3' | 1':.5 2':.5 3' 5' 6' | 5':1.5 3':.5 2':2 | 1' 5 6 3' | 1':3 .",F="2' . 4' . | 6:3 . | 3' . 5' . | 7:3 . | 1' 3' 6' 5' | 3':3 . | 4' 5' 2' 1' | 5':3 ."))
TH['monde-12'].update(
 fond=[L('arp',inst='steinway',motif='0 2 1 3 2 3 1 2',pas=.5,lo=57,hi=78,v=.3,sec='ABE',pan=-.1),L('arp',inst='harpe',motif='0 1 2 3 . . 2 .',pas=.5,lo=50,hi=74,v=.34,sec='BCDF',tenue=1.8,pan=.25),L('nappe',lo=54,hi=72,v=.26),L('nappe',inst='violons',lo=62,hi=79,n=2,v=.13,rev=.5,sec='CF'),L('basse',inst='cbpizz',motif='1:0:1.9 5:2:1.2 5:3.5:.4',v=.42,sauf='D'),L('basse',inst='celli',motif='1:0:3.8',lo=36,hi=50,v=.2,sec='CEF')],
 rythme=[L('batterie',motifs=dict(k='X.....x.X..x....',r='....x.......x...',x='x-x-x-x-x-x-x-x-'),v=.54,sec='ABC',fin=FINR),L('batterie',motifs=dict(k='X..x..x.X..x..x.',s='....X.......X..-',h='x-x-x-x-x-x-x-x-',v='....x.......x...',T='X...............'),v=.62,sec='E',fin=FIN,crash=True),L('batterie',motifs=dict(T='x.......-.......',x='-.-.-.-.-.-.-.-.'),v=.5,sec='F'),L('montee',sec='BCF',temps=4,v=.4),L('gliss',t=30,duree=1.8,sec='F',v=.3),L('eclats',inst='celesta',nb=6,v=.3,lo=74,hi=93,sec='D')],
 chant=[L('chant',inst='steinway',v=.58,oct_=12,texte=c,double=('violons',0,.42)),L('contre',inst='cor',lo=55,hi=71,sec='EF',v=.42),L('arp',inst='violonsspic',motif='0 1 2 1',pas=.5,lo=66,hi=83,v=.24,tenue=.4,sec='E',pan=.3),L('contre',inst='celli',lo=48,hi=64,sec='BE',v=.34,pan=.25)],
 autre=[L('chant',inst='cor',v=.54,rev=.42,texte={k:v for k,v in a.items() if k in 'AB'}),L('chant',inst='violons',v=.5,oct_=12,rev=.4,texte=dict(E=c['E']),double=('trompst',0,.35)),L('contre',inst='tromb',lo=50,hi=64,sec='E',v=.3)])

# ---------------------------------------------------------------- tous les mondes : la paillasse
TH['accueil'].update(bpm=82,t60=2.8,echo=1); TH['accueil']['accords'].update(E='Cmaj7 D6 Bm7 Em9 Cmaj7 D6 Gadd9 Gadd9',F='Am9 Am9 Bm7 Bm7 Cmaj7 Cmaj7 D9sus4 D9sus4')
c,a=textes('accueil',dict(E="3':1.5 5':.5 3' 1' | 2':2 5':2 | 5':1.5 4':.5 2':2 | 3':3 . | 1' 3' 5' 6' | 5':1.5 3':.5 2':2 | 1' 5 6 3' | 1':3 .",F="4' . 2' . | 6:3 . | 5' . 2' . | 7:3 . | 3' . 1' . | 5:3 . | 4' 2' 1' 6 | 2':3 ."))
TH['accueil'].update(
 fond=[L('nappe',lo=55,hi=74,v=.3,rev=.45),L('arp',inst='steinway',motif='0 . 2 . 3 . 1 .',pas=.5,lo=55,hi=74,v=.32,dly=.2,sauf='E'),L('arp',inst='steinway',motif='0 2 1 3 2 1 3 2',pas=.5,lo=55,hi=76,v=.3,sec='E'),L('nappe',inst='voile',lo=74,hi=88,n=2,v=.4,rev=.6,sec='ADF'),L('basse',inst='cb',motif='1:0:3.6',v=.22,sauf='D'),L('basse',inst='sous',motif='1:0:3.2',v=.2)],
 rythme=[L('eclats',inst='carillon',nb=4,lo=79,hi=94,v=.18,sec='ACDF'),L('batterie',motifs=dict(f='x...-...x...-...',x='-.-.-.-.-.-.-.-.'),v=.42,sec='BC'),L('batterie',motifs=dict(k='X.....x.x.......',r='....x.......x...',f='x.-.x.-.x.-.x.-.'),v=.52,sec='E',crash=True,fin=FINR),L('montee',sec='BF',temps=4,v=.34)],
 chant=[L('chant',inst='steinway',v=.62,rev=.35,dly=.1,texte=c),L('contre',inst='violons',sec='CE',v=.38,oct2='altos'),L('contre',inst='celli',lo=48,hi=64,sec='BE',v=.34,pan=.25)],
 autre=[L('chant',inst='carillon',v=.42,dly=.35,rev=.5,texte={k:v for k,v in a.items() if k in 'AB'}),L('chant',inst='flute',v=.46,texte=dict(E=c['E']),double=('violons',0,.4)),L('contre',inst='celli',lo=48,hi=64,sec='E',v=.34)])

# ---------------------------------------------------------------- sprint
TH['sprint'].update(bpm=132,t60=1.2); TH['sprint']['accords'].update(E='Cmaj7 D6 Em7 G6 Cmaj7 D6 Em7 Em7',F='Am7 Am7 Bm7 Bm7 Cmaj7 Cmaj7 D6 D6')
c,a=textes('sprint',dict(E="3':.5 3':.5 5' 3' 1' | 2':.5 2':.5 4' 2':2 | 5':.5 5':.5 3' 1' 3' | 2':3 . | 3':.5 3':.5 5' 3' 1' | 4':1.5 5':.5 4' 2' | 3' 2' 1' 5 | 1':3 .",F="4' . 1' . | 3':3 . | 4' . 2' . | 5':3 . | 3' . 5' . | 1':3 . | 4' 2' 4' 5' | 4':3 ."))
TH['sprint'].update(
 fond=[L('arp',inst='marimba',motif='0 2 1 2 3 2 1 2',pas=.5,lo=52,hi=74,v=.36,pan=.2,tenue=.6),L('accords',inst='rhodes',rythme='0:1.3 1.5:1.3 3:.9',lo=55,hi=74,v=.32,sec='BCEF'),L('nappe',lo=52,hi=71,v=.2),L('basse',inst='cbpizz',motif='1:0:.7 1:1.5:.4 5:2:.4 1:3:.4 5:3.5:.3',v=.48)],
 rythme=[L('batterie',motifs=dict(k='X...x...X...x...',h='x-x-x-x-x-x-x-x-',r='....x.......x...'),v=.55,sec='ABCDF',fin=FIN2),L('batterie',motifs=dict(K='X...X...X...X.x.',s='....X..-....X..-',h='x-xxx-xxx-xxx-xx',o='..o...o...o...o.'),v=.6,sec='E',fin=FIN,crash=True),L('montee',sec='CF',temps=4,v=.36)],
 chant=[L('chant',inst='violonspizz',v=.6,oct_=12,double=('marimba',0,.5),texte=c),L('arp',inst='violonsspic',motif='0 1 2 1',pas=.25,lo=64,hi=81,v=.24,tenue=.3,sec='E',pan=-.3),L('contre',inst='cor',lo=55,hi=71,sec='E',v=.36)],
 autre=[L('chant',inst='bassonst',v=.54,oct_=-12,pan=-.15,texte={k:v for k,v in a.items() if k in 'AB'}),L('chant',inst='steinway',v=.6,texte=dict(E=c['E']),double=('steinway',-12,.7))])

# ---------------------------------------------------------------- collection : cabinet de curiosités enchanté (valse originale en sol mineur)
TH['collection']=dict(cle='collection',titre='Le cabinet enchanté',ton=midi('G4'),mode='harm',bpm=150,temps=3,swing=0,t60=3.0,sombre=5600,echo=1,fb=.3,
 accords=dict(A='Gm Gm Ebm Ebm Gm Gm D7b9 D7b9 Gm Gm Cm6 Cm6 Ebmaj7 D7 Gm Gm',B='Cm Cm Gm Gm D7b9 D7b9 Gm Gm Ebmaj7 Ebmaj7 Bbadd9 Bbadd9 Am7b5 Am7b5 D7 D7',C='Gm Gm Bm Bm Gm Gm Ebm Ebm Cm6 Cm6 F#dim7 F#dim7 Gm Gm D7b9 D7b9',
  D='Gm Gm Gm Gm Ebm Ebm Ebm Ebm Gm Gm Gm Gm Cm6 Cm6 D7b9 D7b9',E='Gm Ebmaj7 Cm D7 Gm Ebmaj7 Am7b5 D7 Gm F Eb Bb Cm Am7b5 D7 Gm',F='Ebmaj7 Ebmaj7 Bbadd9 Bbadd9 Cm Cm Gm Gm Ebmaj7 Ebmaj7 Bbadd9 F Am7b5 Am7b5 D7 D7'))
CH=dict(A="5' #4' 5' | 3':2 1' | 7 6 3' | 6:3 | 5' #4' 5' | 1'':2 5' | 6' 4' 2' | 7:3 | 3' 2' 3' | 5':2 1' | 4' 3' 4' | 6':2 4' | 5' 3' 1' | 2':2 7 | 1':3 | .:3",
 B="4':2 6' | 1'':2 6' | 5':2 3' | 1':3 | 2' 4' 6' | 5':2 4' | 3':3 | 5':3 | 3' 5' 1'' | 6' 5' 3' | 5' b7' 5' | 4':3 | 6' 4' 1' | 2':2 4' | 7 2' 5' | 2':3",
 C="1' 3' 5' | 3':3 | 5' 7 #3' | 7:3 | 1' 3' 5' | 5':3 | 6' 3' 7 | 6':3 | 4' 6' 1'' | 6':2 4' | 6' 4' 2' | 7:3 | 1' 3' 1'' | 5':3 | 4' 2' 7 | 5:3",
 E="1'':2 7' | 5':2 3' | 4' 6' 1'' | 7':3 | 1'':2 2'' | 3'':2 1'' | 6' 1'' 6' | 2':2 5' | 5' 3' 5' | b7' 4' 2' | 3' 1' 6' | 5':2 3' | 4' 6' 4' | 2' 4' 6' | 5' 4' 7 | 1':3",
 F="3':2 5' | 5':3 | 4':2 3' | 5:3 | 4' 3' 1' | 4':3 | 3' 1' 5 | 1':3 | 3':2 5' | 1'':3 | 5':2 4' | 2':3 | 1' 4' 6' | 4':3 | 2':2 7 | 5:3")
AU=dict(A="1' 5 3 | 5:3 | 7 6 3 | 6:3 | 1' 5 3 | 1':3 | 2' 6 4 | 2:3 | 5 3 5 | 1':3 | 6 4 6 | 1':3 | 3' 1' 6 | 7:2 2' | 1':3 | .:3",B="1':2 4' | 6':3 | 3':2 5' | 1'':3 | 6' 4' 2' | 4':3 | 5' 3' 1' | 3':3 | 5':2 3' | 6':3 | 4' 5' b7' | 5':3 | 6':2 4' | 1':3 | 2' 4' 5' | 7':3")
TH['collection'].update(
 fond=[L('arp',inst='harpe',motif='0 1 2 3 2 1',pas=.5,lo=50,hi=74,v=.34,sec='ABE',tenue=1.8),L('arp',inst='harpe',motif='0 . 2 . 3 .',pas=.5,lo=50,hi=77,v=.32,sec='CDF',tenue=2.4),L('nappe',inst='violonstrem',lo=70,hi=84,n=2,v=.12,rev=.6,sec='ACD'),L('nappe',inst='choeur',lo=60,hi=76,n=3,v=.34,rev=.6),L('nappe',lo=50,hi=67,v=.2,sec='BEF'),L('basse',inst='cellipizz',motif='1:0:1.4',lo=36,hi=50,v=.42,sec='ABE'),L('basse',inst='cb',motif='1:0:2.8',v=.2,sec='CEF')],
 rythme=[L('accords',inst='altospizz',rythme='1:.4 2:.4',lo=58,hi=75,v=.3,sec='AB'),L('batterie',motifs=dict(i='x...........',u='....-.-.....'),pas=.5,v=.5,sec='ABC'),L('batterie',motifs=dict(k='X.....x.....',f='x.-.-.x.-.-.',u='x.-.-.x.-.-.',t='X.....-.....'),pas=.5,v=.55,sec='E',crash=True,rev=.25),L('accords',inst='violonspizz',rythme='1:.4 2:.4',lo=67,hi=84,v=.34,sec='E'),L('montee',sec='BF',temps=6,v=.36),L('gliss',t=43,duree=4,sec='BCF',v=.3,lo=60,hi=100),L('gliss',t=21,duree=2.5,sens=-1,sec='D',v=.22,lo=67,hi=100),L('eclats',inst='celesta',nb=14,v=.34,lo=79,hi=100,sec='CD',dly=.35),L('eclats',inst='glock',nb=5,v=.16,lo=86,hi=103,sec='EF')],
 chant=[L('chant',inst='celesta',v=.86,oct_=12,rev=.42,dly=.1,texte={k:v for k,v in CH.items() if k in 'AC'}),L('chant',inst='flute',v=.5,rev=.4,texte=dict(B=CH['B']),double=('clar',-12,.5)),L('chant',inst='violons',v=.5,rev=.42,texte=dict(E=CH['E']),double=('flute',12,.4)),L('chant',inst='celesta',v=.6,oct_=12,texte=dict(E=CH['E'],F=CH['F']),rev=.4),L('chant',inst='violons',v=.36,texte=dict(F=CH['F']),rev=.5),L('contre',inst='cor',lo=55,hi=70,sec='E',v=.42),L('contre',inst='celli',lo=46,hi=62,sec='BEF',v=.38,pan=.25)],
 autre=[L('chant',inst='clar',v=.5,rev=.38,texte=dict(A=AU['A']),double=('celesta',24,.7)),L('chant',inst='celesta',v=.8,oct_=0,rev=.42,texte=dict(B=AU['B']),dly=.15),L('chant',inst='cor',v=.5,oct_=-12,rev=.42,texte=dict(E=CH['E']),double=('trompsourd',0,.35)),L('arp',inst='celesta',motif='3 2 1 0 1 2',pas=.5,lo=79,hi=96,v=.42,tenue=.8,sec='E',pan=.3),L('contre',inst='violons',sec='BE',v=.34)])
