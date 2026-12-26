import numpy as np,glob
R='결과/fresh26/initial/'
for b in ('B22','B24'):
    f=lambda c:np.load(glob.glob(R+f'{b}/{c}/center/**/result.npz',recursive=True)[0],allow_pickle=False)
    A,B=f('A'),f('B'); a,p=A['pooled'].astype(float).squeeze(),B['pooled'].astype(float).squeeze()
    ch=(a>0)^(p>0); m=np.maximum(abs(a),abs(p))[ch]; s=np.minimum(abs(a),abs(p))[ch]; on=np.where(a>0,a,p)[ch]; off=np.where(a>0,p,a)[ch]
    near=np.zeros_like(ch)
    for ax in range(3):
        x=np.swapaxes(ch,ax,0); n=np.swapaxes(near,ax,0); n[1:]|=x[:-1]; n[:-1]|=x[1:]
    c=near&~ch; v=np.maximum(abs(a),abs(p))[c]; t=np.percentile(v,10)
    print(b,'전환',ch.sum(),'큰 쪽 중앙',np.median(m).round(1),'최소',m.min().round(1),'| 작은 쪽 중앙',np.median(s).round(1),'10%',np.percentile(s,10).round(1),'최소',s.min().round(1))
    print('  켜진 쪽 값 중앙',np.median(on).round(1),'꺼진 쪽 값 중앙',np.median(off).round(1),'| 양쪽 모두 |값|<5:',int((m<5).sum()),'<10:',int((m<10).sum()),'<20:',int((m<20).sum()),'| 한쪽이라도 <5:',int((s<5).sum()),'<10',int((s<10).sum()))
    print('  이웃 하위10% 경계',t.round(1),'그 아래 비율',(100*(m<=t).mean()).round(1),'이웃 중앙',np.median(v).round(1),'이웃 수',c.sum(),'이웃 중 켜진',int((c&(a>0)).sum()),'켜진 이웃 중앙',np.median(np.maximum(abs(a),abs(p))[c&(a>0)]).round(1),'꺼진 이웃 중앙',np.median(np.maximum(abs(a),abs(p))[c&(a<=0)]).round(1))
