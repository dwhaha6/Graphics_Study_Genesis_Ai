"""첫 단계: 사진 특징 → 12단계 → 최종 출력에서 A·B 차이의 크기, 카메라 이동량별 전환 칸 수, 전환 칸이 0 근처인지(전환을 보기 전에 A 값으로 구간을 나눔)"""
import sys,json,numpy as np
from pathlib import Path
D=Path(sys.argv[1])/'first'
pool=lambda a:a.reshape(32,2,32,2,32,2).max((1,3,5))
for b in ('B22','B24'):
    j=json.load(open(D/f'{b}.json')); z=np.load(D/f'{b}.npz'); R={r['name']:r for r in j['rows']}; B=R['B']; A2=R['A2']
    print('####',b,'자료형',j['dtype']); print('A 반복: 특징 차',A2['proj_rms'],'12단계 최대차',max(A2['xt']),'최종 출력 최대차',A2['logit_max'],'전환',A2['flips64'],A2['flips32'])
    print('사진 특징 상대차 %.2e (형 변환 뒤 %.2e, 달라진 숫자 %.1f%%)'%(B['proj_rms']/B['proj_base'],B['proj_rms_cast']/B['proj_base'],B['proj_changed_cast_pct']))
    st=[float(np.sqrt(np.mean(x.astype(float)**2))) for x in z['step_xt']]
    print('단계 | A·B 상태 차(상대) | 그 단계에서 새로 생긴 차(상대) | 예측 형상 차(상대)')
    for i in range(12): print(f"{i+1:2d} | {B['xt'][i]/j['xt_base'][i]:.2e} | {st[i]/j['xt_base'][i]:.2e} | {B['x0'][i]/j['x0_base'][i]:.2e}")
    la,lb=z['A_logits'].astype(float),z['B_logits'].astype(float); print('최종 출력 상대차 %.2e'%(B['logit_rms']/j['logit_base']),'전환 64격자',B['flips64'],'32격자',B['flips32'],'켜진 칸',int((la>0).sum()),int((pool(la)>0).sum()))
    for nm,a,c in (('64격자',la,lb),('32격자',pool(la),pool(lb))):
        d=np.abs(a-c); fl=(a>0)!=(c>0); print(' ',nm,'출력 변화 |A-B| 50·90·99·100백분위',np.percentile(d,[50,90,99,100]).round(3).tolist(),'전환 칸의 |A| 중앙',round(float(np.median(np.abs(a[fl]))),2) if fl.any() else None,'전환 칸의 변화 중앙',round(float(np.median(d[fl])),2) if fl.any() else None,'전체 |A| 중앙',round(float(np.median(np.abs(a))),2))
        for lo,hi in ((0,.5),(.5,1),(1,2),(2,4),(4,8),(8,16),(16,1e9)):
            k=(np.abs(a)>=lo)&(np.abs(a)<hi); print(f'     |A| {lo}~{hi}: 칸 {k.sum()} 전환 {(fl&k).sum()} ({100*(fl&k).sum()/max(1,k.sum()):.2f}%) 변화 중앙 {np.median(d[k]) if k.any() else 0:.3f}')
    print('카메라 이동량별(화소: 전환 32격자 네 방향, 출력 상대차 평균)')
    for rad in (.0025,.01,.025,.05,.1,.25):
        r=[R[f'{l}_{rad}'] for l in ('yaw_minus','yaw_plus','zoom_minus','zoom_plus')]; print(f'  {rad}: 전환32 {[x["flips32"] for x in r]} 전환64 {[x["flips64"] for x in r]} 특징차 {np.mean([x["proj_rms"]/x["proj_base"] for x in r]):.2e} 출력차 {np.mean([x["logit_rms"] for x in r])/j["logit_base"]:.2e} 단계별 {[float("%.1e"%(np.mean([x["xt"][i] for x in r])/j["xt_base"][i])) for i in (0,3,6,9,11)]}')
