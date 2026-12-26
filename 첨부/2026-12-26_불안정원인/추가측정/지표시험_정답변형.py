import sys,numpy as np; sys.dont_write_bytecode=True
from pathlib import Path
from geo import mesh,read,R,Tree
from metrics import wall_points,closed_portal,to_world
from surface25 import measure
def quad(P): return np.array(P,float),np.array([[0,1,2],[0,2,3]])
def box(lo,hi):
    c=np.array([[x,y,z] for x in (lo[0],hi[0]) for y in (lo[1],hi[1]) for z in (lo[2],hi[2])],float); f=[]
    for a,b,c1,d in ((0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)): f+=[[a,b,c1],[a,c1,d]]
    return c,np.array(f)
for b in ('B22','B24'):
    d=Path('bench')/b; s=read(d/'scene.json'); u=s['metres_per_unit']; v,f=mesh(d/'ref.npz'); p,n,_=wall_points(s)
    print(b,'정답 크기 m',(v.max(0)-v.min(0)).round(1),'벽 범위',p.min(0).round(1),p.max(0).round(1),'문 크기',s['entrance_size_m'],'중심',np.round(s['entrance_center_m'],2))
    c=np.array(s['entrance_center_m']); w,h=s['entrance_size_m']; q,qf=quad([c+[-w/2,0,-h/2],c+[w/2,0,-h/2],c+[w/2,0,h/2],c+[-w/2,0,h/2]])
    lo=np.r_[p.min(0)[:2],v[:,2].min()]; hi=p.max(0); bv,bf=box(lo,hi)
    C={'정답 그대로':(v,f)}
    for t in (.1,.2,.3,.5): C[f'정답을 옆으로 {t*100:.0f}cm']=(v+[t,0,0],f)
    C['정답 1% 크게']=((v-v.mean(0))*1.01+v.mean(0),f); C['정답 3% 크게']=((v-v.mean(0))*1.03+v.mean(0),f)
    C['정답인데 문만 막음']=(np.vstack([v,q]),np.vstack([f,qf+len(v)])); C['창문·문 없는 상자']=(bv,bf)
    for k,(x,g) in C.items():
        g=np.ascontiguousarray(g,np.int32) if f.dtype==np.int32 else np.ascontiguousarray(g,f.dtype); m=measure(d,x/u@R,g); T=Tree(x,g)
        print(f"  {k:18s} F25 {m['f25']:6.1f} soft25 {m['soft25']:6.1f} 평균(15~100cm) {m['favg']:6.1f} F15 {m['f15']:6.1f} F50 {m['f50']:6.1f} 벽일치 {m['wall_pct']:6.1f} 벽뚫림 {m['raw_gap']:5.1f} 문막힘 {closed_portal(T,s):5.1f}")
