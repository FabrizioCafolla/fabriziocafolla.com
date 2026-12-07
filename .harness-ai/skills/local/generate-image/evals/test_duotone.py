import json
from pathlib import Path
import sys
import tempfile
import unittest
import numpy as np
from PIL import Image
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
import duotone as d

class RenderingTests(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory(); self.root=Path(self.tmp.name)
        x=np.tile(np.linspace(0,255,320,dtype=np.uint8),(240,1))
        self.src=np.stack([x,x,x,np.full_like(x,255)],axis=-1)
        self.p=d.parameters(); self.out=d.render(self.src,self.p); self.path=self.root/'out.png'
    def tearDown(self): self.tmp.cleanup()
    def check(self,out=None,**kwargs):
        Image.fromarray(self.out if out is None else out).save(self.path)
        return d.evaluate(self.src,self.path,self.p,**kwargs)
    def test_seed_repeatability(self):
        self.assertTrue(np.array_equal(self.out,d.render(self.src,self.p)))
        self.assertFalse(np.array_equal(self.out,d.render(self.src,d.parameters({'seed':43}))))
    def test_exact_palette_and_tone(self):
        d.save_png(self.out,self.path)
        report=d.evaluate(self.src,self.path,self.p)
        self.assertTrue(report['technical_pass'],report)
        self.assertEqual(len(Image.open(self.path).convert('RGB').getcolors()),2)
    def test_wrong_color(self):
        a=self.out.copy(); a[4,4,:3]=[0,0,0]
        self.assertFalse(self.check(a)['checks']['palette'])
    def test_inverted_image(self):
        a=self.out.copy(); a[:,:,:3]=np.where((a[:,:,0]==255)[...,None],d.INK,d.PAPER)
        self.assertFalse(self.check(a)['technical_pass'])
    def test_flat_threshold(self):
        a=self.out.copy(); a[:,:,:3]=np.where((self.src[:,:,0]>128)[...,None],d.PAPER,d.INK)
        self.assertFalse(self.check(a)['checks']['local_tone'])
    def test_wrong_dimensions(self): self.assertFalse(self.check(self.out[:200])['checks']['dimensions'])
    def test_alpha_preserved(self):
        self.src[:30,:,3]=0; self.src[30,:,3]=128
        a=d.render(self.src,self.p); d.save_png(a,self.path)
        self.assertTrue(d.evaluate(self.src,self.path,self.p,background='transparent')['technical_pass'])
        self.assertTrue(np.array_equal(a[:,:,3],self.src[:,:,3]))
        self.assertTrue(np.all(a[50,-1]==[255,255,255,255]))
    def test_fake_transparency(self): self.assertFalse(self.check(background='transparent')['checks']['has_transparency'])
    def test_alpha_damage(self):
        a=self.out.copy(); a[0,0,3]=0
        self.assertFalse(self.check(a)['checks']['alpha_preserved'])
    def test_duplicate_batch(self):
        a=self.root/'a.png'; b=self.root/'b.png'; src=self.root/'src.png'
        Image.fromarray(self.src).save(src); d.save_png(self.out,a); d.save_png(self.out,b)
        m=self.root/'manifest.json'; r=self.root/'report.json'
        m.write_text(json.dumps({'items':[{'id':'a','source':'src.png','output':'a.png'},{'id':'b','source':'src.png','output':'b.png'}]}))
        self.assertEqual(d.batch(m,r,False),1)
        self.assertFalse(json.loads(r.read_text())['items'][1]['checks']['distinct_output'])
    def test_invalid_parameters(self):
        with self.assertRaises(ValueError): d.parameters({'black':.95,'white':.5})
if __name__=='__main__': unittest.main()
