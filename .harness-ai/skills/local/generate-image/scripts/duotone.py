#!/usr/bin/env python3
"""Deterministic source-preserving teal/white rendering and technical evaluation."""
import argparse
import hashlib
import json
from pathlib import Path
import sys
import numpy as np
from PIL import Image, ImageOps, ImageCms
from scipy.ndimage import gaussian_filter
from scipy.special import ndtr

INK = np.array([46, 139, 122], dtype=np.uint8)
PAPER = np.array([255, 255, 255], dtype=np.uint8)
ICC = ImageCms.ImageCmsProfile(ImageCms.createProfile('sRGB')).tobytes()
DEFAULT = dict(seed=42, black=0.045, white=0.94, gamma=1.0, grain_scale=0.65, contrast=0.12)
LIMITS = dict(min_correlation=0.92, max_tonal_mae=0.065, min_tone_span=0.12)

def read_image(path):
    with Image.open(path) as raw:
        im = ImageOps.exif_transpose(raw)
        alpha = im.convert('RGBA').getchannel('A')
        if im.info.get('icc_profile'):
            import io
            profile = ImageCms.ImageCmsProfile(io.BytesIO(im.info['icc_profile']))
            mode = 'CMYK' if im.mode == 'CMYK' else 'RGB'
            rgb = ImageCms.profileToProfile(im.convert(mode), profile, ImageCms.createProfile('sRGB'), outputMode='RGB')
        else:
            rgb = im.convert('RGB')
        rgb.putalpha(alpha)
        return np.array(rgb)

def digest(a):
    h = hashlib.sha256(); h.update(str(a.shape).encode()); h.update(a.tobytes()); return h.hexdigest()

def parameters(overrides=None):
    p = DEFAULT | (overrides or {})
    if set(p) != set(DEFAULT): raise ValueError('Unknown rendering parameter')
    if not (0 <= p['black'] < p['white'] <= 1 and p['gamma'] > 0 and 0 <= p['grain_scale'] <= 3 and 0 <= p['contrast'] <= 0.5):
        raise ValueError('Invalid rendering parameters')
    if not isinstance(p['seed'], int) or p['seed'] < 0: raise ValueError('seed must be a nonnegative integer')
    return p

def tone(source, p):
    # Perceptual RGB luma in sRGB; no geometry change. Alpha is independent.
    lum = source[..., :3].astype(np.float32) @ np.array([.2126,.7152,.0722], dtype=np.float32) / 255
    a = source[...,3].astype(np.float32)/255
    if p['contrast']:
        sigma = max(1, min(lum.shape)*.012)
        local = gaussian_filter(lum*a, sigma) / np.maximum(gaussian_filter(a, sigma), 1e-6)
        lum = lum + p['contrast']*(lum-local)
    return np.power(np.clip((lum-p['black'])/(p['white']-p['black']), 0, 1), p['gamma']).astype(np.float32)

def render(source, p):
    t = tone(source,p)
    # Seed is stable for the decoded source and configuration, not filename/order.
    seed = int.from_bytes(hashlib.sha256((digest(source)+':'+str(p['seed'])).encode()).digest()[:8], 'little')
    rng = np.random.Generator(np.random.PCG64(seed))
    fine = rng.standard_normal(t.shape, dtype=np.float32)
    sigma = p['grain_scale'] * max(.65,min(t.shape)/1600)
    if sigma > 0:
        coarse = gaussian_filter(rng.standard_normal(t.shape,dtype=np.float32), sigma)
        coarse = (coarse - coarse.mean()) / max(float(coarse.std()),1e-6)
        noise = .75*fine + .6614378*coarse
    else: noise = fine
    threshold = ndtr(noise)
    paper = threshold < t
    out = np.empty_like(source)
    out[..., :3] = np.where(paper[...,None], PAPER, INK)
    out[...,3] = source[...,3]
    out[out[...,3]==0,:3] = PAPER
    return out

def save_png(out,path):
    path = Path(path); path.parent.mkdir(parents=True,exist_ok=True)
    if path.suffix.lower() != '.png': raise ValueError('Output must be PNG')
    # Indexed palette on opaque images, RGBA for independently preserved alpha.
    if np.all(out[...,3]==255):
        im = Image.fromarray((out[...,0]==255).astype(np.uint8), mode='P')
        im.putpalette([*INK.tolist(),*PAPER.tolist()]+[0]*762)
    else: im = Image.fromarray(out,mode='RGBA')
    im.save(path, format='PNG', icc_profile=ICC, compress_level=6)

