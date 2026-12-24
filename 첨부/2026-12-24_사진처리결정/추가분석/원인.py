import sys,csv,json,numpy as np
from pathlib import Path
from collections import Counter
from scipy.stats import spearmanr
K=Path('/home/kdu/gen/map_idea/jeju/selref/prof_1224/점검/KDW23'); sys.path[:0]=[str(K)]
from geo import read; from candidates import Evidence,choose,ACTIONS,R
A=Path('/mnt/d/map_work/jeju_v5/결과_1224/교수님_새실험/생성/run1/audit'); BK=Path('/home/kdu/gen/map_idea/jeju/selref/prof_1224/kit/KDW23/bench'); LI=A.parent/'log/bench_inputs'
V={(r['b'],r['case'],r['action']):r for r in csv.DictReader(open('보조분석.csv',encoding='utf-8-sig'))}; B=['B21','B22','B23','B24']; C=['clean','angle','zoom','extra']
want=dict(clean='keep',angle='repair',zoom='repair',extra='drop')
print('== 보정 카메라가 상황마다 얼마나 같은가'); 
for b in B:
    F=[read(LI/b/(c+'.json'))['fit'] for c in C[:3]]; j=[1,2,3,1][B.index(b)]; T=[np.array(x['proposal']['frames'][j]['transform_matrix']) for x in F]; fo=[x['proposal']['frames'][j]['camera_angle_x'] for x in F]; print(b,'위치 차 최대',max(np.abs(T[0]-t).max() for t in T),'화각 차',np.ptp(fo))
rows=[]; pick={}
for b in B:
    ext=np.array(read(BK/b/'prior.json')['extent'])
    for c in C:
        z=np.load(A/b/c/'0/cells_log.npz'); E=Evidence(BK/b,read(BK/b/'inputs'/(c+'.json'))['observed']); n=list(z['names']); r0={}
        for st in ('preview','ss'):
            kit={};box={};fr={}
            for a in ACTIONS:
                x=z[f'{st}_{a}'].astype(int); p=((x+.5)/64-.5)@R.T; m=(np.abs(p)<=ext/2+1.5/64).all(1); kit[a]=float(z['loss'][n.index(f'{st}_{a}')]); box[a]=E.loss(x[m],64); fr[a]=100*(1-m.mean()); rows.append((b,c,st,a,kit[a],box[a],fr[a],float(V[b,c,a]['f25']),float(V[b,c,a]['f25_box'])))
            pick[b,c,st]=(choose(kit),choose(box)); print(b,c,st,'상자 밖 칸 %',[round(fr[a],1) for a in ACTIONS],'손실',[round(kit[a],4) for a in ACTIONS],'→ 상자 안만',[round(box[a],5) for a in ACTIONS],'선택',pick[b,c,st],'의도',want[c])
X=[r for r in rows]
for st in ('preview','ss'):
    q=[r for r in X if r[2]==st]; print(st,'손실과 상자 밖 칸 비율 상관',spearmanr([r[4] for r in q],[r[6] for r in q])[0].round(2),'손실과 f25',spearmanr([r[4] for r in q],[r[7] for r in q])[0].round(2))
f=lambda b,c,a,m:float(V[b,c,a][m])
for st in ('preview','ss'):
    for i,nm in enumerate(('키트','상자 안만')):
        print(st,nm,'의도 일치',sum(pick[b,c,st][i]==want[c] for b in B for c in C),'/16 f25 %.2f'%np.mean([f(b,c,pick[b,c,st][i],'f25') for b in B for c in C]),'바깥 뺀 %.2f'%np.mean([f(b,c,pick[b,c,st][i],'f25_box') for b in B for c in C]))
print('새 방법이 최선과 같은 건',sum(pick[b,c,'preview'][0]==max(ACTIONS,key=lambda a:f(b,c,a,'f25')) for b in B for c in C),'기하',sum(want[c]==max(ACTIONS,key=lambda a:f(b,c,a,'f25')) for b in B for c in C))
print('건물별 (기하, fast, coarse, oracle, drop)',{b:[round(np.mean([f(b,c,want[c],'f25') for c in C]),1),round(np.mean([f(b,c,pick[b,c,'preview'][0],'f25') for c in C]),1),round(np.mean([f(b,c,pick[b,c,'ss'][0],'f25') for c in C]),1),round(np.mean([max(f(b,c,a,'f25') for a in ACTIONS) for c in C]),1),f(b,'clean','drop','f25')] for b in B})
