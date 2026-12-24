import sys,numpy as np
from pathlib import Path
K=Path('/home/kdu/gen/map_idea/jeju/selref/prof_1224/점검/KDW23'); sys.path[:0]=[str(K)]
from geo import read; from candidates import Evidence,ACTIONS,R
A=Path('/mnt/d/map_work/jeju_v5/결과_1224/교수님_새실험/생성/run1/audit'); S={}
import csv; out=[]
for st in ('preview','ss'):
    for b in ('B21','B22','B23','B24'):
        ext=np.array(read(K/'bench'/b/'prior.json')['extent']); t=[];r=[]
        for c in ('clean','angle','zoom','extra'):
            z=np.load(A/b/c/'0/cells_log.npz'); E=Evidence(K/'bench'/b,read(K/'bench'/b/'inputs'/(c+'.json'))['observed']); n=list(z['names'])
            for a in ACTIONS:
                if a=='drop' and c!='clean': continue
                x=z[f'{st}_{a}'].astype(int); p=((x+.5)/64-.5)@R.T; m=(np.abs(p)<=ext/2+1.5/64).all(1); low=p[:,2]<-ext[2]/2+3/64; k=float(z['loss'][n.index(f'{st}_{a}')]); q=E.loss(x[m],64); t.append(k); r.append(q); out.append(dict(stage=st,b=b,case=c,action=a,loss=k,loss_box=q,out_cells_pct=100*(1-m.mean()),out_low_pct=100*(low&~m).sum()/max(1,(~m).sum())))
        print(st,b,'벌점 합 %.3f 상자 안만 %.3f → 상자 밖 몫 %.0f %%'%(sum(t),sum(r),100*(1-sum(r)/max(sum(t),1e-9))))
with open('벌점몫.csv','w',newline='',encoding='utf-8-sig') as fp: w=csv.DictWriter(fp,list(out[0])); w.writeheader(); w.writerows(out)
for st in ('preview','ss'): q=[o for o in out if o['stage']==st]; print(st,'상자 밖 칸 가운데 바닥 높이(아래 3칸) 비율, 칸 수 가중 없이 중앙',np.median([o['out_low_pct'] for o in q]).round(0),{b:round(np.median([o['out_low_pct'] for o in q if o['b']==b])) for b in('B21','B22','B23','B24')},'전체 몫 %.0f %%'%(100*(1-sum(o['loss_box'] for o in q)/sum(o['loss'] for o in q))))
