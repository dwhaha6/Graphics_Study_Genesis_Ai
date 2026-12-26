"""(12-26, 우리 추가 측정) 교수님 키트 KDW26 은 고치지 않고 불러 쓰기만 한다. B24 · B22, 시드 0 중심.
 1) trace0 : B24 시드 0 의 네 조건(AA AB BA BB)을 다시 만들며 고해상도 특징 · 12단계 · latent · 디코더의 세분화/면 판정 출력을 저장. 공식 실행(fresh26)과 형상이 완전히 같은지 비교
 2) self   : AA, BB 에 자기 고해상도 칸을 교체 절차로 다시 넣은 대조(AAself, BBself)
 3) seeds  : 시드 1·2 로 네 조건 반복(8건)
 4) first  : 첫 단계(B22 · B24)의 사진 특징 · 12단계 · 최종 출력. A, A반복, B, 그리고 A 를 중심으로 보조 카메라만 0.0025~0.25 화소 움직인 것. A 궤적의 각 단계에서 조건만 B 로 바꾼 한 걸음도 기록
"""
import argparse, copy, json, sys, time, os
from contextlib import contextmanager
from pathlib import Path
import numpy as np

ap=argparse.ArgumentParser(); ap.add_argument('--kit',type=Path,required=True); ap.add_argument('--fresh',type=Path,required=True); ap.add_argument('--out',type=Path,required=True)
ap.add_argument('--parts',nargs='+',default=['trace0','self','first','seeds','subset','precision','full32']); a=ap.parse_args()
HERE=Path(__file__).resolve().parent; KIT=a.kit.resolve(); OUT=a.out.resolve(); OUT.mkdir(parents=True,exist_ok=True); sys.path.insert(0,str(KIT)); os.chdir(KIT)
import experiment as old
from infer import patch
from infer_holdout import env_for
from cross26 import use_high_grid
from design26 import check_cross, neighbors, CAM, BIDS
from margins26 import capture
from geo import read, dump, R

RES=1024
HOLD=(HERE/'HOLD').exists() and (HERE/'HOLD').read_text().strip()=='1'
def job(b,arm,seed=0): return dict(exp='e2',b=b,seed=seed,arm=arm)
def load(p):
    with np.load(p,allow_pickle=False) as z: return dict(z)
def save(p,**d):
    p.parent.mkdir(parents=True,exist_ok=True); t=p.with_suffix('.tmp')
    with t.open('wb') as f: np.savez_compressed(f,**d)
    t.replace(p); print('SAVED',p.relative_to(OUT),round(p.stat().st_size/2**20,1),'MB',flush=True)
def cpu(x,dtype=None):
    x=x.detach(); return (x.float() if x.is_floating_point() else x).cpu().numpy().astype(dtype) if dtype else (x.float() if x.is_floating_point() else x).cpu().numpy()
def rms(x): return float(np.sqrt(np.mean(np.square(x,dtype=np.float64))))

# 문 주변 상자(세계 좌표 m) -> 모델 좌표 [-.5,.5]. to_world(v)=v@R.T*u 이므로 v = w/u@R
def door_box(b):
    s=read(KIT/'bench'/b/'scene.json'); u=s['metres_per_unit']; c=np.array(s['entrance_center_m']); w,h=s['entrance_size_m']
    lo=c-[w/2+.6,1.2,h/2+.6]; hi=c+[w/2+.6,1.2,h/2+.6]; q=np.array([lo,hi])/u@R; return q.min(0),q.max(0)

