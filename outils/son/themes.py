"""Les musiques calmes de MicroSwipe. Le motif commun, « la question », est 1 5 6 3' 2' : il reste suspendu ; les réussites du jeu le résolvent."""
from studio import midi
def L(c,**k): return dict(c=c,**k)
TH={}
def theme(cle,**k): TH[cle]=dict(cle=cle,**k)

theme('monde-01',titre='Première culture',ton=midi('C4'),mode='maj',bpm=84,swing=.35,t60=2.2,
 accords=dict(A='Cadd9 Am9 Fmaj9 G6 Cadd9 Em7 Fmaj9 G9sus4',B='Am9 Em7 Fmaj7 Cadd9/E Dm9 G9sus4 Cadd9 Cadd9',C='Fmaj7 G6 Em7 Am9 Fmaj7 Dm7 G9sus4 G7',D='Cadd9 Cadd9 Fmaj9 Fmaj9 Am9 Am9 Fmaj9 G9sus4'),
 fond=[L('nappe',lo=55,hi=74,v=.42,coul=800),L('arp',inst='marimba',motif='0 2 1 3 2 1 3 2',pas=.5,lo=55,hi=76,v=.34,sec='AB',pan=.25),L('arp',inst='marimba',motif='0 . 2 . 1 . 3 .',pas=.5,lo=55,hi=76,v=.32,sec='CD',dly=.25),L('basse',inst='sous',motif='1:0:2.4 5:3:.8',v=.42,sec='ABC'),L('accords',inst='piano',rythme='0:3.4',lo=52,hi=70,v=.3,sec='BC')],
 rythme=[L('batterie',motifs=dict(k='X.....x.x.......',b='....x.......x..-',x='..-...-...-...-.'),pas=.5/2,v=.42,sec='ABC'),L('batterie',motifs=dict(x='-.-.'),pas=.5,v=.3,sec='D')],
 chant=[L('chant',inst='piano',v=.62,double=('vibra',12,.28),texte=dict(A="1 5 6 3' | 2':2 1' 5 | 6:2 5 3 | 2:3 . | 1 5 6 3' | 5':2 3' 2' | 1' 6 5:2 | 2:3 .",
  B="3':1.5 2':.5 1' 6 | 7:2 5:2 | 6 1' 3' 2' | 3':3 . | 4' 3' 2' 1' | 2':2 5:2 | 1':3 . | .:4",C="6:1.5 5:.5 6 1' | 2':2 7:2 | 7:1.5 6:.5 5 3 | 5:3 . | 6 1' 2' 3' | 4':2 2':2 | 5':3 4' | 2':3 ."))],
 autre=[L('chant',inst='kalimba',v=.5,dly=.3,pan=-.2,texte=dict(A="5':1.5 3':.5 2':2 | 1':3 . | 3':1.5 2':.5 1' 6 | 5:3 . | 5':1.5 3':.5 2':2 | 7:2 5:2 | 6 1' 3':2 | 2':3 .",B="1' 3' 5' 3' | 2':3 . | 1' 3' 4' 3' | 5':3 . | 6' 5' 4' 3' | 2':3 . | 3':2 2' 1' | 1':3 ."))])

theme('monde-02',titre='Le portoir',bande=1,ton=midi('A3'),mode='dor',bpm=90,swing=.55,t60=1.8,
 accords=dict(A='Am9 D9 Am9 D9 Fmaj7 Em7 Am9 Am9',B='Cmaj7 G6 Am9 Em7 Cmaj7 G6 D9 D9sus4',C='Fmaj7 Fmaj7 Em7 Am9 Dm9 Em7 Am9 E7sus4',D='Am9 Am9 D9 D9 Am9 Am9 Fmaj7 Em7'),
 fond=[L('accords',inst='fm',rythme='0:1.6 2.5:1.2',lo=55,hi=73,v=.4,sec='ABC'),L('nappe',lo=52,hi=71,v=.3,coul=650),L('basse',inst='cbpizz',motif='1:0:1.4 5:2.5:.5 1:3:.8',v=.46,sec='ABC'),L('arp',inst='kalimba',motif='3 . . 1 . 2 . .',pas=.5,lo=64,hi=83,v=.3,dly=.3,sec='CD')],
 rythme=[L('batterie',motifs=dict(k='X..x..x.X.....x.',b='....X.......X...',h='-.x.-.x.-.x.-.xx'),pas=.25,v=.42,sec='ABC'),L('batterie',motifs=dict(j='x...-.x.'),pas=.5,v=.26,sec='D')],
 chant=[L('chant',inst='clar',v=.52,oct_=12,texte=dict(A=". 1 3 4 | 5:2 4 3 | 1:3 5, | 6,:2 1:2 | 1 3 5 1' | 7:2 5:2 | 5 4 3 1 | 1:3 .",B="3:1.5 5:.5 7 5 | 4:2 2:2 | 3:1.5 4:.5 5:2 | 7:3 . | 3':1.5 2':.5 7 5 | 7:2 4:2 | 6:2 4 6 | 5:3 .",C="3 . 5 . | 7:2 5:2 | 7 5 4 2 | 3:3 . | 4 . 5 . | 7 . 2' . | 1':2 7 5 | 4:3 ."))],
 autre=[L('chant',inst='harpe',v=.5,oct_=0,dly=.25,pan=.2,texte=dict(A="5' 3' 1' 5 | 6:3 . | 5' 3' 1' 5 | 4:3 . | 3' 1' 5 3 | 2:3 . | 1 3 5 7 | 1':3 .",B="5' . 7 . | 5' . 4' . | 5':2 3':2 | 2':3 . | 5' . 3' . | 4' . 2' . | 1':2 6:2 | 5:3 ."))])

