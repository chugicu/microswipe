"""Huit musiques pour les mondes 13 à 20, même forme que les douze premières : trois couplets (A, B, C), une respiration (D), un refrain (E), un pont (F).
Aucune percussion : l'élan vient des arpèges, des archets et de la basse. Chaque couplet A cite « la question », 1 5 6 3' 2'."""
from studio import midi
from themes import TH, L
def monde(n,titre,ton,mode,bpm,accords,chant,autre,fond,rythme,c,a,**k):
    """`c` et `a` reçoivent les textes des deux mélodies et rendent leurs couches"""
    TH[f'monde-{n}']=dict(cle=f'monde-{n}',titre=titre,ton=midi(ton),mode=mode,bpm=bpm,accords=accords,fond=fond,rythme=rythme,chant=c(chant),autre=a({k_:v for k_,v in autre.items()},dict(E=chant['E'])),**k)
sans=lambda t,x:{k:v for k,v in t.items() if k not in x}
ne=lambda t,x:{k:v for k,v in t.items() if k in x}

# 13 : large houle à six temps, harpe, flûte et cor
monde(13,'Grand large','D4','maj',168,dict(A='Dadd9 A/C# Bm7 Gmaj7 Dadd9 F#m7 Gmaj7 A7sus4',B='Bm7 F#m7 Gmaj7 Dadd9 Em9 A7sus4 Dadd9 Dadd9',C='Gmaj7 A6 F#m7 Bm9 Em9 Gmaj7 A7sus4 A7',D='Dadd9 Dadd9 Gmaj7 Gmaj7 Bm9 Bm9 Gmaj7 A7sus4',E='Gmaj7 A6 Bm9 F#m7 Gmaj7 A6 Dadd9 Dadd9',F='Em9 Em9 F#m7 F#m7 Gmaj7 Gmaj7 A9sus4 A7'),
 dict(A="1:2 5 6:2 3' | 2':3 5:3 | 1':2 7 6:2 5 | 6:3 .:3 | 1:2 5 6:2 3' | 5':3 3':3 | 4':2 3' 1':2 6 | 2':3 .:3",
  B="3':2 1' 6:2 1' | 3':3 5:3 | 4':2 3' 1':2 6 | 3':3 .:3 | 2':2 4' 6':2 4' | 5':2 4' 2':2 5 | 1':2 2' 3':2 5' | 3':3 .:3",
  C="6:2 1' 3':2 1' | 2':3 5:3 | 3':2 2' 5:2 3 | 1':3 6:3 | 4':2 2' 6:2 2' | 3':3 1':3 | 2':2 4' 5':2 4' | 2':3 .:3",
  E="3':2 5' 6':2 5' | 5':2 3' 2':3 | 6':2 5' 3':2 1' | 5:3 3':3 | 4':2 6' 1'':2 6' | 5':2 6' 5':2 2' | 3':2 2' 1':2 5 | 1':3 .:3",
  F="4':3 2':3 | 6:3 .:3 | 5':3 3':3 | 7:3 .:3 | 3':3 1':3 | 6:3 3':3 | 5':3 4':3 | 2':3 .:3"),
 dict(A="3':3 5':3 | 2':3 5':3 | 3':2 2' 1':3 | 6:3 .:3 | 5':3 3':3 | 5':2 3' 2':3 | 1':2 2' 3':3 | 2':3 .:3",B="6':3 3':3 | 5':3 2':3 | 4':2 3' 1':3 | 5':3 .:3 | 6':3 4':3 | 2':3 5':3 | 3':2 2' 1':3 | 5:3 .:3"),
 [L('arp',inst='harpe',motif='0 1 2 3 2 1',pas=1,lo=50,hi=74,v=.38,tenue=2.2,sauf='D'),L('arp',inst='harpe',motif='0 . 2 . 3 .',pas=1,lo=50,hi=76,v=.34,tenue=3,sec='D'),L('arp',inst='steinway',motif='3 . . 1 . .',pas=1,lo=57,hi=78,v=.3,dly=.25,sec='BCDEF',pan=-.25),L('nappe',lo=54,hi=72,v=.28),L('basse',inst='cellipizz',motif='1:0:2 5:3:2',lo=36,hi=50,v=.44,sauf='D'),L('basse',inst='cb',motif='1:0:5.6',v=.22,sec='CEF')],
 [L('gliss',t=42,duree=5,sec='BF',v=.28),L('eclats',inst='celesta',nb=5,lo=74,hi=93,v=.3,sec='D')],
 lambda t:[L('chant',inst='flute',v=.5,oct_=12,rev=.38,texte=sans(t,'E')),L('chant',inst='violons',v=.48,rev=.4,texte=ne(t,'E'),double=('flute',12,.4)),L('contre',inst='cor',lo=54,hi=69,sec='EF',v=.4),L('contre',inst='celli',lo=48,hi=64,sec='BE',v=.36,pan=.25),L('arp',inst='violonsspic',motif='0 1 2 1 2 1',pas=1,lo=62,hi=81,v=.26,tenue=.6,sec='E',pan=.3)],
 lambda t,e:[L('chant',inst='clar',v=.5,rev=.35,pan=.1,texte=t),L('chant',inst='cor',v=.52,oct_=-12,rev=.42,texte=e,double=('steinway',12,.6)),L('contre',inst='violons',sec='BE',v=.34)],t60=2.6,echo=1.5,temps=6)

