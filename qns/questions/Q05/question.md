## Problem Statement

Given a binary array `arr` and an integer `k`, determine the number of non-empty contiguous subarrays whose sum is exactly `k`.

---

## Input Format

- The first line contains an integer `T`, the number of test cases.
- For each test case:
  - The first line contains two integers `N` and `K`.
  - The second line contains `N` space-separated integers representing the binary array.

---

## Output Format

For each test case, print a single integer representing the number of non-empty subarrays whose sum is exactly `K`.

---

## Constraints

- `1 ≤ T ≤ 10`
- `1 ≤ N ≤ 2 × 10^5`
- `0 ≤ K ≤ N`
- `0 ≤ arr[i] ≤ 1`

---

## Sample Input

```text
2
5 2
1 0 1 0 1
5 0
0 0 0 0 0
```

## Sample Output

```text
4
15
```