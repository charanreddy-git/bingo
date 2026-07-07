## Problem Statement

You are given a program that is intended to print the **boundary elements** of a matrix in **clockwise order**, starting from the top-left corner.

The boundary elements should be printed in the following sequence:

1. Top row (left to right)
2. Rightmost column (top to bottom, excluding the first element)
3. Bottom row (right to left, excluding the last element)
4. Leftmost column (bottom to top, excluding the first and last elements)

Your task is to **debug the given program** so that it produces the correct output for all valid test cases.

---

## Input Format

- The first line contains an integer **T**, the number of test cases.
- For each test case:
  - The first line contains two integers **N** and **M**.
  - The next **N** lines each contain **M** space-separated integers representing the matrix.

---

## Output Format

For each test case, print the boundary elements of the matrix in clockwise order, separated by spaces.

---

## Constraints

- `1 ≤ T ≤ 100`
- `1 ≤ N, M ≤ 100`
- `-10^9 ≤ Matrix Element ≤ 10^9`

---

## Sample Input

```text
2
3 4
1 2 3 4
5 6 7 8
9 10 11 12
1 5
4 5 6 7 8
```

## Sample Output

```text
1 2 3 4 8 12 11 10 9 5
4 5 6 7 8
```
