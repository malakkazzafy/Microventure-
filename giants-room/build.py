# Bundles index.html + src/*.js into ONE self-contained file: python build.py  ->  ../escape-giants-room.html
import re, os
here = os.path.dirname(os.path.abspath(__file__))
html = open(os.path.join(here, 'index.html')).read()
out = re.sub(r'<script src="(src/[^"]+)"></script>', lambda m: '<script>\n' + open(os.path.join(here, m.group(1))).read() + '\n</script>', html)
open(os.path.join(here, '..', 'escape-giants-room.html'), 'w').write(out); print('built', len(out) // 1024, 'KB')
