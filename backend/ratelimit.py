"""Thread-safe in-process sliding-window rate limiter with bounded memory.

State lives in a single worker process — restarts reset limits, and multiple
workers do not share them. Entries are swept periodically and capped at
_MAX_KEYS so random-IP / random-path floods cannot exhaust memory.

Windows must not exceed _SWEEP_MAX_WINDOW, or sweep will drop still-relevant
events.
"""
import threading
import time

_SWEEP_MAX_WINDOW = 3600
_MAX_KEYS = 20000

_lock = threading.Lock()
_buckets: dict[str, list[float]] = {}
_last_sweep = 0.0


def _sweep_locked(now: float) -> None:
    global _last_sweep
    if now - _last_sweep < 60 and len(_buckets) < _MAX_KEYS:
        return
    _last_sweep = now
    for key in list(_buckets):
        recent = [t for t in _buckets[key] if now - t < _SWEEP_MAX_WINDOW]
        if recent:
            _buckets[key] = recent
        else:
            _buckets.pop(key, None)
    # 极端随机 key 洪水兜底：按最后活跃时间淘汰最旧的四分之一
    if len(_buckets) >= _MAX_KEYS:
        evict_n = max(1, len(_buckets) // 4)
        oldest = sorted(_buckets.items(), key=lambda kv: kv[1][-1] if kv[1] else 0.0)[:evict_n]
        for k, _ in oldest:
            _buckets.pop(k, None)


def blocked(key: str, max_events: int, window_seconds: int) -> int:
    """Seconds until a slot frees up, or 0 if one is available now."""
    now = time.time()
    with _lock:
        _sweep_locked(now)
        events = [t for t in _buckets.get(key, []) if now - t < window_seconds]
        if events:
            _buckets[key] = events
        else:
            _buckets.pop(key, None)
        if len(events) >= max_events:
            return max(int(window_seconds - (now - events[0])) + 1, 1)
        return 0


def record(key: str, window_seconds: int) -> None:
    """Append one event to the sliding window."""
    now = time.time()
    with _lock:
        _sweep_locked(now)
        events = [t for t in _buckets.get(key, []) if now - t < window_seconds]
        events.append(now)
        _buckets[key] = events


def check_and_record(key: str, max_events: int, window_seconds: int) -> int:
    """Atomically check limit and record one event if allowed.

    Returns 0 when allowed, or Retry-After seconds (>0) when blocked.
    """
    now = time.time()
    with _lock:
        _sweep_locked(now)
        events = [t for t in _buckets.get(key, []) if now - t < window_seconds]
        if len(events) >= max_events:
            _buckets[key] = events
            return max(int(window_seconds - (now - events[0])) + 1, 1)
        events.append(now)
        _buckets[key] = events
        return 0


def reset(key: str) -> None:
    with _lock:
        _buckets.pop(key, None)
