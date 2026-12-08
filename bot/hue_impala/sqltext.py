"""Rapikan teks SQL sebelum dikirim ke Hue.

API publik Hue menyisipkan statement ke JSON tanpa escape, jadi baris baru dan tab
membuat Hue gagal ("Invalid control character"). Komentar -- dibuang dulu, lalu
semua spasi putih dilipat menjadi satu spasi. Teks di dalam kutip tidak disentuh.
"""


def _strip_comment(line):
    quote = None
    for i, ch in enumerate(line):
        if quote:
            if ch == quote:
                quote = None
        elif ch in "'\"`":
            quote = ch
        elif line.startswith("--", i):
            return line[:i]
    return line


def flatten(sql):
    lines = [_strip_comment(line) for line in sql.splitlines()]
    out, quote = [], None
    for ch in " ".join(lines).strip().rstrip(";").strip():
        if quote:
            out.append(ch)
            if ch == quote:
                quote = None
            continue
        if ch in "'\"`":
            quote = ch
        if ch.isspace():
            if out and out[-1] != " ":
                out.append(" ")
            continue
        out.append(ch)
    return "".join(out)