theme('monde-03',titre='Valse à la bougie',ton=midi('Eb4'),mode='maj',bpm=94,temps=3,t60=2.8,echo=1,
 accords=dict(A='Ebmaj7 Ebmaj7 F/Eb F/Eb Cm9 Cm9 Abmaj7 Bb9sus4 Ebmaj7 Gm7 Abmaj7 Bb9sus4',B='Cm9 Gm7 Abmaj7 Ebadd9 Fm9 Bb9 Ebmaj7 Ebmaj7 Abmaj7 Gm7 Fm9 Bb9sus4',C='Abmaj7 Abmaj7 Ebadd9/G Ebadd9/G Cbmaj7 Cbmaj7 Bb9sus4 Bb9sus4 Cm9 Fm9 Bb9sus4 Bb9',D='Ebmaj7 Ebmaj7 F/Eb F/Eb Cm9 Cm9 Abmaj7 Abmaj7 Ebmaj7 Ebmaj7 Abmaj7 Bb9sus4'),
 fond=[L('arp',inst='harpe',motif='0 1 2 3 2 1',pas=.5,lo=51,hi=75,v=.36,sec='AB',tenue=1.6),L('arp',inst='harpe',motif='0 . 2 . 3 .',pas=.5,lo=51,hi=75,v=.34,sec='CD',tenue=2,dly=.2),L('nappe',inst='altos',lo=55,hi=74,v=.24,sec='BC',rev=.5),L('nappe',lo=51,hi=70,v=.34,coul=700),L('basse',inst='cb',motif='1:0:2.6',v=.26,sec='ABC')],
 rythme=[L('batterie',motifs=dict(h='...-.-',e='x.....'),pas=.5,v=.2,sec='ABC')],
 chant=[L('chant',inst='clar',v=.52,oct_=0,texte=dict(A="1 5 6 | 3':3 | 2':2 #4 | 6:3 | 5 3 5 | 1':3 | 7 6 5 | 4:3 | 1 5 6 | 5':2 2' | 3' 2' 1' | 2':3",B="3':2 2' | 2':3 | 1' 7 5 | 5:3 | 1' 2' 4' | 2':3 | 5 6 3' | 2':3 | 3' 2' 1' | 2':2 7 | 6 5 4 | 5:3",C="5 1' 3' | 5':3 | 3' 2' 5 | 2':3 | 1' b3' b7 | 5:3 | 4' 1' 5 | 2':3 | 3' 5' 3' | 4':2 1' | 2' 1' 6 | 5:3"))],
 autre=[L('chant',inst='flute',v=.42,oct_=12,pan=.15,texte=dict(A="5 3 1 | 2:3 | 6, 1 2 | 2:3 | 2 1 5, | 3:3 | 5, 1 3 | 2:3 | 5 3 2 | 2:3 | 1 7, 5, | 5,:3",B="1:2 5, | 7,:3 | 3 2 1 | 2:3 | 4:2 1 | 2:3 | 7,:2 5, | 5,:3 | 5:2 3 | 2:3 | 1 6, 4, | 5,:3"))])

theme('monde-04',titre='En grappes',ton=midi('F4'),mode='maj',bpm=98,swing=.2,t60=1.5,
 accords=dict(A='F6 Dm7 Bbmaj7 C6 F6 Am7 Bbmaj7 C9sus4',B='Dm7 G9 Bbmaj7 F6/A Gm9 C9sus4 F6 F6',C='Bbmaj7 C6 Am7 Dm7 Bbmaj7 Gm7 C9sus4 C7',D='F6 F6 Bbmaj7 Bbmaj7 F6 F6 Bbmaj7 C9sus4'),
 fond=[L('nappe',lo=53,hi=72,v=.32,coul=900),L('arp',inst='balafon',motif='0 2 . 1 3 . 2 .',pas=.5,lo=60,hi=79,v=.3,sec='AB',pan=-.25),L('arp',inst='carillon',motif='3 . . . 1 . . .',pas=.5,lo=65,hi=84,v=.3,tenue=2.5,sec='CD',dly=.2),L('basse',inst='cellipizz',motif='1:0:.9 5:1.5:.6 1:2.5:.6',lo=36,hi=50,v=.42,sec='ABC'),L('accords',inst='pianoclair',rythme='1:.5 2.5:.4',lo=57,hi=74,v=.24,sec='BC')],
 rythme=[L('batterie',motifs=dict(J='X...x...',j='..x...x-',x='-x-x-x-x'),pas=.5,v=.34,sec='ABC'),L('batterie',motifs=dict(x='-.x.'),pas=.5,v=.25,sec='D')],
 chant=[L('chant',inst='marimba',v=.56,dly=.18,double=('carillon',12,.22),texte=dict(A="1:.5 5:.5 6 . 3' | 2':1.5 1':.5 6 . | 5:.5 6:.5 1' . 3' | 2':2 . . | 1:.5 5:.5 6 . 3' | 5':1.5 3':.5 2' . | 6:.5 1':.5 2' . 1' | 5:2 . .",B="6:.5 1':.5 6 5:2 | #4:.5 6:.5 6 2:2 | 3:.5 5:.5 6 1':2 | 3':2 1' 6 | 2' 1' 2' 4' | 1':2 5:2 | 6:.5 5:.5 3 1:2 | .:4",C="4' . 3' . | 2' . 6 . | 7:.5 1':.5 3':2 . | 1':3 . | 6 . 4 6 | 1' . 6 . | 2':2 4':2 | 3':2 2':2"))],
 autre=[L('chant',inst='basson',v=.46,oct_=-12,pan=.12,texte=dict(A="1 . 3 . | 6, . 1 . | 2:.5 3:.5 5 6:2 | 5:3 . | 1 . 3 . | 3 . 5 . | 6 5 4 2 | 5,:3 .",B="3':1.5 1':.5 6:2 | 2':1.5 6:.5 #4:2 | 6 1' 3':2 | 1':3 . | 2' 4' 5' 4' | 5':2 4':2 | 3' 1' 6 5 | 6:3 ."))])

