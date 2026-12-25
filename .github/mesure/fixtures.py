from datetime import datetime
import copy
from urllib.parse import parse_qs

titles={
 'taxi':('Première carte Taxi',990),
 'vtc':('Première carte VTC',990),
 'vmdtr':('Première carte Moto-taxi',990),
 'passerelle-taxi':('Passerelle Taxi',665),
 'passerelle-vtc':('Passerelle VTC',665),
 'passerelle-vmdtr':('Passerelle Moto-taxi',665),
 'continue-taxi':('Formation continue Taxi',250),
 'continue-vtc':('Formation continue VTC',170),
 'continue-vmdtr':('Formation continue Moto-taxi',250),
 'mobilite-taxi':('Mobilité Taxi',440),
 'anglais':('Anglais professionnel',350),
 'tpmr':('Accessibilité PMR',290),
 'recuperation-points':('Récupération de points',250),
 'gestion':('Gestion d’activité',390),
}
def row(key,cat,beg,end,mode='day',taken=3,sector=''):
 name,price=titles[cat]
 start='18:00' if mode=='night' else '09:30'
 finish='21:30' if mode=='night' else '17:30'
 if sector:name+=' '+sector
 return dict(id=f'00000000-0000-4000-8000-{key:012d}',start_date='2027-'+beg,end_date='2027-'+end,start_time=start+':00',end_time=finish+':00',max_participants=8,current_participants=taken,location='3 rue Corneille, 92120 Montrouge',price_override=None,web_mode='distance' if mode=='distance' else 'sur_place',web_title=name,web_schedule=start+' – '+finish,formations=dict(title=name,category=cat,price=price))
records={
 'closed':row(1,'vtc','01-11','01-22','night'),
 'full':row(2,'taxi','01-18','01-22','day',8),
 'fco':row(3,'continue-taxi','01-21','01-22'),
 'vtc':row(4,'vtc','02-08','02-12'),
 'night':row(5,'vtc','02-08','02-19','night'),
 'taxi':row(6,'taxi','02-15','02-19'),
 'moto':row(7,'vmdtr','02-15','02-19'),
 'passTaxi':row(8,'passerelle-taxi','03-01','03-02'),
 'passVTC':row(9,'passerelle-vtc','03-03','03-03'),
 'passMoto':row(10,'passerelle-vmdtr','03-04','03-04'),
 '75':row(11,'mobilite-taxi','03-08','03-12',sector='75'),
 '92':row(12,'mobilite-taxi','03-15','03-16',sector='92'),
 'renewVtc':row(13,'continue-vtc','03-18','03-19'),
 'renewMoto':row(14,'continue-vmdtr','03-22','03-23'),
 'english':row(15,'anglais','03-24','03-24'),
 'points':row(16,'recuperation-points','03-25','03-26'),
 'pmr':row(17,'tpmr','03-29','03-30'),
 'management':row(18,'gestion','03-31','03-31'),
 'distance':row(19,'vtc','04-01','04-09','distance'),
 'one':row(20,'continue-taxi','04-05','04-06','day',7),
}
def data(*keys):return [copy.deepcopy(records[k]) for k in (keys or records)]
def set_time(p,stamp='2026-12-25T10:00:00+01:00'):
 p.clock.set_fixed_time(datetime.fromisoformat(stamp))
def catalog_rows(url,state):
 q=parse_qs(url.query)
 mode=state.get('mode')
 category=q.get('formations.category',[''])[0]
 specific=q.get('id',[''])[0].removeprefix('eq.')
 vals=copy.deepcopy(state.get('rows',[]))
 state['reads'].append(q)
 if category.startswith('eq.'):vals=[v for v in vals if v['formations']['category']==category[3:]]
 if category.startswith('in.'):vals=[v for v in vals if v['formations']['category'] in category[4:-1].split(',')]
 if specific:
  state['validations'].append(specific)
  vals=[v for v in vals if v['id']==specific]
  if mode=='missing':vals=[]
  if vals:
   if mode=='changed':vals[0]['current_participants']=vals[0]['max_participants']
   if mode=='price':vals[0]['price_override']=716
   if mode=='switched':vals[0]['formations']['category']='continue-vmdtr'
   if mode=='moved':vals[0]['location']='Autre lieu'
   if mode=='fewer':vals[0]['current_participants']=7
 if mode=='empty':vals=[]
 if mode=='full':
  for v in vals:v['current_participants']=8
 if mode=='error' or mode=='error-id' and specific:return 400,{'code':'400','message':'planning simulé indisponible'}
 if mode=='malformed':return 200,[{'id':'BAD'}]
 limit=q.get('limit',[''])[0]
 if limit.isnumeric():vals=vals[:int(limit)]
 return 200,vals
