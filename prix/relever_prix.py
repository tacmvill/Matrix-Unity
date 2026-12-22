#!/usr/bin/env python3
"""Relève chez JLCPCB le prix, le MOQ et le stock de chaque référence de la BOM.

Usage : python3 prix/relever_prix.py sortie.json [ancien.json]
Aucune dépendance. Lancé toutes les heures par .github/workflows/prix.yml.
"""
import csv, json, sys, time, urllib.request
from datetime import datetime, timezone
from pathlib import Path

BOM = Path(__file__).parent.parent / "hardware/fabrication/PIXELCORE_S3_REV1.0_BOM_JLCPCB.csv"
API = "https://jlcpcb.com/api/overseas-pcb-order/v1/shoppingCart/smtGood/selectSmtComponentList/v2"
CHANGE = "https://api.frankfurter.dev/v1/latest?base=USD&symbols=EUR"
AGENT = "Matrix-Unity-BOM/1.0 (+https://github.com/tacmvill/Matrix-Unity)"


def appel(url, corps=None):
    entetes = {"User-Agent": AGENT, "Accept": "application/json"}
    if corps is not None:
        entetes["Content-Type"] = "application/json"
        corps = json.dumps(corps).encode()
    for essai in range(3):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, corps, entetes), timeout=20) as r:
                return json.load(r)
        except Exception as e:
            erreur = e
            time.sleep(2 * (essai + 1))
    raise erreur


def lire_bom():
    """Regroupe les lignes qui utilisent la même référence LCSC."""
    pieces = {}
    with open(BOM, encoding="utf-8-sig", newline="") as f:
        for l in csv.DictReader(f):
            p = pieces.setdefault(l["JLCPCB Part #"].strip(), {"valeur": l["Comment"], "reperes": []})
            p["reperes"] += [r.strip() for r in l["Designator"].split(",")]
    return pieces


def relever(ref):
    d = appel(API, {"keyword": ref, "currentPage": 1, "pageSize": 5, "searchSource": "search"})
    for c in d["data"]["componentPageInfo"]["list"] or []:
        if c["componentCode"] == ref:
            return {
                "modele": c["componentModelEn"],
                "marque": c["componentBrandEn"],
                "type": "base" if c["componentLibraryType"] == "base" else "etendue",
                "stock": c["stockCount"] or 0,
                "precommande": c["canPresaleNumber"] or 0,
                "moq": c["minPurchaseNum"] or 1,
                "pertes": c["lossNumber"] or 0,
                "mini_pose": c["leastPatchNumber"] or 0,
                "paliers": [[p["startNumber"], p["productPrice"]] for p in sorted(c["componentPrices"], key=lambda p: p["startNumber"])],
            }
    raise LookupError("référence introuvable")


def main():
    sortie = sys.argv[1]
    try:
        ancien = json.load(open(sys.argv[2], encoding="utf8"))
    except (IndexError, OSError, ValueError):
        ancien = {}
    avant = {p["ref"]: p for p in ancien.get("pieces", [])}
    maintenant = datetime.now(timezone.utc).isoformat(timespec="seconds")
    pieces, echecs = [], []
    for ref, p in lire_bom().items():
        base = {"ref": ref, "quantite": len(p["reperes"]), **p}
        try:
            pieces.append({**base, **relever(ref), "releve": maintenant})
        except Exception as e:
            echecs.append(ref)
            print(f"{ref} : {e}", file=sys.stderr)
            pieces.append({**avant.get(ref, {}), **base})  # on garde le dernier prix connu, avec sa date
        time.sleep(0.5)
    if len(echecs) > len(pieces) / 2:
        sys.exit(f"Trop d'échecs ({len(echecs)}/{len(pieces)}) : les anciens prix sont conservés.")
    try:
        taux = appel(CHANGE)["rates"]["EUR"]
    except Exception:
        taux = ancien.get("usd_eur", 0.93)
    with open(sortie, "w", encoding="utf8") as f:
        json.dump({"releve": maintenant, "usd_eur": taux, "echecs": echecs, "pieces": pieces}, f, ensure_ascii=False, indent=1)
    print(f"{len(pieces) - len(echecs)}/{len(pieces)} références relevées, 1 USD = {taux} EUR")


if __name__ == "__main__":
    main()
