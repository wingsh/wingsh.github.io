"""초4~6 문제은행 공용 생성 도구 — 정답·보기·검산식을 파이썬이 계산한다."""
from decimal import Decimal

from common import q, w, eul, eun, kor_jo  # noqa: F401  (세트 파일에서 함께 씀)


def dn(x):
    """Decimal/숫자 → '2.1' 같은 짧은 소수 글자."""
    s = format(Decimal(str(x)), "f")
    if "." in s:
        s = s.rstrip("0").rstrip(".")
    return s


def mul(a, b):
    t = a * b
    return q("calc", f"{a} × {b} = ?", t, w(t), f"{a} × {b} = {t}이에요.", f"{a}*{b}")


def mul3(a, b, c):
    t = a * b * c
    return q("calc", f"{a} × {b} × {c} = ?", t, w(t), f"{a} × {b} = {a * b}, {a * b} × {c} = {t}이에요.",
             f"{a}*{b}*{c}")


def divx(a, b):
    """나머지 없는 나눗셈."""
    assert a % b == 0, (a, b)
    t = a // b
    return q("calc", f"{a} ÷ {b} = ?", t, w(t), f"{b} × {t} = {a}이라서 {t}이에요.", f"{a}/{b}")


def divr(a, b):
    """몫과 나머지가 있는 나눗셈."""
    qv, rv = divmod(a, b)
    cands = [(qv + 1, rv), (qv - 1, rv), (qv, rv + 1), (qv, rv - 1), (qv + 1, rv + 1), (qv - 1, rv - 1)]
    wrongs = []
    for q2, r2 in cands:
        if q2 < 0 or not (0 <= r2 < b) or (q2, r2) == (qv, rv):
            continue
        text = f"몫 {q2}, 나머지 {r2}"
        if text not in wrongs:
            wrongs.append(text)
        if len(wrongs) == 3:
            break
    return q("calc", f"{a} ÷ {b}의 몫과 나머지는?", f"몫 {qv}, 나머지 {rv}", wrongs,
             f"{b} × {qv} = {b * qv}, {a} - {b * qv} = {rv}이라서 몫은 {qv}, 나머지는 {rv}예요.",
             None)


def add(a, b):
    t = a + b
    return q("calc", f"{a} + {b} = ?", t, w(t), f"{a} + {b} = {t}이에요.", f"{a}+{b}")


def sub(a, b):
    t = a - b
    return q("calc", f"{a} - {b} = ?", t, w(t), f"{a} - {b} = {t}이에요.", f"{a}-{b}")


def mixed(expr_text, expr, hint):
    """'12 + 3 × 4 = ?' 같은 혼합 계산. expr은 검산식(파이썬 연산자)."""
    val = eval(expr)  # noqa: S307 — 우리가 만든 식만 넣는다
    t = int(val) if float(val).is_integer() else val
    return q("calc", f"{expr_text} = ?", t, w(t), hint, f"({expr})")


def dec_op(op, a, b, step="0.1"):
    da, db = Decimal(str(a)), Decimal(str(b))
    c = da + db if op == "+" else da - db
    wrongs = []
    for cand in (c + Decimal(step), c - Decimal(step), c + 1, c - 1, c + Decimal(step) * 10):
        s = dn(cand)
        if cand == c or cand < 0 or s in wrongs or s == dn(c):
            continue
        wrongs.append(s)
        if len(wrongs) == 3:
            break
    return q("calc", f"{dn(a)} {op} {dn(b)} = ?", dn(c), wrongs,
             f"{dn(a)} {op} {dn(b)} = {dn(c)}이에요.", f"{dn(a)}{op}{dn(b)}")


def frac_add(den, a, b):
    """분모가 같은 분수 덧셈: a/den + b/den."""
    tot = a + b
    if tot == den:
        text, exp = f"1", f"{a}/{den} + {b}/{den} = {den}/{den} = 1이에요."
    else:
        text, exp = f"{tot}/{den}", f"{a}/{den} + {b}/{den} = {tot}/{den}이에요."
    wrongs = [f"{tot}/{den + den}", f"{a + b}/{den + 1}", f"{max(a, b)}/{den}"]
    if tot == den:
        wrongs = [f"{den}/{den + den}", f"{den - 1}/{den}", f"{tot + 1}/{den}"]
    return q("calc", f"{a}/{den} + {b}/{den} = ?", text, wrongs, exp)


def frac_sub(den, a, b):
    """분모가 같은 분수 뺄셈: a/den - b/den (a > b)."""
    assert a > b
    d = a - b
    text = f"{d}/{den}"
    wrongs = [f"{d}/{den - 1}" if den > 2 else f"{d + 1}/{den}", f"{a + b}/{den}", f"{d + 1}/{den}"]
    wrongs = [x for x in dict.fromkeys(wrongs) if x != text][:3]
    return q("calc", f"{a}/{den} - {b}/{den} = ?", text, wrongs,
             f"{a}/{den} - {b}/{den} = {d}/{den}이에요.")


def one_line(prompt, correct, wrongs, exp, check=None, area="concept"):
    return q(area, prompt, correct, wrongs, exp, check)


def won(n):
    return f"{n}원"


def people(n):
    return f"{n}명"