def evaluate(source, out_path, p, limits=None, mode='transform', background='preserve'):
    limits = LIMITS | (limits or {})
    with Image.open(out_path) as im:
        fmt=im.format; out=np.array(im.convert('RGBA'))
    visible=out[...,3]>0
    ink=np.all(out[...,:3]==INK,axis=-1); paper=np.all(out[...,:3]==PAPER,axis=-1)
    checks={'png':fmt=='PNG','palette':bool(np.all((ink|paper)[visible])),'nonempty':bool(visible.any())}
    metrics={'width':out.shape[1],'height':out.shape[0], 'visible_pixels':int(visible.sum()), 'ink_fraction':float(ink[visible].mean()) if visible.any() else None}
    if background=='transparent':
        checks['has_transparency']=bool((out[...,3]==0).any() and visible.any())
    if mode=='transform':
        checks['dimensions']=source.shape==out.shape
        if checks['dimensions']:
            checks['alpha_preserved']=bool(np.array_equal(source[...,3],out[...,3]))
            # Independently decode the output and compare local paper coverage to intended tone.
            a=source[...,3].astype(np.float32)/255
            sigma=max(2.5,min(a.shape)/250)
            weights=gaussian_filter(a,sigma)
            valid=(weights>.85)
            if valid.any():
                target=gaussian_filter(tone(source,p)*a,sigma)/np.maximum(weights,1e-6)
                actual=gaussian_filter(paper.astype(np.float32)*a,sigma)/np.maximum(weights,1e-6)
                x,y=target[valid],actual[valid]
                mae=float(np.mean(np.abs(x-y))); span=float(np.quantile(x,.95)-np.quantile(x,.05))
                corr=float(np.corrcoef(x,y)[0,1]) if x.std()>1e-5 and y.std()>1e-5 else None
                metrics.update(tonal_mae=mae,tone_span=span,tonal_correlation=corr)
                checks['local_tone']=mae<=limits['max_tonal_mae']
                if span>=limits['min_tone_span']:
                    checks['structure_proxy']=corr is not None and corr>=limits['min_correlation']
            else: metrics['tone_check_note']='Insufficient opaque area; visual review required.'
    return {'technical_pass':all(checks.values()),'checks':checks,'metrics':metrics,'pixel_sha256':digest(out),'visual_review':'required'}

def batch(manifest_path, report_path, do_render):
    manifest_path=Path(manifest_path).resolve(); root=manifest_path.parent
    m=json.loads(manifest_path.read_text()); items=m['items']; results=[]; seen={}; destinations=set()
    if not items: raise ValueError('Manifest must contain at least one target')
    for item in items:
        src=(root/item['source']).resolve() if item.get('source') else None
        dst=(root/item['output']).resolve()
        if dst in destinations or src==dst: raise ValueError('Output collision or in-place overwrite: '+str(dst))
        destinations.add(dst)
        p=parameters(m.get('parameters',{})|item.get('parameters',{})); mode=item.get('mode','transform'); bg=item.get('background','preserve')
        if mode not in ('transform','creative') or bg not in ('preserve','transparent'): raise ValueError('Invalid mode or background')
        source=read_image(src) if src else None
        if do_render:
            if source is None or mode!='transform': raise ValueError('Render needs a source-preserving input; stage creative/masked edits as separate inputs first')
            if bg=='transparent' and not (source[...,3]==0).any(): raise ValueError('A genuine alpha mask must be provided first; no automatic segmentation')
            save_png(render(source,p),dst)
        if mode=='transform' and source is None: raise ValueError('Transform eval requires source')
        result=evaluate(source,dst,p,m.get('limits'),mode,bg)
        if result['pixel_sha256'] in seen and not item.get('allow_duplicate',False):
            result['checks']['distinct_output']=False; result['technical_pass']=False
            result['duplicate_of']=seen[result['pixel_sha256']]
        else: result['checks']['distinct_output']=True
        seen[result['pixel_sha256']]=item['id']
        result.update(id=item['id'],source=item.get('source'),output=item['output'],parameters=p)
        results.append(result)
    if len({r['id'] for r in results})!=len(items): raise ValueError('Duplicate target ID')
    report={'technical_pass':all(r['technical_pass'] for r in results),'expected_count':len(items),'evaluated_count':len(results),'visual_review':'required','items':results}
    Path(report_path).parent.mkdir(parents=True,exist_ok=True); Path(report_path).write_text(json.dumps(report,indent=2)+'\n')
    print(json.dumps({k:v for k,v in report.items() if k!='items'},indent=2)); return 0 if report['technical_pass'] else 1

def main():
    ap=argparse.ArgumentParser(description=__doc__); sub=ap.add_subparsers(dest='command',required=True)
    r=sub.add_parser('render'); r.add_argument('source'); r.add_argument('output'); r.add_argument('--params',default='{}',help='JSON overrides')
    for name in ('batch','eval'):
        a=sub.add_parser(name); a.add_argument('manifest'); a.add_argument('--report',required=True)
    args=ap.parse_args()
    if args.command=='render':
        if Path(args.source).resolve()==Path(args.output).resolve(): raise ValueError('Cannot overwrite source')
        save_png(render(read_image(args.source),parameters(json.loads(args.params))),args.output); return 0
    return batch(args.manifest,args.report,args.command=='batch')

if __name__=='__main__': sys.exit(main())
