import json
B=dict(asian=1,african=0,caucasian=0,weight=.45,muscle=.45,height=.5,eyes='blackbrown',detail='low',rig='game_lite',restPose='A',animations=False,faceBones=False,faceShapes=False,teeth='none',tongue=False,eyelashes='none',hairTint='#2a221e',outfit='none')
W='#d9d6d0'
def s(**k): return {a:({'pattern':v[0],'color':v[1]} if isinstance(v,tuple) else {'pattern':'solid','color':v}) for a,v in k.items()}
names=[]
def c(n,st=None,**k):
    p=dict(B); p.update(k); p['name']=n
    if st: p['garmentStyles']=st
    json.dump({"$schema":"https://ara3dgen.com/schemas/character.v1.json","kind":"ara-character","version":1,"params":p},open(n+'.json','w')); names.append(n)
M=dict(gender=1); F=dict(gender=0)
c('p01_salaryman',s(suit_jacket=('suiting',W),suit_trousers=('suiting',W)),ageYears=42,skin='middleage_asian_male',hair='short02',top='suit_shirt_tie',jacket='suit_jacket',bottom='suit_trousers',shoes='oxfords',**M)
c('p02_boss',s(suit_jacket=('suiting',W),suit_trousers=('suiting',W)),ageYears=60,skin='old_asian_male',hair='short04',hairTint='#77726c',weight=.72,top='suit_shirt_tie',jacket='suit_jacket',bottom='suit_trousers',shoes='oxfords',**M)
c('p03_coat',s(overcoat=('solid',W),suit_trousers=('suiting','#44464c')),ageYears=50,skin='middleage_asian_male',hair='short04',top='suit_shirt_tie',jacket='overcoat',bottom='suit_trousers',shoes='oxfords',**M)
c('p04_dbsuit',ageYears=27,skin='young_asian_male',hair='short01',outfit='toigo_male_double-breasted_suit',outfitTint=W,shoes='oxfords',**M)
c('p05_ol',s(suit_jacket=('suiting',W),pencil_skirt_midi=('solid',W),silk_blouse='#f0ebe2'),ageYears=25,skin='young_asian_female',hair='toigo_curled_under_bob_with_bangs',top='silk_blouse',jacket='suit_jacket',bottom='pencil_skirt_midi',shoes='heels',**F)
c('p06_longcoat',s(overcoat=('solid',W),pencil_skirt_midi=('solid','#2c2c32'),silk_blouse='#d8cfc4'),ageYears=29,skin='young_asian_female',hair='long01',top='silk_blouse',jacket='overcoat',bottom='pencil_skirt_midi',shoes='heels',**F)
c('p07_pantsuit',ageYears=33,skin='young_asian_female',hair='toigo_blunt_bob',outfit='toigo_female_double-breasted_suit',outfitTint=W,shoes='heels',**F)
K='#1a1412'
c('p08_schoolgirl',s(suit_jacket='#1c2236',pencil_skirt_midi='#232a44',school_shirt='#eeeeee',loafers=('patent',K)),ageYears=17,skin='young_asian_female',hair='ponytail01',top='school_shirt',jacket='suit_jacket',bottom='pencil_skirt_midi',shoes='loafers',**F)
c('p09_schoolboy',s(uniform_shirt_long='#17181d',suit_jacket='#17181d',suit_trousers='#17181d',loafers=('patent',K)),ageYears=17,skin='young_asian_male',hair='short03',top='uniform_shirt_long',jacket='suit_jacket',bottom='suit_trousers',shoes='loafers',**M)
c('p10_worker',s(uniform_shirt_long=W,uniform_trousers=W),ageYears=38,skin='middleage_asian_male',hair='short04',top='uniform_shirt_long',bottom='uniform_trousers',shoes='shoes02',hat='hard_hat',accessories=['reflective_vest'],**M)
c('p11_youth',s(suit_jacket=W,oversized_tee=('jersey','#c9c4b8')),ageYears=21,skin='young_asian_male',hair='short03',top='oversized_tee',jacket='suit_jacket',bottom='baggy_jeans',shoes='sneakers',**M)
c('p12_auntie',s(overcoat=W,pencil_skirt_midi='#4a4038',loafers=('patent',K)),ageYears=64,skin='old_asian_female',hair='toigo_inverted_bob',hairTint='#5a5550',weight=.65,top='silk_blouse',jacket='overcoat',bottom='pencil_skirt_midi',shoes='loafers',**F)
c('p13_police',s(suit_jacket='#1b2136',suit_trousers='#1b2136'),ageYears=33,skin='young_asian_male',hair='short04',top='suit_shirt_tie',jacket='suit_jacket',bottom='suit_trousers',shoes='oxfords',hat='baseball_cap',accessories=['police_badge'],**M)
c('p14_casualw',s(suit_jacket=W,oversized_tee=('jersey','#d8d0c0')),ageYears=22,skin='young_asian_female',hair='long01',top='oversized_tee',jacket='suit_jacket',bottom='baggy_jeans',shoes='sneakers',**F)
print(' '.join(names))
