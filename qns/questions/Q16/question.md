## Problem Statement

You are given an array of intervals, where each interval is represented as `[start, end]`.

Merge all overlapping intervals and return the resulting list of non-overlapping intervals that cover all the intervals in the input.

Two intervals `[a, b]` and `[c, d]` overlap if `c ≤ b`. In such cases, they should be merged into a single interval `[min(a, c), max(b, d)]`.

---

## Input Format

- The first line contains an integer `T`, the number of test cases.
- For each test case:
  - The first line contains an integer `N`, the number of intervals.
  - The next `N` lines each contain two space-separated integers `start` and `end`, representing an interval.

---

## Output Format

For each test case, print the merged non-overlapping intervals, one interval per line, in ascending order of their start values.

---

## Constraints

- `1 ≤ T ≤ 10`
- `1 ≤ N ≤ 10^4`
- `0 ≤ start ≤ end ≤ 10^4`

---

## Sample Input

```text
1
4
1 3
2 6
8 10
15 18
```

## Sample Output

```text
1 6
8 10
15 18
```