@contextmanager
def record_shape(pipe,full):
    """형상 생성 한 번에 대해: 고해상도 투영 특징, 12단계 상태, latent, 디코더의 세분화 출력과 최종 7채널"""
    dec=pipe.models['shape_slat_decoder']; hr=pipe.models['shape_slat_flow_model_1024']; lr=pipe.models['shape_slat_flow_model_512']; sampler=pipe.shape_slat_sampler
    s0,d0=sampler.sample,pipe.decode_shape_slat; log={}; box=door_box('B24')
    def sample(model,noise,*args,**kw):
        out=s0(model,noise,*args,**kw); tag='hr' if model is hr else 'lr' if model is lr else None
        if tag is None: raise RuntimeError('unexpected model')
        log[tag+'_xyz']=cpu(noise.coords)[:,1:].astype(np.int16); log[tag+'_xt']=np.stack([cpu(x.feats) for x in out.pred_x_t]); log[tag+'_x0']=np.stack([cpu(x.feats) for x in out.pred_x_0])
        if full: log[tag+'_proj']=cpu(kw['cond']['proj'].feats); log[tag+'_global']=cpu(kw['cond']['global'])
        return out
    def hook(mod,args,out): log['dec_xyz']=cpu(out.coords)[:,1:].astype(np.int16); log['dec_feat']=cpu(out.feats)
    def decode(slat,res):
        h=dec.output_layer.register_forward_hook(hook)
        try: ret=d0(slat,res)
        finally: h.remove()
        log['latent_xyz']=cpu(slat.coords)[:,1:].astype(np.int16); log['latent']=cpu(slat.feats)
        for i,x in enumerate(ret[1]): log[f'sub{i}_xyz']=cpu(x.coords)[:,1:].astype(np.int16); log[f'sub{i}']=cpu(x.feats)
        return ret
    with patch(sampler,'sample',sample),patch(pipe,'decode_shape_slat',decode):
        yield log
    if 'dec_feat' not in log or 'hr_xt' not in log: raise RuntimeError('decoder/sampler not recorded')
    xyz=log['dec_xyz']; p=(xyz+.5)/RES-.5; k=np.all((p>=box[0])&(p<=box[1]),1); log['door_xyz'],log['door_feat']=xyz[k],log['dec_feat'][k]
    f=log.pop('dec_feat'); log.pop('dec_xyz'); lg=f[:,3:6]
    log['face_stat']=np.array([len(f),*(lg>0).sum(0),*(np.abs(lg)<.1).sum(0),*(np.abs(lg)<.5).sum(0)],np.int64); log['face_hist']=np.stack([np.histogram(lg[:,i],np.linspace(-20,20,401))[0] for i in range(3)])
    if full: log['all_xyz']=xyz; log['all_face']=lg.copy()

def shape_case(ctx,name,arm,seed,fixed,donor,full,pair=None):
    """교수님 generate + (필요하면) use_high_grid 를 그대로 부르고 기록만 덧붙임"""
    pipe,torch,api=ctx; m=OUT/'shape'/f'{name}_mesh.npz'; t=OUT/'shape'/f'{name}_trace.npz'
    j=OUT/'shape'/f'{name}.json'
    if m.exists() and t.exists() and j.exists() and read(j).get('version')==2:
        data=load(m)
        if pair is not None: check_cross(data,*pair,read(j)['swap'])
        print('REUSE',name,flush=True); return data
    s=time.time(); trace=None
    with record_shape(pipe,full) as log:
        if donor is None: data,rec=old.generate(pipe,torch,api,job('B24',arm,seed),fixed)
        else:
            with use_high_grid(pipe,torch,donor) as trace: data,rec=old.generate(pipe,torch,api,job('B24',arm,seed),fixed)
    if pair is not None: check_cross(data,*pair,trace)
    save(m,**data); save(t,**log); dump(j,dict(version=2,name=name,arm=arm,seed=seed,seconds=time.time()-s,swap=trace,recipe=rec['recipe'])); torch.cuda.empty_cache(); return data

def cross(ctx,seed,full):
    pre=f's{seed}_'; AA=shape_case(ctx,pre+'AA','ac',seed,None,None,full); BB=shape_case(ctx,pre+'BB','zfc',seed,AA['xyz'],None,full)
    # 교수님 verify_e2 와 같은 검사(시드 0 경로 고정이라 직접 씀)
    assert np.array_equal(AA['raw_xyz'],AA['xyz']) and np.array_equal(AA['xyz'],BB['xyz']) and np.array_equal(AA['lr_noise'],BB['lr_noise'])
    ai,bi=[np.ravel_multi_index(x['hr_xyz'].T,(64,)*3) for x in (AA,BB)]; com,i,j=np.intersect1d(ai,bi,assume_unique=True,return_indices=True)
    assert len(com)>0 and np.array_equal(AA['hr_noise'][i],BB['hr_noise'][j])
    n=len(ai)+len(bi)-2*len(com); print('SEED',seed,'고해상도에서 다른 칸',n,'' if n else 'NO HR CONTRAST',flush=True); D=dict(AA=AA,BB=BB)
    for k,arm in (('AB','ac'),('BA','zfc')):
        L,Rr=D[k[0]*2],D[k[1]*2]; D[k]=shape_case(ctx,pre+k,arm,seed,L['xyz'],Rr['hr_xyz'],full,pair=(L,Rr))
    return D

