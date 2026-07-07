## Problem Statement

You are given an integer array `nums`.

You are initially positioned at the first index of the array. Each element in the array represents the maximum jump length from that position. If you are at index `i`, you may jump to any index in the range `i + 1` to `i + nums[i]`.

Determine whether it is possible to reach the last index of the array.

Print `true` if the last index can be reached; otherwise, print `false`.

---

## Input Format

- The first line contains an integer `T`, the number of test cases.
- For each test case:
  - The first line contains an integer `N`.
  - The second line contains `N` space-separated integers representing the array.

---

## Output Format

For each test case, print `true` if the last index can be reached; otherwise, print `false`.

---

## Constraints

- `1 ≤ T ≤ 10`
- `1 ≤ N ≤ 10⁴`
- `0 ≤ nums[i] ≤ 10⁵`

---

## Sample Input

```text
2
5
2 3 1 1 4
5
3 2 1 0 4
```

## Sample Output

```text
true
false
```