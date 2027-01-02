"""Deuxième version des boss : un pont (D) à chacun, cuivres soutenus par les cordes."""
from boss import B
from themes import L
D={ # accords, mélodie du pont
'01':('Fm6 Cm G7 Cm Ab6 Fm6 G7 G7',"4' 2' 4' 6' | 5':2 1':2 | 2' 7 5 2' | 3':2 . . | 1' 6 3 6 | 4' 1' 6 4 | 5 7 2' 4' | 5':2 . ."),
'02':('Gm C F Bb Gm Em7b5 A7 A7',"4':.5 4':.5 6' 4' 1' | 2':1.5 4':.5 7':2 | 5' 3' 7 3' | 6:2 1' 3' | 4' 6' 4' 1' | 2' 4' 6' 4' | 5' #7' 5' 2' | 5':2 . ."),
'03':('G D Am Em C G Am Bm',"5':2 5' 5':2 3' | 4':3 2':3 | 4':2 4' 3':2 1' | 5:3 .:3 | 3':2 5' 1'':2 5' | 5':3 3':3 | 1':2 3' 4':2 5' | 4':3 2':3"),
'04':('Eb Bb Cm Gm Eb F D7 D7',"6 6 1' 3' | 5':2 3':2 | 4' 3' 1' 4 | 5:2 . . | 6 1' 3' 6' | 7':2 4' 2' | 5' 4' 2' #7 | 2':2 . ."),
'05':('Bbm7 Eb Ab Db Gm7b5 C7 Fm Fm',"4' 6' 4' 3' | 7:1.5 4':.5 2':2 | 3' 5' 3' 1' | 6:2 3':2 | 4' 2' 1' 6 | 5 #7 2' 4' | 5':.5 3':.5 1' 5 . | 1:2 . ."),
'06':('F G Am C F G E E',"b6':1.5 5':.5 3' 1' | 2':1.5 4':.5 7':2 | 5' 3' 1' 5 | 3':2 5':2 | b6':1.5 5':.5 3' 1' | 4' 2' 4' 7' | 5':.5 5':.5 #7' 5' 2' | 5':2 . ."),
'07':('Bb C Dm Am7 Bb C Dm Dm',"3' 1' 3' 5' | 4' 2' 7 2' | 5' 3' 1' 5 | 7:2 2':2 | 3' 1' 3' 1'' | 7' 4' 2' 4' | 1':.5 3':.5 5' 3' 2' | 1':2 . ."),
'08':('G A Bm Bm Em C F#m F#m',"3':.5 3':.5 1' 6 3' | 7:.5 7:.5 4' 7 4' | 5':.5 5':.5 3' 1' 5 | 1':2 . . | 4':.5 4':.5 6' 4' 1' | 2':.5 2':.5 4' 6' 4' | 5 5 7 5' | 7:2 . ."),
'09':('Am7 D9 G7 C7 F9 Fm6 G9sus4 G9',"6:.5 1':.5 3' 1' 6 | #4':.5 3':.5 2' 6 1' | 2':.5 4':.5 2' #7 5 | 3':2 1':2 | 6:.5 1':.5 b3' 1' 4 | 4' 1' b6 4 | 5 1' 2' 4' | 5':2 . ."),
'10':('D A Bm F#m D A G#m7b5 C#7 F#m F#m Bm C#7',"6' 3' 1' | 5':2 3' | 4' 6' 4' | 3':2 1' | 6' 5' 3' | 5':3 | 4' 2' 6 | 5 7 2' | 1' 3' 5' | 1'':2 5' | 6' 4' 1' | 7:3"),
'11':('Em Am D7 G Em Am D7 D7',"6 . 3' . | 4' . 1' . | 2' . 5 . | 3 . 5 . | 6 . 3' . | 4' . 6 . | 5 6 7 2' | 5':.5 4':.5 2' 5 ."),
'12':('Bb Gm Dm A7 Bb C Dm Dm',"6:.5 1':.5 3' 6' 3' | 4' 3' 1' 4 | 5':1.5 3':.5 1' 5 | 7':2 5' 2' | 6:.5 1':.5 3' 6' 3' | 2' 4' 2'' 4' | 1' 5' 3' 5' | 1'':2 . .")}
BPM={'01':120,'02':130,'03':216,'04':112,'05':138,'06':116,'07':126,'08':146,'09':118,'10':112,'11':136,'12':144}
for k,(ac,mel) in D.items():
    th=B['boss-'+k]; th['accords']['D']=ac; th['bpm']=BPM[k]; th['chant'][0]['texte']['D']=mel
