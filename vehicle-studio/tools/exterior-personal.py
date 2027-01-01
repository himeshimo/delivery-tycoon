"""Generate a local-only viewer beside the restored release from the user's separate mark pack."""
import argparse
import base64
import hashlib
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
p.add_argument("--link-local-jal", action="store_true", help="Enable the private JAL marks in the extracted local launch page")
args = p.parse_args()
entry = args.module / "Library.html"
original = args.module / "Library-public.html"
if args.output.resolve() == args.module.resolve():
    p.error("Keep private material in a separate folder")
linked = 'id="local-jal-loader"' in entry.read_text(encoding="utf8")
source = original if linked else entry
original_bytes = source.read_bytes()
if args.link_local_jal:
    manifest = (args.module / "SHA256.txt").read_text(encoding="utf8").splitlines()
    fingerprint = hashlib.sha256(original_bytes).hexdigest()
    if fingerprint + "  Library.html" not in manifest:
        p.error("The local launch page differs from the extracted release")
    if original.exists() and original.read_bytes()!=original_bytes:
        p.error("An unrelated Library-public.html already exists")
launch_tag = '<script src="transit/cab-start.js"></script>'
page = original_bytes.decode("utf8")
if page.count(launch_tag)!=1:
    p.error("Expected one vehicle studio launch script")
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
decode_marks = """
const marks={};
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
 marks[key]=mark;
}
window.VehicleLocalMarks={};Object.assign(window.VehicleLocalMarks,marks);
"""
start = "const script=document.createElement('script');script.src='transit/cab-start.js';document.body.appendChild(script);"
boot = "<script>(async()=>{" + decode_marks.replace("IMAGES",json.dumps(images)) + start + "})().catch(e=>{document.querySelector('#note').textContent=e.message});</script>"
args.output.mkdir(parents=True,exist_ok=True)
base=quote(Path(os.path.relpath(args.module.resolve(),args.output.resolve())).as_posix(),safe="/.")+"/"
personal=page.replace('<html lang="ja">', f'<html lang="ja"><base href="{html.escape(base,quote=True)}">', 1)
personal=personal.replace(launch_tag,boot).replace('0.5-R2 試遊版','0.5-R2 個人確認版')
(args.output/"Library.html").write_text(personal,encoding="utf8")

if args.link_local_jal:
    # Only the separately stored private loader contains third-party pixels.
    sidecar=args.output/"jal-local.js"
    subset={k:images[k] for k in ("crane","jalWord")}
    script="window.localJalReady=(async()=>{"+decode_marks.replace("IMAGES",json.dumps(subset))+"})();"
    sidecar.write_text(script, encoding="utf8")
    relative=quote(Path(os.path.relpath(sidecar.resolve(),args.module.resolve())).as_posix(),safe="/.")
    local_tag=f'<script id="local-jal-loader" src="{html.escape(relative,quote=True)}"></script>'
    local_tag+="<script>Promise.resolve(window.localJalReady).then(()=>{if(window.VehicleLocalMarks?.crane)document.querySelector('header small').textContent='0.5-R2 個人確認版（JAL）'}).catch(e=>console.warn(e.message)).finally(()=>{"+start+"});</script>"
    if not original.exists():
        original.write_bytes(original_bytes)
    pending=entry.with_suffix(".jal.tmp")
    pending.write_text(page.replace(launch_tag,local_tag),encoding="utf8")
    pending.replace(entry)
