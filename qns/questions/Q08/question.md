## Problem Statement

You are given two matrices `A` of size `n1 × m1` and `B` of size `n2 × m2`.

Compute the matrix product `C = A × B` and print the resulting matrix.

It is guaranteed that `m1 == n2`, making the multiplication valid.

---

## Input Format

- The first line contains an integer `T`, the number of test cases.
- For each test case:
  - The first line contains two integers `n1` and `m1`.
  - The next `n1` lines each contain `m1` space-separated integers representing matrix `A`.
  - The next line contains two integers `n2` and `m2`.
  - The next `n2` lines each contain `m2` space-separated integers representing matrix `B`.

---

## Output Format

For each test case, print the resulting matrix `C`. 
Separate the output of different test cases with an empty line.

---

## Constraints

- `1 ≤ T ≤ 10`
- `1 ≤ n1, m1, n2, m2 ≤ 100`
- `m1 == n2`
- `-100 ≤ A[i][j], B[i][j] ≤ 100`

---

## Sample Input

```text
1
2 3
1 2 3
4 5 6
3 2
7 8
9 10
11 12
```

## Sample Output

```text
58 64
139 154
```