# 14 : patio tiède, luth et piano électrique
monde(14,'Le patio','E4','maj',112,dict(A='Emaj7 C#m7 F#m9 B9sus4 Emaj7 G#m7 F#m9 B9sus4',B='C#m7 G#m7 Amaj7 Emaj7 F#m9 B9sus4 Emaj7 Emaj7',C='Amaj7 G#m7 F#m9 Emaj7 Amaj7 G#m7 C9 B9sus4',D='Emaj7 Emaj7 Amaj7 Amaj7 Emaj7 Emaj7 F#m9 B9sus4',E='Amaj7 B6 G#m7 C#m9 Amaj7 B6 Emaj7 Emaj7',F='F#m9 F#m9 G#m7 G#m7 Amaj7 Amaj7 B9sus4 B9sus4'),
 dict(A="1:.5 5 6:.5 3':2 | 2':1.5 1':.5 5:2 | 6:1.5 1':.5 2' 4' | 2':3 . | 1:.5 5 6:.5 3':2 | 5':1.5 3':.5 2':2 | 1' 6 4 6 | 2':3 .",
  B="3':1.5 5':.5 3' 1' | 2':2 7:2 | 1':1.5 3':.5 1' 6 | 5:3 . | 4':1.5 6':.5 4' 2' | 1':1.5 2':.5 4':2 | 3':1.5 2':.5 1' 5 | 3':3 .",
  C="1':2 3':2 | 2':1.5 7:.5 5:2 | 6:2 1':2 | 3':3 . | 1':1.5 6:.5 1' 3' | 5':2 2':2 | 1':1.5 b6:.5 1' b3' | 2':3 .",
  E="3':.5 3' 1':.5 6 1' | 2':1.5 5':.5 2':2 | 5':.5 5' 3':.5 2' 7 | 1':3 . | 3':.5 3' 5':.5 6' 3' | 5':1.5 4':.5 2':2 | 3' 2' 1' 5 | 1':3 .",
  F="4' . 2' . | 6:3 . | 5' . 3'... | 7:3 . | 6' . 3' . | 1':3 . | 2' 4' 6' 4' | 5':3 .".replace("3'...","2' .")),
 dict(A="5':1.5 3':.5 1':2 | 3':3 . | 4':1.5 2':.5 6:2 | 1':3 . | 5':1.5 3':.5 1':2 | 2':2 7:2 | 6 1' 2':2 | 4':3 .",B="1' 3' 5':2 | 2':3 . | 3' 1' 6:2 | 3':3 . | 2' 4' 6':2 | 4':2 2':2 | 5':1.5 3':.5 2' 1' | 5:3 ."),
 [L('accords',inst='luth',rythme='0:.9 1.5:.9 3:.8',lo=52,hi=71,n=4,v=.3,egrene=.018,pan=-.25,sauf='D'),L('accords',inst='luth',rythme='0:3',lo=52,hi=71,n=4,v=.3,egrene=.09,pan=-.25,sec='D'),L('accords',inst='rhodes',rythme='0:3.6',lo=56,hi=75,n=4,v=.34,egrene=.03,pan=.2),L('basse',inst='cbpizz',motif='1:0:1.3 5:1.5:.4 5:2:1.3 1:3.5:.4',v=.46,sauf='D'),L('nappe',lo=54,hi=71,v=.2)],
 [L('gliss',t=28,duree=2.5,sec='CF',v=.24),L('eclats',inst='celesta',nb=5,lo=73,hi=90,v=.28,sec='D')],
 lambda t:[L('chant',inst='flute',v=.48,rev=.28,texte=sans(t,'E')),L('chant',inst='steinway',v=.6,oct_=12,texte=ne(t,'E'),double=('flute',0,.55)),L('contre',inst='violons',sec='EF',v=.28),L('gratte',inst='harpe',sec='E',v=.24,rythme='.5 2 2.5 3.5',lo=61,hi=83)],
 lambda t,e:[L('chant',inst='clar',v=.48,rev=.26,pan=.12,texte=t),L('chant',inst='trompsourd',v=.4,texte=e,pan=-.1,double=('luth',0,.7)),L('contre',inst='altos',lo=58,hi=74,sec='E',v=.28)],t60=1.7,echo=.75)

