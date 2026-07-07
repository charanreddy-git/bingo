## Problem Statement

You are given a string consisting of lowercase English letters.

Find and print the **first repeating character** in the string.

A repeating character is one that appears more than once in the string. The first repeating character is the first character (from left to right) whose total frequency in the string is greater than `1`.

If no character repeats, print `.` (a single dot).

---

## Input Format

- The first line contains an integer `T`, the number of test cases.
- For each test case:
  - The first line contains a string `str`.

---

## Output Format

For each test case, print the first repeating character. If no character repeats, print `.`.

---

## Constraints

- `1 ≤ T ≤ 1000`
- `1 ≤ |str| ≤ 10⁴`
- `'a' ≤ str[i] ≤ 'z'`

---

## Sample Input

```text
3
abca
abcdef
swiss
```

## Sample Output

```text
a
.
s
```