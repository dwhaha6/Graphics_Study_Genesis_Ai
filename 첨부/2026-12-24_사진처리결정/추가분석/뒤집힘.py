import csv,json,numpy as np
from scipy.stats import t as T
V={(r['b'],r['case'],r['action']):r for r in csv.DictReader(open('보조분석.csv',encoding='utf-8-sig'))}; A='/mnt/d/map_work/jeju_v5/결과_1224/교수님_새실험/생성/run1/audit/'
B=['B21','B22','B23','B24'];C=['clean','angle','zoom','extra'];ACT=['keep','repair','drop']; D={(b,c):json.load(open(f'{A}{b}/{c}/0/decision.json'))['actions'] for b in B for c in C}
rg=np.random.default_rng(0)
for m in ('f25','f25_box'):
    f=lambda b,c,k:float(V[b,c,k if k in ACT else D[b,c][k]][m]); print('==',m)
    for k in ('fast','coarse','drop'):
        X=np.array([[f(b,c,k)-f(b,c,'geometry') for c in C] for b in B]); d=X.mean(1); s=d.std(ddof=1); se=s/2; p=lambda x:1-T.cdf((x-d.mean())/se,3); bt=d[rg.integers(0,4,(100000,4))].mean(1)
        print(k,'건물별',d.round(1),'평균 %.2f SD %.1f'%(d.mean(),s),'참 평균>0 %.0f%% ≥2 %.0f%%'%(100*p(0),100*p(2)),'부트 >0 %.0f%% ≥2 %.0f%%'%(100*(bt>0).mean(),100*(bt>=2).mean()),'상황별',dict(zip(C,X.mean(0).round(1))),'| 2점 차 확인(양쪽 5%%, 80%%)에 필요한 건물 %.0f, 5점 %.0f'%(((1.96+.84)*s/2)**2,((1.96+.84)*s/5)**2))
        lo=[np.delete(d,i).mean().round(1) for i in range(4)]; print('   건물 하나씩 빼면',lo,' 상황 하나씩 빼면',{c:np.delete(X,i,1).mean().round(1) for i,c in enumerate(C)})
# 지난 16채 시드별 점수로 본 순수 시드 흔들림
R=list(csv.DictReader(open('지난결과_f25.csv'))); g={}
for r in R: g.setdefault((r['b'],r['arm']),[]).append(float(r['f25']))
print('지난 16채 같은 조건 시드 SD(합동)',np.sqrt(np.mean([np.var(x,ddof=1) for x in g.values()])).round(1))