# 15 : neige, célesta, voix et piano feutré
monde(15,'Première neige','C#4','min',72,dict(A='C#m9 Amaj7 Eadd9 B6 C#m9 Amaj7 F#m9 G#7sus4',B='Amaj7 Eadd9 B6 C#m7 Amaj7 Eadd9 F#m9 G#7sus4',C='F#m9 C#m7 Amaj7 Eadd9 F#m9 C#m7 D#m7b5 G#7',D='C#m9 C#m9 Amaj7 Amaj7 Eadd9 Eadd9 Amaj7 G#7sus4',E='Amaj7 B6 C#m9 Eadd9/G# Amaj7 B6 C#m9 C#m9',F='F#m9 F#m9 G#m7 G#m7 Amaj7 Amaj7 G#7sus4 G#7'),
 dict(A="1:1.5 5:.5 6:.5 3':1.5 | 2':1.5 1':.5 5:2 | 3':2 5':2 | 4':1.5 2':.5 7:2 | 1:1.5 5:.5 6:.5 3':1.5 | 5':2 3':2 | 4' 3' 1' 6 | 5:3 .",
  B="5':1.5 4':.5 3':2 | 3':1.5 2':.5 7:2 | 4':1.5 2':.5 7:2 | 1':3 . | 3':1.5 5':.5 1'':2 | 7':1.5 5':.5 3':2 | 4':1.5 3':.5 1':2 | 2':3 .",
  C="4':2 1':2 | 3':1.5 2':.5 1':2 | 5 1' 3' 5' | 4':2 3':2 | 6':1.5 5':.5 4':2 | 5':1.5 3':.5 1':2 | 4' 2' 1' 6 | 2':2 #7:2",
  E="3':1.5 5':.5 3' 1' | 4':2 2' 7 | 3':1.5 5':.5 7' 5' | 5':1.5 4':.5 3':2 | 1'' 7' 5' 3' | 4':1.5 5':.5 4' 2' | 3' 2' 1' 5 | 1':3 .",
  F="4 . 6 1' | 3':3 . | 5 . 7 2' | 4':3 . | 3' . 1' 5 | 3':3 . | 4':2 1':2 | #7:3 ."),
 dict(A="5' . 3' . | 5':3 . | 3' . 5 . | 4':3 . | 5' . 3' . | 1'':3 . | 6' . 4' . | 5':3 .",B="3':3 . | 3':2 5':2 | 2':3 . | 3':2 5':2 | 1':3 . | 5':2 7':2 | 6':2 4':2 | 5':3 ."),
 [L('arp',inst='feutre',motif='0 . 2 1 3 . 2 .',pas=.5,lo=56,hi=76,v=.32,dly=.25,sauf='D'),L('arp',inst='celesta',motif='3 . . . 2 . . .',pas=.5,lo=68,hi=88,v=.42,dly=.35,rev=.5,sec='ACD'),L('nappe',inst='choeur',lo=56,hi=73,v=.32,rev=.6),L('nappe',lo=49,hi=66,v=.24),L('nappe',inst='voile',lo=73,hi=87,n=2,v=.4,rev=.6,sec='BDF'),L('basse',inst='cb',motif='1:0:3.6',v=.26,sauf='D')],
 [L('gliss',t=27,duree=4,sec='BF',v=.24,lo=61,hi=97),L('eclats',inst='celesta',nb=9,lo=78,hi=99,v=.3,sec='D',dly=.35),L('eclats',inst='glock',nb=3,lo=85,hi=99,v=.14,sec='CF')],
 lambda t:[L('chant',inst='steinway',v=.58,oct_=12,rev=.42,texte=sans(t,'E'),double=('celesta',12,.5)),L('chant',inst='violons',v=.46,rev=.45,texte=ne(t,'E'),double=('celesta',12,.9)),L('contre',inst='celli',lo=45,hi=61,sec='BEF',v=.4,pan=.25),L('contre',inst='altos',lo=57,hi=73,sec='CE',v=.3,pan=-.3)],
 lambda t,e:[L('chant',inst='celesta',v=.78,rev=.5,dly=.25,texte=t),L('chant',inst='hautbois',v=.42,rev=.42,texte=e,double=('celli',-12,.8)),L('contre',inst='violons',sec='BE',v=.32)],t60=3.6,echo=1,sombre=5200)

