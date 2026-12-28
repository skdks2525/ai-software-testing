"""DOOR evaluation adapted from WebTestBench's condition-level metrics.

No network calls or model inference. Human-confirmed mappings and labels are
required for final metrics; similarity suggestions are not evidence.
"""
from __future__ import annotations
import argparse
import csv
import json
import random
import re
import sys
import unicodedata
from collections import Counter
from difflib import SequenceMatcher
from pathlib import Path
from typing import Any

TECHNIQUES = ("equivalence-partitioning", "boundary-value-analysis",
              "cause-effect-graphing", "decision-table", "state-transition")
CASE_FIELDS = "tc_id,requirement_id,condition_ids,technique,design_basis,preconditions,input,steps,expected_result,expected_basis,execution_scope,scope_reason".split(",")
CONDITION_FIELDS = "condition_id,requirement_id,technique,condition_description,basis,expected_behavior,coverage_target,linked_tc_ids,design_status,reason".split(",")
RESULT_FIELDS = "tc_id,attempt_no,execution_status,actual_result,ai_verdict,verdict_reason,evidence_id,error_category,duration_seconds,intervention,notes".split(",")
GOLD_FIELDS = "gold_id,requirement_id,technique,condition_description,expected_basis,execution_allowed,human_verdict,verification_basis".split(",")
CHECKS = "spec_ok,technique_ok,input_ok,expected_ok,reproducible,non_duplicate".split(",")
REVIEW_FIELDS = ["experiment_id", "tc_id", "review_status", *CHECKS, "design_class", "execution_correct", "human_verdict", "ai_verdict", "reason"]
MAP_FIELDS = "experiment_id,tc_id,gold_id,match_status,design_covered,execution_covered,defect_signal,match_basis".split(",")
REPORT_FIELDS = "item,status,reason".split(",")
REPORT_ITEMS = ("environment", "technique_traceability", "observations",
                "verdict_evidence", "limitations")
TRI = {"yes", "no", "unknown"}
VERDICTS = {"PASS", "FAIL", "UNKNOWN"}
STATES = {"completed", "automation_error", "blocked", "not_run"}
ATTEMPTED = {"completed", "automation_error"}
MODELS = ("gemini", "local-specialized", "local-base")

def read_csv(path: Path, fields: list[str]) -> list[dict[str, str]]:
    with path.open(encoding="utf-8-sig", newline="") as handle:
        reader = csv.DictReader(handle)
        if not reader.fieldnames or len(set(reader.fieldnames)) != len(reader.fieldnames):
            raise ValueError(f"{path.name}: missing or duplicate headers")
        missing = set(fields) - set(reader.fieldnames)
        if missing:
            raise ValueError(f"{path.name}: missing fields {', '.join(sorted(missing))}")
        rows = []
        for i, row in enumerate(reader, 2):
            if None in row or any(row.get(field) is None for field in fields):
                raise ValueError(f"{path.name}: malformed row {i}")
            rows.append({field: (row[field] or "").strip() for field in fields})
        return rows

def write_csv(path: Path, fields: list[str], rows: list[dict[str, Any]]) -> None:
    with path.open("x", encoding="utf-8-sig", newline="") as handle:
        writer = csv.DictWriter(handle, fieldnames=fields)
        writer.writeheader()
        writer.writerows(rows)

def unique(rows: list[dict[str, str]], field: str, name: str) -> dict[str, dict[str, str]]:
    indexed = {}
    for row in rows:
        key = row[field]
        if not key or key in indexed:
            raise ValueError(f"{name}: blank or duplicate {field}: {key!r}")
        indexed[key] = row
    return indexed

def enum(value: str, allowed: set[str], label: str) -> None:
    if value not in allowed:
        raise ValueError(f"{label}: invalid value {value!r}; expected {sorted(allowed)}")

def ids(value: str) -> list[str]:
    return [v.strip() for v in value.split(";") if v.strip()]