theme('monde-05',titre='Sans air',ton=midi('D4'),mode='min',bpm=66,t60=4.2,sombre=3200,echo=1,fb=.42,
 accords=dict(A='Dm9 Dm9 Bbmaj7 Bbmaj7 Gm9 Gm9 A7sus4 Am7',B='Bbmaj7 Fadd9/A Gm9 Dm9/F Ebmaj7 Bbadd9/D Gm7 A7sus4',C='Gm9 Gm9 Dm9 Dm9 Ebmaj7 Ebmaj7 Bbmaj7 A7sus4',D='Dm9 Dm9 Bbmaj7 Bbmaj7 Dm9 Dm9 Gm9 A7sus4'),
 fond=[L('nappe',lo=50,hi=69,v=.42,coul=520,rev=.5),L('nappe',inst='cristal',lo=74,hi=86,n=2,v=.24,rev=.6,sec='ACD'),L('basse',inst='sous',motif='1:0:3.4',lo=26,hi=40,v=.42),L('arp',inst='harpe',motif='0 . . 2 . . 1 .',pas=.5,lo=57,hi=77,v=.27,dly=.4,tenue=2,sec='BC'),L('arp',inst='vibra',motif='2 . . . . . 0 .',pas=.5,lo=62,hi=81,v=.26,dly=.4,tenue=2,sec='AD')],
 rythme=[L('eclats',inst='glock',nb=4,v=.2,sec='ABCD')],
 chant=[L('chant',inst='celli',v=.5,oct_=-12,rev=.5,texte=dict(A="1:2 5:2 | 5:3 . | 6:2 3':2 | 2':3 . | 1':2 7:2 | 2':3 . | 5:2 4:2 | 5:3 .",B="3':2 2' 1' | 5:3 . | 4:2 5 6 | 5:3 . | 4':2 3':2 | 1':3 . | 6 5 4:2 | 5:3 .",C="7:2 6:2 | 5:3 . | 3':2 2':2 | 1':3 . | 5':2 4':2 | 3':3 . | 2':2 1':2 | 5:3 ."))],
 autre=[L('chant',inst='piano',v=.46,oct_=0,rev=.6,dly=.35,texte=dict(A="5':3 3' | 2':3 . | 3':3 2' | 6:3 . | 2':3 7 | 4:3 . | 5:2 1':2 | 2':3 .",B="6 3' 2':2 | 1':3 . | 2' 6 5:2 | 3:3 . | 4' 6' 5':2 | 4':3 . | 3' 1' 6:2 | 4:3 ."))])

theme('monde-06',titre='Amplification',ton=midi('G4'),mode='mix',bpm=104,t60=1.8,echo=.75,fb=.4,
 accords=dict(A='Gadd9 Gadd9 Fmaj9 Cadd9/E Gadd9 Em7 Fmaj9 D7sus4',B='Em7 Am7 Fmaj9 Cadd9 Em7 Am7 Dm7 D7sus4',C='Fmaj9 Fmaj9 Gadd9 Gadd9 Ebmaj7 Ebmaj7 Fmaj9 D7sus4',D='Gadd9 Gadd9 Fmaj9 Fmaj9 Gadd9 Gadd9 Cadd9 D7sus4'),
 fond=[L('arp',inst='pulse',motif='0 1 2 3 1 2 3 2',pas=.25,lo=55,hi=74,v=.2,sec='AB',pan=-.2,tenue=.4,trous=.08),L('arp',inst='pulse',motif='0 . 2 . 3 . 1 .',pas=.25,lo=55,hi=74,v=.2,sec='CD',pan=-.2,tenue=.5,dly=.3),L('nappe',lo=55,hi=74,v=.36,coul=1100),L('basse',inst='sous',motif='1:0:1.4 1:2:.8 5:3:.7',v=.4,sec='ABC'),L('accords',inst='fm',rythme='0:3',lo=59,hi=76,v=.28,sec='BCD')],
 rythme=[L('batterie',motifs=dict(K='X.......x..x....',h='..x-..x-..x-..x-',c='......-.......-.',b='....x.......x...'),pas=.25,v=.36,sec='ABC'),L('batterie',motifs=dict(h='..-...-.'),pas=.25,v=.3,sec='D')],
 chant=[L('chant',inst='vibra',v=.5,dly=.3,texte=dict(A="1 5 6 3' | 2':3 . | 1':1.5 7:.5 5 3 | 4:3 . | 1 5 6 3' | 5':2 3':2 | 4':1.5 3':.5 1' 7 | 5:3 .",B="6 1' 3':2 | 2':1.5 1':.5 4:2 | 6 1' 2':2 | 5':2 4':2 | 6 1' 3':2 | 4':1.5 3':.5 2':2 | 5' 4' 2' 7 | 5:3 .",C="2' . 1' . | 6:3 . | 5' . 3' . | 2':3 . | b3' . 1' . | b6:3 . | 6 1' 2' 4' | 5':3 ."))],
 autre=[L('chant',inst='carillon',v=.46,oct_=0,dly=.35,pan=.2,texte=dict(A="5' . 2' . | 5 . 2' . | 4' . 1' . | 4' . 6 . | 5' . 2' . | 3' . 1' . | 4' . 2' . | 1':2 5:2",B="3':3 1' | 4':3 2' | 2':3 1' | 4':3 . | 3' 5' 1'':2 | 5':2 4':2 | 4':2 2':2 | 2':3 ."))])

