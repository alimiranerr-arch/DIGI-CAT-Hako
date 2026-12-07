#!/usr/bin/env python3
"""Build and append human-review decisions for annotation disagreements."""
from __future__ import annotations
import argparse
import hashlib
import json
from datetime import datetime, timezone
from pathlib import Path

AUDIT_SCHEMA = "digicat-annotation-agreement-audit-1.0"
QUEUE_SCHEMA = "digicat-annotation-review-queue-1.0"
DECISIONS = {"accepted_label", "needs_more_evidence", "unresolved", "annotation_invalidated"}


def _canonical(value):
    return json.dumps(value, sort_keys=True, ensure_ascii=False, separators=(",", ":"))


def _item_id(comparison):
    digest = hashlib.sha256(_canonical(comparison["source_identity"]).encode("utf-8")).hexdigest()
    return "review-" + digest[:16]


def build_review_queue(audit, prior_decisions=None):
    if not isinstance(audit, dict) or audit.get("schema") != AUDIT_SCHEMA:
        raise ValueError(f"audit must be {AUDIT_SCHEMA}")
    comparisons = audit.get("comparisons")
    if not isinstance(comparisons, list):
        raise ValueError("audit must contain comparisons")
    prior_decisions = prior_decisions or []
    if isinstance(prior_decisions, dict) and prior_decisions.get("schema") == QUEUE_SCHEMA:
        prior_decisions = [
            {"item_id": item.get("item_id"), **decision}
            for item in prior_decisions.get("items", [])
            for decision in item.get("decision_history", [])
        ]
    if not isinstance(prior_decisions, list):
        raise ValueError("prior_decisions must be a list or a prior review queue")
    by_item = {}
    for decision in prior_decisions:
        if not isinstance(decision, dict) or not isinstance(decision.get("item_id"), str):
            raise ValueError("each prior decision must contain item_id")
        by_item.setdefault(decision["item_id"], []).append(decision)

    items = []
    for comparison in comparisons:
        status = comparison.get("status")
        if status not in {
            "disagreement_requires_human_review",
            "duplicate_annotation_by_same_annotator",
            "single_annotator_only"
        }:
            continue
        item_id = _item_id(comparison)
        history = by_item.get(item_id, [])
        priority = (
            "high" if status == "disagreement_requires_human_review"
            else "medium" if status == "duplicate_annotation_by_same_annotator"
            else "low"
        )
        items.append({
            "item_id": item_id,
            "priority": priority,
            "review_status": "decision_recorded" if history else "pending",
            "source_identity": comparison.get("source_identity"),
            "comparison_status": status,
            "labels": comparison.get("labels", []),
            "annotations": comparison.get("annotations", []),
            "duplicate_annotator_ids": comparison.get("duplicate_annotator_ids", []),
            "decision_history": history
        })
    rank = {"high": 0, "medium": 1, "low": 2}
    items.sort(key=lambda item: (rank[item["priority"]], item["item_id"]))
    return {
        "schema": QUEUE_SCHEMA,
        "summary": {
            "item_count": len(items),
            "pending_count": sum(item["review_status"] == "pending" for item in items),
            "decision_recorded_count": sum(item["review_status"] == "decision_recorded" for item in items),
            "high_priority_count": sum(item["priority"] == "high" for item in items)
        },
        "items": items,
        "limitations": [
            "Priority is a workflow hint based on annotation consistency, not biological risk or truth.",
            "A recorded decision is a human review record, not proof that the selected label is biologically correct.",
            "Original annotation records and prior decisions are preserved; this tool does not rewrite source annotations."
        ]
    }


def append_review_decision(queue, item_id, decision, reviewer_id, note="", reviewed_at=None, selected_label=None):
    if not isinstance(queue, dict) or queue.get("schema") != QUEUE_SCHEMA:
        raise ValueError(f"queue must be {QUEUE_SCHEMA}")
    if decision not in DECISIONS:
        raise ValueError(f"decision must be one of: {', '.join(sorted(DECISIONS))}")
    if not isinstance(reviewer_id, str) or not reviewer_id.strip():
        raise ValueError("reviewer_id must be a non-empty string")
    if not isinstance(note, str):
        raise ValueError("note must be a string")
    if reviewed_at is None:
        reviewed_at = datetime.now(timezone.utc).isoformat()
    if not isinstance(reviewed_at, str) or not reviewed_at.strip():
        raise ValueError("reviewed_at must be a non-empty ISO timestamp string")
    updated = json.loads(json.dumps(queue))
    target = next((item for item in updated["items"] if item.get("item_id") == item_id), None)
    if target is None:
        raise ValueError(f"unknown review item: {item_id}")
    if decision == "accepted_label":
        if not isinstance(selected_label, str) or selected_label not in target.get("labels", []):
            raise ValueError("accepted_label requires selected_label matching one of the compared labels")
    elif selected_label is not None:
        raise ValueError("selected_label is only valid with accepted_label")
    entry = {
        "decision": decision, "selected_label": selected_label,
        "reviewer_id": reviewer_id,
        "note": note, "reviewed_at": reviewed_at,
        "decision_number": len(target["decision_history"]) + 1
    }
    target["decision_history"].append(entry)
    target["review_status"] = "decision_recorded"
    updated["summary"]["pending_count"] = sum(i["review_status"] == "pending" for i in updated["items"])
    updated["summary"]["decision_recorded_count"] = sum(i["review_status"] == "decision_recorded" for i in updated["items"])
    return updated


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest="command", required=True)
    build = sub.add_parser("build", help="Build a review queue from an agreement audit")
    build.add_argument("audit", type=Path)
    build.add_argument("--decisions", type=Path, help="Existing append-only decision log JSON")
    build.add_argument("--output", type=Path, default=Path("digicat-annotation-review-queue.json"))
    decide = sub.add_parser("decide", help="Append one human decision to an existing queue")
    decide.add_argument("queue", type=Path)
    decide.add_argument("--item-id", required=True)
    decide.add_argument("--decision", required=True, choices=sorted(DECISIONS))
    decide.add_argument("--reviewer", required=True)
    decide.add_argument("--note", default="")
    decide.add_argument("--selected-label", default=None)
    decide.add_argument("--reviewed-at", default=None)
    decide.add_argument("--output", type=Path, default=Path("digicat-annotation-review-queue.json"))
    args = parser.parse_args()
    if args.command == "build":
        prior = json.loads(args.decisions.read_text(encoding="utf-8")) if args.decisions else []
        result = build_review_queue(json.loads(args.audit.read_text(encoding="utf-8")), prior)
    else:
        source = json.loads(args.queue.read_text(encoding="utf-8"))
        result = append_review_decision(
            source, args.item_id, args.decision, args.reviewer,
            args.note, args.reviewed_at, args.selected_label
        )
    args.output.write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding="utf-8")
    print("Review items: {} | pending: {} | recorded: {} -> {}".format(
        result["summary"]["item_count"], result["summary"]["pending_count"],
        result["summary"]["decision_recorded_count"], args.output))


if __name__ == "__main__":
    main()