def fraction(n: int, d: int) -> dict[str, Any]:
    return {"numerator": n, "denominator": d, "value": round(n / d, 6) if d else None}

def normalize(value: str) -> str:
    return re.sub(r"[^\w]+", "", unicodedata.normalize("NFKC", value).casefold())

def atomic_write(path: Path, content: str) -> None:
    # Never overwrite reviewed results. Use a new path for a repeated run.
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("x", encoding="utf-8", newline="\n") as handle:
        handle.write(content)

def load_run(run: Path, gold_path: Path, technique: str):
    cases = unique(read_csv(run / "test-cases.csv", CASE_FIELDS), "tc_id", "cases")
    conditions = unique(read_csv(run / "test-conditions.csv", CONDITION_FIELDS), "condition_id", "conditions")
    gold = unique(read_csv(gold_path, GOLD_FIELDS), "gold_id", "gold")
    for cid, cond in conditions.items():
        if cond["technique"] != technique or not cond["requirement_id"]:
            raise ValueError(f"condition {cid}: wrong technique or missing requirement")
        enum(cond["design_status"], {"covered", "uncovered", "unknown"}, f"{cid} design_status")
        if set(ids(cond["linked_tc_ids"])) - set(cases):
            raise ValueError(f"{cid}: unknown linked TC IDs")
    for tc, case in cases.items():
        if case["technique"] != technique or not case["requirement_id"]:
            raise ValueError(f"case {tc}: wrong technique or missing requirement")
        enum(case["execution_scope"], {"allowed", "design_only", "unknown"}, f"{tc} scope")
        if set(ids(case["condition_ids"])) - set(conditions):
            raise ValueError(f"{tc}: unknown condition IDs")
    for gid, item in gold.items():
        if item["technique"] != technique or not item["requirement_id"] or not item["expected_basis"]:
            raise ValueError(f"gold {gid}: wrong technique or missing requirement/expected basis")
        enum(item["execution_allowed"], TRI, f"{gid} execution_allowed")
        enum(item["human_verdict"], VERDICTS, f"{gid} human_verdict")
        if item["human_verdict"] != "UNKNOWN" and not item["verification_basis"]:
            raise ValueError(f"{gid}: confirmed verdict requires independent verification basis")
    results = read_csv(run / "test-results.csv", RESULT_FIELDS)
    attempts: dict[str, dict[int, dict[str, str]]] = {}
    for row in results:
        tc = row["tc_id"]
        if tc not in cases:
            raise ValueError(f"result references unknown TC {tc}")
        try:
            seq = int(row["attempt_no"])
        except ValueError:
            raise ValueError(f"{tc}: attempt_no must be a positive integer") from None
        if seq < 1 or seq in attempts.get(tc, {}):
            raise ValueError(f"{tc}: invalid or duplicate attempt_no")
        enum(row["execution_status"], STATES, f"{tc} execution_status")
        enum(row["ai_verdict"], VERDICTS, f"{tc} ai_verdict")
        if row["duration_seconds"]:
            try:
                duration = float(row["duration_seconds"])
                if not (0 <= duration < float("inf")):
                    raise ValueError
            except ValueError:
                raise ValueError(f"{tc}: duration_seconds must be finite and nonnegative") from None
        attempts.setdefault(tc, {})[seq] = row
    first = {tc: records[min(records)] for tc, records in attempts.items()}
    return cases, conditions, gold, first, attempts

