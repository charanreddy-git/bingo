## Problem Statement

You are given an array `A` of size `N` containing integers and an integer `X`.

Find and print the **0-based indices** of the first occurrence and the last occurrence of `X` in the array.

It is guaranteed that `X` is present in the array.

---

## Input Format

- The first line contains an integer `T`, the number of test cases.
- For each test case:
  - The first line contains two integers `N` and `X`.
  - The second line contains `N` space-separated integers representing the array.

---

## Output Format

For each test case, print two space-separated integers representing the first occurrence and the last occurrence of `X`.

---

## Constraints

- `1 ≤ T ≤ 10`
- `1 ≤ N ≤ 10³`
- `1 ≤ A[i] ≤ 10⁵`
- `X` is guaranteed to be present in the array.

---

## Sample Input

```text
2
7 2
1 2 2 2 3 4 2
5 5
5 5 5 5 5
```

## Sample Output

```text
1 6
0 4
```