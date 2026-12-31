"""Kawasaki overlay. Consume the licensed immutable 031 build, never edit it."""
import shutil, argparse
from pathlib import Path
here=Path(__file__).resolve().parent
module=here.parent
work=module/'work/native032'
inputs=module/'work/native031/fused'
def read(p):return p.read_text(encoding='utf-8-sig')
def write(p,s):p.write_text(s,encoding='utf8',newline='\n')
def patch(s,x,y):
    if s.count(x)!=1:raise ValueError('Unexpected anchor: '+x[:85])
    return s.replace(x,y)
def build(core=False,keep=False):
    if not (inputs/'app/solid.js').exists():raise RuntimeError('Prepare 031 first. See native032/README.md')
    d=work/('core' if core else 'fused')
    def copy(a,b):
        f,p=Path(a),Path(b)
        if f.suffix in ('.js','.css','.html') or not p.exists() or p.stat().st_size!=f.stat().st_size or f.stat().st_mtime_ns!=p.stat().st_mtime_ns:
            shutil.copy2(a,b)
    shutil.copytree(inputs,d,dirs_exist_ok=True,copy_function=copy)
    main,page=read(d/'app/main.js'),read(d/'index.html')
    if not core:
        import plaza,yuen,views
        for source in [plaza,yuen,views]:
            main,page=source.integrate(main,page,d)
    if not keep:
        import optimize
        main,page=optimize.integrate(main,page,d)
    main=main.replace('0.3.1','0.3.2')
    page=page.replace('0.3.1','0.3.2')
    write(d/'app/main.js',main)
    write(d/'index.html',page)
    print('built',d)
if __name__=='__main__':
    arg=argparse.ArgumentParser()
    arg.add_argument('--core',action='store_true')
    arg.add_argument('--no-optimization',action='store_true')
    opt=arg.parse_args()
    build(opt.core,opt.no_optimization)