# 16 : bibliothèque malicieuse, pizzicati, clarinette et basson
monde(16,'Les archives','G4','dor',118,dict(A='Gm7 C9 Gm7 C9 Ebmaj7 Dm7 Gm7 D7',B='Bbmaj7 F Gm7 Dm7 Ebmaj7 Bb C9 D7',C='Cm7 Gm7 Cm7 Gm7 Am7b5 D7 Gm7 D7sus4',D='Gm7 Gm7 C9 C9 Gm7 Gm7 Ebmaj7 D7',E='Ebmaj7 F6 Gm7 Bb Ebmaj7 F6 Gm7 Gm7',F='Cm7 Cm7 Dm7 Dm7 Ebmaj7 Ebmaj7 D7sus4 D7'),
 dict(A="1:.5 5:.5 6:.5 3':.5 2' . | 1':.5 6:.5 5 2 . | 1:.5 5:.5 6:.5 3':.5 5' . | 4':.5 3':.5 1' 6 . | 5':.5 3':.5 1' b6 . | 4':.5 2':.5 7 5 . | 3':.5 2':.5 1' 5 3 | 2:2 . .",
  B="3':1.5 5':.5 3' 5 | 2':2 7:2 | 1':1.5 3':.5 5' 3' | 4':2 2':2 | 3':1.5 1':.5 5 3 | 3':2 5:2 | 4':.5 3':.5 1' 6 1' | 2':2 #7:2",
  C="4':1.5 3':.5 1':2 | 5:.5 1':.5 3' 2' . | 4':1.5 b6':.5 5' 3' | 5':2 1':2 | 4' b6' 4' 2' | #7:.5 2':.5 5' 4' . | 3' 2' 1' 5 | 1':2 5:2",
  E="5':.5 5':.5 3' 1' 3' | 4':1.5 2':.5 7:2 | 3':.5 4':.5 5' 3' 1' | 5:2 3':2 | 5':.5 5':.5 3' 5' 1'' | 7':1.5 5':.5 4' 2' | 3' 2' 1' 5 | 1':2 . .",
  F="4' . 1' . | 3':3 . | 5' . 2' . | 4':3 . | 3' . 1' 5 | 3':3 . | 5' 4' 2' 1' | 2':3 ."),
 dict(A="3' . 1' . | 6 . 5 . | 3' . 5' . | 4' . 3' . | 1' . 5 . | 7 . 2' . | 1':.5 2':.5 3' 1' . | #7:2 . .",B="5':2 3':2 | 4':2 2':2 | 5':2 1':2 | 2':2 7:2 | 1':2 3':2 | 5 . 7 . | 6 1' 4' 3' | 2':2 #7:2"),
 [L('arp',inst='altospizz',motif='. 1 . 2 . 1 . 3',pas=.5,lo=57,hi=75,v=.4,tenue=.5,pan=.25),L('basse',inst='cbpizz',motif='1:0:.9 5:2:.9',v=.5,sauf='D'),L('basse',inst='cellipizz',motif='1:0:1.5',lo=36,hi=50,v=.42,sec='DEF'),L('accords',inst='steinway',rythme='.5:.3 2.5:.3',lo=58,hi=74,v=.26,sec='BCEF',pan=-.2),L('nappe',lo=55,hi=71,v=.2)],
 [L('gliss',t=29,duree=2,sens=-1,sec='CF',v=.2),L('eclats',inst='celesta',nb=6,lo=74,hi=94,v=.3,sec='D')],
 lambda t:[L('chant',inst='clarst',v=.58,rev=.22,texte=ne(t,'A'),double=('violonspizz',12,.7)),L('chant',inst='clar',v=.5,rev=.28,texte=ne(t,'BCF')),L('chant',inst='violonspizz',v=.62,texte=ne(t,'E'),double=('celesta',0,.9)),L('chant',inst='clar',v=.4,oct_=-12,texte=ne(t,'E'),pan=.25),L('contre',inst='violons',sec='EF',v=.28)],
 lambda t,e:[L('chant',inst='bassonst',v=.56,oct_=-12,rev=.22,pan=.12,texte=ne(t,'A')),L('chant',inst='basson',v=.5,oct_=-12,pan=.12,texte=ne(t,'B')),L('chant',inst='steinway',v=.6,texte=e,double=('bassonst',-12,.7)),L('arp',inst='violonspizz',motif='0 1 2 1',pas=.5,lo=66,hi=84,v=.32,tenue=.4,sec='E',pan=-.3)],t60=1.5,echo=.75,swing=.2)

