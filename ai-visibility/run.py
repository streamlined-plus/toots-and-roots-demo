#!/usr/bin/env python3
"""AI visibility panel for Toots and Roots — free, local, repeatable.

Runs a fixed set of homeowner prompts through two engines and records which
Chicago garden businesses each answer names:

  searxng  — the local metasearch instance (the open web that directories,
             press and AI assistants learn from). The real signal.
  ollama   — a local LLM answering from model memory alone (what a chatbot
             "knows" with no web access). The hallucination/awareness baseline.

Paid engines (ChatGPT, Gemini, Perplexity) plug into ENGINES the same way once
API keys exist; the method and scoring don't change.

Usage:  python3 run.py [--model gpt-oss:20b] [--skip-llm]
Output: results/YYYY-MM-DD.md and .csv next to this script.

No client data leaves the machine. Prompts are generic homeowner questions.
"""
import argparse, csv, datetime, json, pathlib, re, sys, urllib.parse, urllib.request

HERE = pathlib.Path(__file__).resolve().parent
SEARX = "http://127.0.0.1:8888/search"
OLLAMA = "http://127.0.0.1:11434/api/generate"

# Businesses to detect (canonical name -> regex of variants), from the Sep + Dec audits.
BUSINESSES = {
    "Toots and Roots": r"toots\s*(?:&|and)\s*roots",
    "Greenwise": r"greenwise",
    "Nature's Perspective": r"nature'?s\s+perspective",
    "Reveal Design": r"reveal\s+design",
    "Evanston Landscaping": r"evanston\s+landscap",
    "Nathan Wright": r"nathan\s+wright",
    "Chicago Specialty Gardens": r"chicago\s+specialty\s+gardens",
    "Green Edens": r"green\s+edens",
    "Red Stem": r"red\s*stem",
    "Nature's Path": r"nature'?s\s+path",
    "North Branch Natives": r"north\s+branch\s+natives",
    "Spiegelberg": r"spiegelberg",
    "Artistry Landscape Design": r"artistry\s+landscape",
    "Heffernan": r"heffernan",
    "KMS Gardens": r"kms\s+gardens",
    "Van Zelst": r"van\s*zelst",
    "Chalet": r"\bchalet\b",
    "Christy Webber": r"christy\s+webber",
    "Mariani": r"mariani",
    "Rooftopia": r"rooftopia",
    "Vivant": r"vivant",
    "Do Good Gardens": r"do\s+good\s+gardens",
    "Gardens That Grow": r"gardens\s+that\s+grow",
    "Topiarius": r"topiarius",
    "Craig Bergmann": r"craig\s+bergmann",
    "Scott Byron": r"scott\s+byron",
    "Hoerr Schaudt": r"hoerr\s+schaudt",
}
PATTERNS = {name: re.compile(rx, re.I) for name, rx in BUSINESSES.items()}


def hit_names(text):
    return [name for name, rx in PATTERNS.items() if rx.search(text)]


def ask_searxng(prompt):
    url = SEARX + "?" + urllib.parse.urlencode({"q": prompt, "format": "json"})
    with urllib.request.urlopen(url, timeout=30) as r:
        data = json.load(r)
    results = data.get("results", [])[:10]
    blob = " ".join(f"{x.get('title','')} {x.get('content','')} {x.get('url','')}" for x in results)
    top = "; ".join(x.get("title", "")[:60] for x in results[:3])
    return blob, f"top: {top}"


def ask_ollama(prompt, model):
    body = json.dumps({
        "model": model,
        "prompt": ("A Chicago homeowner asks: \"" + prompt + "\" Recommend specific, real local "
                   "businesses by name if you know any; if you don't know real ones, say so plainly "
                   "instead of inventing names. Answer in under 120 words."),
        "stream": False, "options": {"temperature": 0.2},
    }).encode()
    req = urllib.request.Request(OLLAMA, data=body, headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=600) as r:
        text = json.load(r).get("response", "")
    text = re.sub(r"<think>.*?</think>", "", text, flags=re.S).strip()
    return text, text[:160].replace("\n", " ")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--model", default="gpt-oss:20b")
    ap.add_argument("--skip-llm", action="store_true")
    args = ap.parse_args()

    prompts = [p.strip() for p in (HERE / "prompts.txt").read_text().splitlines() if p.strip()]
    engines = [("searxng", lambda p: ask_searxng(p))]
    if not args.skip_llm:
        engines.append((f"ollama:{args.model}", lambda p: ask_ollama(p, args.model)))

    today = datetime.date.today().isoformat()
    outdir = HERE / "results"; outdir.mkdir(exist_ok=True)
    rows = []
    for eng_name, fn in engines:
        for p in prompts:
            try:
                blob, excerpt = fn(p)
                names = hit_names(blob)
            except Exception as e:
                names, excerpt = [], f"ERROR: {e}"
            tr = "Toots and Roots" in names
            rows.append({"date": today, "engine": eng_name, "prompt": p,
                         "toots_and_roots": "YES" if tr else "no",
                         "businesses_named": ", ".join(n for n in names) or "(none)",
                         "excerpt": excerpt})
            print(f"[{eng_name}] {'TR!' if tr else '   '} {p[:60]} -> {rows[-1]['businesses_named'][:90]}", flush=True)

    with open(outdir / f"{today}.csv", "w", newline="") as f:
        w = csv.DictWriter(f, fieldnames=list(rows[0].keys())); w.writeheader(); w.writerows(rows)

    # markdown scorecard
    md = [f"# AI visibility panel — {today}", ""]
    for eng_name, _ in engines:
        er = [r for r in rows if r["engine"] == eng_name]
        tr_ct = sum(1 for r in er if r["toots_and_roots"] == "YES")
        md += [f"## {eng_name} — Toots and Roots named in {tr_ct}/{len(er)} prompts", "",
               "| Prompt | T&R? | Businesses named |", "|---|---|---|"]
        md += [f"| {r['prompt']} | {r['toots_and_roots']} | {r['businesses_named']} |" for r in er]
        md += [""]
    comp = {}
    for r in rows:
        for n in r["businesses_named"].split(", "):
            if n and n != "(none)":
                comp[n] = comp.get(n, 0) + 1
    md += ["## Mentions across all prompts and engines", "", "| Business | Mentions |", "|---|---|"]
    md += [f"| {n} | {c} |" for n, c in sorted(comp.items(), key=lambda x: -x[1])]
    md += ["", "_searxng = open-web signal via local metasearch; ollama = model-memory baseline, no web._"]
    (outdir / f"{today}.md").write_text("\n".join(md))
    print(f"\nWrote results/{today}.md and .csv")


if __name__ == "__main__":
    sys.exit(main())
