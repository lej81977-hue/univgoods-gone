#!/usr/bin/env python3
"""index.html + css/js/vendor 를 하나의 자립형 HTML로 묶는다.
   - GitHub Pages 배포본은 여러 파일 그대로 쓰고,
   - 미니앱/Pickle 앱 화면에서는 외부 파일을 읽지 못하므로 이 단일 파일을 쓴다.
   - 미니앱은 카메라(getUserMedia)를 열 수 없어 window.UG_NO_CAMERA 를 심는다.
"""
import re, pathlib, sys

root = pathlib.Path(__file__).resolve().parent
html = (root / 'index.html').read_text(encoding='utf-8')

def inline_css(m):
    href = m.group(1)
    css = (root / href).read_text(encoding='utf-8')
    return '<style>\n' + css + '\n</style>'

html = re.sub(r'<link rel="stylesheet" href="([^"]+)">', inline_css, html)

def inline_js(m):
    src = m.group(1)
    js = (root / src).read_text(encoding='utf-8')
    return '<script>\n/* ' + src + ' */\n' + js + '\n</script>'

html = re.sub(r'<script src="([^"]+)"></script>', inline_js, html)
html = html.replace('<html lang="ko">', '<html lang="ko" data-wide>')
html = html.replace('<script src="js/data.js"></script>'.replace('', ''),
                    '')  # no-op guard
# 미니앱 플래그는 첫 스크립트 앞에 심는다.
html = html.replace('<style>', '<script>window.UG_NO_CAMERA = true;</script>\n<style>', 1)

out = root.parent / 'univgoods-gown-app' / 'index.html'
out.parent.mkdir(parents=True, exist_ok=True)
out.write_text(html, encoding='utf-8')
print('wrote', out, f'{len(html)/1024:.0f} KB')
