"""Generate finite limits and independent point values. Requires mpmath 1.3."""
import json
from fractions import Fraction
from pathlib import Path
from mpmath import mp

mp.dps = 200
points = ['0.01', '1e-6', '1e-9', '-1e-9', '1e-10', '1e-12', '-1e-12']
families = [
    ('exp(sin(U))', lambda u: mp.exp(mp.sin(u))),
    ('log(1+sin(U))', lambda u: mp.log1p(mp.sin(u))),
    ('sqrt(1+log(1+U))', lambda u: mp.sqrt(1+mp.log1p(u))),
    ('cos(U)*exp(U)', lambda u: mp.cos(u)*mp.exp(u)),
    ('sin(exp(U)-1)', lambda u: mp.sin(mp.expm1(u))),
    ('exp(U)/(1+U)', lambda u: mp.exp(u)/(1+u)),
    ('(1+U)^(1/U)/e', lambda u: mp.exp(mp.log1p(u)/u-1) if u else mp.one),
    ('exp(U)*log(1+U)', lambda u: mp.exp(u)*mp.log1p(u)),
]

def record(expr, limit, fn, order):
    return dict(expr=expr, order=order, limit=mp.nstr(limit,40),
                expected=[mp.nstr(fn(mp.mpf(x)),40) for x in points])

cases = [record('(2*(1+x)^(1/x)+e*(x-2))/(x^2)', 11*mp.e/12,
                lambda x: (2*mp.exp(mp.log1p(x)/x)+mp.e*(x-2))/x**2, 2)]
for template, f in families:
    # Recover small rational Taylor coefficients and check at high precision.
    coeff = mp.taylor(f, 0, 7)
    rational = [Fraction(str(c)).limit_denominator(10**10) for c in coeff]
    assert all(abs(c-mp.mpf(r.numerator)/r.denominator)<mp.mpf('1e-160')
               for c,r in zip(coeff,rational))
    for a in [-4,-3,-2,-1,1,2,3,4]:
        for b in [-3,-1,1,3]:
            u = f'({a}*x{b:+}*x^2)'
            for n in range(4,8):
                poly = '+'.join(f'({c})*{u}^{k}' for k,c in enumerate(rational[:n]) if c)
                expr = f'({template.replace("U",u)}-({poly}))/x^{n}'
                def value(x):
                    t = a*x+b*x*x
                    return (f(t)-mp.polyval(coeff[:n][::-1],t))/x**n
                cases.append(record(expr,coeff[n]*a**n,value,n))
out = Path(__file__).resolve().parents[1]/'output'/'limits.json'
out.parent.mkdir(exist_ok=True)
out.write_text(json.dumps(dict(points=points,cases=cases),indent=2),encoding='utf8')
print(len(cases),out)
