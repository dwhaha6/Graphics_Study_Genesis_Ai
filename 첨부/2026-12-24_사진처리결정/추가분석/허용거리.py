"""(12-24) 채점 허용 거리(25 cm)를 바꿨을 때 점수. 키트와 같은 카메라·식, 거리만 바꿈"""
import sys,csv,numpy as np
from pathlib import Path
K=Path('/home/kdu/gen/map_idea/jeju/selref/prof_1224/점검/KDW23'); sys.path.insert(0,str(K))
from geo import mesh,read,pose,Tree,screen; from metrics import to_world
A=Path('/mnt/d/map_work/jeju_v5/결과_1224/교수님_새실험/생성/run1/audit'); TT=[.15,.2,.25,.3,.35,.5,.75,1.]; O=K.parent/'허용거리.csv'; rows=[]
for b in ('B21','B22','B23','B24'):
    u=read(K/'bench'/b/'scene.json')['metres_per_unit']; T=Tree(*mesh(K/'bench'/b/'ref.npz')); cams=[screen(pose(z,23,3.12*u),np.deg2rad(22.),192) for z in (38,128,218,308)]; ref=[T.cast(*c)[0] for c in cams]
    for c in ('clean','angle','zoom','extra'):
        for a in ('keep','repair','drop'):
            if a=='drop' and c!='clean': rows.append(dict(rows[[(r['b'],r['case'],r['action']) for r in rows].index((b,'clean','drop'))],case=c)); continue   # 제외는 네 상황 파일이 같음(아래에서 확인)
            v,f=mesh(A/b/c/'0'/(a+'.npz')); q=Tree(to_world(v.astype(float),u),f); p=[q.cast(*k)[0] for k in cams]; nr=sum(np.isfinite(x).sum() for x in ref); npd=sum(np.isfinite(x).sum() for x in p); d=np.concatenate([np.abs(x-y)[np.isfinite(x)&np.isfinite(y)] for x,y in zip(ref,p)])
            rows.append(dict(b=b,case=c,action=a,**{f'f{int(t*100)}':200*(d<=t).sum()/(nr+npd) for t in TT},med=np.median(d))); print(b,c,a,[round(rows[-1][f'f{int(t*100)}'],1) for t in TT],round(rows[-1]['med'],3),flush=True); del q,v,f
with O.open('w',newline='') as fp: w=csv.DictWriter(fp,list(rows[0])); w.writeheader(); w.writerows(rows)
print('끝')
