#!/usr/bin/env python3
"""Out-of-band validation (spec §6.4, evaluation action 10).

Independent NumPy reproduction of the Cascada reference table, written from the
MATHEMATICAL SPEC (spec/cascada.md §4) — NOT translated from the JS engine. Its
agreement with the shipped engine's golden values is the credibility check:
two implementations from the same equations, different languages.

Reproduces, under the documented generator:
  * annual index-return distribution moments (mean/median/geometric/P(<0))
  * base 10y deterministic total and Monte-Carlo median (same LCG + Box-Muller)
Run: python3 validation/crosscheck.py
Exit 0 if all within tolerance.
"""
import numpy as np

# --- generator constants (spec §4.4) ---
SIG_IDX, SIG_SAFE, P_JUMP, JUMP_MU, JUMP_SD = 0.159, 0.023, 0.04, -0.317, 0.08
RHO_IDX, RHO_BOND, RHO_FE = 0.72, 0.62, 0.55
SEED = 20260424

# --- LCG + Box-Muller, matching spec §5.1 exactly (32-bit) ---
class LCG:
    def __init__(self, seed): self.s = seed & 0xFFFFFFFF
    def u(self):
        self.s = (self.s * 1664525 + 1013904223) & 0xFFFFFFFF
        return self.s / 4294967296.0
    def randn(self):
        u = self.u()
        while u == 0.0: u = self.u()
        v = self.u()
        while v == 0.0: v = self.u()
        return np.sqrt(-2*np.log(u))*np.cos(2*np.pi*v)

def analytic_mixture_moments(ridx, costo, n=4_000_000, rng=None):
    """Independent Monte-Carlo of the annual index-return law (eq. 6)."""
    rng = rng or np.random.default_rng(1)
    normal = (ridx-costo) + SIG_IDX*rng.standard_normal(n)
    jump = (rng.random(n) < P_JUMP)
    r = normal + jump*(JUMP_MU + JUMP_SD*rng.standard_normal(n))
    valid = r > -1.0   # a return <= -100% is impossible; drop those (tiny fraction) so log is defined
    return dict(mean=r.mean(), median=np.median(r),
                geometric=np.exp(np.mean(np.log1p(r[valid])))-1, pneg=(r<0).mean(),
                excluded=float((~valid).mean()))

def base_total(monto=50, per=52, anios=10, ridx=0.075, rbond=0.04, rfe=0.03,
               infl=0.025, feTarget=5000, w=0.8, costo=0.002):
    """Deterministic base path (spec §4.3), independent re-implementation."""
    g=lambda x:(1+x)**(1/per)-1
    gIdx,gFe,gBd=g(max(ridx-costo,-.5)),g(rfe),g(max(rbond-costo,-.5))
    fe=idx=bnd=contrib=0.0
    for y in range(1,anios+1):
        tgt=0.0
        for k in range(per):
            fe*=(1+gFe); idx*=(1+gIdx); bnd*=(1+gBd)
            c=monto
            tgt=feTarget*(1+infl)**(y-1+(k+1)/per)
            if fe<tgt: toFe=min(c,tgt-fe); fe+=toFe; c-=toFe
            idx+=c*w; bnd+=c*(1-w); contrib+=monto
        v=idx+bnd; idx=v*w; bnd=v*(1-w)   # rebal
    return fe+idx+bnd, contrib

def mc_median(trials=10000, anios=10, per=52, ridx=0.075, rbond=0.04, rfe=0.03,
              infl=0.025, monto=50, feTarget=5000, w=0.8, costo=0.002, seed=SEED):
    """Monte-Carlo terminal median (spec §4.4), independent implementation."""
    rnd=LCG(seed)
    g=lambda x:(1+x)**(1/per)-1
    finals=[]
    for t in range(trials):
        fe=idx=bnd=0.0
        for y in range(1,anios+1):
            common=rnd.randn()
            rIdx=(ridx-costo)+SIG_IDX*(np.sqrt(1-RHO_IDX**2)*rnd.randn()+RHO_IDX*common)
            if rnd.u()<P_JUMP: rIdx+=JUMP_MU+rnd.randn()*JUMP_SD
            rFe=rfe+SIG_SAFE*(np.sqrt(1-RHO_FE**2)*rnd.randn()+RHO_FE*common)
            rBd=rbond-costo+SIG_SAFE*(np.sqrt(1-RHO_BOND**2)*rnd.randn()+RHO_BOND*common)
            wIdx=(1+max(rIdx,-.9))**(1/per)-1; wFe=(1+max(rFe,-.5))**(1/per)-1; wBd=(1+max(rBd,-.5))**(1/per)-1
            for k in range(per):
                fe*=1+wFe; idx*=1+wIdx; bnd*=1+wBd
                c=monto; tgt=feTarget*(1+infl)**(y-1+(k+1)/per)
                if fe<tgt: toFe=min(c,tgt-fe); fe+=toFe; c-=toFe
                idx+=c*w; bnd+=c*(1-w)
            v=idx+bnd; idx=v*w; bnd=v*(1-w)
        finals.append(fe+idx+bnd)
    return float(np.median(finals))

def relclose(a, b, tol): return abs(a-b) <= tol*max(abs(a),abs(b),1)

def main():
    fails=0
    def check(name, got, want, tol):
        nonlocal fails
        ok=relclose(got,want,tol)
        print(f"{'OK ' if ok else 'BAD'}  {name}: {got:.4g} vs engine {want:.4g} (tol {tol:.0%})")
        if not ok: fails+=1

    print("== annual index-return distribution (analytic MC, independent of JS) ==")
    m=analytic_mixture_moments(0.075,0.002)
    print(f"   (r<=-100% draws excluded from geometric: {m['excluded']:.5%})")
    check("mean",m["mean"],0.0605,0.02)          # JS: 6.05%
    check("median",m["median"],0.0656,0.02)      # JS: 6.56%
    check("geometric",m["geometric"],0.0455,0.02) # JS: 4.55%
    check("P(<0)",m["pneg"],0.3463,0.03)         # JS: 34.63%

    print("== deterministic base 10y total (independent re-implementation) ==")
    bt,bc=base_total()
    check("base total",bt,33960,0.0005)
    check("contributed",bc,26000,1e-9)

    print("== Monte-Carlo median 10y, same seed, independent impl ==")
    mm=mc_median()
    # JS gives 32232; LCG/Box-Muller reproduced -> expect a near-exact match
    check("mc median",mm,32232,0.02)

    print("\n"+("ALL CROSS-CHECKS WITHIN TOLERANCE" if fails==0 else f"{fails} CROSS-CHECK FAILURES"))
    return 1 if fails else 0

if __name__=="__main__":
    raise SystemExit(main())
