"""시드 0·1·2 × 네 조건(+자기 칸 교체)의 점수 · 입구 막힘 · 막 면적. 채점은 교수님 report26.measure 그대로"""
import sys,csv,numpy as np
from pathlib import Path
K=Path('KDW26'); sys.path.insert(0,str(K))
from geo import read,mesh,Tree; from metrics import to_world; import report26 as rp
D=Path(sys.argv[1])/'shape'; s=read(K/'bench/B24/scene.json'); u=s['metres_per_unit']; rows=[]; dep={}
for f in sorted(D.glob('*_mesh.npz')):
    n=f.name[:-9]; m,d=rp.measure('B24',f); dep[n]=d; v,F=mesh(f); w=to_world(v,u); t=w[F]; c=t.mean(1); k=(np.abs(c[:,0])<.99)&(c[:,2]>-9.8725)&(c[:,2]<-7.5775)&(c[:,1]>-5.75)&(c[:,1]<-4.2); t=t[k]; c=c[k]; q=np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]); ar=np.linalg.norm(q,axis=1)/2; vt=np.abs(q[:,1])>np.cos(np.pi/6)*2*ar
    gx,gz=np.meshgrid(np.linspace(-.99,.99,160),np.linspace(-9.8725,-7.5775,160)); o=np.stack([gx.ravel(),np.full(gx.size,-5.75),gz.ravel()],1); r=Tree(w,F).cast(o,np.tile([0.,1,0],(gx.size,1)))[0]-5.75
    rows.append(dict(이름=n,f25=m['f25'],soft25=m['soft25'],f25_판제외=m['f25_no_plate'],벽누출=m['raw_gap'],입구막힘=m['portal_pct'],바깥막면적=float(ar[vt&(c[:,1]<-5)].sum()),안쪽막면적=float(ar[vt&(c[:,1]>=-5)].sum()),바깥막덮음=float(100*np.mean(r<-5.0)))); print({k:(round(v,2) if isinstance(v,float) else v) for k,v in rows[-1].items()},flush=True)
with open(Path(sys.argv[1])/'점수.csv','w',encoding='utf-8-sig',newline='') as g: w=csv.DictWriter(g,rows[0].keys()); w.writeheader(); w.writerows(rows)
S={r['이름']:r for r in rows}
for q in range(3):
    if f's{q}_BA' not in S: continue
    for k in ('입구막힘','바깥막면적','f25','soft25','벽누출'):
        a,b,c,d=[S[f's{q}_{x}'][k] for x in ('AA','AB','BA','BB')]; print(f'시드{q} {k}: 네 값 AA {a:.2f} AB {b:.2f} BA {c:.2f} BB {d:.2f} | 칸 효과 {b-a:+.2f} {d-c:+.2f} | 카메라 효과 {c-a:+.2f} {d-b:+.2f} | 상호작용 {d-c-b+a:+.2f}')
from readout25 import _depth_gap
for q in range(3):
    for l,r in (('AA','AB'),('BA','BB'),('AA','BA'),('AB','BB'),('AA','BB')):
        if f's{q}_{r}' in dep: g=_depth_gap(dep[f's{q}_{l}'],dep[f's{q}_{r}']); print(f'시드{q} {l}-{r} 깊이차 90백분위 {g["depth_p90_cm"]:.1f} cm 평균 {g["depth_mae_cm"]:.1f} 한쪽만 {g["one_sided_pct"]:.2f}%')
