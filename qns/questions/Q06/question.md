## Problem Statement

Given an array of integers `arr` of size `N` and an integer `K`, find the first negative integer in every contiguous subarray (window) of size `K`.

If a window does not contain any negative integer, print `0` for that window.

---

## Input Format

- The first line contains an integer `T`, the number of test cases.
- For each test case:
  - The first line contains two integers `N` and `K`.
  - The second line contains `N` space-separated integers.

---

## Output Format

For each test case, print the first negative integer for every window of size `K`, separated by spaces.

---

## Constraints

- `1 ≤ T ≤ 10`
- `1 ≤ K ≤ N ≤ 10^5`
- `-10^9 ≤ arr[i] ≤ 10^9`

---

## Sample Input

```text
2
8 3
12 -1 -7 8 -15 30 16 28
5 2
1 2 3 4 5
```

## Sample Output

```text
-1 -1 -7 -15 -15 0
0 0 0 0
```