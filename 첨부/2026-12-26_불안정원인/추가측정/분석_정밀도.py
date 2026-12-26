"""흐름 모델 16비트 대 32비트: 같은 카메라 쌍의 차이와 정답 대비 품질"""
import sys,json,csv,numpy as np
from pathlib import Path
K=Path('KDW26'); sys.path.insert(0,str(K))
import report26 as rp
from readout25 import _depth_gap,_noise_pair
D=Path(sys.argv[1]); Q={}; rows=[]
for bits in ('16','32'):
    for b in ('B22','B24'):
        for a in ('a','z','ac','zc'):
            f=D/'full'/f'f{bits}_{b}_{a}.npz'
            if not f.exists(): print('없음',f.name); continue
            m,d=rp.measure(b,f); t=rp.trace(f); Q[bits,b,a]=(m,d,t); r=dict(비트=bits,건물=b,조건=a,f25=m['f25'],판제외f25=m['f25_no_plate'],soft25=m['soft25'],벽누출=m['raw_gap'],벽일치=m['wall_pct'],입구막힘=m['portal_pct'],초기칸=len(t['xyz'])); rows.append(r); print({k:(round(v,2) if isinstance(v,float) else v) for k,v in r.items()},flush=True)
out=[]
for bits in ('16','32'):
    for b in ('B22','B24'):
        for l,r,nm in (('a','z','원래난수'),('ac','zc','위치난수')):
            if (bits,b,l) not in Q or (bits,b,r) not in Q: continue
            A,Z=Q[bits,b,l],Q[bits,b,r]; g=_depth_gap(A[1],Z[1]); n=_noise_pair(A[2],Z[2]); o=dict(비트=bits,건물=b,난수=nm,dF25=abs(A[0]['f25']-Z[0]['f25']),dF25판제외=abs(A[0]['f25_no_plate']-Z[0]['f25_no_plate']),dsoft=abs(A[0]['soft25']-Z[0]['soft25']),깊이P90=g['depth_p90_cm'],깊이평균=g['depth_mae_cm'],한쪽만=g['one_sided_pct'],d입구=abs(A[0]['portal_pct']-Z[0]['portal_pct']),d벽누출=abs(A[0]['raw_gap']-Z[0]['raw_gap']),초기겹침=n['raw_iou_pct'],초기다른칸=len(set(map(tuple,A[2]['raw_xyz']))^set(map(tuple,Z[2]['raw_xyz']))),난수일치LR=n['lr_noise_same_pct'],고해상도겹침=n['hr_iou_pct'],평균F25=(A[0]['f25']+Z[0]['f25'])/2,평균판제외=(A[0]['f25_no_plate']+Z[0]['f25_no_plate'])/2,평균soft=(A[0]['soft25']+Z[0]['soft25'])/2,평균벽누출=(A[0]['raw_gap']+Z[0]['raw_gap'])/2,평균입구=(A[0]['portal_pct']+Z[0]['portal_pct'])/2); out.append(o); print({k:(round(v,2) if isinstance(v,float) else v) for k,v in o.items()},flush=True)
for n,x in (('정밀도_점수.csv',rows),('정밀도_쌍.csv',out)):
    with open(D/n,'w',encoding='utf-8-sig',newline='') as g: w=csv.DictWriter(g,x[0].keys()); w.writeheader(); w.writerows(x)
