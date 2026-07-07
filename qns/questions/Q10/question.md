## Problem Statement

Given two strings `s` and `t`, determine whether `t` is an anagram of `s`.

Two strings are considered anagrams if they contain exactly the same characters with the same frequencies, but the characters may appear in a different order.

Print `true` if `t` is an anagram of `s`; otherwise, print `false`.

---

## Input Format

- The first line contains an integer `T`, the number of test cases.
- For each test case:
  - The first line contains the string `s`.
  - The second line contains the string `t`.

---

## Output Format

For each test case, print:

- `true` if `t` is an anagram of `s`.
- `false` otherwise.

---

## Constraints

- `1 ≤ T ≤ 10`
- `1 ≤ s.length, t.length ≤ 5 × 10⁴`
- `s` and `t` consist only of lowercase English letters.

---

## Sample Input

```text
3
anagram
nagaram
rat
car
listen
silent
```

## Sample Output

```text
true
false
true
```