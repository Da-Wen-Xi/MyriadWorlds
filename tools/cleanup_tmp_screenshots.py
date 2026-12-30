#!/usr/bin/env python3
"""清理 /tmp 顶层过程截图（每次任务收尾调用）。

只删除 /tmp（跟随符号链接到 /private/tmp）顶层的 png/jpg/jpeg/webp/gif 图片，
不递归、不触碰令牌/JSON/数据文件、不触碰项目内留证图。
"""
import os
import sys

TMP = '/private/tmp'
EXTS = ('.png', '.jpg', '.jpeg', '.webp', '.gif')


def main():
    removed = []
    for name in sorted(os.listdir(TMP)):
        if not name.lower().endswith(EXTS):
            continue
        path = os.path.join(TMP, name)
        if not os.path.isfile(path) or os.path.islink(path):
            continue
        try:
            os.unlink(path)
            removed.append(name)
        except OSError as e:
            print('[SKIP]', name, e, file=sys.stderr)
    print('[OK] 清理 /tmp 顶层截图 %d 张' % len(removed))
    if '-v' in sys.argv:
        for n in removed:
            print('  -', n)


if __name__ == '__main__':
    main()
