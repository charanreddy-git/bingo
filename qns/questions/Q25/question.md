## Problem Statement

You are given a square matrix `A` of size `N × N`.

Interchange the elements of the primary diagonal and the secondary diagonal, then print the resulting matrix.

- The **primary diagonal** consists of elements where `row = column`.
- The **secondary diagonal** consists of elements where `row + column = N - 1`.

---

## Input Format

- The first line contains an integer `T`, the number of test cases.
- For each test case:
  - The first line contains an integer `N`, the size of the square matrix.
  - The next `N` lines each contain `N` space-separated integers representing the matrix.

---

## Output Format

For each test case, print the modified matrix after swapping the corresponding elements of the primary and secondary diagonals.

---

## Constraints

- `1 ≤ T ≤ 10`
- `1 ≤ N ≤ 100`
- `1 ≤ A[i][j] ≤ 10⁴`

---

## Sample Input

```text
1
3
1 2 3
4 5 6
7 8 9
```

## Sample Output

```text
3 2 1
4 5 6
9 8 7
```