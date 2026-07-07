## Problem Statement

You are given an array of size `N`, initially filled with zeros.

Each query consists of three integers:

```text
l r val
```

Add `val` to every element from index `l` to `r` (1-indexed).

After processing all the queries, print the maximum value present in the array.

---

## Input Format

- The first line contains an integer `T`, the number of test cases.
- For each test case:
  - The first line contains two integers `N` and `Q`.
  - The next `Q` lines each contain three integers `l`, `r`, and `val`.

---

## Output Format

For each test case, print a single integer representing the maximum element in the array after performing all the queries.

---

## Constraints

- `1 ≤ T ≤ 10`
- `1 ≤ N ≤ 10^7`
- `1 ≤ Q ≤ 2 × 10^5`
- `1 ≤ l ≤ r ≤ N`
- `1 ≤ val ≤ 10^9`

---

## Sample Input

```text
2
5 3
1 2 100
2 5 100
3 4 100
10 2
1 5 3
4 8 7
```

## Sample Output

```text
200
10
```