theme('monde-07',titre='De naissance',ton=midi('A4'),mode='maj',bpm=80,swing=.25,t60=2.2,
 accords=dict(A='Aadd9 F#m7 Dmaj7 E6 Aadd9 C#m7 Dmaj9 E7sus4',B='Dmaj7 C#m7 Bm7 E7sus4 Dmaj7 E6 F#m7 F#m7',C='Bm9 Bm9 F#m7 F#m7 Dmaj7 Aadd9/C# Bm7 E7sus4',D='Aadd9 Aadd9 Dmaj7 Dmaj7 Aadd9 Aadd9 Dmaj7 E7sus4'),
 fond=[L('arp',inst='kalimba',motif='0 1 3 2 1 3 2 3',pas=.5,lo=57,hi=78,v=.36,sec='AB',tenue=1.2,trous=.06),L('arp',inst='kalimba',motif='0 . 3 . 2 . . .',pas=.5,lo=57,hi=78,v=.34,sec='CD',tenue=1.5,dly=.3),L('nappe',lo=52,hi=71,v=.34,coul=750),L('nappe',inst='violons',lo=64,hi=80,n=2,v=.16,rev=.6,sec='BC'),L('basse',inst='cbpizz',motif='1:0:2 5:2:1.6',v=.4,sec='ABC')],
 rythme=[L('batterie',motifs=dict(J='x.......-..-....',x='..-...-...-...-.',j='........-.......'),pas=.25,v=.32,sec='ABC')],
 chant=[L('chant',inst='flute',v=.46,texte=dict(A="5,:.5 1:.5 2 3:2 | 5:2 3 2 | 1:1.5 2:.5 6,:2 | 5,:3 . | 5,:.5 1:.5 2 3:2 | 5:2 7:2 | 6:1.5 5:.5 3 1 | 2:3 .",B="6:1.5 5:.5 3 5 | 5:3 . | 4 3 2 6, | 5,:3 . | 6 1' 2':2 | 2':1.5 1':.5 5:2 | 3 5 6:2 | 1':3 .",C="2' 1' 6 4 | 3:3 . | 5 3 2 1 | 3:3 . | 1' 7 6 3 | 5:3 . | 4:2 6:2 | 5:3 ."))],
 autre=[L('chant',inst='psalterion',v=.4,oct_=-12,dly=.28,pan=-.2,texte=dict(A="3' 5' 3' 2' | 1':3 . | 3' 5' 3' 1' | 7:3 . | 3' 5' 6' 5' | 7':2 5':2 | 3' 2' 1' 6 | 5:3 .",B="1' 6 5 3 | 3:3 . | 4' 2' 6 4 | 1':3 . | 3' 6 5 3 | 2:3 . | 1' 5' 3':2 | 1':3 ."))])

