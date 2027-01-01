"""Generate a local-only viewer beside the restored release from the user's separate mark pack."""
import argparse
import base64
import html
import json
import os
from pathlib import Path
from urllib.parse import quote
from zipfile import ZipFile

p = argparse.ArgumentParser()
p.add_argument("module", type=Path)
p.add_argument("logo_zip", type=Path)
p.add_argument("output", type=Path)
args = p.parse_args()
files = {
    "crane": "JAL_official_transparent_combined.png",
    "jalWord": "JAL_official_transparent_combined.png",
    "anaWord": "ANA_wordmark_reference.png",
    "kawasaki": "01-Kawasaki_city_emblem_preview.png"
}
images = {}
with ZipFile(args.logo_zip) as z:
    for key, name in files.items():
        match, = [s for s in z.namelist() if s.split("/")[-1] == name]
        images[key] = "data:image/png;base64," + base64.b64encode(z.read(match)).decode()
boot = """<script>
(async()=>{
window.VehicleLocalMarks={};
for(const [key,url] of Object.entries(IMAGES)){
 const img=new Image();img.src=url;await img.decode();
 const canvas=document.createElement('canvas');canvas.width=img.width;canvas.height=img.height;
 const ctx=canvas.getContext('2d');ctx.drawImage(img,0,0);
 const pixels=ctx.getImageData(0,0,img.width,img.height),d=pixels.data;
 let left=img.width,top=img.height,right=-1,bottom=-1;
 for(let i=0;i<d.length;i+=4){
  const [r,g,b,a]=d.subarray(i,i+4);
  const keep=key==='crane' ? r>70&&r>g*1.55&&r>b*1.5 :
    key==='jalWord' ? Math.floor(i/4/img.width)>img.height*.74 && Math.max(r,g,b)<115 :
    key==='anaWord' ? b>r*1.25 : Math.min(r,g,b)<168;
  if(!keep||a<48){d[i+3]=0;continue}
  if(key==='kawasaki')d[i]=d[i+1]=d[i+2]=248;
  const x=(i/4)%img.width,y=Math.floor(i/4/img.width);
  left=Math.min(left,x);top=Math.min(top,y);right=Math.max(right,x);bottom=Math.max(bottom,y);
 }
 if(right<left)throw Error('素材から標章を判別できません '+key);
 ctx.putImageData(pixels,0,0);
 const mark=document.createElement('canvas');mark.width=right-left+1;mark.height=bottom-top+1;
 mark.getContext('2d').drawImage(canvas,-left,-top);
 if(key==='jalWord'){
  const alpha=mark.getContext('2d').getImageData(0,0,mark.width,mark.height).data;
  let ink=0;for(let p=3;p<alpha.length;p+=4)if(alpha[p]>127)ink++;
  const coverage=ink/(mark.width*mark.height);
  if(coverage<.12||coverage>.80)continue; // Use the public outlines if the private image is unusable.
 }
 window.VehicleLocalMarks[key]=mark;
}
const script=document.createElement('script');script.src='transit/cab-start.js';document.body.appendChild(script);
})().catch(e=>{document.querySelector('#note').textContent=e.message});
</script>""".replace("IMAGES",json.dumps(images))
args.output.mkdir(parents=True,exist_ok=True)
base=quote(Path(os.path.relpath(args.module.resolve(),args.output.resolve())).as_posix(),safe="/.")+"/"
page=(args.module/"Library.html").read_text(encoding="utf8")
page=page.replace('<html lang="ja">', f'<html lang="ja"><base href="{html.escape(base,quote=True)}">', 1)
assert "<base" in page
page=page.replace('<script src="transit/cab-start.js"></script>',boot).replace('0.5-R2 試遊版','0.5-R2 個人確認版')
(args.output/"Library.html").write_text(page,encoding="utf8")
