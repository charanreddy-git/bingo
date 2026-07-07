## Problem Statement

You are given an array of `N` integers and a fixed integer `K`.

You need to answer `Q` queries.

Each query contains two integers `L` and `R` (1-indexed).

For every query, determine how many elements in the subarray `A[L...R]` are **strictly greater than** `K`.

---

## Input Format

- The first line contains an integer `T`, the number of test cases.
- For each test case:
  - The first line contains three integers `N`, `Q`, and `K`.
  - The second line contains `N` space-separated integers representing the array.
  - The next `Q` lines each contain two integers `L` and `R`.

---

## Output Format

For each query, print a single integer representing the number of elements in the specified subarray that are strictly greater than `K`.

---

## Constraints

- `1 ≤ T ≤ 10`
- `1 ≤ N, Q ≤ 2 × 10^5`
- `1 ≤ Ai ≤ 10^9`
- `1 ≤ K ≤ 10^9`
- `1 ≤ L ≤ R ≤ N`

---

## Sample Input

```text
1
5 3 3
1 4 2 5 6
1 3
2 5
4 4
```

## Sample Output

```text
1
3
1
```