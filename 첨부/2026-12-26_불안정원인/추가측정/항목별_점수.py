import sys,csv,numpy as np; sys.dont_write_bytecode=True
from pathlib import Path
from geo import mesh,read,R,Tree,screen,pose
from metrics import wall_points,to_world
exec(open('지표시험_정답변형.py').read().split("for b in ('B22'")[0].split('from surface25 import measure')[1])
rows=list(csv.DictReader(open('정밀도_점수.csv',encoding='utf-8-sig')))
O='결과/extra/out/full/'
for b in ('B22','B24'):
    for bit in ('16','32'):
        q=[r for r in rows if r['건물']==b and r['비트']==bit]; print(b,bit,'비트 4채 평균',{k:(round(np.mean([float(r[k]) for r in q]),1),[round(float(r[k])) for r in q]) for k in ('f25','벽일치','벽누출','입구막힘')})
    d=Path('bench')/b; s=read(d/'scene.json'); u=s['metres_per_unit']; v,f=mesh(d/'ref.npz'); p,n,_=wall_points(s); lo=np.r_[p.min(0)[:2],v[:,2].min()]; hi=p.max(0); bv,bf=box(lo,hi); bf=bf.astype(f.dtype)
    rays=[screen(pose(az,23,3.12*u),np.deg2rad(22.),192) for az in (38,128,218,308)]
    D=lambda T:np.concatenate([T.cast(*r)[0] for r in rays]); ref=D(Tree(v,f)); bx=D(Tree(bv,bf)); hit=np.isfinite(ref); gap=np.where(np.isfinite(bx),abs(bx-ref),9.)
    print(b,'정답에 닿은 광선',hit.sum(),'상자와 10cm 넘게 다름 %',round(100*(gap[hit]>.10).mean(),1),'15cm',round(100*(gap[hit]>.15).mean(),1),'25cm',round(100*(gap[hit]>.25).mean(),1))
    def det(z,t): S=hit&(gap>t); return round(100*np.mean(np.isfinite(z[S])&(abs(z[S]-ref[S])<=t)),1)
    def pr(k,z): print(f'  {k:16s} 세부(10) {det(z,.10):5.1f} 세부(15) {det(z,.15):5.1f} 세부(25) {det(z,.25):5.1f}')
    pr('정답',ref); pr('상자',bx); pr('옆 5cm',D(Tree(v+[.05,0,0],f))); pr('옆 10cm',D(Tree(v+[.1,0,0],f))); pr('1% 크게',D(Tree((v-v.mean(0))*1.01+v.mean(0),f)))
    for bit in ('16','32'):
        for a in ('a','z','ac','zc'):
            z=np.load(O+f'f{bit}_{b}_{a}.npz'); k=z.files; V=z['v'] if 'v' in k else z['vertices']; F=z['f'] if 'f' in k else z['faces']; pr(f'{bit}비트 {a}',D(Tree(to_world(V.astype(float),u),F)))