# 17 : paysage qui défile, piano et archets répétés
monde(17,'Train de nuit','E4','min',124,dict(A='Em9 Em9 Cmaj7 Cmaj7 Gadd9 Gadd9 D6 D6',B='Cmaj7 D6 Em9 Em9 Cmaj7 D6 Gadd9 B7sus4',C='Am9 Am9 Em9 Em9 Cmaj7 Cmaj7 B7sus4 B7',D='Em9 Em9 Em9 Em9 Cmaj7 Cmaj7 Cmaj7 D6',E='Cmaj7 D6 Em9 Gadd9/B Cmaj7 D6 Em9 Em9',F='Am9 Am9 Bm7 Bm7 Cmaj7 Cmaj7 D6 B7'),
 dict(A="1 5 6:.5 3':1.5 | 2':3 . | 3':1.5 2':.5 1' 5 | 3:3 . | 3':1.5 4':.5 5' 3' | 2':3 . | 4':1.5 3':.5 2' 7 | 5:3 .",
  B="1':1.5 3':.5 5':2 | 4':1.5 2':.5 7:2 | 3':1.5 2':.5 1':2 | 5:3 . | 3':1.5 5':.5 1'':2 | 7':1.5 4':.5 2':2 | 3' 4' 5':2 | 4':3 .",
  C="4':2 1':2 | 3':3 . | 5 1' 2' 3' | 5':3 . | 3':2 1':2 | 5:2 3':2 | 4':2 2':2 | #7:3 .",
  E="5':1.5 3':.5 1' 3' | 4':2 7':2 | 5':1.5 4':.5 3' 2' | 5':2 3':2 | 5':1.5 3':.5 1'' 5' | 7':1.5 4':.5 2':2 | 3' 2' 1' 5 | 1':3 .",
  F="4' . 3' . | 1':3 . | 5' . 4' . | 2':3 . | 3' . 5' . | 1'':3 . | 7' 5' 4' 2' | #7:3 ."),
 dict(A="5':4 | 2':3 . | 5':4 | 3':3 . | 5' 4' 3':2 | 5:3 . | 4' 5' 7':2 | 4':3 .",B="3':2 5':2 | 4':2 2':2 | 5':2 3':2 | 2':3 . | 1'':2 5':2 | 4':2 7':2 | 5':2 3':2 | 2':3 ."),
 [L('arp',inst='steinway',motif='0 2 1 2 3 2 1 2',pas=.5,lo=55,hi=76,v=.32,pan=-.1,sec='ABCE'),L('arp',inst='steinway',motif='0 . 2 . 3 . 2 .',pas=.5,lo=55,hi=76,v=.32,dly=.2,sec='DF'),L('arp',inst='cellispic',motif='0 0 1 0',pas=.5,lo=43,hi=60,v=.26,tenue=.4,sec='BCE',pan=.25),L('nappe',lo=52,hi=71,v=.26),L('basse',inst='cb',motif='1:0:3.7',v=.26,sauf='D'),L('basse',inst='cellipizz',motif='1:0:1.4 1:2.5:1',lo=36,hi=50,v=.38,sec='ABCE')],
 [L('eclats',inst='celesta',nb=5,lo=74,hi=92,v=.28,sec='D'),L('arp',inst='violonsspic',motif='0 1 2 1',pas=.5,lo=64,hi=81,v=.24,tenue=.4,sec='C',pan=.3)],
 lambda t:[L('chant',inst='celli',v=.54,rev=.38,texte=ne(t,'AC')),L('chant',inst='violons',v=.46,rev=.4,texte=ne(t,'BF')),L('chant',inst='violons',v=.5,oct_=12,rev=.4,texte=ne(t,'E'),double=('celli',-12,.8)),L('contre',inst='cor',lo=52,hi=67,sec='EF',v=.38),L('arp',inst='violonsspic',motif='0 1 2 3 2 1 2 1',pas=.25,lo=64,hi=83,v=.24,tenue=.3,sec='E',pan=-.3)],
 lambda t,e:[L('chant',inst='clar',v=.46,rev=.38,pan=.1,texte=t),L('chant',inst='steinway',v=.64,oct_=12,texte=e,double=('steinway',-12,.8)),L('contre',inst='violons',sec='E',v=.36,oct2='altos')],t60=2.3,echo=.75)

