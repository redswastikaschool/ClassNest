"""Builds apps-script/index.html from the main index.html.
Apps Script can't serve the icon, thumbnail or install files by relative path, so those links are left out."""
import re, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
s = (root / 'index.html').read_text(encoding='utf-8')
s = re.sub(r'<link[^>]+href="(?:icons/[^"]*|manifest\.webmanifest|thumb\.png)"[^>]*>\s*', '', s)
(root / 'apps-script' / 'index.html').write_text(s, encoding='utf-8')
print('apps-script/index.html', len(s), 'bytes')
