"""Build the single-page site: concatenates the parts in src/ into ../index.html.
Media (videos, images) live in ../media and are referenced by relative path."""
import base64, os
here = os.path.dirname(os.path.abspath(__file__))
os.chdir(here)
parts = ['head.html', 'body.html', 'js1.js', 'js2.js', 'js3.js', 'js_sticky.js', 'js4.js']
s = ''.join(open(f, encoding='utf-8').read() for f in parts)
s = s.replace('__LOGO__', 'data:image/webp;base64,' + base64.b64encode(open('a/logo.webp', 'rb').read()).decode())
open(os.path.join(here, '..', 'index.html'), 'w', encoding='utf-8').write(s)
print('built index.html (%d KB)' % (len(s.encode()) // 1000))
