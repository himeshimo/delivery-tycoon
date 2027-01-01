"""Make portable, uncompressed copies of the three R3 factory scenes only.

Run via bpy in a separate Python process, not an interactive Blender session.
python -B bake19r3/masters.py ../../bakeR3 ../../bakeR3/masters [fittings palette terminal]
Input folders form, surface and light. Omit the names to verify all three.
Does not operate on arbitrary Blender files. Does not write to a source file.
"""
from argparse import ArgumentParser
from hashlib import sha256
import json
from pathlib import Path
import re
import tempfile

import bpy

SCENES = {
    'fittings': ('form', b'optical readers', b'over-lane detectors', b'return housings'),
    'palette': ('surface', b'Original relief masters', b'Concourse.materials', b'ceiling.relief'),
    'terminal': ('light', b'Terminal.Lightfield', b'Gate.Optics')
}
# Same save-dialog field targeted by air19r/studio/clean.cjs. Match the exact
# default folder, not arbitrary strings, so unrecognised fields cause failure.
DIALOG = re.compile(rb'(?:[a-z]:[\\/]Users|/Users|/home)[\\/][^\\/\0]+[\\/]Documents(?=\0)',re.I)
# Blender can retain the end of a previous absolute filename after the NUL
# terminator of a new packed //name.png reference in the same character array.
OLD_PNG = re.compile(rb'//([\w.-]+\.png)\0([^\0]{1,940}[\\/]\1)\0')
# Binary mesh/image payloads contain random letter-colon-slash triples. Test
# complete path-like strings and folders, then check the Blender data API too.
PRIVATE = re.compile(rb'(?:[a-z]:[\\/](?:[\x20-\x7e]{1,200}[\\/]){1,2}[\x20-\x7e]{3,}|'
                     rb'[\\/](?:Users|home|Documents|AppData|bakeR3|ChatGPT)[\\/]|'
                     rb'file:///|[\w.+-]{2,}@[\w.-]{2,}\.[a-z]{2,}(?=\0))',re.I)


def require(test, reason):
    if not test:
        raise ValueError(reason)


def clean(path, markers):
    original = path.read_bytes()
    require(original.startswith(b'BLENDER') and b'ENDB' in original[-64:], 'uncompressed .blend required')
    require(all(tag in original for tag in markers), 'unexpected model contents')
    data = bytearray(original)
    browser = residual = 0
    for m in DIALOG.finditer(original):
        a,b = m.span()
        require(b'Save As Blender File' in original[max(a-150,0):a], 'unexpected Documents field')
        data[a:b] = b'//' + bytes(b-a-2)
        browser += 1
    for m in OLD_PNG.finditer(original):
        a,b = m.span(2)
        require(b'tmp' in m[2] and b'\n' not in m[2], 'unexpected packed path')
        data[a:b] = bytes(b-a)
        residual += 1
    require(len(data)==len(original) and not PRIVATE.search(data), 'unrecognised local path or address')
    lower = data.lower()
    for folder in ('/users/', '/home/', '/documents/', '/appdata/', 'file:///'):
        for sep in ('/','\\'):
            require(folder.replace('/',sep).encode('utf-16-le') not in lower, 'UTF-16 path')
    return data, dict(browser_fields=browser,stale_png_fields=residual)


def inspect(path):
    result = bpy.ops.wm.open_mainfile(filepath=str(path),load_ui=False,use_scripts=False)
    require(result=={'FINISHED'}, 'Blender could not open file')
    db = bpy.data
    require(not db.libraries and not db.texts and not bpy.utils.blend_paths(packed=False,local=True),
            'external reference or script')
    meshes = [o for o in db.objects if o.type=='MESH']
    require(meshes and all(len(o.data.polygons) for o in meshes), 'empty geometry')
    images = [im for im in db.images if im.type not in ('RENDER_RESULT','COMPOSITING')]
    for im in images:
        require(im.packed_file and im.packed_file.size>0 and min(im.size)>0,'missing image')
        require(all(not f or f.startswith('//') for f in
                    [im.filepath]+[item.filepath for item in im.packed_files]),'image path')
    if path.stem=='fittings':
        require(len(meshes)==16 and len(images)==1 and
                all(set(o.data.uv_layers.keys())=={'Repeat','Light'} for o in meshes), 'fitting UVs or atlas')
    elif path.stem=='palette':
        require(len(meshes)==9 and len(images)==27 and
                set(db.objects['Concourse.materials'].data.uv_layers.keys())=={'Material','Lightmap'},
                'palette sources')
    return dict(objects=len(db.objects),meshes=len(meshes),packed_images=len(images),
                dual_uv_meshes=sum(len(o.data.uv_layers)>=2 for o in meshes))


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('source',type=Path)
    parser.add_argument('output',type=Path)
    parser.add_argument('names',nargs='*',metavar='name')
    args = parser.parse_args()
    require(bpy.app.background and not bpy.data.filepath,'start a fresh Python process')
    src,dst = args.source.resolve(), args.output.resolve()
    chosen = args.names or list(SCENES)
    require(set(chosen)<=SCENES.keys() and len(chosen)==len(set(chosen)), 'invalid scene selection')
    require(dst!=src and dst not in [(src/s[0]).resolve() for s in SCENES.values()], 'use a separate output')
    dst.mkdir(exist_ok=True,parents=True)
    with tempfile.TemporaryDirectory(dir=dst) as work:
        for name in chosen:
            folder,*markers = SCENES[name]
            leaf = name+'.blend'
            source = (src/folder/leaf).resolve(strict=True)
            require(source.is_relative_to(src),'source outside factory folders')
            target = dst/leaf
            require(not target.is_symlink() and target.resolve()!=source,'unsafe output')
            data,report = clean(source,markers)
            expected = sha256(data).hexdigest()
            if target.exists():
                require(sha256(target.read_bytes()).hexdigest()==expected, 'choose a new output folder')
                check = target
            else:
                check = Path(work)/leaf
                check.write_bytes(data)
            report.update(inspect(check))
            # Avoid retaining an open handle to a temporary file on Windows.
            bpy.ops.wm.read_factory_settings(use_empty=True)
            if check!=target:
                with target.open('xb') as written:
                    written.write(data)
            require(sha256(target.read_bytes()).hexdigest()==expected, 'copy mismatch')
            print(json.dumps(dict(file=leaf,bytes=len(data),sha256=expected,**report)),flush=True)


if __name__=='__main__':
    main()
