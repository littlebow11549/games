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
    def test_directory_links(self):
        tracked = set(subprocess.check_output(['git','ls-files','-z'],cwd=ROOT).decode().split('\0'))
        for doc in ('README.md','BROWSE.md','GUIDE.md'):
            page = ROOT / 'game-library' / doc
            for link in re.findall(r'\]\(([^)]+)\)',page.read_text()):
                if link.startswith('https://'):
                    continue
                path = (page.parent / unquote(link.split('#')[0])).resolve().relative_to(ROOT).as_posix()
                self.assertTrue(path in tracked or any(x.startswith(path+'/') for x in tracked),path)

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
