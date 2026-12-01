#!/usr/bin/env python3
"""Construit les paquets à publier, sans dépendance (Python 3.8+).

  dist/animex-toolkit-<version>.zip   l'extension, prête pour le Chrome Web Store
                                      (manifest.json à la racine du zip)
  dist/base-licences-<version>.zip    la page de la base, à poser sur le disque réseau

La liste des fichiers de l'extension est lue dans manifest.json (icônes,
service worker, page d'options et ses scripts, content scripts) : un fichier
ajouté au manifest est embarqué tout seul, un fichier manquant arrête tout.
Rien d'autre (README, base-licences, outils…) n'entre dans le paquet.

Usage :  python3 outils/empaqueter.py [--version-attendue X.Y]
"""
import json
import re
import sys
import zipfile
from pathlib import Path

RACINE = Path(__file__).resolve().parent.parent
DIST = RACINE / "dist"


def fichiers_extension(manifest):
    f = set(["manifest.json"])
    f.update((manifest.get("icons") or {}).values())
    if manifest.get("background", {}).get("service_worker"):
        f.add(manifest["background"]["service_worker"])
    for cs in manifest.get("content_scripts", []):
        f.update(cs.get("js", []))
        f.update(cs.get("css", []))
    for war in manifest.get("web_accessible_resources", []):
        f.update(war.get("resources", []))
    pages = [manifest.get("options_ui", {}).get("page"), manifest.get("options_page"),
             manifest.get("action", {}).get("default_popup")]
    for page in filter(None, pages):
        f.add(page)
        html = (RACINE / page).read_text(encoding="utf-8")
        # Scripts et feuilles de style locaux référencés par la page
        for ref in re.findall(r'(?:src|href)="([^"#?]+)"', html):
            if not re.match(r"^[a-z]+:", ref) and not ref.startswith("//"):
                f.add(str((Path(page).parent / ref).as_posix()))
    return sorted(f)


def zipper(cible, fichiers, base):
    DIST.mkdir(exist_ok=True)
    with zipfile.ZipFile(cible, "w", zipfile.ZIP_DEFLATED) as z:
        for nom in fichiers:
            chemin = base / nom
            # Date fixe : deux paquets du même code sont identiques octet pour octet
            info = zipfile.ZipInfo(nom, date_time=(2020, 1, 1, 0, 0, 0))
            info.compress_type = zipfile.ZIP_DEFLATED
            info.external_attr = 0o644 << 16
            z.writestr(info, chemin.read_bytes())
    print(f"{cible.relative_to(RACINE)} : {len(fichiers)} fichiers")


def main():
    manifest = json.loads((RACINE / "manifest.json").read_text(encoding="utf-8"))
    version = manifest["version"]
    if "--version-attendue" in sys.argv:
        attendue = sys.argv[sys.argv.index("--version-attendue") + 1].lstrip("v")
        if attendue != version:
            sys.exit(f"Version du manifest {version} ≠ version attendue {attendue}")

    fichiers = fichiers_extension(manifest)
    manquants = [f for f in fichiers if not (RACINE / f).is_file()]
    if manquants:
        sys.exit("Fichiers cités par le manifest mais absents : " + ", ".join(manquants))
    zipper(DIST / f"animex-toolkit-{version}.zip", fichiers, RACINE)

    base = RACINE / "base-licences"
    zipper(DIST / f"base-licences-{version}.zip",
           sorted(p.name for p in base.iterdir() if p.is_file()), base)
    print("Version", version)


if __name__ == "__main__":
    main()
