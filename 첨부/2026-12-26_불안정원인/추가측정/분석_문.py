"""문 자리 막: 고해상도 결과마다 바깥/안쪽 막의 각 자리에 면이 있는지, 없으면 왜 없는지(칸 자체가 없음 / 면 판정 0 이하 / 이웃 칸 빠짐)를 디코더 출력으로 나눔"""
import sys,numpy as np,json
from pathlib import Path
K=Path('KDW26'); sys.path.insert(0,str(K))
from geo import read
D=Path(sys.argv[1]); s=read(K/'bench/B24/scene.json'); u=s['metres_per_unit']; N=1024
ix=lambda m:(m/u+.5)*N   # 모델 좌표(m) -> 칸
X=(int(np.ceil(ix(-.99))),int(np.floor(ix(.99)))); Y=(int(np.ceil(ix(-9.8725))),int(np.floor(ix(-7.5775)))); LAY={'바깥':ix(5.32),'안쪽':ix(4.52)}   # 모델 y = 세계 z, 모델 z = -세계 y
OFF=np.array([[0,0,0],[1,0,0],[1,1,0],[0,1,0]])
def grid(t):
    c=t['door_xyz'].astype(int); f=t['door_feat']; V={tuple(k):i for i,k in enumerate(c)}; out={}
    for nm,z0 in LAY.items():
        zs=range(int(np.floor(z0))-4,int(np.floor(z0))+5); H,W=Y[1]-Y[0]+1,X[1]-X[0]+1; state=np.zeros((H,W),int); best=np.full((H,W),np.nan)
        for i in range(W):
            for j in range(H):
                x,y=X[0]+i,Y[0]+j; ids=[V.get((x,y,z)) for z in zs]; ids=[k for k in ids if k is not None]
                if not ids: continue                          # 0 칸 없음
                lg=f[ids,5]; best[j,i]=lg.max(); st=1          # 1 칸은 있으나 면 판정 0 이하
                for k in ids:
                    if f[k,5]>0:
                        st=max(st,2)                           # 2 판정은 양수인데 이웃 칸이 빠짐
                        if all(tuple(c[k]+o) in V for o in OFF): st=3   # 3 면 있음
                state[j,i]=st
        out[nm]=(state,best)
    return out
if __name__=='__main__':
    names=sys.argv[2:]; G={n:grid(np.load(D/'shape'/f'{n}_trace.npz')) for n in names}
    for nm in LAY:
        print('##',nm,'막 · 자리 수',G[names[0]][nm][0].size)
        for n in names:
            st,b=G[n][nm]; v=b[np.isfinite(b)]; print(f'  {n:10s} 면 있음 {100*np.mean(st==3):5.1f}% | 칸 없음 {100*np.mean(st==0):5.1f}% | 판정 0 이하 {100*np.mean(st==1):5.1f}% | 이웃 빠짐 {100*np.mean(st==2):5.1f}% | 판정값 10·50·90백분위 {np.percentile(v,[10,50,90]).round(2).tolist() if len(v) else None}')
    np.savez(D/'문막_상태.npz',**{f'{n}|{nm}|{k}':G[n][nm][i] for n in names for nm in LAY for i,k in enumerate(('state','logit'))})
