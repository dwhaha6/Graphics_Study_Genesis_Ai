import csv,itertools,numpy as np
from collections import Counter
from scipy.stats import spearmanr
R=list(csv.DictReader(open('/mnt/d/map_work/jeju_v5/결과_1224/교수님_새실험/생성/run1/audit/paired.csv',encoding='utf-8-sig'))); B=['B21','B22','B23','B24'];C=['clean','angle','zoom','extra'];S=['keep','repair','drop','geometry','threshold']
g=lambda k,b,c,m='f25':next(float(r[m]) for r in R if r['method']==k and r['b']==b and r['case']==c)
X={k:np.array([[g(k,b,c) for c in C] for b in B]) for k in S+['fast','coarse']}
for i,b in enumerate(B): Y={k:np.delete(v,i,0).mean() for k,v in X.items()}; s=max(S,key=Y.get); print(b,'빼면 단순 1등',s,round(Y[s],2),'fast %.2f (%.2f) coarse %.2f (%.2f) | geometry 고정 fast %.2f'%(Y['fast'],Y['fast']-Y[s],Y['coarse'],Y['coarse']-Y[s],Y['fast']-Y['geometry']))
for i,c in enumerate(C): Y={k:np.delete(v,i,1).mean() for k,v in X.items()}; s=max(S,key=Y.get); print(c,'빼면 단순 1등',s,round(Y[s],2),'fast %+.2f coarse %+.2f'%(Y['fast']-Y[s],Y['coarse']-Y[s]))
d={k:v.mean(1) for k,v in X.items()}; I=np.array(list(itertools.product(range(4),repeat=4)))
for k in('fast','coarse'): z=d[k][I].mean(1)-np.max([d[s][I].mean(1) for s in S],0); q=d[k][I].mean(1)-d['geometry'][I].mean(1); print(k,'재추출 256가지: 1등을 다시 뽑을 때 >0 %.0f%% ≥2 %.0f%% | geometry 고정 >0 %.0f%% ≥2 %.0f%%'%(100*(z>1e-9).mean(),100*(z>=2).mean(),100*(q>1e-9).mean(),100*(q>=2).mean()))
print('새는 비율 건물별',{b:(round(np.mean([g('keep',b,c,'raw_gap') for c in C]),2),round(np.mean([g('repair',b,c,'raw_gap') for c in C]),2),round(g('drop',b,'clean','raw_gap'),2)) for b in B})
for k in('geometry','threshold','iou','fast','coarse'): print(k,dict(Counter(r['action'] for r in R if r['method']==k)))
W=list(csv.DictReader(open('벌점몫.csv',encoding='utf-8-sig')))
for st in('preview','ss'): q=[r for r in W if r['stage']==st]; print(st,len(q),'36개 순위 상관 %.2f'%spearmanr([float(r['loss']) for r in q],[float(r['out_cells_pct']) for r in q])[0])
F=list(csv.DictReader(open('/mnt/d/map_work/jeju_v5/결과_1224/교수님_새실험/생성/run1/log/bench_inputs/fit_audit.csv',encoding='utf-8-sig'))); print({c:(round(np.mean([float(r['raw_px']) for r in F if r['case']==c]),2),round(np.mean([float(r['fit_px']) for r in F if r['case']==c]),2)) for c in C})