B['boss-11']['chant'][1]['texte']['D']=". 1' . 6 | . 6 . 2 | . 4 . 2 | . 5 . 1 | . 1' . 3 | . 1' . 6 | . . 2 4 | . . . 5"
cb=[c for c in B['boss-02']['fureur'] if c['c']=='chant'][0]; cb['texte']['D']="4 . 4 . | 7, . 7, . | 3 . 3 . | 6, . . . | 4 . 4 . | 2 . 2 . | 5 . 5 . | 5:2 . ."
# Ni batterie ni percussion : il ne reste que les cymbales, dans la couche « fureur ». L'élan vient des archets et du piano grave.
def elan(k,motif,basse,pas=.25,lo=38,hi=57,v=.46,fond=None):
    th=B['boss-'+k]; th['fureur']+=[L('arp',inst='cellispic',motif=motif,pas=pas,lo=lo,hi=hi,v=v,tenue=pas*.9),L('basse',inst='steinway',motif=basse,lo=29,hi=41,v=.52),L('cymbale',v=.58)]
    if fond: th['fond'].append(L('arp',inst='cellispic',motif=fond,pas=pas,lo=lo,hi=hi,v=v*.8,tenue=pas*.9))
elan('01','0 . 0 1 . 0 2 .','1:0:.9 1:1.5:.4 1:2:.9')
elan('02','0 0 1 0','1:0:.9 1:2:.9',pas=.5)
elan('03','0 1 2 0 1 2','1:0:1.5 1:3:1.5',pas=1,lo=43,hi=62)
elan('04','0 . 0 0 . 0 1 .','1:0:1.4 1:1.5:.4 1:2:1.4',fond='0 . . 0 . . 1 .')
elan('05','0 0 1 0 0 0 2 0','1:0:.9 1:1.5:.4 1:2:.9')
elan('06','0 . 0 0 0 . 0 .','1:0:.9 1:1:.9 1:2:.9 1:3:.9',fond='0 . . 0 0 . 0 .')
elan('07','0 1 0 2 0 1 0 2','1:0:.9 1:1.5:.4 1:2:.9',pas=.5)
elan('08','0 0 1 0 0 0 1 0','1:0:.7 1:.75:.6 1:1.5:.4 1:2:.7 1:2.75:.6 1:3.5:.4')
elan('09','0 . 1 0 . 0 2 .','1:0:.9 1:1.5:.4 1:2:.9')
elan('10','0 1 2 1 2 1','1:0:1.4',pas=.5)
elan('11','0 1 0 2','1:0:.9 1:2:.9',pas=.5)
elan('12','0 0 1 0 0 0 2 0','1:0:.9 1:1.5:.4 1:2:.9 1:3:.9')
def voix(k,i,**x): B['boss-'+k]['chant'][i].update(x)
voix('04',0,inst='cellispic',oct_=0,v=.72,double=('tromb',0,.85)); voix('06',0,double=('flbec',12,.9),v=.5); voix('08',0,double=('cor',-12,.7)); voix('02',0,double=('violonspizz',12,.8)); voix('12',0,double=('violons',12,.6),lie=1.2)
for k,c in {'04':L('contre',inst='celli',lo=43,hi=57,v=.36),'06':L('contre',inst='violons',lo=67,hi=83,v=.3),'12':L('contre',inst='tromb',lo=48,hi=62,v=.34),'03':L('contre',inst='violons',lo=67,hi=84,v=.32),'10':L('contre',inst='celli',lo=46,hi=62,v=.36),'08':L('contre',inst='tromb',lo=46,hi=60,v=.32)}.items(): B['boss-'+k]['fureur'].append(c)
for k in B:   # graves de cuivres courts : doublés par la contrebasse, ils cessent de sonner creux
    for c in list(B[k]['fond']):
        if c['c']=='basse' and c['inst']=='tubast': c['v']*=.6; B[k]['fond'].append({**c,'inst':'cbpizz','v':.5})
    B[k]['fureur'].append(L('montee',temps=3,v=.34)); B[k]['sombre']=5200
    for c in B[k]['fond']+B[k]['fureur']+B[k]['chant']:
        if c.get('inst')=='pulse': c['inst']='rhodes'; c['v']*=1.3
