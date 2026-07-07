## Problem Statement

You are given an integer array `nums`.

Find all unique triplets `[nums[i], nums[j], nums[k]]` such that:

- `i`, `j`, and `k` are distinct indices.
- `nums[i] + nums[j] + nums[k] = 0`.

The solution set must not contain duplicate triplets.

---

## Input Format

- The first line contains an integer `T`, the number of test cases.
- For each test case:
  - The first line contains an integer `N`, the size of the array.
  - The second line contains `N` space-separated integers.

---

## Output Format

For each test case, print all unique triplets whose sum is `0`, one triplet per line, with the elements separated by spaces.

If no such triplet exists, print `-1`.

---

## Constraints

- `1 ≤ T ≤ 10`
- `3 ≤ N ≤ 3000`
- `-10^5 ≤ nums[i] ≤ 10^5`

---

## Sample Input

```text
1
6
-1 0 1 2 -1 -4
```

## Sample Output

```text
-1 -1 2
-1 0 1
```