def subset(ctx):
    """카메라 A 를 고정하고 고해상도 칸 중 일부만 바꿔 어느 칸이 문을 바꾸는지 본다. 무작위로 같은 수의 칸을 더한 대조 포함"""
    from cross26 import grid_digest
    from noise25 import coordinate_noise
    D=cross(ctx,0,True); AA=D['AA']; A,B=[set(map(tuple,D[k]['hr_xyz'].tolist())) for k in ('AA','BB')]
    ceil={c for c in B-A if c[1]==16 and c[2]<=23}; foot={c for c in A-B if c[1]==10}; rest_add=(B-A)-ceil; rest_del=(A-B)-foot
    near=lambda c:np.linalg.norm(((np.array(c)+.5)/64-.5)-np.array(sum(door_box('B24')))/2)*30.39<4.
    empty=sorted({(x+i,y+j,z+k) for x,y,z in A for i,j,k in ((1,0,0),(-1,0,0),(0,1,0),(0,-1,0),(0,0,1),(0,0,-1)) if 0<=min(x+i,y+j,z+k) and max(x+i,y+j,z+k)<64}-A-(B-A)); empty=[c for c in empty if not near(c)]
    V={'천장만더함':A|ceil,'입구아래만뺌':A-foot,'나머지만바꿈':(A|rest_add)-rest_del,'천장빼고바꿈':B-ceil}
    E=np.array(empty)
    for q in range(4): r=np.random.default_rng(100+q); V[f'무작위흩어짐{q}']=A|set(map(tuple,E[r.choice(len(E),len(ceil),replace=False)].tolist()))
    for q in range(4): r=np.random.default_rng(200+q); c=E[r.integers(len(E))]; V[f'무작위뭉침{q}']=A|set(map(tuple,E[np.argsort(np.linalg.norm(E-c,axis=1),kind='stable')[:len(ceil)]].tolist()))
    info={}
    print('천장',len(ceil),'입구아래',len(foot),'나머지',len(rest_add),len(rest_del),'빈 이웃 후보',len(E),flush=True)
    for k,v in V.items():
        x=np.array(sorted(v),np.int32); d=shape_case(ctx,'sub_'+k,'ac',0,AA['xyz'],x,False); sw=read(OUT/'shape'/f'sub_{k}.json')['swap']
        assert np.array_equal(d['hr_xyz'],x) and np.array_equal(d['xyz'],AA['xyz']) and np.array_equal(d['lr_noise'],AA['lr_noise']) and sw['native_sha256']==grid_digest(AA['hr_xyz']) and np.array_equal(d['hr_noise'],coordinate_noise(x,d['hr_noise'].shape[1],0,'hr'))
        info[k]=dict(칸수=len(x),더함=len(v-A),뺌=len(A-v),더한칸=sorted(map(list,v-A)) if k.startswith('무작위') else None)
    dump(OUT/'subset.json',json.loads(json.dumps(info)))

