# Writes one ara3d character file per person of the crowd, plus cast.json (bake settings). usage: python3 cast.py <outDir>
import json,os,sys
D=sys.argv[1]+'/';W='#d9d6d0';K='#1a1412'
B=dict(asian=1,african=0,caucasian=0,weight=.45,muscle=.45,height=.5,eyes='blackbrown',detail='medium',rig='game_lite',restPose='A',faceBones=False,faceShapes=False,teeth='none',tongue=False,eyelashes='none',hairTint='#2a221e',outfit='none')
def s(**k): return {a:({'pattern':v[0],'color':v[1]} if isinstance(v,tuple) else {'pattern':'solid','color':v}) for a,v in k.items()}
cast=[]
def c(n,h,w,st=None,tint={},pal=[],walk='walk',crew=0,prop='',tag='',stache='',**k):
    p=dict(B);p.update(k);p['name']=n
    if st:p['garmentStyles']=st
    json.dump({"$schema":"https://ara3dgen.com/schemas/character.v1.json","kind":"ara-character","version":1,"params":p},open(D+n+'.json','w'))
    cast.append(dict(n=n,h=h,w=w,tint=tint,pal=pal,walk=walk,crew=crew,prop=prop,tag=tag,stache=stache))
M=dict(gender=1);F=dict(gender=0,makeup=.55)
SUIT=['#23262e','#2c3040','#46474a','#1b1c21','#4e443c','#5a5852','#2a3452','#6a665e'];COAT=['#b99f78','#8a7a5c','#33302e','#262b3c','#6a6458'];BUB=['#c01f3c','#1d49a8','#e8e2d4','#151518','#d8a41e','#8c2458','#1c7a6a','#e07a9a'];CAS=['#7a2a26','#2c4a6a','#c9b68e','#38503c','#8a8c90','#c2622a','#3a3550']
J={'jacket':'Suit jacket','trousers':'Suit trousers'}
c('a01_salaryman',1.70,26,s(suit_jacket=W,suit_trousers=W),{'suit jacket':1,'suit trousers':1},SUIT,ageYears=42,skin='middleage_asian_male',hair='short02',top='suit_shirt_tie',jacket='suit_jacket',bottom='suit_trousers',shoes='oxfords',carry='briefcase',**M)
c('a02_boss',1.67,10,s(suit_jacket=W,suit_trousers=W),{'suit jacket':1,'suit trousers':1},SUIT,ageYears=60,skin='old_asian_male',hair='short04',hairTint='#77726c',weight=.74,top='suit_shirt_tie',jacket='suit_jacket',bottom='suit_trousers',shoes='oxfords',**M)
c('a03_coat',1.71,14,s(overcoat=W,suit_trousers=('suiting','#3a3b42')),{'overcoat':1},COAT,prop='umbrella',ageYears=50,skin='middleage_asian_male',hair='short04',top='suit_shirt_tie',jacket='overcoat',bottom='suit_trousers',shoes='oxfords',**M)
c('a04_dcsuit',1.73,12,None,{'':1},SUIT+['#8c1f2c','#5a6a4a'],ageYears=26,skin='young_asian_male',hair='short01',outfit='toigo_male_double-breasted_suit',outfitTint=W,shoes='oxfords',**M)
c('a05_bubble',1.60,18,s(suit_jacket=W,fitted_mini_skirt=W,silk_blouse='#f0ebe2'),{'suit jacket':1,'skirt':1},BUB,walk='model_walk',ageYears=25,skin='young_asian_female',hair='long01',top='silk_blouse',jacket='suit_jacket',bottom='fitted_mini_skirt',shoes='heels',carry='handbag',earrings='big_hoops',accessories=['gold_necklace'],lipstick='red',**F)
c('a06_ol',1.58,16,s(suit_jacket=W,pencil_skirt_midi=W,silk_blouse='#f0ebe2'),{'suit jacket':1,'skirt':1},['#27304c','#5a5c62','#7a3044','#c9bda4','#1f2024'],ageYears=29,skin='young_asian_female',hair='toigo_curled_under_bob_with_bangs',top='silk_blouse',jacket='suit_jacket',bottom='pencil_skirt_midi',shoes='heels',prop='bag',**F)
c('a07_ladycoat',1.61,14,s(overcoat=W,pencil_skirt_midi='#2c2c32',silk_blouse='#d8cfc4'),{'overcoat':1},['#a8231f','#c9b48c','#1f2230','#dcd6c8','#4a3040'],ageYears=33,skin='young_asian_female',hair='toigo_blunt_bob',top='silk_blouse',jacket='overcoat',bottom='pencil_skirt_midi',shoes='heels',carry='handbag',**F)
c('a08_bodycon',1.62,7,s(cocktail_dress=W),{'dress':1},['#c4142c','#141416','#1a3aa0','#b8902c'],walk='model_walk',ageYears=23,skin='young_asian_female',hair='long01',hairTint='#3a2418',outfit='set_cocktail_dress',shoes='heels',earrings='big_hoops',lipstick='red',**F)
c('a09_schoolgirl',1.57,9,s(suit_jacket='#1c2236',pencil_skirt_midi='#2c3454',school_shirt='#eeeeee',loafers=('patent',K)),ageYears=17,skin='young_asian_female',hair='ponytail01',top='school_shirt',jacket='suit_jacket',bottom='pencil_skirt_midi',shoes='loafers',carry='briefcase',gender=0)
c('a10_gakuran',1.69,9,s(uniform_shirt_long='#17181d',suit_jacket='#17181d',suit_trousers='#17181d',loafers=('patent',K)),ageYears=17,skin='young_asian_male',hair='short03',top='uniform_shirt_long',jacket='suit_jacket',bottom='suit_trousers',shoes='loafers',carry='briefcase',**M)
c('a11_chef',1.68,4,s(chef_jacket='#ecebe4',trousers='#4a4c52'),ageYears=48,skin='middleage_asian_male',hair='short04',top='chef_jacket',bottom='trousers',shoes='shoes02',hat='chef_hat',weight=.6,**M)
c('a12_shopman',1.66,6,s(uniform_shirt_long=W,trousers='#3a3a40',apron='#1d3466'),{'uniform shirt':1},['#d8d4c8','#8a9ab0','#b8a890'],ageYears=55,skin='old_asian_male',hair='short02',hairTint='#5a5550',top='uniform_shirt_long',bottom='trousers',accessories=['apron'],shoes='loafers',**M)
c('a13_obasan',1.53,9,s(silk_blouse=W,trousers='#4a4038',apron='#e6e2d8',loafers=('patent',K)),{'blouse':1},['#8a5a6a','#6a7a5c','#a08a6a','#7a6a90'],ageYears=62,skin='old_asian_female',hair='toigo_inverted_bob',hairTint='#5a5550',weight=.68,top='silk_blouse',bottom='trousers',accessories=['apron'],shoes='loafers',carry='straw_tote',gender=0)
c('a14_worker',1.68,6,s(uniform_shirt_long=W,baggy_jeans=W,hard_hat='#e8e4d0'),{'uniform shirt':1,'jeans':1},['#8a8468','#5a6a7a','#7a6a4a','#4a5a50'],ageYears=38,skin='middleage_asian_male',hair='short04',top='uniform_shirt_long',bottom='baggy_jeans',shoes='tall_boots',hat='hard_hat',accessories=['neck_scarf','gloves'],muscle=.65,**M)
c('a15_police',1.72,3,s(suit_jacket='#1a2038',suit_trousers='#1a2038'),prop='policecap',ageYears=33,skin='young_asian_male',hair='short02',top='suit_shirt_tie',jacket='suit_jacket',bottom='suit_trousers',shoes='oxfords',accessories=['police_badge','belt'],**M)
c('a16_punk',1.70,4,s(oversized_tee=('jersey','#1c1c1e')),ageYears=21,skin='young_asian_male',hair='mohawk',hairColor='#c4182c',top='oversized_tee',jacket='biker_vest',bottom='tattered_pants',shoes='combat_boots',earrings='studs',accessories=['wrist_beads','gold_chains'],**M)
c('a17_youth',1.71,14,s(racing_jacket=W,oversized_tee=('jersey','#c9c4b8')),{'jacket':1},CAS,walk='walk_slouch',ageYears=21,skin='young_asian_male',hair='short03',top='oversized_tee',jacket='racing_jacket',bottom='baggy_jeans',shoes='sneakers',**M)
c('a18_girl',1.58,13,s(suit_jacket=W,oversized_tee=('jersey','#d8d0c0')),{'suit jacket':1},CAS,prop='bag',ageYears=21,skin='young_asian_female',hair='bob01',top='oversized_tee',jacket='suit_jacket',bottom='baggy_jeans',shoes='sneakers',**F)
c('a19_oldman',1.62,7,s(overcoat=W,suit_trousers='#4a4844'),{'overcoat':1},COAT,prop='umbrella',ageYears=74,skin='old_asian_male',hair='short04',hairTint='#a8a4a0',top='suit_shirt_tie',jacket='overcoat',bottom='suit_trousers',shoes='loafers',hat='fedora01',**M)
c('a20_kimono',1.55,3,None,ageYears=45,skin='middleage_asian_female',hair='rehmanpolanski_hair_bun_brown',hairTint='#1c1614',outfit='mindfront_kimono',shoes='sandals',**F)
c('a21_tourist',1.82,4,s(racing_jacket='#b8a070',camp_shirt='#d8d4c8'),asian=0,caucasian=1,eyes='blue',ageYears=46,skin='middleage_caucasian_male',hair='short02',hairTint='#8a6a44',facialHair='mustache',weight=.62,top='camp_shirt',jacket='racing_jacket',bottom='baggy_jeans',shoes='sneakers',accessories=['camera'],carry='backpack',**M)
c('a22_touristw',1.70,4,s(overcoat='#3c5878'),asian=0,caucasian=1,eyes='green',ageYears=31,skin='young_caucasian_female',hair='long01',hairTint='#c8a468',top='oversized_tee',jacket='overcoat',bottom='baggy_jeans',shoes='sneakers',carry='handbag',**F)
# the five of RAVEN 2-1: one-piece look in olive drab, SPH-4 helmets are added by the bake (prop 'sph4')
OD='#565a3c'
FS=dict(uniform_shirt_long=OD,uniform_trousers=OD)
C=dict(top='uniform_shirt_long',bottom='uniform_trousers',shoes='combat_boots',asian=0,accessories=['gloves'])
V='sph4'
c('c1_dusty',1.78,0,s(**FS),crew=1,tag='HAYES',prop=V,caucasian=1,eyes='bluegreen',ageYears=26,skin='young_caucasian_male2',hair='none',muscle=.55,gender=1,**C)
c('c2_sparks',1.74,0,s(**FS),crew=1,tag='MARTINEZ',prop=V+' stache',stache='#1a120c',caucasian=.6,african=.12,eyes='darkbrown',ageYears=29,skin='middleage_caucasian_male',skinTint='#e4cbb4',hair='none',muscle=.65,gender=1,**C)
c('c3_bull',1.84,0,s(**FS),crew=1,tag="O'BRIEN",stache='#8a3616',prop=V+' stache',caucasian=1,eyes='blue',ageYears=46,skin='middleage_caucasian_male',hair='none',muscle=.8,weight=.72,gender=1,**C)
c('c4_rosie',1.66,0,s(**FS),crew=1,tag='WASHINGTON',prop=V+' bun medic',african=1,caucasian=0,eyes='brown',ageYears=27,skin='young_african_female',skinTint='#e6eef0',hair='none',muscle=.5,gender=0,**C)
c('c5_doc',1.79,0,s(**FS),crew=1,tag='KOWALSKI',prop=V+' glasses',caucasian=1,eyes='grey',ageYears=36,skin='young_caucasian_male',hair='none',weight=.4,muscle=.5,gender=1,**C)
json.dump(cast,open(D+'cast.json','w'))
print(len(cast))