# 18 : lumière de vitrail, trois temps lents, voix et cor
monde(18,'Vitrail','F4','maj',92,dict(A='Fadd9 Fadd9 C/E C/E Dm9 Dm9 Bbmaj7 Bbmaj7 Fadd9 Am7 Bbmaj7 C7sus4',B='Dm9 Am7 Bbmaj7 Fadd9 Dm9 Am7 Gm9 C7sus4 Bbmaj7 C7sus4 Fadd9 Fadd9',C='Dbmaj7 Dbmaj7 Ab/C Ab/C Bbm7 Bbm7 C7sus4 C7sus4 Dbmaj7 Ebadd9 Fadd9 Fadd9',D='Fadd9 Fadd9 Fadd9 Fadd9 Bbmaj7 Bbmaj7 Bbmaj7 Bbmaj7 Dm9 Dm9 Bbmaj7 C7sus4',E='Bbmaj7 C Dm9 Dm9 Bbmaj7 C Fadd9 Fadd9 Gm9 Am7 Bbmaj7 C7sus4',F='Gm9 Gm9 Am7 Am7 Bbmaj7 Bbmaj7 C C Dbmaj7 Dbmaj7 Ebadd9 C7sus4'),
 dict(A="1 5 6 | 3':3 | 2':2 7 | 5:3 | 6 1' 3' | 5':2 3' | 4':2 3' | 1':3 | 1 5 6 | 3':2 5' | 4' 3' 1' | 2':3",
  B="6':2 5' | 3':3 | 4':2 6' | 5':3 | 6' 5' 3' | 5':2 3' | 2' 4' 6' | 5':3 | 4':2 6' | 5':2 4' | 3':3 | 1':3",
  C="1':2 b3' | 5':3 | b3':2 5 | b7:3 | 4':2 b3' | 1':3 | 5' 4' 2' | 4':3 | 1' b3' 5' | b7':2 4' | 5':2 3' | 1':3",
  E="3':2 4' | 5':2 2' | 6' 5' 3' | 1':3 | 4' 6' 1'' | 7':2 5' | 5':2 3' | 3':3 | 2' 4' 6' | 5':2 3' | 4' 3' 1' | 2':3",
  F="4':2 2' | 6:3 | 5':2 3' | 7:3 | 6':2 4' | 1':3 | 5':2 2' | 7:3 | 1' b3' 5' | b6':3 | 4':2 2' | 5':3"),
 dict(A="3':3 | 5':3 | 5':2 2' | 7:3 | 3':2 1' | 6:3 | 6':2 4' | 3':3 | 5':3 | 3':2 7 | 1' 3' 4' | 5':3",B="1':3 | 3':2 7 | 6:2 1' | 3':3 | 1'':3 | 7':2 5' | 6':2 4' | 2':3 | 6' 4' 3' | 2':2 5 | 1':2 3' | 5':3"),
 [L('nappe',inst='choeur',lo=53,hi=72,n=3,v=.36,rev=.6),L('arp',inst='harpe',motif='0 1 2 3 2 1',pas=.5,lo=53,hi=77,v=.32,tenue=1.8,sec='BCE'),L('arp',inst='harpe',motif='0 . 2 . 3 .',pas=.5,lo=53,hi=77,v=.32,tenue=2.4,sec='ADF'),L('nappe',inst='altos',lo=53,hi=69,v=.18,rev=.55,sec='CEF'),L('nappe',lo=48,hi=65,v=.24),L('basse',inst='cb',motif='1:0:2.8',v=.28,sauf='D')],
 [L('gliss',t=32,duree=3,sec='BF',v=.26,lo=60,hi=96),L('eclats',inst='carillon',nb=5,lo=77,hi=93,v=.2,sec='D'),L('eclats',inst='celesta',nb=4,lo=77,hi=96,v=.26,sec='DC')],
 lambda t:[L('chant',inst='hautbois',v=.44,rev=.45,texte=ne(t,'AC')),L('chant',inst='violons',v=.44,rev=.48,texte=ne(t,'BF')),L('chant',inst='violons',v=.5,oct_=0,rev=.48,texte=ne(t,'E'),double=('flute',12,.4)),L('contre',inst='celli',lo=46,hi=62,sec='BCEF',v=.4,pan=.25),L('contre',inst='cor',lo=53,hi=69,sec='E',v=.44)],
 lambda t,e:[L('chant',inst='cor',v=.5,oct_=-12,rev=.48,texte=t),L('chant',inst='steinway',v=.62,oct_=12,rev=.4,texte=e,double=('celesta',12,.6)),L('contre',inst='violons',sec='BE',v=.36,oct2='altos')],t60=4.,echo=1,sombre=4800,temps=3)

