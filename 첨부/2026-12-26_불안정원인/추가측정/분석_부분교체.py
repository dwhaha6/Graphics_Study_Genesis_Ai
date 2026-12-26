import sys,numpy as np,json
from pathlib import Path
K=Path('KDW26'); sys.path.insert(0,str(K))
from geo import read,mesh,Tree; from metrics import to_world,closed_portal; import report26 as rp
from readout25 import _depth_gap
D=Path(sys.argv[1]); u=read(K/'bench/B24/scene.json')['metres_per_unit']; s=read(K/'bench/B24/scene.json')
g,h=np.meshgrid(np.linspace(-.99,.99,100),np.linspace(-9.8725,-7.5775,100)); o=np.stack([g.ravel(),np.full(g.size,-5.75),h.ravel()],1)
_,ref=rp.measure('B24',D/'shape/s0_AA_mesh.npz'); out=[]
for f in [D/'shape/s0_AA_mesh.npz',D/'shape/s0_AB_mesh.npz']+sorted((D/'shape').glob('sub_*_mesh.npz'))+[D/f'shape/s{q}_{k}_mesh.npz' for q in (1,2) for k in ('AA','AB','BA','BB')]:
    if not f.exists(): continue
    m,d=rp.measure('B24',f); v,F=mesh(f); r=Tree(to_world(v,u),F).cast(o,np.tile([0.,1,0],(g.size,1)))[0]; e=_depth_gap(ref,d); x=dict(이름=f.name[:-9],입구막힘=m['portal_pct'],문안쪽2m까지막힘=float(100*np.mean(r<2.25)),f25=m['f25'],soft25=m['soft25'],벽누출=m['raw_gap'],AA와깊이차P90=e['depth_p90_cm']); out.append(x); print({k:(round(y,1) if isinstance(y,float) else y) for k,y in x.items()},flush=True)
json.dump(out,open(D/'부분교체_점수.json','w'),ensure_ascii=False,indent=1)
