"""Install two development-room documents. Does not create branches, stage or push."""
import argparse
import os
from pathlib import Path
import shutil
import subprocess
import tempfile

HERE = Path(__file__).resolve().parent
ROOMS = ('tycoon', 'kawasaki', 'tokachi', 'vehicle-studio')
TOKEN = '<!-- delivery-tycoon:room='
END = '<!-- /delivery-tycoon:room -->'

def check_branch(root, room):
    if not any((d/'.git').exists() for d in (root,*root.parents)):
        return 'standalone (no Git operation)'
    def git(*args):
        return subprocess.check_output(['git','-C',str(root),*args], text=True,stderr=subprocess.PIPE).strip()
    branch = git('branch','--show-current')
    if branch != 'dev/'+room:
        raise ValueError('Expected dev/'+room+'; actual: '+(branch or 'detached HEAD')+'. Stop and check with the integration room.')
    if git('remote','get-url','origin').removesuffix('.git') not in (
        'https://github.com/himeshimo/delivery-tycoon','git@github.com:himeshimo/delivery-tycoon'):
        raise ValueError('Unrecognized origin. No change.')
    if git('status','--porcelain','--','AGENTS.md','HANDOFF.md'):
        raise ValueError('Existing documentation has local changes. Review before applying.')
    return branch

def plan(root, room):
    if not root.is_dir() or root==Path(root.anchor) or root==Path.home() or root==HERE or HERE in root.parents:
        raise ValueError('Select an existing, dedicated project folder.')
    marker=TOKEN+room+' v1.0 -->'
    changes={}
    for name in ('AGENTS.md','HANDOFF.md'):
        p=root/name
        if p.is_symlink() or (p.exists() and not p.is_file()):
            raise ValueError('Not an ordinary file: '+str(p))
        old=p.read_bytes() if p.exists() else None
        if old is not None and len(old)>2000000:
            raise ValueError('Review oversized documentation manually.')
        text=(old or b'').decode('utf-8-sig')
        incoming=(HERE/room/name).read_text(encoding='utf-8').rstrip()
        section=marker+'\n'+incoming+'\n'+END
        lf=text.replace('\r\n','\n')
        if TOKEN in lf or END in lf:
            if lf.count(TOKEN)!=1 or lf.count(END)!=1 or section not in lf:
                raise ValueError('Conflicting room or changed rule block: '+name)
            continue
        if incoming in lf:
            continue
        if '共通開発・GitHub管理ルール' in lf or '## 共通運用の引き継ぎ' in lf:
            raise ValueError('Existing rules need manual reconciliation: '+name)
        oldline='push 前に対象ブランチ・差分・公開範囲を確認し、承認を得てpushする。'
        text=text.replace(oldline,'push 前に対象ブランチ・差分・公開範囲を確認し、確定済みの担当開発ブランチへの通常プッシュは個別承認なしで行う。').replace('force push や履歴改変を安易に行わない。','強制プッシュと既存履歴の書き換えは禁止する。')
        nl='\r\n' if '\r\n' in text else '\n'
        suffix=('' if not text else nl if text.endswith('\n') else nl*2)+section.replace('\n',nl)+nl
        enc='utf-8-sig' if old and old.startswith(b'\xef\xbb\xbf') else 'utf-8'
        changes[p]=(old,(text+suffix).encode(enc))
    return changes

def write(root, changes):
    backup=Path(tempfile.mkdtemp(prefix='DT-rules-',dir=HERE.parent))
    print('Backup:',backup)
    for p,(old,new) in changes.items():
        if old is not None:
            (backup/p.name).write_bytes(old)
    written=[]
    try:
        for p,(old,new) in changes.items():
            if p.is_symlink() or (p.read_bytes() if p.exists() else None)!=old:
                raise ValueError('Target changed since preview.')
            with tempfile.NamedTemporaryFile(dir=root,delete=False) as f:
                f.write(new)
            os.replace(f.name,p)
            written.append(p)
            if p.read_bytes()!=new:
                raise ValueError('Write verification failed.')
    except Exception:
        for p in written:
            old,new=changes[p]
            if p.read_bytes()==new:
                if old is None:
                    p.unlink()
                else:
                    shutil.copyfile(backup/p.name,p)
        raise

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('room',nargs='?',choices=ROOMS)
    parser.add_argument('folder',nargs='?')
    args=parser.parse_args()
    room=args.room or input('Room (tycoon / kawasaki / tokachi / vehicle-studio): ').strip()
    if room not in ROOMS:
        raise ValueError('Unknown room')
    folder=(args.folder or input('Project directory: ')).strip().strip('"')
    if not folder or not Path(folder).is_absolute():
        raise ValueError('Use an absolute path.')
    root=Path(folder).resolve(strict=True)
    changes=plan(root,room)
    if not changes:
        print('Already applied.')
        return
    branch=check_branch(root,room)
    print('Target:',root,'\nRoom:',room,'\nBranch:',branch)
    for p,(old,new) in changes.items():
        print(p.name, 'append/merge' if old is not None else 'create',len(old or b''),'->',len(new),'bytes')
    if input('Type APPLY to install, or press Enter to cancel: ').strip()!='APPLY':
        print('Cancelled.')
        return
    if branch!=check_branch(root,room):
        raise ValueError('Branch changed.')
    write(root,changes)
    print('Verified. Review the two documents and any local instructions. No Git changes staged or pushed.')

if __name__=='__main__':
    try:
        main()
    except (ValueError, OSError, subprocess.CalledProcessError) as e:
        raise SystemExit(str(e))
