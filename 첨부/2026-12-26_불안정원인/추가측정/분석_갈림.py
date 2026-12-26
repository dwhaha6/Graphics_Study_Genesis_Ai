"""첫 단계에서 뒤집힌 칸이 늘 같은 무리인지(동전 던지기처럼 두 모습 사이를 오가는지)"""
import sys,json,numpy as np
from pathlib import Path
D=Path(sys.argv[1])/'first'; pool=lambda a:a.reshape(32,2,32,2,32,2).max((1,3,5))>0
from collections import Counter
for b in ('B22','B24'):
    z=np.load(D/f'{b}.npz'); n=[k[:-7] for k in z.files if k.endswith('_logits')]; P={k:pool(z[k+'_logits']) for k in n}; A=P['A']; F={k:(P[k]!=A) for k in n if k not in('A','A2')}
    tot=sum(f.astype(int) for f in F.values()); print('##',b,'비교 수',len(F),'한 번이라도 바뀐 칸',int((tot>0).sum()),'| 네 번 넘게 바뀐 칸',int((tot>=4).sum()),'| 높이(모델 y)별 자주 바뀐 칸',dict(Counter(np.argwhere(tot>=4)[:,1].tolist())))
    # 자주 바뀌는 칸을 이웃끼리 묶어 무리별로 켜짐 비율
    from scipy.ndimage import label
    L,m=label(tot>=3,np.ones((3,3,3)))
    for i in range(1,m+1):
        k=L==i
        if k.sum()<8: continue
        on={q:round(float(P[q][k].mean()),2) for q in n}; v=np.array(list(on.values())); print(f'  무리{i}: {k.sum()}칸, 범위 {np.argwhere(k).min(0).tolist()}~{np.argwhere(k).max(0).tolist()}, A 켜짐 {on["A"]}, B 켜짐 {on["B"]} | 거의 다 켜짐(>.8) {(v>.8).sum()} · 거의 다 꺼짐(<.2) {(v<.2).sum()} · 중간 {((v>=.2)&(v<=.8)).sum()} / {len(v)}')