theme('monde-08',titre='Mutation silencieuse',ton=midi('B3'),mode='min',bpm=86,t60=3.0,
 accords=dict(A='Bm,Gmaj7/B Gmaj7 Em9 F#7sus4 Bm,Gmaj7/B Dadd9/F# Gmaj7 F#m7',B='Gmaj7 A6 F#m7 Bm9 Gmaj7 A6 Em9 F#7sus4',C='Em9 Em9 Bm9 Bm9 Cmaj7 Cmaj7 Gmaj7 F#7sus4',D='Bm9 Bm9 Gmaj7 Gmaj7 Bm9 Bm9 Em9 F#7sus4'),
 fond=[L('arp',inst='harpe',motif='0 1 2 3 4 3 2 1',pas=.5,lo=47,hi=71,n=4,v=.33,sec='AB',tenue=1.8),L('arp',inst='piano',motif='0 . 2 1 . 3 . .',pas=.5,lo=59,hi=78,v=.28,sec='CD',tenue=1.6,dly=.35),L('nappe',inst='altos',lo=50,hi=68,v=.22,rev=.5,sec='ABC'),L('nappe',lo=50,hi=69,v=.28,coul=600),L('basse',inst='cellipizz',motif='1:0:1.6 1:2.5:1',lo=36,hi=50,v=.38,sec='ABC')],
 rythme=[L('batterie',motifs=dict(k='x.......-.......',r='...-......-.....',h='....-.......-.-.'),pas=.25,v=.3,sec='ABC'),L('eclats',inst='glock',nb=5,v=.2,sec='D')],
 chant=[L('chant',inst='violons',v=.4,oct_=12,rev=.5,lie=1.0,texte=dict(A="1 5 6 3' | 2':3 . | 7 6 5 4 | 5:3 . | 1 5 6 3' | 5':2 4':2 | 3' 2' 7 5 | 4:3 .",B="3':1.5 2':.5 7 3 | 2':2 7:2 | 5:1.5 4:.5 2:2 | 3:3 . | 6 1' 3' 5' | 4':2 2':2 | 3' 7 6 4 | 5:3 .",C="4 . 3 2 | 7,:3 . | 5 . 3 2 | 1:3 . | 4 . 6 4 | 1':3 . | 6 5 3 1 | 2:3 ."))],
 autre=[L('chant',inst='carillon',v=.42,oct_=12,dly=.3,texte=dict(A="5' 2' 1' 5 | 3' 1' 5 3 | 4' 2' 7 4 | 2':3 . | 5' 2' 1' 5 | 3' 7 5 3 | 2' 1' 5 3 | 4:3 .",B="1':2 5:2 | 4:3 . | 4':2 2':2 | 5:3 . | 5':2 3':2 | 2':3 . | 2' 7 6 2 | 1:3 ."))])

theme('monde-09',titre='Petite mécanique',ton=midi('E4'),mode='dor',bpm=162,temps=6,t60=1.6,echo=1.5,
 accords=dict(A='Em9 A9 Em9 A9 Cmaj7 D6 Em9 Em9',B='Gmaj7 D6/F# Cmaj7 Bm7 Am7 Bm7 Cmaj7 D6',C='Am9 Am9 Em9 Em9 Fmaj7 Fmaj7 Bm7 Bm7/A',D='Em9 Em9 A9 A9 Em9 Em9 Cmaj7 D6'),
 fond=[L('arp',inst='luth',motif='0 2 1 3 2 1',pas=1,lo=52,hi=74,v=.32,sec='AB',tenue=1.4,pan=-.25),L('arp',inst='luth',motif='0 . 1 2 . 1',pas=1,lo=52,hi=74,v=.3,sec='CD',tenue=1.6,pan=-.25),L('nappe',lo=52,hi=71,v=.34,coul=700),L('basse',inst='cellipizz',motif='1:0:2 5:3:2',lo=36,hi=50,v=.4,sec='ABC'),L('nappe',inst='clar',lo=55,hi=72,n=2,v=.14,rev=.4,sec='BC')],
 rythme=[L('batterie',motifs=dict(c='x.-x.-',J='x.....',r='...x..'),pas=1,v=.26,sec='ABC'),L('batterie',motifs=dict(c='-..-..'),pas=1,v=.24,sec='D')],
 chant=[L('chant',inst='violonspizz',v=.6,dly=.12,double=('marimba',0,.5),texte=dict(A="1:2 5 6:2 3' | 2':3 .:3 | 1':2 7 5:2 3 | 4:3 .:3 | 3:2 5 1':2 3' | 2':3 4:3 | 3':2 2' 1':2 5 | 1':3 .:3",B="3':2 2' 3':2 5' | 4':3 2':3 | 1':2 7 5:2 3 | 2':3 .:3 | 4:2 5 7:2 1' | 2':3 7:3 | 3':2 1' 5:2 3 | 4:3 .:3",C="4':2 3' 1':3 | 5:3 .:3 | 5':2 3' 2':3 | 1':3 .:3 | 4':2 1' 4:3 | b2':3 .:3 | 4':2 2' 7:3 | 5:3 .:3"))],
 autre=[L('chant',inst='clarst',v=.46,pan=.2,double=('bassonst',-12,.6),texte=dict(A="5 . 5 1' . . | 6 . 6 2' . . | 5 . 5 3' . . | 2':3 .:3 | 5 . 5 1' . . | 4 . 4 7 . . | 5 3 2 1:3 | 1:3 .:3",B="5':3 3':3 | 4':3 .:3 | 5':3 3':3 | 2':3 .:3 | 1':3 4:3 | 5:3 .:3 | 3':2 5' 3':2 1' | 7:3 .:3"))])

