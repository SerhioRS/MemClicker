#!/usr/bin/env python3
"""Build the static upload ZIP without source tooling or catalog artwork."""
import argparse
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile

ROOT = Path(__file__).resolve().parents[1]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('output', nargs='?', type=Path, default=ROOT / 'release' / 'memclicker-yandex.zip')
    output = parser.parse_args().output.resolve()
    files = [ROOT / 'index.html']
    for directory, extensions in {
        'src': {'.js'}, 'styles': {'.css'}, 'assets': {'.webp', '.woff2', '.txt'},
    }.items():
        files.extend(p for p in (ROOT / directory).rglob('*') if p.is_file() and p.suffix in extensions)
    if output.suffix.lower() != '.zip':
        parser.error('output must be a .zip file')
    output.parent.mkdir(parents=True, exist_ok=True)
    with ZipFile(output, 'w', compression=ZIP_DEFLATED, compresslevel=9) as archive:
        for file in sorted(files):
            archive.write(file, file.relative_to(ROOT).as_posix())
    print(f'{output} ({output.stat().st_size:,} bytes, {len(files)} files)')


if __name__ == '__main__':
    main()