def prepare(args):
    cases, conditions, gold, first, _ = load_run(args.run, args.gold, args.technique)
    selected = sorted(cases)
    if args.sample_size and len(selected) > args.sample_size:
        selected = sorted(random.Random(args.seed).sample(selected, args.sample_size))
    args.out.mkdir(parents=True, exist_ok=True)
    targets = [args.out / n for n in ("tc-review.csv", "condition-mapping.csv", "report-review.csv", "review-meta.json")]
    if any(p.exists() for p in targets):
        raise ValueError("prepare output already exists; choose a new directory")
    review = []
    for tc in selected:
        row = {k: "unknown" for k in CHECKS}
        row.update(experiment_id=args.experiment_id, tc_id=tc, review_status="pending",
                   design_class="unknown", execution_correct="unknown",
                   human_verdict="UNKNOWN", ai_verdict=first.get(tc, {}).get("ai_verdict", "UNKNOWN"), reason="")
        review.append(row)
    suggestions = []
    for tc, case in sorted(cases.items()):
        req = case["requirement_id"]
        terms = [normalize(conditions[c]["condition_description"]) for c in ids(case["condition_ids"])]
        terms = [term for term in terms if term]
        if not terms:
            continue
        ranked = []
        for gid, item in gold.items():
            if item["requirement_id"] != req:
                continue
            target = normalize(item["condition_description"])
            if not target:
                continue
            score = max(SequenceMatcher(None, term, target, autojunk=False).ratio() for term in terms)
            if score >= 0.45:
                ranked.append((score, gid))
        for score, gid in sorted(ranked, key=lambda item: (-item[0], item[1]))[:3]:
            suggestions.append(dict(experiment_id=args.experiment_id, tc_id=tc, gold_id=gid,
                                    match_status="pending", design_covered="unknown",
                                    execution_covered="unknown", defect_signal="unknown",
                                    match_basis=f"suggestion:{score:.3f}; not verified"))
    write_csv(targets[0], REVIEW_FIELDS, review)
    write_csv(targets[1], MAP_FIELDS, suggestions)
    write_csv(targets[2], REPORT_FIELDS, [{"item": item, "status": "unknown", "reason": ""} for item in REPORT_ITEMS])
    atomic_write(targets[3], json.dumps({"experiment_id": args.experiment_id, "population": len(cases),
                 "sample_size": len(selected), "selected_tc_ids": selected, "seed": args.seed}, ensure_ascii=False, indent=2))
    print(f"Prepared {len(selected)}/{len(cases)} TC review rows and {len(suggestions)} unconfirmed matches.")

def design_class(row: dict[str, str]) -> str:
    if row["non_duplicate"] == "no":
        return "duplicate"
    if any(row[field] == "no" for field in CHECKS):
        return "invalid"
    if all(row[field] == "yes" for field in CHECKS):
        return "valid"
    return "unknown"

