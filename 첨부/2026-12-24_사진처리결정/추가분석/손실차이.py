# (12-24) 키트 손실(가장 가까운 칸 하나의 허용 거리만 봄) 대 안내서 뜻대로의 손실(칸마다 허용 거리를 따져 가장 유리한 칸) 차이가 실제 크기의 생성 결과에서 선택을 얼마나 바꾸는지.
# 지난 16채 144개 메시의 겉면을 64칸 격자로 바꿔 대신 씀(실제 중간 구조가 아님 → 참고용)
import sys,os,csv,zlib,itertools,numpy as np
from multiprocessing import Pool
K='/home/kdu/gen/map_idea/jeju/selref/prof_1224/점검/KDW23'; sys.path.insert(0,K); os.environ.setdefault('OMP_NUM_THREADS','2')
from candidates import Evidence,choose,R,project; from geo import read; from metrics import surface; from pathlib import Path; from scipy.spatial import cKDTree
Z='/mnt/d/map_work/jeju_v5/결과_1222/교수님_후속실험/run2/mesh_zz/'; D=Path('/home/kdu/gen/map_idea/jeju/selref/prof_1222/night/KDW_Pixal3D/data'); O='/home/kdu/gen/map_idea/jeju/selref/prof_1224/점검/손실차이.csv'
def exact(E,cells,res):
    pts=((np.asarray(cells)+.5)/res-.5)@R.T; L=[]
    for a,T,f in E.refs:
        uv=project(pts,T,f,E.n); radius=np.sqrt(3)/(2*res); focal=E.n/(2*np.tan(f/2)); depth=(T[:3,3]-pts)@T[:3,2]
        rad=radius*np.sqrt(focal**2+np.sum((uv-E.n/2)**2,axis=1))/(depth-radius); fg=np.argwhere(a)[:,::-1]+.5
        outside=np.maximum(cKDTree(fg).query(uv)[0]-rad-.71,0.); near=cKDTree(uv).query(fg)[0]; best=np.zeros(len(fg)); idx=np.where(near>rad.min()+.71)[0]   # 이보다 가까우면 벌점이 0 일 수밖에 없음
        if len(idx):   # 가까운 칸 96개만 보고, 그 바깥 칸이 더 유리할 수 없는지 확인
            tr=cKDTree(uv); rm=max(rad.max(),1.); left=idx; k=min(96,len(uv))
            while len(left):   # 바깥 칸이 더 유리할 수 없다고 확인된 화소만 확정, 나머지는 칸 수를 4배로
                dd,ii=tr.query(fg[left],k=k); val=(np.maximum(dd-rad[ii]-.71,0)/np.maximum(rad[ii],1.)).min(1); ok=((dd[:,-1]-rm-.71)/rm>=np.minimum(val,1.)-1e-12)|(k>=len(uv)); best[left[ok]]=np.minimum(val[ok],1.); left=left[~ok]; k=min(k*4,len(uv))
        L.append(.5*np.minimum(outside/np.maximum(rad,1.),1.).mean()+.5*best.mean())
    return float(np.mean(L))
def dec(b,shape,dt):
    k=np.dtype(dt).itemsize; a=np.frombuffer(b,np.uint8).reshape(k,-1).T.copy().view(dt).reshape(shape); return np.cumsum(a,axis=0,dtype=dt) if np.dtype(dt).kind in 'iu' else a
def one(t):
    b,s,a=t; r=zlib.decompress(open(f'{Z}confirm__{b}__{s}__{a}.zz','rb').read()); h,nv,dv,nf,df=r[:128].decode().strip().split('|'); nv,nf=int(nv),int(nf); k=128+nv*3*np.dtype(dv).itemsize; v=dec(r[128:k],(nv,3),dv).astype(float); f=dec(r[k:],(nf,3),df)
    p=surface(v.astype(np.float32),f,300000); c=np.unique(np.clip(np.floor((p+.5)*64),0,63).astype(int),axis=0); E=Evidence(D/b,dict(meta=read(D/b/'exact/transforms.json'),candidate=1)); return dict(b=b,seed=s,arm=a,kit=E.loss(c,64),exact=exact(E,c,64),cells=len(c))
if __name__=='__main__':
    J=[(f'B{b:02d}',s,a) for b in range(5,21) for s in(0,) for a in('A','K','D15')]
    rows=[]
    for i,t in enumerate(J):
        rows.append(one(t)); i%6==0 and print(i,rows[-1],flush=True)
    with open(O,'w',newline='') as fp: w=csv.DictWriter(fp,list(rows[0])); w.writeheader(); w.writerows(rows)
    d={(r['b'],r['seed'],r['arm']):r for r in rows}; x=np.array([r['kit']-r['exact'] for r in rows]); print('손실 크기 중앙',np.median([r['kit'] for r in rows]),'차이(키트-정확) 중앙·95%·최대',np.median(x),np.percentile(x,95),x.max(),'문턱 0.0005')
    n=fl=near=0
    for b in range(5,21):
        for s in (0,):
            for tr in (('D15','A','K'),('A','D15','K'),('A','K','D15')):
                g=[d[(f'B{b:02d}',s,a)] for a in tr]; c=[choose({n_:r[m] for n_,r in zip(('keep','repair','drop'),g)}) for m in('kit','exact')]; n+=1; fl+=c[0]!=c[1]
    print('선택 비교',n,'건 중 바뀜',fl)
    g=[(d[(f'B{b:02d}',s,p)],d[(f'B{b:02d}',s,q)]) for b in range(5,21) for s in(0,) for p,q in(('A','K'),('A','D15'),('K','D15'))]; z=np.array([[abs(p['kit']-q['kit']),abs((p['kit']-q['kit'])-(p['exact']-q['exact']))] for p,q in g]); print('두 후보 손실 차이의 계산법 오차 중앙·95%·최대',np.median(z[:,1]),np.percentile(z[:,1],95),z[:,1].max(),'| 두 후보 손실 차이 중앙',np.median(z[:,0]))
