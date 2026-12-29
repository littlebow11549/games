"""Exercise intake and verification in a throwaway Git index."""
from pathlib import Path
from tempfile import TemporaryDirectory
from urllib.parse import unquote
import re
import shutil
import subprocess
import sys
import unittest

ROOT = Path(__file__).resolve().parents[1]


class LibraryTest(unittest.TestCase):
    def test_task_guards(self):
        import task
        from unittest.mock import patch
        task.scope(['game-library/records/safe/record.json'])
        for path in ('01_memory_crash/index.html','game-library/private.zip','game-library/../private.md'):
            with self.assertRaises(ValueError):
                task.scope([path])
        base=('refs/heads/main','a')
        with patch.object(task,'default_head',side_effect=[base,('refs/heads/main','b')]), \
             patch.object(task,'prepare',return_value='reviewed'), \
             patch.object(task,'git',return_value='a'), patch.object(task,'run') as run:
            with self.assertRaises(ValueError):
                task.sync('stale')
            run.assert_not_called()

    def test_directory_links(self):
        tracked = set(subprocess.check_output(['git','ls-files','-z'],cwd=ROOT).decode().split('\0'))
        for doc in ('README.md','BROWSE.md','GUIDE.md','ADOPTION.md','USAGE.md'):
            page = ROOT / 'game-library' / doc
            for link in re.findall(r'\]\(([^)]+)\)',page.read_text()):
                if link.startswith('https://'):
                    continue
                path = (page.parent / unquote(link.split('#')[0])).resolve().relative_to(ROOT).as_posix()
                self.assertTrue(path in tracked or any(x.startswith(path+'/') for x in tracked),path)

    def test_lookup(self):
        for query, result in [('星之旅途 八方向 動作','M19 ART-09'),
                              ('記憶水晶 S05','記憶水晶／製作'),
                              ('勇氣超人 T03','勇氣超人／實作'),
                              ('無盡之戰 G07','無盡之戰／評測')]:
            out = subprocess.check_output([sys.executable, 'game-library/library.py', 'find', query],
                                          cwd=ROOT, text=True)
            self.assertIn(result, out.splitlines()[1])

    def test_intake(self):
        with TemporaryDirectory() as tmp:
            folder = Path(tmp)
            for path in ('game-library','docs/GAME_DEV_PROCESS.md','.claude/skills/game-library'):
                original = ROOT / path
                if original.is_dir():
                    shutil.copytree(original,folder / path)
                else:
                    (folder / path).parent.mkdir(parents=True, exist_ok=True)
                    shutil.copyfile(original,folder / path)

            def git(*args):
                subprocess.run(['git',*args], cwd=tmp, check=True)

            def cli(*args, ok=True):
                result = subprocess.run([sys.executable,'game-library/library.py',*args],
                                        cwd=tmp,capture_output=True,text=True)
                self.assertEqual(result.returncode==0,ok,result.stderr)
                return result.stdout

            # Only the library skill and the external research originals are
            # copied to this fixture. Simulate an initial research-only inventory.
            matrix = folder/'game-library/USAGE.md'
            lines = matrix.read_text().splitlines()
            baseline = lines[:8]
            for line in lines[8:]:
                row = line[2:-2].split(' | ')
                if row[2] != 'game-library' and not row[2].startswith('character-'):
                    row[2]='-'
                row[4:-1] = ['研究'] * len(row[4:-1])
                row[-1] = '尚待評估。'
                baseline.append('| '+' | '.join(row)+' |')
            current = '\n'.join(baseline)+'\n'
            matrix.write_text(current)
            git('init','-q')
            git('add','.')
            (folder/'sample.txt').write_text('simple fixture')
            args = ['add','--id','test-only','--date','2026-12-22','--use','測試',
                    '--title','星橋走法','--tags','星橋 步法','--status','原件','--file','sample.txt','--source']
            cli(*args,'https://example.org/unsafe?token=example',ok=False)
            cli(*args,'玩家測試')
            cli(*args,'玩家測試',ok=False)
            git('add','game-library/records')
            cli('check',ok=False)
            cli('build')
            git('add','game-library')
            cli('check',ok=False)  # Missing review of the new record
            from library import GAMES
            # Leave the last, external project as the field under test.
            prefix = '| R999 | 星橋走法 | - | test-only | ' + '暫緩 | ' * (len(GAMES) - 1)
            for bad in ['實作 | 缺證據', '未知 | 狀態錯誤', '評測 | 壞連結 [圖](../missing.md)',
                        '製作 | 只有技能 [技能](../.claude/skills/game-library/SKILL.md)']:
                matrix.write_text(current+prefix+bad+' |\n')
                git('add','game-library/USAGE.md')
                cli('check',ok=False)
            matrix.write_text(current+prefix+'適用 | 地圖補件時核對橋面。 |\n')
            git('add','game-library/USAGE.md')
            cli('check')
            self.assertIn('庭院試玩／適用',cli('find','庭院試玩 星橋走法'))
            self.assertIn('天際行者',matrix.read_text())
            complete = matrix.read_text()
            matrix.write_text(re.sub(r'^\| M11 .*\n', '', complete, flags=re.M))
            git('add','game-library/USAGE.md')
            cli('check',ok=False)
            matrix.write_text(complete)
            git('add','game-library/USAGE.md')
            cli('check')
            self.assertIn('test-only/asset.txt',cli('find','星橋走法'))
            asset=folder/'game-library/records/test-only/asset.txt'
            asset.write_text('modified')
            cli('check',ok=False)
            git('add',str(asset))
            cli('build',ok=False)
            git('rm','-q','-f',str(asset))
            cli('check',ok=False)


if __name__=='__main__':
    unittest.main()
