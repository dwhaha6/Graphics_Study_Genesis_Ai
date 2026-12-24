"""(12-24) 받은 결과가 생기는 대로: 키트 채점(확인용) + 건물 바깥(기준 건물 상자에서 0.5 m 넘게 벗어난 면)을 뺀 채점 + 선택 점수를 안내서 뜻대로 다시 계산. 키트 파일은 그대로 두고 부르기만 함"""
import sys,csv,time,json,numpy as np
from pathlib import Path
K=Path('/home/kdu/gen/map_idea/jeju/selref/prof_1224/점검/KDW23'); sys.path[:0]=[str(K),str(K.parent)]
from evaluate import evaluate; from geo import mesh,read; from candidates import Evidence,choose,ACTIONS,R; from 손실차이 import exact
A=Path('/mnt/d/map_work/jeju_v5/결과_1224/교수님_새실험/생성/run1/audit'); O=K.parent/'보조분석.csv'; S=K.parent/'선택재계산.json'; BK=Path('/home/kdu/gen/map_idea/jeju/selref/prof_1224/kit/KDW23/bench')
done={(r['b'],r['case'],r['action']) for r in csv.DictReader(O.open(encoding='utf-8-sig'))} if O.exists() else set(); sel=read(S) if S.exists() else {}; t0=time.time()
while time.time()-t0<9000:
    todo=[(b,c) for b in ('B21','B22','B23','B24') for c in ('clean','angle','zoom','extra') if any((b,c,a) not in done for a in ACTIONS)]
    if not todo: break
    ready=[(b,c) for b,c in todo if (A/b/c/'0/ok.json').exists() and all((A/b/c/'0'/(a+'.npz')).exists() for a in ACTIONS)]
    if not ready: time.sleep(15); continue
    b,c=ready[0]; d=A/b/c/'0'; s=read(BK/b/'scene.json'); u=s['metres_per_unit']; rv,_=mesh(BK/b/'ref.npz'); lo,hi=rv.min(0)-.5,rv.max(0)+.5
    z=np.load(d/'cells_log.npz'); E=Evidence(BK/b,read(BK/b/'inputs'/(c+'.json'))['observed']); q={}
    for st in ('preview','ss'):
        k={a:float(z['loss'][list(z['names']).index(f'{st}_{a}')]) for a in ACTIONS}; e={a:exact(E,z[f'{st}_{a}'].astype(int),int(z['res'][0])) for a in ACTIONS}; q[st]=dict(kit=k,exact=e,pick_kit=choose(k),pick_exact=choose(e))
    sel[f'{b}/{c}']=q; S.write_text(json.dumps(sel,indent=1))
    for a in ACTIONS:
        if (b,c,a) in done: continue
        v,f=mesh(d/(a+'.npz')); v=v.astype(np.float64); f=f.astype(np.int32); e=evaluate(BK/b,v,f); w=(v@R.T)*u; m=((w>=lo)&(w<=hi)).all(1); g=f[m[f].all(1)]; e2=evaluate(BK/b,v,g)
        row=dict(b=b,case=c,action=a,**{k:round(x,3) for k,x in e.items()},faces=len(f),out_face_pct=round(100*(1-len(g)/len(f)),2),**{k+'_box':round(e2[k],3) for k in ('f25','recall25','precision25','wall_pct','raw_gap')})
        new=not O.exists()
        with O.open('a',newline='',encoding='utf-8-sig' if new else 'utf-8') as fp:
            wr=csv.DictWriter(fp,list(row)); new and wr.writeheader(); wr.writerow(row)
        done.add((b,c,a)); print(time.strftime('%T'),b,c,a,row['f25'],row['f25_box'],row['out_face_pct'],flush=True); del v,f,w,m,g
print('끝',len(done))