def precision(ctx):
    """첫 단계만. (1) 흐름 모델을 32비트로 바꿔 같은 비교를 반복 (2) 카메라는 그대로 두고 시작 난수에 아주 작은 흔들림(상대 1e-4)만 더함. 전역 난수열은 건드리지 않음"""
    pipe,torch,api=ctx; sampler=pipe.sparse_structure_sampler; model=pipe.models['sparse_structure_flow_model']; d0=model.dtype
    for b in BIDS:
        f=OUT/'prec'/f'{b}.npz'
        if f.exists() and f.with_suffix('.json').exists(): print('REUSE',f.name,flush=True); continue
        def run(meta,eps=0.,q=0):
            s0=sampler.sample; got={}
            def sample(m,noise,*x,**k):
                if eps: noise=noise+eps*torch.randn(noise.shape,generator=torch.Generator().manual_seed(9000+q)).to(noise)
                r=s0(m,noise,*x,**k); got.update(xt=np.stack([cpu(v)[0] for v in r.pred_x_t])); return r
            with patch(sampler,'sample',sample): r=capture(pipe,torch,api,b,meta,0)
            return r,got['xt']
        cams={k:old.recipe(job(b,arm)) for k,arm in CAM.items()}; rows=[]; S={}
        for bits,dt in (('16',d0),('32',torch.float32)):
            model.convert_to(dt); print(b,bits,'비트 자료형',model.dtype,next(model.blocks.parameters()).dtype,flush=True); ref=None
            L=[('A',cams['A']['meta'],0.,0,0.),('A2',cams['A']['meta'],0.,0,0.),('B',cams['B']['meta'],0.,0,None)]+[(f'난수흔듦{q}',cams['A']['meta'],1e-4,q,0.) for q in range(8)]
            if bits=='32': L+=[(f'{lab}_{rad}',m,0.,0,px) for rad in (.0025,.025,.25) for lab,m,px in neighbors(KIT/'bench'/b,cams['A']['meta'],cams['A']['j'],rad) if lab!='center']
            for n,meta,eps,q,px in L:
                r,xt=run(meta,eps,q); S[f'{n}|{bits}|logits']=r['logits'].astype(np.float32); S[f'{n}|{bits}|xt']=xt; ref=ref or (r,xt)
                o=dict(b=b,bits=bits,name=n,px=px,flips64=int(((r['logits']>0)!=(ref[0]['logits']>0)).sum()),flips32=int(((r['pooled']>0)!=(ref[0]['pooled']>0)).sum()),logit_rms=rms(r['logits']-ref[0]['logits']),xt=[rms(x-y) for x,y in zip(xt,ref[1])],on32=int((r['pooled']>0).sum())); rows.append(o); print({k:v for k,v in o.items() if k!='xt'},flush=True)
        model.convert_to(d0); x,y=S['A|16|logits'],S['A|32|logits']; print(b,'카메라 그대로, 16비트와 32비트의 차이: 전환64',int(((x>0)!=(y>0)).sum()),flush=True)
        (OUT/'prec').mkdir(parents=True,exist_ok=True); dump(OUT/'prec'/f'{b}.json',dict(rows=rows,xt_base=[rms(x) for x in S['A|16|xt']],logit_base=rms(S['A|16|logits']))); save(f,**S); torch.cuda.empty_cache()

FLOWS=('sparse_structure_flow_model','shape_slat_flow_model_512','shape_slat_flow_model_1024')
def full32(ctx):
    """흐름 모델 셋(첫 단계, 저해상도, 고해상도)만 32비트로 바꿔 지난 E2 의 a z ac zc 를 다시 생성. 16비트도 같은 서버에서 함께. 디코더 · 사진 특징 추출은 그대로"""
    pipe,torch,api=ctx; d0={k:pipe.models[k].dtype for k in FLOWS}; print('원래 자료형',d0,'디코더',pipe.models['shape_slat_decoder'].dtype,flush=True)
    seeds=OUT/'prec'/'seeds.json'; rows=[]
    try:
        for bits in ('32','16'):
            for k in FLOWS: pipe.models[k].convert_to(torch.float32 if bits=='32' else d0[k])
            if not seeds.exists():
                for b in BIDS:
                    for q in (0,1,2):
                        x,y=[capture(pipe,torch,api,b,old.recipe(job(b,arm))['meta'],q) for arm in ('ac','zc')]; rows.append(dict(b=b,bits=bits,seed=q,on_a=int((x['pooled']>0).sum()),on_b=int((y['pooled']>0).sum()),flips32=int(((x['pooled']>0)!=(y['pooled']>0)).sum()),flips64=int(((x['logits']>0)!=(y['logits']>0)).sum()))); print(rows[-1],flush=True)
            for b in BIDS:
                for arm in ('a','z','ac','zc'):
                    n=f'f{bits}_{b}_{arm}'; m=OUT/'full'/f'{n}.npz'; j=m.with_suffix('.json')
                    if m.exists() and j.exists(): print('REUSE',n,flush=True); continue
                    t=time.time(); torch.cuda.reset_peak_memory_stats(); data,rec=old.generate(pipe,torch,api,job(b,arm),None); sec=time.time()-t; save(m,**data); dump(j,dict(name=n,b=b,arm=arm,bits=bits,seconds=sec,peak_gib=torch.cuda.max_memory_allocated()/2**30,recipe=rec['recipe'])); print(n,round(sec,1),'초',round(torch.cuda.max_memory_allocated()/2**30,1),'GiB',flush=True); torch.cuda.empty_cache()
    finally:
        for k in FLOWS: pipe.models[k].convert_to(d0[k])
    if rows: dump(seeds,rows)

