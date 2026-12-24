import csv,json,numpy as np
from pathlib import Path
from collections import Counter,defaultdict
A=Path('/mnt/d/map_work/jeju_v5/결과_1224/교수님_새실험/생성/run1/audit'); V={(r['b'],r['case'],r['action']):r for r in csv.DictReader(open('보조분석.csv',encoding='utf-8-sig'))}
B=['B21','B22','B23','B24']; C=['clean','angle','zoom','extra']; ACT=['keep','repair','drop']; D={(b,c):json.load(open(A/b/c/'0/decision.json')) for b in B for c in C}
M=['keep','repair','drop','geometry','threshold','iou','fast','coarse','oracle']; want=dict(clean='keep',angle='repair',zoom='repair',extra='drop')
def f(b,c,a,m): return float(V[b,c,a][m])
def pick(b,c,k,m): return k if k in ACT else (max(ACT,key=lambda a:f(b,c,a,m)) if k=='oracle' else D[b,c]['actions'][k])
for m in ('f25','f25_box'):
    print('==',m); print('%-10s %6s '%('방법','전체')+' '.join('%6s'%c for c in C)+'   raw_gap wall')
    T={}
    for k in M:
        r={c:np.mean([f(b,c,pick(b,c,k,m),m) for b in B]) for c in C}; T[k]=np.mean(list(r.values())); g=np.mean([f(b,c,pick(b,c,k,m),'raw_gap') for b in B for c in C]); w=np.mean([f(b,c,pick(b,c,k,m),'wall_pct') for b in B for c in C]); print('%-10s %6.2f '%(k,T[k])+' '.join('%6.2f'%r[c] for c in C)+'  %5.2f %6.2f'%(g,w))
    base=max(M[:5],key=T.get); print('단순 중 1등',base,'여지 %.2f fast %.2f coarse %.2f iou %.2f'%tuple(T[k]-T[base] for k in ('oracle','fast','coarse','iou')))
print('== 고른 것'); 
for k in M[3:]: print(k,{c:dict(Counter(pick(b,c,k,'f25') for b in B)) for c in C})
for b in B:
    for c in C: d=D[b,c]; print(b,c,'의도',want[c],'| fast',d['actions']['fast'],'coarse',d['actions']['coarse'],'iou',d['actions']['iou'],'geom',d['actions']['geometry'],'thr',d['actions']['threshold'],'| 최선',pick(b,c,'oracle','f25'),pick(b,c,'oracle','f25_box'),'| 손실',[round(d['preview_loss'][a],4) for a in ACT],[round(d['ss_loss'][a],4) for a in ACT],'| f25',[round(f(b,c,a,'f25'),1) for a in ACT])
print('== 거의 같은 입력(정상·각도·확대의 보정) 점수 흔들림')
for b in B: x=[f(b,c,'repair','f25') for c in C[:3]]; y=[f(b,c,'repair','f25_box') for c in C[:3]]; print(b,x,'폭 %.1f'%np.ptp(x),'바깥 뺀 폭 %.1f'%np.ptp(y))
s=json.load(open('선택재계산.json')); print('선택 다시 계산: 바뀐 건',[(k,st,q[st]['pick_kit'],q[st]['pick_exact']) for k,q in s.items() for st in q if q[st]['pick_kit']!=q[st]['pick_exact']],'건수',len(s)*2)