def score(args):
    cases, conditions, gold, first, attempts = load_run(args.run, args.gold, args.technique)
    reviews = unique(read_csv(args.review / "tc-review.csv", REVIEW_FIELDS), "tc_id", "reviews")
    mappings = read_csv(args.review / "condition-mapping.csv", MAP_FIELDS)
    report = unique(read_csv(args.review / "report-review.csv", REPORT_FIELDS), "item", "report")
    missing_results = sorted(set(cases) - set(first))
    warnings = []
    for tc, row in first.items():
        if row["execution_status"] in ATTEMPTED and cases[tc]["execution_scope"] != "allowed":
            warnings.append(f"unauthorized_scope_execution:{tc}")
        if row["execution_status"] != "completed" and row["ai_verdict"] != "UNKNOWN":
            warnings.append(f"verdict_without_completed_execution:{tc}")
    completed = {}
    for tc, row in reviews.items():
        if tc not in cases or row["experiment_id"] != args.experiment_id:
            raise ValueError(f"review {tc}: unknown TC or different experiment")
        enum(row["review_status"], {"pending", "completed"}, f"{tc} review_status")
        for key in CHECKS + ["execution_correct"]:
            enum(row[key], TRI, f"{tc} {key}")
        enum(row["design_class"], {"valid", "invalid", "duplicate", "unknown"}, f"{tc} design_class")
        enum(row["human_verdict"], VERDICTS, f"{tc} human_verdict")
        enum(row["ai_verdict"], VERDICTS, f"{tc} ai_verdict")
        if row["ai_verdict"] != first.get(tc, {}).get("ai_verdict", "UNKNOWN"):
            raise ValueError(f"{tc}: reviewed AI verdict differs from first recorded result")
        if row["review_status"] == "completed":
            if row["design_class"] != design_class(row):
                raise ValueError(f"{tc}: design_class inconsistent with checks")
            if row["execution_correct"] == "yes" and first.get(tc, {}).get("execution_status") != "completed":
                raise ValueError(f"{tc}: execution_correct=yes requires completed first execution")
            completed[tc] = row
    observed = Counter(row["design_class"] for row in completed.values())
    if set(report) != set(REPORT_ITEMS):
        raise ValueError("report-review.csv must contain the five required items")
    for item, row in report.items():
        enum(row["status"], TRI, f"report {item}")
    report_yes = sum(row["status"] == "yes" for row in report.values())
    report_unknown = sum(row["status"] == "unknown" for row in report.values())
    mapping_pairs = set()
    accepted = []
    pending = 0
    for row in mappings:
        tc, gid = row["tc_id"], row["gold_id"]
        if row["experiment_id"] != args.experiment_id or tc not in cases or gid not in gold:
            raise ValueError("mapping has unknown TC/gold or a different experiment")
        if (tc, gid) in mapping_pairs:
            raise ValueError(f"duplicate mapping {tc}/{gid}")
        mapping_pairs.add((tc, gid))
        enum(row["match_status"], {"pending", "accepted", "rejected"}, f"{tc}/{gid} match_status")
        for key in ("design_covered", "execution_covered", "defect_signal"):
            enum(row[key], TRI, f"{tc}/{gid} {key}")
        if row["match_status"] == "pending":
            pending += 1
        elif row["match_status"] == "accepted":
            if not row["match_basis"] or row["match_basis"].startswith("suggestion:"):
                raise ValueError(f"{tc}/{gid}: human match basis required")
            if cases[tc]["requirement_id"] != gold[gid]["requirement_id"]:
                raise ValueError(f"{tc}/{gid}: requirements differ")
            review = completed.get(tc)
            if row["design_covered"] == "yes" and review and review["design_class"] in {"invalid", "duplicate"}:
                raise ValueError(f"{tc}/{gid}: coverage conflicts with invalid/duplicate TC")
            if row["execution_covered"] == "yes" and (row["design_covered"] != "yes" or
                gold[gid]["execution_allowed"] != "yes" or cases[tc]["execution_scope"] != "allowed"
                or first.get(tc, {}).get("execution_status") != "completed" or
                (review and review["execution_correct"] == "no")):
                raise ValueError(f"{tc}/{gid}: execution coverage lacks confirmed design/allowed completed execution")
            if row["defect_signal"] == "yes" and (first.get(tc, {}).get("ai_verdict") != "FAIL" or
                first.get(tc, {}).get("execution_status") != "completed" or gold[gid]["execution_allowed"] != "yes"):
                raise ValueError(f"{tc}/{gid}: defect signal requires a completed FAIL observation within scope")
            accepted.append(row)
    complete_mapping = args.mapping_complete and not pending and all(
        r["design_covered"] != "unknown" and r["execution_covered"] != "unknown" and
        r["defect_signal"] != "unknown" for r in accepted)
    if args.mapping_complete and not complete_mapping:
        warnings.append("mapping_not_complete_due_to_pending_or_unknown")
    design = {r["gold_id"] for r in accepted if r["design_covered"] == "yes"}
    executed = {r["gold_id"] for r in accepted if r["execution_covered"] == "yes"}
    allowed_gold = {gid for gid, row in gold.items() if row["execution_allowed"] == "yes"}
    valid_allowed = {tc for tc, row in completed.items() if row["design_class"] == "valid" and cases[tc]["execution_scope"] == "allowed"}
    reviewed_attempts = {tc for tc in completed if cases[tc]["execution_scope"] == "allowed" and
                        first.get(tc, {}).get("execution_status") in ATTEMPTED}
    correct = {tc for tc in reviewed_attempts if completed[tc]["execution_correct"] == "yes"}
    human_determinate = {tc for tc, row in completed.items() if cases[tc]["execution_scope"] == "allowed" and
                          row["human_verdict"] in {"PASS", "FAIL"}}
    verdict_correct = {tc for tc in human_determinate & correct
                       if completed[tc]["ai_verdict"] == completed[tc]["human_verdict"]}
    classified_gold = {gid: row["human_verdict"] for gid, row in gold.items()
                       if gid in allowed_gold and row["human_verdict"] in {"PASS", "FAIL"}}
    signals = {r["gold_id"] for r in accepted if r["defect_signal"] == "yes"}
    confusion = {k: None for k in ("TP", "FP", "FN", "TN")}
    precision = recall = f1 = fraction(0, 0)
    if complete_mapping and classified_gold:
        tp = sum(v == "FAIL" and gid in signals for gid, v in classified_gold.items())
        fp = sum(v == "PASS" and gid in signals for gid, v in classified_gold.items())
        fn = sum(v == "FAIL" and gid not in signals for gid, v in classified_gold.items())
        tn = sum(v == "PASS" and gid not in signals for gid, v in classified_gold.items())
        confusion = dict(TP=tp, FP=fp, FN=fn, TN=tn)
        precision = fraction(tp, tp + fp)
        recall = fraction(tp, tp + fn)
        f1 = fraction(2 * tp, 2 * tp + fp + fn) if tp + fn else fraction(0, 0)
    # Coverage without final mapping confirmation is a lower bound, not a final score.
    metrics = {
        "valid_rate": fraction(observed["valid"], len(completed)),
        "duplicate_rate": fraction(observed["duplicate"], len(completed)),
        "design_coverage": fraction(len(design), len(gold)),
        "execution_coverage": fraction(len(executed & allowed_gold), len(allowed_gold)),
        "attempt_rate": fraction(len(valid_allowed & reviewed_attempts), len(valid_allowed)),
        "execution_accuracy": fraction(len(correct), len(reviewed_attempts)),
        "completion_rate": fraction(len(correct & valid_allowed), len(valid_allowed)),
        "verdict_agreement": fraction(len(verdict_correct), len(human_determinate)),
        "precision": precision, "recall": recall, "f1": f1,
        "report_fidelity": fraction(report_yes, len(REPORT_ITEMS)),
    }
    if not complete_mapping:
        for name in ("design_coverage", "execution_coverage"):
            metrics[name]["lower_bound_only"] = True
    if report_unknown:
        metrics["report_fidelity"]["lower_bound_only"] = True
    report_files = {name: (args.run / name).is_file()
                    for name in ("report.md", "run-info.md", "test-conditions.csv", "test-cases.csv", "test-results.csv")}
    if not all(report_files.values()):
        warnings.append("missing_required_artifact")
    meta_path = args.review / "review-meta.json"
    meta = json.loads(meta_path.read_text(encoding="utf-8")) if meta_path.exists() else {}
    if meta and (meta.get("experiment_id") != args.experiment_id or meta.get("population") != len(cases) or
                 set(meta.get("selected_tc_ids", [])) != set(reviews)):
        raise ValueError("review-meta.json does not match the frozen population or sample")
    summary = {
        "schema_version": 1, "experiment_id": args.experiment_id, "model": args.model,
        "technique": args.technique, "generated_tc": len(cases), "ai_conditions": len(conditions),
        "gold_conditions": len(gold), "gold_executable": len(allowed_gold),
        "gold_verdict_confirmed": len(classified_gold), "review_selected": len(reviews),
        "review_completed": len(completed), "review_mode": "census" if len(completed) == len(cases) else "partial",
        "review_seed": meta.get("seed"), "design_classes": {k: observed[k] for k in ("valid", "invalid", "duplicate", "unknown")},
        "first_execution_states": dict(Counter(row["execution_status"] for row in first.values())),
        "missing_result_count": len(missing_results), "additional_attempts": sum(len(v)-1 for v in attempts.values()),
        "mapping_pending": pending, "mapping_complete": complete_mapping,
        "confusion_matrix": confusion, "metrics": metrics, "report_files_present": report_files,
        "report_unknown_items": report_unknown, "warnings": warnings,
        "first_attempt_duration_seconds": round(sum(float(row["duration_seconds"]) for row in first.values()
                                                     if row["duration_seconds"]), 3),
        "duration_recorded_tc_count": sum(bool(row["duration_seconds"]) for row in first.values()),
        "notes": ["Only independently reviewed labels count.",
                  "Sample rates describe reviewed records, not the entire site.",
                  "A zero denominator is N/A; missing mappings are not certified product passes.",
                  "TC timing is not end-to-end elapsed time; see run-info.md."],
    }
    atomic_write(args.out, json.dumps(summary, ensure_ascii=False, indent=2) + "\n")
    print(f"Scored {len(completed)}/{len(cases)} reviewed TC; mapping complete={complete_mapping}.")