def same_mesh(x,y): return bool(x['vertices'].shape==y['vertices'].shape and x['faces'].shape==y['faces'].shape and np.array_equal(x['vertices'],y['vertices']) and np.array_equal(x['faces'],y['faces']))

def first_stage(ctx):
    pipe,torch,api=ctx; sampler=pipe.sparse_structure_sampler; dtype=getattr(pipe.models['sparse_structure_flow_model'],'dtype',None); print('첫 단계 모델 자료형',dtype,flush=True)
    for b in BIDS:
        f=OUT/'first'/f'{b}.npz'
        if f.exists() and f.with_suffix('.json').exists(): print('REUSE',f.name,flush=True); continue
        conds={}
        def run(meta,keep=None,other=None):
            """교수님 capture 를 그대로 부르며 조건과 12단계를 받아 둠. other 를 주면 각 단계의 같은 상태에서 조건만 other 로 바꾼 한 걸음도 계산(궤적에는 영향 없음)"""
            g0,s0,o0=pipe.get_proj_cond_ss,sampler.sample,sampler.sample_once; got={}; step=[]
            def cond(*x,**k): c=g0(*x,**k); got['cond']=c; return c
            def once(model,x_t,t,tp,c=None,**k):
                out=o0(model,x_t,t,tp,c,**k)
                if other is not None:
                    alt=o0(model,x_t,t,tp,other,**k); step.append((cpu(alt.pred_x_prev-out.pred_x_prev),cpu(alt.pred_x_0-out.pred_x_0)))
                return out
            def sample(model,noise,*x,**k): r=s0(model,noise,*x,**k); got.update(noise=cpu(noise),xt=np.stack([cpu(v)[0] for v in r.pred_x_t]),x0=np.stack([cpu(v)[0] for v in r.pred_x_0])); return r
            with patch(pipe,'get_proj_cond_ss',cond),patch(sampler,'sample_once',once),patch(sampler,'sample',sample): r=capture(pipe,torch,api,b,meta,0)
            if keep: conds[keep]=got['cond']['cond']
            return r,got,step
        def cdiff(c,base):
            p,q=c['proj'],base['proj']; d=(p.float()-q.float()); o=dict(proj_rms=float(d.pow(2).mean().sqrt()),proj_base=float(q.float().pow(2).mean().sqrt()),global_max=float((c['global'].float()-base['global'].float()).abs().max()))
            if dtype is not None: d2=p.to(dtype).float()-q.to(dtype).float(); o.update(proj_rms_cast=float(d2.pow(2).mean().sqrt()),proj_changed_cast_pct=float((d2!=0).float().mean()*100))
            return o
        cams={k:old.recipe(job(b,arm)) for k,arm in CAM.items()}; rows=[]; S={}
        with torch.no_grad():
            B,gB,_=run(cams['B']['meta'],'B'); A,gA,st=run(cams['A']['meta'],'A',conds['B']); A2,gA2,_=run(cams['A']['meta'],'A2')
            assert np.array_equal(gA['noise'],gB['noise']); base=conds['A']
            def row(name,px,r,g,c):
                if name in ('A','A2','B'): S[name+'_proj']=cpu(c['proj']); S[name+'_global']=cpu(c['global'])
                S.update({name+'_logits':r['logits'].astype(np.float32),name+'_xt':g['xt'],name+'_x0':g['x0']}); la,lb=A['logits'],r['logits']; pa,pb=A['pooled']>0,r['pooled']>0
                rows.append(dict(b=b,name=name,px=px,**cdiff(c,base),xt=[rms(x-y) for x,y in zip(g['xt'],gA['xt'])],x0=[rms(x-y) for x,y in zip(g['x0'],gA['x0'])],logit_rms=rms(la-lb),logit_max=float(np.abs(la-lb).max()),flips64=int(((la>0)!=(lb>0)).sum()),flips32=int((pa!=pb).sum()))); print({k:v for k,v in rows[-1].items() if k not in('xt','x0')},flush=True)
            row('A',0,A,gA,conds['A']); row('A2',0,A2,gA2,conds['A2']); row('B',read(KIT/'fixtures'/b/'views.json')['repaired_px'],B,gB,conds['B'])
            for rad in (.0025,.01,.025,.05,.1,.25):
                for lab,meta,px in neighbors(KIT/'bench'/b,cams['A']['meta'],cams['A']['j'],rad):
                    if lab=='center': continue
                    r,g,_=run(meta,'x'); row(f'{lab}_{rad}',px,r,g,conds['x'])
        S['noise']=gA['noise']; S['step_xt']=np.stack([x[0][0] for x in st]); S['step_x0']=np.stack([x[1][0] for x in st]); S['A_xyz']=A['xyz']; S['B_xyz']=B['xyz']
        (OUT/'first').mkdir(parents=True,exist_ok=True)
        dump(OUT/'first'/f'{b}.json',dict(rows=rows,xt_base=[rms(x) for x in gA['xt']],x0_base=[rms(x) for x in gA['x0']],logit_base=rms(A['logits']),dtype=str(dtype)))
        save(f,**S); torch.cuda.empty_cache()

