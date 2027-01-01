"""Regenerate with or without wall masks for the building audit."""
from build import HERE,WORK
import subprocess,sys,shutil
def run(name):subprocess.run([sys.executable,'-B',str(HERE/name)],check=True)
if __name__=='__main__':
    run('tieins.py')
    subprocess.run(['node',str(HERE/'ribbons.cjs')],check=True)
    run('grade.py')
    if '--audit' in sys.argv:
        subprocess.run([sys.executable,'-B',str(HERE/'weave.py'),'--unclipped'],check=True)
        run('building-check.py')
        shutil.copy2(WORK/'building-audit.json',WORK/'unclipped.json')
    run('weave.py')
    run('building-check.py')
    run('build.py')
