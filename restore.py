"""下载本次发布的文件，验证 SHA-256 后放入项目目录。Python 3.9+，仅用标准库。"""
import argparse
import hashlib
import json
import shutil
import tempfile
import time
import urllib.request
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent
URL = 'https://github.com/huangbai-AI/HappyWan/releases/download/v2026.12.14/'
FILES = json.loads((ROOT / 'manifest.json').read_text(encoding='utf-8'))
PRESETS = {
    'review': ['tutorial-six-review.mp4', 'tutorial-edit.zip'],
    'film': [k for k in FILES if k.startswith(('film-', 'storyboard-'))],
    'tutorial': [k for k in FILES if k.startswith(('tutorial-', 'practice.', 'film-visuals.', 'film-v11-takes.'))],
    'history': [k for k in FILES if k.startswith('history-')],
    'all': list(FILES),
}


def checksum(path):
    h = hashlib.sha256()
    with path.open('rb') as src:
        for b in iter(lambda: src.read(1024 * 1024), b''):
            h.update(b)
    return h.hexdigest()


def save(stream, target, digest):
    target.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=target.parent) as tmp:
        path = Path(tmp) / 'download'
        with path.open('wb') as out:
            shutil.copyfileobj(stream, out, length=1024 * 1024)
        if checksum(path) != digest:
            raise ValueError('校验失败，保留已有文件。' + target.name)
        with path.open('rb') as src, target.open('xb') as out:
            shutil.copyfileobj(src, out, length=1024 * 1024)


def restore(name, local, check):
    meta = FILES[name]
    paths = meta.get('files') or {meta['path']: meta['sha256']}
    pending = {}
    for n, digest in paths.items():
        target = ROOT / n
        if not target.resolve().is_relative_to(ROOT) or target.is_symlink():
            raise ValueError('路径超出范围或为符号链接。' + n)
        if target.exists():
            if not target.is_file() or checksum(target) != digest:
                raise FileExistsError('已有不同的文件，请另选干净的项目目录。' + n)
        else:
            pending[n] = target
    if check and pending:
        raise FileNotFoundError('尚缺文件，例如 ' + next(iter(pending)))
    if not pending:
        print('校验通过', name, flush=True)
        return
    print('正在读取', name, flush=True)
    with tempfile.TemporaryDirectory() as tmp:
        pack = (local or Path(tmp)) / name
        if not local:
            for attempt in range(3):
                try:
                    with urllib.request.urlopen(URL + name, timeout=120) as response:
                        save(response, pack, meta['sha256'])
                    break
                except (OSError, ValueError):
                    if attempt == 2 or pack.exists():
                        raise
                    time.sleep(3)
        if pack.stat().st_size != meta['bytes'] or checksum(pack) != meta['sha256']:
            raise ValueError('附件损坏。' + name)
        if 'files' in meta:
            with zipfile.ZipFile(pack) as z:
                if sorted(z.namelist()) != sorted(paths):
                    raise ValueError('压缩包目录不匹配。' + name)
                for n, target in pending.items():
                    with z.open(n) as src:
                        save(src, target, paths[n])
        else:
            with pack.open('rb') as src:
                save(src, pending[meta['path']], meta['sha256'])
    print('已恢复', name, flush=True)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('group', choices=PRESETS)
    parser.add_argument('--local', type=Path, help='使用已下载的附件目录，不联网')
    parser.add_argument('--check', action='store_true', help='仅检查已恢复的文件，不联网')
    args = parser.parse_args()
    for file in PRESETS[args.group]:
        restore(file, args.local, args.check)
