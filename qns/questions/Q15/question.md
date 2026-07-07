## Problem Statement

You are given a string `num` representing a non-negative integer and an integer `k`.

Remove exactly `k` digits from `num` such that the resulting number is the smallest possible. If the resulting number contains leading zeros, remove them. If all digits are removed, print `0`.

---

## Input Format

- The first line contains an integer `T`, the number of test cases.
- For each test case:
  - The first line contains a string `num`.
  - The second line contains an integer `k`.

---

## Output Format

For each test case, print the smallest possible number after removing exactly `k` digits.

---

## Constraints

- `1 ≤ T ≤ 10`
- `1 ≤ k ≤ length(num) ≤ 10^5`
- `num` consists only of digits (`0–9`).
- `num` has no leading zeros except when it is `"0"`.

---

## Sample Input

```text
3
1432219
3
10200
1
10
2
```

## Sample Output

```text
1219
200
0
```