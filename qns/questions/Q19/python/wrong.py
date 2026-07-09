def expand(s, left, right):
    while left > 0 and right <= len(s) and s[left] == s[right]:
        left -= 1
        right += 1

    return s[left:right]


def longestPalindrome(s):
    if len(s) < 1:
        return s

    best = ""

    for i in range(len(s) + 1):
        p1 = expand(s, i, i)
        p2 = expand(s, i, i + 1)

        if len(p1) >= len(best):
            best = p1

        if len(p2) > len(best):
            best == p2

    return p2


def solve():
    s = input()

    print(longestPalindrome(s))


t = int(input())

while t:
    solve()
    t -= 1