def aggregate(args):
    summaries = []
    seen = set()
    for path in args.inputs:
        item = json.loads(path.read_text(encoding="utf-8"))
        key = item["experiment_id"]
        if key in seen or item.get("schema_version") != 1:
            raise ValueError(f"duplicate experiment or unsupported summary: {key}")
        seen.add(key)
        summaries.append(item)
    names = sorted({name for s in summaries for name in s["metrics"]})
    header = ["experiment_id", "model", "technique", "generated_tc", "review_completed", "review_mode", "mapping_complete",
              *[field for name in names for field in (name, f"{name}_numerator", f"{name}_denominator", f"{name}_status")]]
    rows = []
    for item in sorted(summaries, key=lambda r: (r["technique"], r["model"], r["experiment_id"])):
        row = {key: item[key] for key in header[:7]}
        for name in names:
            metric = item["metrics"].get(name, {})
            val = metric.get("value")
            row[name] = "N/A" if val is None else val
            row[f"{name}_numerator"] = metric.get("numerator", "")
            row[f"{name}_denominator"] = metric.get("denominator", "")
            row[f"{name}_status"] = "N/A" if val is None else ("LOWER_BOUND" if metric.get("lower_bound_only") else "REVIEWED")
        rows.append(row)
    args.out.parent.mkdir(parents=True, exist_ok=True)
    write_csv(args.out, header, rows)
    print(f"Aggregated {len(rows)} experiment summaries; ratios are 0-1.")