def main():
    env,torch,api=env_for(Path(os.environ['PX']),Path(os.environ['PIX_WEIGHTS']),True); pipe=api.init_pipeline(env['model'],api.CONFIG_FILE,low_vram=True); ctx=(pipe,torch,api); ref=a.fresh.resolve()
    F={'AA':ref/'base/B24/0/ac/result.npz','BB':ref/'base/B24/0/zfc/result.npz','AB':ref/'cross/AB/result.npz','BA':ref/'cross/BA/result.npz'}
    import traceback; bad=[]
    def part(name,fn):
        if name not in a.parts: return
        try: print('PART',name,flush=True); fn()
        except Exception: traceback.print_exc(); bad.append(name); torch.cuda.empty_cache()
    def trace0():
        D=cross(ctx,0,True); chk={k:(same_mesh(D[k],load(p)) if p.exists() else None) for k,p in F.items()}; dump(OUT/'repeat_check.json',chk); print('공식 실행과 형상 완전 일치',chk,flush=True)
    def selfswap():
        D=cross(ctx,0,True); o={}
        for k,arm in (('AA','ac'),('BB','zfc')):
            x=shape_case(ctx,'s0_'+k+'self',arm,0,D[k]['xyz'],D[k]['hr_xyz'],True,pair=(D[k],D[k])); o[k]=same_mesh(x,D[k])
        dump(OUT/'self_check.json',o); print('자기 칸 교체와 형상 완전 일치',o,flush=True)
    part('trace0',trace0); part('self',selfswap); part('first',lambda:first_stage(ctx)); part('seeds',lambda:[cross(ctx,q,False) for q in (1,2)])
    part('subset',lambda:subset(ctx))
    part('precision',lambda:precision(ctx))
    part('full32',lambda:full32(ctx))
    if bad: print('EXTRA FAILED',bad,flush=True); sys.exit(1)
    print('EXTRA COMPLETE',flush=True)
    if HOLD: print('HOLD 다음 측정을 기다림',flush=True); sys.exit(3)
if __name__=='__main__': main()
