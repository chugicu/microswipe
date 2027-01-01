"""Deuxième version des boss : vraie batterie, un pont (D) à chacun, cuivres soutenus par les cordes."""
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
R4=dict(s='....x.xX',t='..x.x...'); R2=dict(t='x.x.xxXX'); RJ=dict(m='x.x.....',t='....xxXX')
def kit(k,base,fureur,fb=R4,ff=RJ,pas=.25,v=.58):
    th=B['boss-'+k]; par=[c for c in th['fond'] if c['c']!='batterie']; fu=[c for c in th['fureur'] if c['c']!='batterie']
    th['fond']=par+[L('batterie',motifs=base,pas=pas,v=v,fin=fb)]; th['fureur']=fu+[L('batterie',motifs=fureur,pas=pas,v=v+.06,fin=ff,crash=True)]
kit('01',dict(k='X.....x.X...x...',r='....x.......x..-',J='..x...x...x...x.',c='..x..x....x..x..'),dict(K='X...X...X...X.x.',s='....X..-....X..-',h='x-x-x-x-x-x-x-x-'))
kit('02',dict(k='X...x...X...x...',s='-.x.--x.-.x.x.xx',h='..x...x...x...x.'),dict(K='X...X...X...X...',s='x-xXx-xXx-xXxxXX',o='..x...x...x...x.'),ff=R2)
kit('03',dict(T='X..-.x',t='..x...',J='x..x.x'),dict(K='X..X..',s='..x.xX',m='.x..x.',h='xxxxxx'),fb=dict(t='xxX'),ff=dict(t='xxX',m='x..'),pas=1,v=.62)
kit('04',dict(T='X.......X...x...',e='....x.......x...',k='X.......X.......'),dict(K='X.X...x.X.X...x.',s='....X.......X...',a='....x.......x...',t='..............xx'),ff=R2,v=.64)
kit('05',dict(k='X.....X...X.....',h='x.x.x.x.x.x.x.x.',r='....x.......x...'),dict(K='X...X...X...X...',s='....X.......X..x',o='..x...x...x...x.',h='x-xxx-xxx-xxx-xx'))
kit('06',dict(s='x.-x-.x.x.-x-.xx',T='X.......X.......'),dict(K='X...X...X...X...',s='X.-x-.X.X.-x-.XX',t='x..x..x.x..x..x.',a='....-.......-...'),fb=dict(s='xxx.xxxX'),ff=R2,v=.56)
kit('07',dict(J='X..x..x.X..x..x.',v='....x.......x...',x='x-x-x-x-x-x-x-x-'),dict(K='X..x..x.X..x..x.',s='....X..-....X..-',t='..x...x...x...x.',h='x-x-x-x-x-x-x-x-'))
kit('08',dict(K='X..x..X.X..x..X.',e='....x.......x...',h='x-x-x-x-x-x-x-x-'),dict(k='X.X.X.X.X.X.X.X.',s='....X.......X.x.',a='x.....x.....x...',o='..x...x...x...x.'),ff=R2,v=.62)
kit('09',dict(k='X.....x.X.x.....',s='....x..-.-..x..-',h='x-xxx-x-x-xxx-x-',w='..x..x....x..x..'),dict(k='X..x..x.X..x..x.',g='--.-.--.-.--.-.-',n='..x.x..x..x.x.x.',N='x.....x.x.....x.',o='......x.......x.'))
kit('10',dict(k='X.....',r='..x.x.',f='x.-.-.'),dict(K='X..x..',s='..x.xx',h='xxxxxx',u='x.x.x.'),fb=dict(t='x.x'),ff=dict(s='xxX'),pas=.5)
kit('11',dict(c='x.x.x.xx',k='X...x...',r='..x...x.'),dict(k='X...X...',s='..x...xx',h='xxxxxxxx',v='..x...x.'),fb=dict(r='xxx.'),ff=dict(s='xxxX'),pas=.5)
kit('12',dict(T='X.......X.......',t='...x..x....x..x.',k='X.......X.......',h='x-x-x-x-x-x-x-x-'),dict(K='X..x..x.X..x..x.',s='....X..-....X.xx',h='x-x-x-x-x-x-x-x-',a='x...............'),ff=R2,v=.64)
def voix(k,i,**x): B['boss-'+k]['chant'][i].update(x)
voix('04',0,inst='cellispic',oct_=0,v=.72,double=('tromb',0,.85)); voix('06',0,double=('flbec',12,.9),v=.5); voix('08',0,double=('cor',-12,.7)); voix('02',0,double=('violonspizz',12,.8)); voix('12',0,double=('violons',12,.6),lie=1.2)
for k,c in {'04':L('contre',inst='celli',lo=43,hi=57,v=.36),'06':L('contre',inst='violons',lo=67,hi=83,v=.3),'12':L('contre',inst='tromb',lo=48,hi=62,v=.34),'03':L('contre',inst='violons',lo=67,hi=84,v=.32),'10':L('contre',inst='celli',lo=46,hi=62,v=.36),'08':L('contre',inst='tromb',lo=46,hi=60,v=.32)}.items(): B['boss-'+k]['fureur'].append(c)
for k in B:   # graves de cuivres courts : doublés par la contrebasse, ils cessent de sonner creux
    for c in list(B[k]['fond']):
        if c['c']=='basse' and c['inst']=='tubast': c['v']*=.6; B[k]['fond'].append({**c,'inst':'cbpizz','v':.5})
    B[k]['fureur'].append(L('montee',temps=3,v=.34)); B[k]['sombre']=5200
    for c in B[k]['fond']+B[k]['fureur']+B[k]['chant']:
        if c.get('inst')=='pulse': c['inst']='rhodes'; c['v']*=1.3