def parser():
    p = argparse.ArgumentParser(description=__doc__)
    sub = p.add_subparsers(dest="command", required=True)
    for command, func in (("prepare", prepare), ("score", score)):
        cmd = sub.add_parser(command)
        cmd.add_argument("--run", type=Path, required=True)
        cmd.add_argument("--gold", type=Path, required=True)
        cmd.add_argument("--experiment-id", required=True)
        cmd.add_argument("--technique", choices=TECHNIQUES, required=True)
        cmd.add_argument("--out", type=Path, required=True)
        cmd.set_defaults(func=func)
        if command == "prepare":
            cmd.add_argument("--sample-size", type=int, default=0, help="0=all TCs; choose sample rule before experiment")
            cmd.add_argument("--seed", type=int, default=42)
        else:
            cmd.add_argument("--review", type=Path, required=True)
            cmd.add_argument("--model", choices=MODELS, required=True)
            cmd.add_argument("--mapping-complete", action="store_true", help="Reviewer confirms all conditions/mappings checked")
    cmd = sub.add_parser("aggregate")
    cmd.add_argument("--inputs", type=Path, nargs="+", required=True)
    cmd.add_argument("--out", type=Path, required=True)
    cmd.set_defaults(func=aggregate)
    return p

def main():
    args = parser().parse_args()
    try:
        if getattr(args, "sample_size", 0) < 0:
            raise ValueError("sample-size cannot be negative")
        args.func(args)
    except (ValueError, KeyError, OSError) as exc:
        print(f"Evaluation error: {exc}", file=sys.stderr)
        return 2
    return 0

if __name__ == "__main__":
    raise SystemExit(main())
