"""Rebuilds privacy/index.html (index.html is edited by hand). The policy text comes from the app's
docs/privacy-policy.md, so edit it there and run: python3 build.py"""
import html, re, pathlib
here = pathlib.Path(__file__).resolve().parent
md = (here.parent / "mcr-moto/docs/privacy-policy.md").read_text("utf8")
md = re.sub(r"<!--.*?-->", "", md, flags=re.S).strip()

def page(title, desc, root, body):
    return f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{title}</title>
<meta name="description" content="{desc}">
<meta name="theme-color" content="#e6dac6">
<link rel="icon" href="{root}assets/icon-180.png">
<link rel="apple-touch-icon" href="{root}assets/icon-180.png">
<link rel="stylesheet" href="{root}style.css?v=32">
</head>
<body>
<header><a class="brand" href="{root}">MCR Moto</a><nav><a class="opt" href="{root}#ai">Your AI</a><a class="opt" href="{root}#app">The app</a><a href="{root}#plans">Plans</a><a class="abt" href="{root}about/">About us</a><a class="get" href="{root}#launch">Get the app</a></nav></header>
<main>
{body}
</main>
<footer><span>© 2026 Malibu Cafe Racer</span><a href="mailto:amitdesignweb@gmail.com">amitdesignweb@gmail.com</a></footer>
</body>
</html>
"""

def inline(t):
    return re.sub(r"[\w.]+@[\w.]+\w", lambda m: f'<a href="mailto:{m[0]}">{m[0]}</a>', html.escape(t, quote=False))

out = []
for block in re.split(r"\n\s*\n", md):
    if block.startswith("## "): out.append(f"<h2>{inline(block[3:])}</h2>")
    elif block.startswith("# "): out.append(f"<h1>{inline(block[2:])}</h1>")
    elif block.startswith("• "):
        out.append("<ul>\n" + "\n".join(f"<li>{inline(l[2:])}</li>" for l in block.split("\n")) + "\n</ul>")
    elif block.startswith("Effective "): out.append(f'<p class="date">{inline(block)}</p>')
    elif block.startswith("©"): continue
    else: out.append(f"<p>{inline(block)}</p>")
(here / "privacy/index.html").write_text(page("Privacy Policy | MCR Moto", "What information the MCR Moto app collects, why, and the choices you have.", "../", '<article class="policy">\n' + "\n".join(out) + "\n</article>"), "utf8")