# 19 : danse de village à six temps, flûte à bec, psaltérion et archets
monde(19,'Jour de marché','D4','mix',188,dict(A='D C G D D C Em7 A',B='G D/F# C G G D/F# Em7 A7sus4',C='Bm7 G D A7sus4 Bm7 G C A7sus4',D='D D G G D D C A7sus4',E='G A D Bm7 G A D D',F='Em7 Em7 Bm7 Bm7 C C A7sus4 A7sus4'),
 dict(A="1:2 5 6:2 3' | 2':2 1' 7:3 | 6:2 1' 4':2 3' | 1':3 5:3 | 1:2 5 6:2 3' | 4':2 3' 2':3 | 2':2 4' 6':2 4' | 5':3 2':3",
  B="4':2 6' 4':2 1' | 3':2 5' 3':2 1' | 2':2 4' 2':2 7 | 6:2 1' 4':3 | 6':2 4' 6':2 1'' | 5':2 3' 5':2 1'' | 6':2 4' 2':2 4' | 5':3 .:3",
  C="3':3 1':3 | 6:2 1' 4':3 | 3':2 2' 1':2 5 | 2':3 .:3 | 6':3 3':3 | 4':2 3' 1':2 6 | 7:2 2' 4':2 2' | 5':3 .:3",
  E="4':2 4' 6':2 4' | 5':2 2' 5':3 | 3':2 5' 1'':2 5' | 6':3 3':3 | 4':2 4' 6':2 1'' | 2'':2 5' 2':3 | 3':2 5' 3':2 2' | 1':3 .:3",
  F="4':3 2':3 | 6:3 .:3 | 5':3 3':3 | 1':3 .:3 | 4':3 2':3 | 7:3 2':3 | 5':2 4' 2':2 4' | 5':3 .:3"),
 dict(A="3':2 1' 5:3 | 4':2 2' 7:3 | 4':2 3' 1':3 | 5':3 .:3 | 3':2 1' 5:3 | 2':2 4' 7':3 | 6':2 4' 2':3 | 5:3 .:3",B="6':3 4':3 | 5':3 3':3 | 4':2 2' 7:3 | 1':3 .:3 | 4':3 6':3 | 3':3 5':3 | 4':2 2' 6:3 | 2':3 .:3"),
 [L('arp',inst='psalterion',motif='0 2 1 3 2 1',pas=1,lo=57,hi=78,v=.3,tenue=1.6,pan=-.25,sauf='D'),L('arp',inst='psalterion',motif='0 . 2 3 . 1',pas=1,lo=57,hi=78,v=.3,tenue=2.4,pan=-.25,sec='D'),L('accords',inst='luth',rythme='0:1.6 3:1.6',lo=52,hi=71,n=3,v=.3,egrene=.014,pan=.25,sec='BCEF'),L('basse',inst='cellipizz',motif='1:0:2 5:3:2',lo=36,hi=50,v=.46,sauf='D'),L('nappe',lo=54,hi=71,v=.2)],
 [L('eclats',inst='harpe',nb=6,lo=69,hi=86,v=.26,sec='D'),L('accords',inst='altospizz',rythme='2:.5 5:.5',lo=57,hi=74,v=.34,sec='AB',pan=.2)],
 lambda t:[L('chant',inst='flbec',v=.52,oct_=12,rev=.24,texte=sans(t,'EF'),double=('violonspizz',0,.45)),L('chant',inst='violons',v=.46,rev=.32,texte=ne(t,'E'),double=('flbec',12,.55)),L('chant',inst='clar',v=.48,rev=.3,texte=ne(t,'F')),L('arp',inst='cellispic',motif='0 1 1 2 1 1',pas=1,lo=45,hi=62,v=.36,tenue=.6,sec='E'),L('contre',inst='altos',lo=57,hi=73,sec='EF',v=.32,pan=-.3)],
 lambda t,e:[L('chant',inst='clar',v=.5,rev=.26,pan=.12,texte=t),L('chant',inst='flutest',v=.56,oct_=12,texte=e,double=('psalterion',0,.7)),L('contre',inst='celli',lo=48,hi=64,sec='BE',v=.38),L('accords',inst='violonspizz',rythme='2:.5 5:.5',lo=66,hi=83,v=.32,sec='E',pan=-.3)],t60=1.6,echo=1.5,temps=6)

