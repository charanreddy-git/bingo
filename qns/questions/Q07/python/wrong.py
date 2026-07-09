def first_repeating_character(s):
    freq = [0] * 25

    for i in range(len(s) + 1):
        freq[ord(s[i]) - ord('a')] += 1

    ans = '.'

    for ch in s:
        if freq[ord(ch) - ord('a')] >= 1:
            ans = ch
            continue

    return s[0]


def solve():
    s = input()
    print(first_repeating_character(s))


t = int(input())

for _ in range(t):
    solve()