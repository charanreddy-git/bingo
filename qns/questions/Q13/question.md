## Problem Statement

You are given an array of `N` integers.

For every element in the array, find the first greater element to its right.

If no greater element exists, print `-1` for that position.

---

## Input Format

- The first line contains an integer `T`, the number of test cases.
- For each test case:
  - The first line contains an integer `N`.
  - The second line contains `N` space-separated integers.

---

## Output Format

For each test case, print `N` space-separated integers, where the `i`-th integer is the first greater element to the right of `A[i]`, or `-1` if no such element exists.

---

## Constraints

- `1 ≤ T ≤ 10`
- `1 ≤ N ≤ 2 × 10^5`
- `1 ≤ Ai ≤ 10^9`

---

## Sample Input

```text
2
4
4 5 2 10
5
3 2 1 4 5
```

## Sample Output

```text
5 10 10 -1
4 4 4 5 -1
```