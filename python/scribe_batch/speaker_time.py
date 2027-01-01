"""Report word coverage from one saved, diarized Scribe result."""

import argparse
import json
import math
from collections import Counter
from decimal import Decimal, InvalidOperation
from pathlib import Path


def read_timings(path):
    with path.open(encoding="utf-8") as source:
        try:
            result = json.load(source, parse_float=Decimal, parse_int=Decimal)
        except InvalidOperation:
            raise ValueError("A number in the response is out of range.") from None
    words = result.get("words") if isinstance(result, dict) else None
    if not isinstance(words, list) or result.get("channel_index") is not None:
        raise ValueError("Expected a single-channel response with a words array.")

    spans = []
    for index, word in enumerate(words):
        if not isinstance(word, dict) or word.get("type") not in (
            "word",
            "spacing",
            "audio_event",
        ):
            raise ValueError(f"Unexpected entry at words[{index}].")
        if word["type"] != "word":
            continue
        speaker = word.get("speaker_id")
        start, end = word.get("start"), word.get("end")
        if not isinstance(speaker, str) or not speaker.strip():
            raise ValueError(f"Missing speaker_id at words[{index}]. Use diarization.")
        if word.get("channel_index") is not None:
            raise ValueError("Use a single-channel result.")
        if not all(
            isinstance(t, Decimal) and math.isfinite(t) and t >= 0
            for t in (start, end)
        ):
            raise ValueError(f"Missing or invalid timestamp at words[{index}].")
        if end < start:
            raise ValueError(f"Reversed timestamps at words[{index}].")
        left, right = round(start * 1000), round(end * 1000)
        if right > left:
            spans.append([left, right, speaker])
    if not spans:
        raise ValueError("No timed words lasting at least one rounded millisecond.")
    return {"spans": spans}


def calculate(batch):
    events = []
    for start, end, speaker in batch["spans"]:
        events.extend([(start, speaker, 1), (end, speaker, -1)])

    counts = Counter()
    opened = {}
    totals = Counter()
    previous = covered = overlap = 0
    for time, speaker, change in sorted(events):
        # Account for the interval before this event. An overlapped region
        # counts once, even when three or more speakers have words there.
        if counts:
            covered += time - previous
        if len(counts) > 1:
            overlap += time - previous
        previous = time

        if speaker not in counts:
            opened[speaker] = time
        counts[speaker] += change
        if counts[speaker] == 0:
            totals[speaker] += time - opened.pop(speaker)
            del counts[speaker]
    return {"speaker_ms": dict(totals), "covered_ms": covered, "overlap_ms": overlap}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("response", type=Path)
    args = parser.parse_args()
    try:
        report = calculate(read_timings(args.response))
    except (OSError, ValueError) as error:
        parser.error(str(error))
    print(json.dumps(report, sort_keys=True))


if __name__ == "__main__":
    main()
