"""Local checks with temporary files, never writes to a project checkout."""
import tempfile, unittest
from pathlib import Path
from unittest.mock import patch
import apply

class RoomTests(unittest.TestCase):
    def setUp(self):
        box = tempfile.TemporaryDirectory()
        self.addCleanup(box.cleanup)
        self.root = Path(box.name)/'試験 用'
        self.root.mkdir()

    def test_rooms(self):
        for room in apply.ROOMS:
            target=self.root/room
            target.mkdir()
            changes=apply.plan(target,room)
            self.assertEqual(len(changes),2)
            for path,(_,data) in changes.items():
                s=data.decode()
                self.assertIn('dev/'+room,s)
                self.assertIn('https://github.com/himeshimo/delivery-tycoon',s)
                for label in '開発バージョン リポジトリURL ブランチ名 コミットID プッシュ結果 テスト結果 未解決課題 Git管理対象外の成果物 ユーザー受入状況'.split():
                    self.assertIn(label,s)
                path.write_bytes(data)
            self.assertFalse(apply.plan(target,room))
            with self.assertRaises(ValueError):
                apply.plan(target,'tycoon' if room!='tycoon' else 'kawasaki')

    def test_backup_and_merge(self):
        original='既存の記録\r\npush 前に対象ブランチ・差分・公開範囲を確認し、承認を得てpushする。\r\n'.encode('utf-8-sig')
        p=self.root/'AGENTS.md'
        p.write_bytes(original)
        changes=apply.plan(self.root,'tokachi')
        with patch.object(apply,'HERE',self.root/'dummy'):
            apply.write(self.root,changes)
        self.assertEqual(next(self.root.glob('DT-rules-*/AGENTS.md')).read_bytes(),original)
        result=p.read_bytes().decode('utf-8-sig')
        self.assertTrue(result.startswith('既存の記録\r\n'))
        self.assertNotIn('承認を得てpushする',result)
        self.assertNotIn('\n',result.replace('\r\n',''))
        self.assertFalse(apply.plan(self.root,'tokachi'))
        p.write_bytes(p.read_bytes().replace(b'v1.0',b'v1.1'))
        self.assertRaises(ValueError,apply.plan,self.root,'tokachi')

    def test_git_guards(self):
        (self.root/'.git').mkdir()
        for results in [['main'],['dev/kawasaki'],['dev/tycoon','other'],['dev/tycoon','https://github.com/himeshimo/delivery-tycoon.git',' M HANDOFF.md']]:
            with patch('subprocess.check_output',side_effect=results):
                self.assertRaises(ValueError,apply.check_branch,self.root,'tycoon')
        with patch('subprocess.check_output',side_effect=['dev/tycoon','https://github.com/himeshimo/delivery-tycoon.git','']):
            self.assertEqual(apply.check_branch(self.root,'tycoon'),'dev/tycoon')

    def test_race(self):
        changes=apply.plan(self.root,'vehicle-studio')
        (self.root/'HANDOFF.md').write_text('other edit')
        with patch.object(apply,'HERE',self.root/'dummy'):
            self.assertRaises(ValueError,apply.write,self.root,changes)
        self.assertEqual((self.root/'HANDOFF.md').read_text(),'other edit')
        self.assertFalse((self.root/'AGENTS.md').exists())

if __name__=='__main__':
    unittest.main()
