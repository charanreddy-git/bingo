## Problem Statement

Given an array of positive integers `nums` and a positive integer `target`, find the minimum length of a contiguous subarray whose sum is greater than or equal to `target`.

If no such subarray exists, print `0`.

---

## Input Format

- The first line contains an integer `T`, the number of test cases.
- For each test case:
  - The first line contains two integers `N` and `target`.
  - The second line contains `N` space-separated integers representing the array.

---

## Output Format

For each test case, print a single integer representing the minimum length of a contiguous subarray whose sum is at least `target`. Print `0` if no such subarray exists.

---

## Constraints

- `1 ≤ T ≤ 10`
- `1 ≤ N ≤ 2 × 10^5`
- `1 ≤ target ≤ 10^15`
- `1 ≤ nums[i] ≤ 10^15`

---

## Sample Input

```text
2
6 7
2 3 1 2 4 3
5 15
1 2 3 4 5
```

## Sample Output

```text
2
5
```