theme('monde-10',titre='Garde de nuit',bande=1,ton=midi('F#4'),mode='dor',bpm=72,swing=.75,t60=2.0,sombre=3000,
 accords=dict(A='F#m9 B9 Emaj9 A6 Dmaj7 C#7sus4 F#m9 F#m9',B='Dmaj9 C#m7 Bm9 E9sus4 Amaj7 Dmaj7 G#m7b5 C#7',C='Bm9 Bm9 F#m9 F#m9 Dmaj9 Dmaj9 C#7sus4 C#7',D='F#m9 F#m9 Dmaj9 Dmaj9 F#m9 F#m9 Bm9 C#7sus4'),
 fond=[L('accords',inst='fm',rythme='0:2.2 2.5:1.4',lo=54,hi=73,n=4,v=.36,egrene=.022,sec='ABC'),L('accords',inst='fm',rythme='0:3.6',lo=54,hi=73,n=4,v=.34,egrene=.05,sec='D'),L('nappe',lo=50,hi=68,v=.24,coul=500),L('basse',inst='cbpizz',motif='1:0:1.6 5:2:.9 3:3:.8',v=.44,sec='ABC')],
 rythme=[L('batterie',motifs=dict(k='x.....x...x.....',b='....x...-...x..-',h='-..-..-.-..-..-.'),pas=.25,v=.36,sec='ABC'),L('batterie',motifs=dict(b='....-.......-...'),pas=.25,v=.3,sec='D')],
 chant=[L('chant',inst='piano',v=.52,dly=.2,texte=dict(A=".:2 5 1' | 2':1.5 1':.5 5:2 | 7:3 5 | 3:3 . | 5 1' 3':2 | 2':2 1':2 | 1':1.5 7:.5 5 3 | 1:3 .",B="3' . 1' 5 | 7:3 . | 4' . 3' 1' | 7:3 . | 5:1.5 7:.5 3':2 | 1':3 . | 2' 4' 2' 1' | 5:3 .",C="4':1.5 5':.5 4' 3' | 1':3 . | 5':1.5 4':.5 3' 1' | 2':3 . | 3':2 1' 5 | 5:3 . | 4:2 2:2 | 5:3 ."))],
 autre=[L('chant',inst='trompsourd',v=.36,oct_=0,rev=.5,pan=-.15,texte=dict(A="5 3 1:2 | 4:3 . | 5 4 2:2 | 7,:3 . | 5 3 1:2 | 4:2 2:2 | 3 1 5,:2 | 1:3 .",B="5,:1.5 3:.5 1:2 | 7,:3 . | 4, 1 3:2 | 4:3 . | 2:1.5 3:.5 5:2 | 3:3 . | 4 2 1:2 | 2:3 ."))])

theme('monde-11',titre='Au chevet',ton=midi('Bb3'),mode='maj',bpm=70,t60=3.0,sombre=3600,
 accords=dict(A='Bbadd9 Gm9 Ebmaj7 F6 Bbadd9/D Ebmaj7 Cm9 F9sus4',B='Ebmaj7 Dm7 Cm7 Bbadd9 Ebmaj7 F6 Gm9 F9sus4',C='Gm9 Gm9 Ebmaj7 Ebmaj7 Abmaj7 Abmaj7 F9sus4 F7',D='Bbadd9 Bbadd9 Ebmaj7 Ebmaj7 Gm9 Gm9 Ebmaj7 F9sus4'),
 fond=[L('arp',inst='piano',motif='0 1 2 1 3 1 2 1',pas=.5,lo=53,hi=72,v=.3,sec='AB',tenue=1.4,pan=-.1),L('arp',inst='piano',motif='0 . 2 . 3 . . .',pas=.5,lo=53,hi=72,v=.3,sec='CD',tenue=2,dly=.25),L('nappe',inst='celli',lo=46,hi=62,n=2,v=.2,rev=.5,sec='ABC'),L('nappe',lo=53,hi=70,v=.3,coul=620),L('basse',inst='cb',motif='1:0:3.4',v=.26,sec='BC')],
 rythme=[L('batterie',motifs=dict(k='x-......x-......'),pas=.25,v=.26,sec='ABC')],
 chant=[L('chant',inst='piano',v=.6,oct_=12,texte=dict(A="1 5 6 3' | 2':2 1':2 | 5:2 3 5 | 5:3 . | 1 5 6 3' | 5':2 3':2 | 4' 3' 2' 1' | 2':3 .",B="5':1.5 4':.5 3' 1' | 2':2 5:2 | 4' 2' 1' 6 | 5:3 . | 1' 2' 3' 5' | 5':2 3':2 | 3' 2' 1' 6 | 5:3 .",C="6 1' 2' 3' | 5':3 . | 5':1.5 4':.5 3' 1' | 5:3 . | 4' 1' b7:2 | 2':3 . | 1' 2' 4':2 | 2':3 ."))],
 autre=[L('chant',inst='celli',v=.5,rev=.5,pan=.1,texte=dict(A="5:2 3:2 | 2:3 . | 1:2 3:2 | 2:3 . | 5:2 6:2 | 5:3 . | 4:2 2:2 | 1:3 .",B="3:2 5:2 | 6:3 . | 5:2 4:2 | 3:3 . | 3:2 6:2 | 5:3 . | 3 2 1:2 | 2:3 ."))])

