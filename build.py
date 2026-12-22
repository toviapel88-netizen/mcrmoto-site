"""Rebuilds index.html and privacy/index.html. The policy text comes from the app's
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
<meta name="theme-color" content="#000000">
<link rel="icon" href="{root}assets/icon-180.png">
<link rel="apple-touch-icon" href="{root}assets/icon-180.png">
<link rel="stylesheet" href="{root}style.css">
</head>
<body>
<header><div class="wrap"><a class="brand" href="{root or './'}">MCR Garage</a><a href="{root}privacy/">Privacy</a></div></header>
<main>
{body}
</main>
<footer><div class="wrap"><span>© 2026 Malibu Cafe Racer</span><a href="mailto:amitdesignweb@gmail.com">amitdesignweb@gmail.com</a><a href="{root}privacy/">Privacy Policy</a></div></footer>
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
(here / "privacy/index.html").write_text(page("Privacy Policy | MCR Moto", "What information the MCR Moto app collects, why, and the choices you have.", "../", '<article class="wrap policy">\n' + "\n".join(out) + "\n</article>"), "utf8")

features = [
 ("Service history", "Log the work done on each vehicle, and see what's due next across all of them."),
 ("Reminders", "Get a heads-up before maintenance, insurance, registration or a warranty comes due."),
 ("Fuel, mods and costs", "Track fill-ups, parts and expenses next to the vehicle they belong to."),
 ("Photos and documents", "Keep pictures and paperwork with each vehicle, in private storage tied to your account."),
 ("Torque, the garage assistant", "Ask questions about your vehicles and get answers based on your own records. Included with Premium."),
]
rows = "\n".join(f"<div><dt>{a}</dt><dd>{b}</dd></div>" for a, b in features)
(here / "index.html").write_text(page("MCR Garage", "Keep service history, reminders, photos and documents for every vehicle you own.", "", f"""<section class="wrap hero">
<div>
<h1>Everything you own with an engine, in one garage.</h1>
<p>Keep the service history, reminders, photos and paperwork for your bikes, cars, boats, planes and RVs in one iPhone app.</p>
<span class="soon">Coming soon to the App Store</span>
</div>
<img src="assets/crest.jpg" width="800" height="800" alt="MCR Garage gold crest">
</section>
<dl class="wrap list">
{rows}
</dl>
<section class="wrap about">
<img src="assets/malibu-cafe-racer.png" alt="Malibu Cafe Racer logo: a rider on a vintage motorcycle">
<div><h2>From Malibu Cafe Racer</h2><p>Questions about the app or your account? Email <a href="mailto:amitdesignweb@gmail.com">amitdesignweb@gmail.com</a>.</p></div>
</section>"""), "utf8")
