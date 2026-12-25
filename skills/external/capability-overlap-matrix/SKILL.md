---
name: capability-overlap-matrix
description: Turn a [candidate x task] evaluation matrix into exact next experiments by separating harvestable combinations (redundant, nested/under-trained, or orthogonal) from late-run forgetting and genuinely unsolved frontiers, while correcting for max-over-models selection bias. Use whenever you have evaluated multiple models, checkpoints, agents, prompts, or recipes across a multi-item benchmark and need to decide what to combine, scale, stop, or redesign next.
---

Diagnose **which specific capabilities overlap, trade off, or sit outside every current run**, so you spend compute on high-leverage combinations or new mechanisms instead of redundant reruns.

> **Generalization note:** Although the worked example below comes from multi-checkpoint ML evaluation (`42` transformer checkpoints × `140` Wonderlic-ICL v4 tasks), this method applies to **any domain with a `[candidate × item]` score matrix** — including RL policies across environments, LLM prompts/scaffolds across eval suites, SAT/optimization solvers across problem classes, retrieval/ranking pipelines across query slices, or experimental treatments across assay panels. Replace "model/checkpoint" with "candidate" and "task/item" with "test case"; every step, threshold check, and regime rule transfers verbatim.

## Why use it

- **Prevents wasted runs:** Distinguishes redundant candidates (same items, high `r`) from genuinely orthogonal ones (low overlap, mutual exclusives, large union gain) before you spend time mixing or ensembling them.
- **Tells you *how* to combine levers:** Separates a **nested sharpening gap** (port a smaller candidate's training lever up in scale) from an **orthogonal substrate split** (interleave two distinct training environments/objectives) and from **forgetting** (fix schedule/replay/checkpointing rather than changing architecture).
- **Stops you from chasing impossible combinations:** Explicitly isolates the unsolved frontier where *every* candidate scores near chance, proving that mixing existing runs cannot reach those items and a new mechanism is required.
- **Removes finite-sample `max` bias:** Prevents inflated Oracle Union numbers caused by taking `max` over many noisy finite-trial estimates on unsolved items.

## When to use

- You have `>= 3` evaluated candidates (models, checkpoints, prompts, architectures, solvers, or hyperparameters) scored per item across a multi-task suite (ideally `>= 20` distinct items, not only aggregate averages).
- You need to decide the next experimental queue: what to scale up, what to co-train/interleave, what is suffering from late-stage forgetting, and what requires a new mechanism.
- Aggregate scores look close (or a smaller/cheaper candidate surprises you) and you need to know whether it solved different items or just scored higher on a subset.

## When NOT to use

- You only have a single scalar metric (no per-item or per-test breakdown).
- Per-item trial counts are so small (`1–3` trials with high random chance like `0.50`) that individual item scores are indistinguishable from noise without pooling first.
- All candidates differ only on one homogeneous task where a paired significance test on the mean already answers the decision.

---

## Inputs & Units

Construct a score matrix $M \in [0, 1]^{K \times N}$ for $K$ candidates and $N$ items (include **mid-run/peak checkpoints** alongside finals, not just final checkpoints).

For discrete exact-match or accuracy tasks with random chance $c_i \in [0, 1)$, use chance-adjusted score per candidate $m$ and item $i$:

$$s_{m,i} = \max\!\left(0,\; \frac{\text{exact}_{m,i} - c_i}{1 - c_i}\right) \in [0, 1]$$

*(For continuous metrics like negative loss or pass@k, normalize each item onto a common scale with a defined noise floor.)*

- **Single-candidate total:** $S(m) = \sum_{i=1}^{N} s_{m,i}$ (units: chance-adjusted items solved out of $N$).
- **Oracle Union over candidate set $C$:** $U(C) = \sum_{i=1}^{N} \max_{m \in C} s_{m,i}$ — the total score if an oracle router picked the best candidate in $C$ separately per item.

---

## Workflow (5 Steps)

### Step 1: Split Active Items vs. Unsolved Frontier (Debias the Oracle Union)

Pick a concrete per-item signal threshold $\tau$ above single-item finite-sample noise (for 32 trials, $\tau = 0.20$ chance-adjusted is a practical default; also report sensitivity at `0.15` and `0.10`):

- **Active set:** $A_\tau = \{ i : \max_m s_{m,i} \ge \tau \}$.
- **Unsolved frontier:** $F_\tau = \{ i : \max_m s_{m,i} < \tau \}$.

Compute the union separately on $A_\tau$ and $F_\tau$, and compare against the best single candidate $m^*$:

1. **Harvestable headroom:** $\Delta U_{\text{active}} = \sum_{i \in A_\tau} \max_m s_{m,i} - \sum_{i \in A_\tau} s_{m^*, i}$.
   - This is the real non-overlapping capability *already proven achievable* within the current candidate class.
2. **Selection-noise inflation check:** $\sum_{i \in F_\tau} \max_m s_{m,i} - \sum_{i \in F_\tau} s_{m^*, i}$.
   - Taking `max` over $K$ noisy finite-trial draws clipped at `0` creates positive selection bias even at pure chance. Estimate the pure-chance null for `1`, `2`, `10`, and `K` draws via Monte Carlo (`Binomial(trials, c_i) / trials`) so you never mistake max-over-noise on $F_\tau$ for real headroom.
   - Prefer **active-set unions** ($A_\tau$) and **2-candidate unions** (where selection bias is small) when making decisions.
3. **Unsolved frontier size ($|F_\tau|$):** Items where no current candidate clears $\tau$. Combining existing runs provides zero evidence of reaching $F_\tau$; solving $F_\tau$ requires a new mechanism (architecture, objective, search/test-time compute, or data primitive).

---

### Step 2: Classify Every Strong Pair into One of Three Regimes

For every pair of strong or distinct candidates $(A, B)$, compute three numbers together:
1. **Active-set overlap & Jaccard at $\tau$:** $|A_\tau(A) \cap A_\tau(B)| \; / \; |A_\tau(A) \cup A_\tau(B)|$ where $A_\tau(m) = \{i : s_{m,i} \ge \tau\}$.
2. **Pearson correlation $r(A, B)$** across the full $N$-item score vector.
3. **Active-set 2-candidate union gain:** $\Delta U_{\text{active}}(A, B) = U_{\text{active}}(A, B) - \max(S_{\text{active}}(A), S_{\text{active}}(B))$.

Also list **mutual exclusives**: items where $s_{A,i} \ge \tau$ and $s_{B,i} < \tau/2$ (and vice versa), plus shared items where $|s_{A,i} - s_{B,i}| \ge 0.25$.

| Regime | Signature | Literal Interpretation | Decision / Next Experiment |
|---|---|---|---|
| **1. Redundant** | High `r` (`>= 0.90`), high overlap (`>= 65%`), small $\Delta U_{\text{active}}$ (`< +1.0` item or `< 10%` of best solo) | Both candidates learned the same underlying circuits/strategies. | Do **not** mix/ensemble them expecting a jump. Keep the stronger one and inspect only the 1–2 items where they differ. |
| **2. Nested but Under-Trained** | Smaller/weaker candidate $B$ is a `~100%` subset of $A$'s active items, moderate `r` (`0.65–0.85`), **large** $\Delta U_{\text{active}}$ (`+1.5` to `+2.5+`) | $B$ did not discover brand-new tasks; $B$'s training lever sharpened circuits that $A$ already has weakly. | **Port $B$'s training lever directly onto $A$'s scale/setup.** High-probability gain without architectural risk. |
| **3. Orthogonal / Complementary** | Lower `r` (`< 0.80`), low overlap (`<= 50%`), **large** $\Delta U_{\text{active}}$ (`+2.0` to `+3.0+`), and **mutual exclusives** in both directions | The two environments, substrates, or objectives build different capabilities that neither produces alone. | **Co-train / interleave both environments or combine both levers in one candidate** (or route between them if inference routing is viable). |

---

### Step 3: Build Empirical Item Clusters & Check Trade-Offs Before Combining

Group active items by **who solves them** and by the **item-to-item correlation matrix** across all $K$ candidates (`np.corrcoef(M[:, active].T)`):

- **Positive co-occurrence blocks ($r \ge +0.55$):** Items that rise and fall together across candidates share an underlying circuit or data requirement. Lifting one item in a block usually lifts the block.
- **Negative / trade-off pairs ($r \le -0.25$):** Flag potential interference *before* launching a joint run. Distinguish **environment exclusivity** from a **hard capacity/objective conflict**:
  - **Compatibility test:** Does *any* larger or multi-capability candidate hold both items simultaneously?
    - If **yes**, the negative $r$ is only because separate runs trained on separate distributions — combining them is structurally compatible.
    - If **no** (negative $r$ persists across scales), expect an inductive-bias or objective trade-off and monitor both items during co-training.

---

### Step 4: Include Mid-Run Checkpoints to Separate Forgetting from Missing Capability

Always include intermediate checkpoints alongside final checkpoints in $M$.
- If `run_X @ 70%` solves an item (`>= 0.20`) that `run_X @ 100%` drops (`< 0.10`), that item is a **retention / forgetting failure** (fixable by LR schedule, replay, regularization, or checkpoint selection), **not** an architecture or environment deficit.
- Excluding mid-run checkpoints from $M$ systematically misclassifies forgetting as capability absence.

---

### Step 5: Convert the Matrix into a Prioritized Experiment Queue

Write the decision output in exactly three buckets:
1. **Scale Regime-2 levers:** List each nested smaller candidate that beats a larger candidate on shared items, name the exact lever difference, and port it to the larger scale.
2. **Interleave Regime-3 orthogonal pairs:** Pick the highest-$\Delta U_{\text{active}}$, lowest-overlap pair whose mutual exclusives pass the Step 3 compatibility test, and run a joint/interleaved training arm.
3. **Target the unsolved frontier ($F_\tau$) with new mechanisms:** Map each unsolved item group to the specific missing computational primitive (e.g., serial depth/recurrence, test-time weight updates, inverse modeling, explicit search) — never expect more mixing of current runs to solve $F_\tau$.

---

## Worked Example (42 ByteLisp/Brainfuck Checkpoints × 140 Wonderlic-ICL v4 Items, `qr-587w`)

- **Coverage & debiased headroom (`32` trials/item, $\tau = 0.20$):**
  - Only **28 / 140** items reach `>= 0.20` (`30` reach `>= 0.15`; `112` stay `< 0.20`; `97` stay `< 0.10`).
  - Raw 42-model Oracle Union = `19.72 / 140` vs best single model `bl48M-s0 = 12.09` (`+7.63`), **but** decomposition proves `+2.84` of that gap is max-over-42 noise on the 112 unsolved items (`4.40` vs `1.56`).
  - **Debiased active-28 headroom:** `15.32 - 10.54 = +4.79` chance-adjusted items.
- **Regime 1 (Redundant):** `blMA24M@71%` vs `blMV424M_final` (`r = 0.94`, `15/22` shared); `bf24M-s64` vs `bf24M-s66` (`r = 0.94`, `11/18` shared).
- **Regime 2 (Nested, under-trained):**
  - 1M `Pilot2_final` (persistent REPL) is a `10/10` active-item subset of `bl48M-s0`, yet `r = 0.66` and `U(bl48M, Pilot2) = 14.12` (`+2.03` over `bl48M`) via `assoc_64` (`0.94 vs 0.25`) and `Bayes & Markov` (`0.77 vs 0.30`).
  - 1M `blWSFVGR1M_e3840` (`gen_lr_ratio = 0.9`) is a `12/12` subset of `bl48M-s0`, yet `U = 13.97` (`+1.88`).
  - **Action:** Port persistent REPL (`blWSFVMV41R_24M`) and `gen_lr_ratio = 0.9` up to 24M.
- **Regime 3 (Orthogonal substrates):**
  - `blMA24M@71%` (`11.60`, `19` active) vs `bf24M-s64` (`9.91`, `15` active): only `8/26` shared (`31%` Jaccard), `r = 0.79`, `U = 14.06` (`+2.46`).
  - `blMV424M_final` vs `bf24M-s64`: `11/22` shared, `r = 0.78`, `U = 13.62`; ByteLisp exclusives = `assoc_64` (`0.69 vs 0.03`), `group_homomorphism_id` (`0.61 vs 0.09`); Brainfuck exclusives = `grid_scale_2x` (`0.44 vs 0.00`), `quantifier_world_eval` (`0.38 vs 0.00`), `passive_dfa_2state` (`0.25 vs 0.06`), `hidden_perm_6` (`0.22 vs 0.00`).
  - **Compatibility check:** `assoc_16 <-> quantifier_world_eval` had `r = -0.26`, but `bl48M-s0` held both `assoc_16 = 0.72` and `grid_scale_2x = 0.75` simultaneously — confirming compatibility and justifying interleaved ByteLisp + Brainfuck training. (Meanwhile `rect_overlap_area` had `r = -0.30` to `-0.39` against 4 core items across all 42 runs, flagging a genuine trade-off.)
- **Step 4 (Forgetting caught):** `blMA24M@71%` (`11.60`, `19` active) dropped to `blMA24M_final` (`9.13`, losing `dyck2_max_depth_16`, `parity_32`, `noisy_majority_vote`, `mode_byte_12`); `Pilot3_100pct` (`5.25`) dropped to `Pilot3_final` (`3.83` at 134% budget).
- **Unsolved frontier (`112` v4 items + Tier H):** All 42 stateless models sat at `0.24–0.78 / 20` on Tier H, whereas changing the mechanism (Test 2B Meta-TTT `T1`, 3 inner SGD steps) jumped `blMA24M` Tier H from `0.41` to `2.40` kept / `2.82` drop (`H1` `4/4` items: `0.27 -> 1.55 / 1.71`).

---

## Copy-Paste Analysis Script Skeleton

```python
import numpy as np

# M: float array [K_candidates, N_items] of chance-adjusted scores in [0, 1]
# names: list[str] of length K; items: list[str] of length N; chances: array[N]
tau = 0.20
mx = M.max(axis=0)
active = mx >= tau
best_i = int(np.argmax(M.sum(axis=1)))

print(f"Active items (>={tau}): {active.sum()}/{M.shape[1]}")
print(f"Active union: {mx[active].sum():.2f} vs best {names[best_i]}: {M[best_i, active].sum():.2f} "
      f"(real headroom = {mx[active].sum() - M[best_i, active].sum():+.2f})")
print(f"Below-{tau} union: {mx[~active].sum():.2f} vs best: {M[best_i, ~active].sum():.2f} "
      f"(noise-band diff = {mx[~active].sum() - M[best_i, ~active].sum():+.2f})")

# Pairwise overlap, correlation, active 2-candidate union, and mutual exclusives
for i in range(len(names)):
    for j in range(i + 1, len(names)):
        si, sj = set(np.where(M[i] >= tau)[0]), set(np.where(M[j] >= tau)[0])
        inter, uni = len(si & sj), len(si | sj)
        u_act = np.maximum(M[i, active], M[j, active]).sum()
        gain = u_act - max(M[i, active].sum(), M[j, active].sum())
        r = float(np.corrcoef(M[i], M[j])[0, 1])
        only_i = [items[k] for k in range(len(items)) if M[i, k] >= tau and M[j, k] < tau / 2]
        only_j = [items[k] for k in range(len(items)) if M[j, k] >= tau and M[i, k] < tau / 2]
        # Filter/sort by u_act or gain to inspect top complementary pairs

# Item-to-item correlations across active items (positive blocks & negative trade-offs)
act_idx = np.where(active)[0]
C = np.corrcoef(M[:, act_idx].T)
pos = [(C[a, b], items[act_idx[a]], items[act_idx[b]])
       for a in range(len(act_idx)) for b in range(a + 1, len(act_idx)) if C[a, b] >= 0.55]
neg = [(C[a, b], items[act_idx[a]], items[act_idx[b]])
       for a in range(len(act_idx)) for b in range(a + 1, len(act_idx)) if C[a, b] <= -0.25]
```

---

## Reusable 6-Point Checklist

1. Build `[candidates × items]` (include mid-run checkpoints, not just finals).
2. Split **active items** (`max >= tau`) vs **unsolved frontier**; compute the debiased active-only Oracle Union (plus Monte Carlo null if `K` is large).
3. Compute the 3-number pair summary: `(shared/union, Pearson r, active 2-candidate union ΔU)`.
4. Classify each strong pair into **Redundant** (do not mix), **Nested + large ΔU** (port lever up in scale), or **Orthogonal + mutual exclusives** (interleave environments/objectives).
5. Check **negative item correlations** (`r <= -0.25`) to verify whether exclusives coexist in a larger candidate or genuinely interfere.
6. Route everything in the **unsolved frontier** to new mechanisms, not further combinations of existing runs.

**Trade-off:** Cost: ~2 minutes of Python analysis on existing per-item eval JSONs (zero extra training or eval compute). Benefit: replaces guesswork in experiment queuing with exact separation of harvestable combinations, forgetting, and genuine architectural bottlenecks.
