"""Shared utilities for duplicate / near-duplicate checks across ML splits."""

from __future__ import annotations

import re


def normalize_text(text: str) -> str:
    return re.sub(r"\s+", " ", re.sub(r"[^\w\s]", " ", text.lower())).strip()


def char_shingles(text: str, k: int = 5) -> set[str]:
    norm = normalize_text(text)
    if len(norm) < k:
        return {norm} if norm else set()
    return {norm[i : i + k] for i in range(len(norm) - k + 1)}


def jaccard_similarity(a: set[str], b: set[str]) -> float:
    if not a or not b:
        return 0.0
    return len(a & b) / len(a | b)


def remove_cross_split_leaks(
    train_texts: list[str],
    test_texts: list[str],
    threshold: float = 0.8,
) -> tuple[list[int], list[dict[str, object]]]:
    """Return indices of train_texts to keep after removing exact/near-duplicates of test_texts."""
    test_norm = {normalize_text(t) for t in test_texts}
    test_shingles = [char_shingles(t) for t in test_texts]
    keep_idx: list[int] = []
    removed: list[dict[str, object]] = []

    for i, text in enumerate(train_texts):
        norm = normalize_text(text)
        if norm in test_norm:
            removed.append({"train_index": i, "reason": "exact_duplicate"})
            continue
        sh = char_shingles(text)
        max_sim = max((jaccard_similarity(sh, ts) for ts in test_shingles), default=0.0)
        if max_sim >= threshold:
            removed.append({"train_index": i, "reason": "near_duplicate", "jaccard": round(max_sim, 3)})
            continue
        keep_idx.append(i)
    return keep_idx, removed
