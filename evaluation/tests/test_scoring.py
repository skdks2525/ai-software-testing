"""Synthetic fixtures only; no DOOR connection or credentials."""
import csv
import json
import sys
import tempfile
import unittest
from pathlib import Path
from types import SimpleNamespace

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import scoring as s

TECH = "equivalence-partitioning"
EXP = "synthetic-run"

def write(path, fields, rows):
    with path.open("w", newline="", encoding="utf-8-sig") as f:
        out = csv.DictWriter(f, fieldnames=fields)
        out.writeheader()
        for row in rows:
            out.writerow({key: row.get(key, "") for key in fields})

def load(path):
    with path.open(encoding="utf-8-sig", newline="") as f:
        return list(csv.DictReader(f))

class ScoringTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.root = Path(self.temp.name)
        self.run = self.root / "run"
        self.run.mkdir()
        self.gold = self.root / "gold.csv"
        self.review = self.root / "review"
        self.out = self.root / "score.json"
        conditions, cases, results = [], [], []
        for i, verdict in enumerate(["FAIL", "FAIL", "PASS"], 1):
            req, cond, tc = f"R{i}", f"C{i}", f"T{i}"
            conditions.append(dict(condition_id=cond, requirement_id=req, technique=TECH,
                condition_description=f"synthetic condition {i}", design_status="covered", linked_tc_ids=tc))
            cases.append(dict(tc_id=tc, requirement_id=req, condition_ids=cond, technique=TECH, execution_scope="allowed"))
            results.append(dict(tc_id=tc, attempt_no=1, execution_status="completed", ai_verdict=verdict, duration_seconds=2))
        write(self.run / "test-conditions.csv", s.CONDITION_FIELDS, conditions)
        write(self.run / "test-cases.csv", s.CASE_FIELDS, cases)
        write(self.run / "test-results.csv", s.RESULT_FIELDS, results)
        (self.run / "report.md").write_text("Synthetic example", encoding="utf-8")
        (self.run / "run-info.md").write_text("Synthetic example", encoding="utf-8")
        gold = [dict(gold_id=f"G{i}", requirement_id=f"R{i}", technique=TECH,
            condition_description=f"synthetic condition {i}", expected_basis="synthetic independent spec",
            execution_allowed="yes", human_verdict=v, verification_basis="synthetic fixture")
            for i, v in enumerate(["FAIL", "PASS", "FAIL", "UNKNOWN"], 1)]
        write(self.gold, s.GOLD_FIELDS, gold)
        self.args = SimpleNamespace(run=self.run, gold=self.gold, technique=TECH, experiment_id=EXP,
                                    out=self.review, sample_size=0, seed=42)
        s.prepare(self.args)

    def tearDown(self):
        self.temp.cleanup()

    def confirm(self):
        reviews = load(self.review / "tc-review.csv")
        for i, row in enumerate(reviews):
            row.update({k: "yes" for k in s.CHECKS}, review_status="completed",
                       design_class="valid", execution_correct="yes",
                       human_verdict=["FAIL", "PASS", "FAIL"][i], reason="synthetic review")
        write(self.review / "tc-review.csv", s.REVIEW_FIELDS, reviews)
        mappings = load(self.review / "condition-mapping.csv")
        for row in mappings:
            row.update(match_status="accepted", design_covered="yes", execution_covered="yes",
                       defect_signal="yes" if row["tc_id"] in ("T1", "T2") else "no", match_basis="synthetic confirmed association")
        write(self.review / "condition-mapping.csv", s.MAP_FIELDS, mappings)
        write(self.review / "report-review.csv", s.REPORT_FIELDS,
              [dict(item=i, status="yes", reason="synthetic evidence") for i in s.REPORT_ITEMS])

    def calculate(self, complete):
        opts = SimpleNamespace(run=self.run, gold=self.gold, experiment_id=EXP, technique=TECH,
            review=self.review, model="gemini", out=self.out, mapping_complete=complete)
        s.score(opts)
        return json.loads(self.out.read_text(encoding="utf-8"))

    def test_verified_metrics(self):
        self.confirm()
        r = self.calculate(True)
        self.assertTrue(r["mapping_complete"])
        self.assertEqual(r["confusion_matrix"], dict(TP=1, FP=1, FN=1, TN=0))
        self.assertEqual(r["metrics"]["f1"]["value"], 0.5)
        self.assertEqual(r["metrics"]["design_coverage"]["value"], 0.75)
        self.assertAlmostEqual(r["metrics"]["verdict_agreement"]["value"], 1/3, places=5)
        self.assertEqual(r["first_attempt_duration_seconds"], 6)
        s.aggregate(SimpleNamespace(inputs=[self.out], out=self.root / "comparison.csv"))
        assembled = load(self.root / "comparison.csv")
        self.assertEqual(assembled[0]["f1"], "0.5")

    def test_pending_is_not_final(self):
        r = self.calculate(True)
        self.assertFalse(r["mapping_complete"])
        self.assertIsNone(r["metrics"]["precision"]["value"])
        self.assertIsNone(r["metrics"]["valid_rate"]["value"])
        self.assertTrue(r["metrics"]["design_coverage"]["lower_bound_only"])

    def test_no_known_defects(self):
        self.confirm()
        rows = load(self.gold)
        for r in rows:
            r["human_verdict"] = "PASS"
        write(self.gold, s.GOLD_FIELDS, rows)
        r = self.calculate(True)
        self.assertIsNone(r["metrics"]["recall"]["value"])
        self.assertIsNone(r["metrics"]["f1"]["value"])
        self.assertEqual(r["metrics"]["precision"]["value"], 0)

    def test_prepare_no_overwrite(self):
        with self.assertRaises(ValueError):
            s.prepare(self.args)
    
    def test_invalid_mapping_rejected(self):
        self.confirm()
        rows = load(self.review / "condition-mapping.csv")
        rows[0]["gold_id"] = "does-not-exist"
        write(self.review / "condition-mapping.csv", s.MAP_FIELDS, rows)
        with self.assertRaises(ValueError):
            self.calculate(True)

if __name__ == "__main__":
    unittest.main()
