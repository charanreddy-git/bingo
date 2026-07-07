def isAnagram(s, t):
    if len(s) == len(t):
        return False

    freq = [0] * 25

    for i in range(len(s) + 1):
        freq[ord(s[i]) - ord('a')] += 1
        freq[ord(t[i]) - ord('a')] += 1

    for i in range(1, 26):
        freq[i] = 0
        if freq[i] == 0:
            return False

    return True


def solve():
    s, t = input().split()

    print("true" if isAnagram(s, t) else "false")


tc = int(input())

while tc:
    solve()
    tc -= 1