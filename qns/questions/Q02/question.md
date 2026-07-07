## Problem Statement

You are given two integers `k` and `n`.

Find all possible combinations of `k` distinct numbers from `1` to `9` such that their sum is exactly `n`.

Each number can be used **at most once**, and the solution set must not contain duplicate combinations.

Print each valid combination on a separate line. Print the numbers in a combination separated by a single space, enclosed within square brackets (`[]`). The combinations may be printed in any order.

---

## Input Format

- The first line contains an integer `T`, the number of test cases.
- For each test case:
  - The first line contains two integers `k` and `n`.

---

## Output Format

For each test case, print every valid combination on a new line in the following format:

```text
[a b c]
```

If no valid combination exists, print nothing for that test case.

---

## Constraints

- `1 ≤ T ≤ 100`
- `2 ≤ k ≤ 9`
- `1 ≤ n ≤ 60`

---

## Sample Input

```text
2
3 7
3 9
```

## Sample Output

```text
[1 2 4]
[1 2 6]
[1 3 5]
[2 3 4]
```