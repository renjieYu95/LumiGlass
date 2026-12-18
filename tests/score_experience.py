"""Summarize JSON lines from experience.mjs. All durations are in milliseconds."""

import json
import math
from statistics import median
import sys


def summarize(rows):
    assert len(rows) == 3 and sorted(r["trial"] for r in rows) == [0, 1, 2]
    for row in rows:
        assert len(row["intervals"]) in (32, 160) and len(row["changes"]) == 7
    values = {
        "load": [r["load"] for r in rows],
        "first3d": [r["changes"][0] for r in rows],
        "switch": [median(r["changes"][1:]) for r in rows],
        "new_models": [median(r["changes"][1:3]) for r in rows],
        "revisit": [median(r["changes"][3:]) for r in rows],
        "rotation_p95": [sorted(r["intervals"])[math.ceil(0.95 * len(r["intervals"])) - 1] for r in rows],
        "rotation_median": [median(r["intervals"]) for r in rows],
    }
    return {key: round(median(samples), 2) for key, samples in values.items()}


if __name__ == "__main__":
    for path in sys.argv[1:]:
        with open(path) as stream:
            records = [json.loads(line) for line in stream]
        for software in (False, True):
            if not any(row["software"] == software for row in records):
                continue
            print(path, "Canvas" if software else "WebGL", summarize(
                [row for row in records if row["software"] == software]))