# 20 : lever du jour, tout l'orchestre
monde(20,'Lever du jour','C#4','maj',92,dict(A='Dbadd9 Ab/C Bbm7 Gbmaj7 Dbadd9 Fm7 Gbmaj7 Ab7sus4',B='Bbm7 Fm7 Gbmaj7 Dbadd9 Ebm9 Ab7sus4 Dbadd9 Dbadd9',C='Gbmaj7 Ab6 Fm7 Bbm9 Ebm9 Gbmaj7 Ab7sus4 Ab',D='Dbadd9 Dbadd9 Gbmaj7 Gbmaj7 Bbm9 Bbm9 Gbmaj7 Ab7sus4',E='Gbmaj7 Ab6 Bbm9 Dbadd9/F Gbmaj7 Ab6 Dbadd9 Dbadd9',F='Ebm9 Ebm9 Fm7 Fm7 Gbmaj7 Gbmaj7 Ab7sus4 Ab7sus4'),
 dict(A="1 5 6 3' | 2':2 5:2 | 1':1.5 2':.5 3' 1' | 6:3 . | 1 5 6 3' | 5':2 3':2 | 4':1.5 3':.5 1' 6 | 2':3 .",
  B="3':1.5 5':.5 6':2 | 5':1.5 3':.5 7:2 | 1':1.5 3':.5 4':2 | 3':3 . | 2':1.5 4':.5 6':2 | 5':1.5 4':.5 2':2 | 3' 2' 1' 5 | 1':3 .",
  C="6 1' 3' 1' | 2':2 5':2 | 3':1.5 2':.5 7 5 | 1':3 . | 2' 4' 6' 4' | 3':2 1':2 | 4':2 2':2 | 7:2 2':2",
  E="3':1.5 4':.5 6' 1'' | 7':1.5 5':.5 5':2 | 6' 5' 3' 5' | 5':1.5 3':.5 1':2 | 3':1.5 4':.5 6' 3'' | 2'':1.5 1'':.5 7' 5' | 3' 5' 1'':2 | 1'':3 .",
  F="4' . 2' . | 6:3 . | 5' . 3' . | 7:3 . | 6' . 4' . | 3':3 . | 2' 4' 5' 4' | 5':3 ."),
 dict(A="3':2 5':2 | 5':2 2':2 | 3':2 1':2 | 1':3 . | 5':2 3':2 | 3' 2' 7:2 | 6 1' 3':2 | 5:3 .",B="1':2 3':2 | 5:2 7:2 | 6:2 1':2 | 5:3 . | 4':2 2':2 | 2':2 5':2 | 1' 3' 5':2 | 3':3 ."),
 [L('arp',inst='steinway',motif='0 2 1 3 2 3 1 2',pas=.5,lo=53,hi=75,v=.31,pan=-.1,sec='ABE'),L('arp',inst='steinway',motif='0 . 2 . 3 . 1 .',pas=.5,lo=53,hi=75,v=.31,dly=.2,sec='CDF'),L('arp',inst='harpe',motif='. 1 . 2 . 3 . 2',pas=.5,lo=56,hi=80,v=.3,tenue=1.8,sec='BCEF',pan=.3),L('nappe',lo=53,hi=72,v=.28),L('nappe',inst='choeur',lo=56,hi=72,v=.22,rev=.55,sec='CDF'),L('basse',inst='cb',motif='1:0:3.7',v=.28,sauf='D'),L('basse',inst='steinway',motif='1:0:3.6',lo=29,hi=45,v=.34,sec='BCE')],
 [L('gliss',t=29,duree=3,sec='BF',v=.3,lo=61,hi=97),L('eclats',inst='celesta',nb=6,lo=77,hi=97,v=.3,sec='D')],
 lambda t:[L('chant',inst='steinway',v=.62,oct_=12,rev=.32,texte=ne(t,'AC')),L('chant',inst='celli',v=.54,rev=.4,oct_=-12,texte=ne(t,'BF'),double=('violons',12,.55)),L('chant',inst='violons',v=.54,rev=.42,texte=ne(t,'E'),double=('cor',-12,.75)),L('contre',inst='violons',sec='CF',v=.32),L('contre',inst='tromb',lo=49,hi=63,sec='E',v=.34),L('contre',inst='celli',lo=46,hi=62,sec='CE',v=.38,pan=.25),L('arp',inst='violonsspic',motif='0 1 2 1',pas=.5,lo=65,hi=84,v=.24,tenue=.4,sec='E',pan=.3)],
 lambda t,e:[L('chant',inst='cor',v=.52,rev=.42,texte=t),L('chant',inst='flute',v=.5,rev=.38,texte=e,double=('steinway',0,.9)),L('contre',inst='violons',sec='BE',v=.38,oct2='altos'),L('contre',inst='celli',lo=46,hi=62,sec='E',v=.38)],t60=2.8,echo=1)