theme('monde-12',titre='Désescalade',ton=midi('D4'),mode='maj',bpm=92,t60=2.6,
 accords=dict(A='Dadd9 Bm7 Gmaj9 A6 Dadd9/F# Gmaj9 Em9 A9sus4',B='Gmaj7 A6 F#m7 Bm9 Gmaj7 A6 Dadd9 Dadd9',C='Bm9 Gmaj7 Dadd9 A6 Bm9 Gmaj7 Em9 A9sus4',D='Dadd9 Dadd9 Gmaj9 Gmaj9 Bm9 Bm9 Gmaj9 A9sus4'),
 fond=[L('arp',inst='marimba',motif='0 2 1 3 2 3 1 2',pas=.5,lo=57,hi=78,v=.3,sec='AB',pan=.25),L('arp',inst='harpe',motif='0 1 2 3 . . 2 .',pas=.5,lo=50,hi=74,v=.32,sec='BCD',tenue=1.8),L('nappe',inst='violons',lo=62,hi=79,n=2,v=.16,rev=.5,sec='AC'),L('nappe',lo=54,hi=72,v=.34,coul=850),L('basse',inst='celli',motif='1:0:1.9 5:2:1.8',lo=36,hi=50,v=.26,sec='ABC')],
 rythme=[L('batterie',motifs=dict(k='X.....x.X..x....',b='....x.......x...',x='-.x.-.x.-.x.-.x.'),pas=.25,v=.38,sec='ABC'),L('eclats',inst='glock',nb=6,v=.22,sec='D')],
 chant=[L('chant',inst='piano',v=.54,oct_=12,double=('violons',0,.42),texte=dict(A="1 5 6 3' | 5':2 3' 2' | 3' 2' 7 6 | 5:3 . | 1 5 6 3' | 6':2 5' 3' | 4' 3' 2' 6 | 1':3 .",B="3':1.5 2':.5 1' 6 | 2':2 5:2 | 5' 3' 2' 7 | 2':2 1':2 | 1' 3' 5' 6' | 5':2 3':2 | 2' 1' 6 5 | 1':3 .",C="1' 2' 3' 5' | 3':2 1':2 | 3':1.5 2':.5 1' 5 | 2':3 . | 5' 3' 2' 1' | 6:2 3':2 | 4' 2' 6 4 | 5:3 ."))],
 autre=[L('chant',inst='cor',v=.5,rev=.5,texte=dict(A="5,:2 1:2 | 2:2 3:2 | 3:2 2 1 | 2:3 . | 5:2 3:2 | 2:3 . | 4:2 2:2 | 1:3 .",B="6,:2 1:2 | 2:3 . | 3:2 5:2 | 3:3 . | 6 5 3 1 | 2:3 . | 5, 1 2 3 | 5:3 ."))])

theme('accueil',titre='La paillasse',ton=midi('G4'),mode='maj',bpm=74,t60=3.4,echo=1,
 accords=dict(A='Gadd9 Em9 Cmaj7 D6 Gadd9/B Cmaj7 Am9 D9sus4',B='Em9 Bm7 Cmaj7 Gadd9 Am9 Bm7 Cmaj7 D9sus4',C='Cmaj7 D6 Em9 Em9 Cmaj7 Gadd9/B Am9 D9sus4',D='Gadd9 Gadd9 Cmaj7 Cmaj7 Em9 Em9 Cmaj7 D9sus4'),
 fond=[L('nappe',lo=55,hi=74,v=.42,coul=700,rev=.45),L('nappe',inst='cristal',lo=74,hi=88,n=2,v=.2,rev=.6),L('arp',inst='piano',motif='0 . 2 . 3 . 1 .',pas=.5,lo=55,hi=74,v=.28,tenue=2,dly=.3,sec='ABC'),L('arp',inst='kalimba',motif='1 . . . . 3 . .',pas=.5,lo=62,hi=81,v=.26,tenue=2,dly=.4,sec='CD'),L('basse',inst='sous',motif='1:0:3.4',v=.38)],
 rythme=[L('eclats',inst='carillon',nb=4,lo=79,hi=94,v=.18,sec='ABCD')],
 chant=[L('chant',inst='piano',v=.56,rev=.5,dly=.2,double=('violons',0,.3),texte=dict(A="1:2 5:2 | 6:2 3':2 | 2':2 1' 7 | 5:3 . | 1:2 5:2 | 6:2 5':2 | 4':2 2':2 | 1':3 .",B="3':3 2' | 5:2 7:2 | 6:3 5 | 3:3 . | 4':3 3' | 2':2 5:2 | 3' 2' 1' 6 | 5:3 .",C="5':2 3':2 | 2':2 5':2 | 1':2 6:2 | 5:3 . | 3':2 5':2 | 2':3 . | 4' 2' 1' 6 | 5:3 ."))],
 autre=[L('chant',inst='carillon',v=.4,dly=.35,rev=.6,texte=dict(A="5' . 2' . | 3' . 7 . | 5' . 3' . | 2':3 . | 5' . 2' . | 3' . 1' . | 4' . 1' . | 2':3 .",B="1' . 6 . | 2' . 7 . | 3' . 1' . | 2':3 . | 4' . 2' . | 5' . 2' . | 3' . 5' . | 2':3 ."))])

