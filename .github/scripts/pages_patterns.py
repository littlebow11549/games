"""Print sparse-checkout patterns for the published site.

_config.yml stays the only exclude list, so branch builds and the Actions build publish the same files.
Jekyll also skips names that start with "_", "." or "#"; the patterns below repeat that rule.
"""
from pathlib import Path
import re

root = Path(__file__).resolve().parents[2]
excludes, active = [], False
for line in (root / '_config.yml').read_text(encoding='utf-8').splitlines():
    if re.match(r'\S', line) and not line.startswith('#'):
        active = line.startswith('exclude:')
    elif active and line.strip().startswith('- '):
        excludes.append(line.strip()[2:].strip().strip('"\''))
if not excludes:
    raise SystemExit('_config.yml has no exclude list')
print('/*')
for name in ('_*', '.*', '\\#*', '*.md'):
    print('!' + name)
for path in excludes:
    if re.search(r'[*?\[\]!\\]', path):
        raise SystemExit('Use a plain path in _config.yml: ' + path)
    print('!/' + path)
