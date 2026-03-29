from __future__ import annotations


def format_inr(amount: float | int) -> str:
    sign = "-" if amount < 0 else ""
    amount_abs = abs(round(float(amount), 2))
    integer_part, dot, decimal_part = f"{amount_abs:.2f}".partition(".")

    if len(integer_part) <= 3:
        grouped = integer_part
    else:
        head = integer_part[-3:]
        tail = integer_part[:-3]
        parts = []
        while len(tail) > 2:
            parts.insert(0, tail[-2:])
            tail = tail[:-2]
        if tail:
            parts.insert(0, tail)
        grouped = ",".join(parts + [head])

    return f"{sign}\u20b9{grouped}.{decimal_part}"