theme('collection',titre='Le bestiaire',ton=midi('Ab4'),mode='maj',bpm=106,temps=3,swing=0,t60=2.0,echo=1,
 accords=dict(A='Ab6 Ab6 Fm7 Fm7 Dbmaj7 Dbmaj7 Eb9sus4 Eb7 Ab6 Fm7 Bbm7 Eb9sus4',B='Dbmaj7 Cm7 Bbm7 Ab6 Dbmaj7 Cm7 Fm7 Fm7 Bbm7 Eb7 Ab6 Ab6',C='Fm7 Cm7 Dbmaj7 Ab6/C Bbm7 Fm7 Bb9 Eb9sus4 Dbmaj7 Cm7 Bbm7 Eb7',D='Ab6 Ab6 Ab6 Ab6 Dbmaj7 Dbmaj7 Dbmaj7 Dbmaj7 Fm7 Fm7 Dbmaj7 Eb9sus4'),
 fond=[L('arp',inst='harpe',motif='0 2 3',pas=1,lo=56,hi=77,v=.3,sec='AB',tenue=1.8),L('arp',inst='harpe',motif='0 . 2',pas=1,lo=56,hi=77,v=.28,sec='CD',tenue=2),L('nappe',lo=56,hi=74,v=.34,coul=800),L('basse',inst='cellipizz',motif='1:0:1.4',lo=36,hi=50,v=.34,sec='ABC')],
 rythme=[L('batterie',motifs=dict(h='.--'),pas=1,v=.2,sec='ABC')],
 chant=[L('chant',inst='glock',v=.5,oct_=12,dly=.15,double=('psalterion',-12,.6),texte=dict(A="1 5 6 | 3':3 | 1' 6 1' | 5:3 | 4 6 1' | 3':3 | 2' 1' 5 | 2:3 | 1 5 6 | 3' 1' 6 | 4' 2' 6 | 5:3",B="1' 6 4 | 5:3 | 6 4 2 | 3:3 | 3' 1' 6 | 2':3 | 1' 5 3 | 1:3 | 4 6 2' | 2':2 7 | 1':3 | .:3",C="5' 3' 1' | 2':3 | 3' 1' 6 | 5:3 | 4' 2' 1' | 3':3 | 2' #4 6 | 5:3 | 6 1' 3' | 5':3 | 4' 2' 6 | 5:3"))],
 autre=[L('chant',inst='flute',v=.4,texte=dict(A="5 3 1 | 6:3 | 3 1 5 | 3:3 | 3 1 6 | 1':3 | 4 1 5 | 2:3 | 5 3 1 | 5:3 | 2 6 4 | 5:3",B="1:2 3 | 2:3 | 4:2 2 | 1:3 | 5:2 3 | 2:3 | 3:2 1 | 5:3 | 6:2 4 | 2:3 | 3 5 3 | 1:3"))])

theme('sprint',titre='Contre la montre',ton=midi('E4'),mode='dor',bpm=118,t60=1.4,
 accords=dict(A='Em7 Em7 Cmaj7 D6 Em7 G6 Am7 Bm7',B='Cmaj7 D6 Em7 Em7 Cmaj7 D6 Bm7 Bm7',C='Am7 Am7 Em7 Em7 Fmaj7 Fmaj7 Bm7 Bm7',D='Em7 Em7 Cmaj7 Cmaj7 Em7 Em7 Am7 Bm7'),
 fond=[L('arp',inst='marimba',motif='0 2 1 2 3 2 1 2',pas=.5,lo=52,hi=74,v=.34,pan=.2,tenue=.6),L('arp',inst='violonsspic',motif='0 . 1 . 0 . 2 .',pas=.5,lo=55,hi=72,v=.2,sec='BC',pan=-.25,tenue=.4),L('nappe',lo=52,hi=71,v=.3,coul=800),L('basse',inst='cellipizz',motif='1:0:.8 1:1.5:.6 5:3:.7',lo=36,hi=50,v=.42)],
 rythme=[L('batterie',motifs=dict(k='X...x...X...x...',h='..x...x...x...x.',c='-..-..-.-..-..-.',b='....x.......x...'),pas=.25,v=.36)],
 chant=[L('chant',inst='violonspizz',v=.56,oct_=12,double=('marimba',0,.5),texte=dict(A="5:.5 1':.5 3' . 2' | 1':2 . . | 5:.5 1':.5 3' . 5' | 4':2 . . | 5:.5 1':.5 3' . 2' | 5:2 . . | 4:.5 5:.5 1' . 3' | 2':2 . .",B="3':1.5 1':.5 5 . | 2':1.5 4:.5 4 . | 5 1' 2' 3' | 5:2 . . | 3':1.5 5':.5 3' . | 2':1.5 4':.5 2' . | 7 2' 4' 2' | 5:2 . .",C="4' . 3' . | 1':2 . . | 5' . 3' . | 2':2 . . | 4' . 1' . | 4:2 . . | 2' 4' 5' 4' | 2':2 . ."))],
 autre=[L('chant',inst='bassonst',v=.5,oct_=-12,pan=-.15,texte=dict(A="1 . 5 . | 3 . 5 . | 3 . 5 . | 2 . 4 . | 1 . 5 . | 3 . 5 . | 4 . 3 . | 2:2 . .",B="5:2 3:2 | 4:2 2:2 | 5:2 2:2 | 1:2 . . | 5:2 1:2 | 2:2 4:2 | 5:2 4:2 | 2:2 . ."))])

for k,nb in (('monde-03',5),('monde-07',4),('monde-11',4),('collection',6),('monde-01',4),('monde-04',4),('monde-06',5),('monde-10',3),('monde-09',4),('monde-02',4)): TH[k]['rythme'].append(L('eclats',inst={'monde-10':'vibra','monde-07':'psalterion','monde-02':'vibra','monde-11':'carillon'}.get(k,'glock'),nb=nb,lo=74 if k in('monde-10','monde-02','monde-07') else 79,hi=88 if k in('monde-10','monde-02','monde-07') else 96,v={'monde-10':.06,'monde-02':.06,'monde-07':.2}.get(k,.24),sec='D'))
