def isAnagram(s, t):
    if len(s) != len(t):
        return False

    freq = [0] * 26

    for i in range(len(s)):
        freq[ord(s[i]) - ord('a')] += 1
        freq[ord(t[i]) - ord('a')] -= 1

    for i in range(26):
        if freq[i] != 0:
            return False

    return True

def solve():
    s = input().strip()
    t = input().strip()

    print("true" if isAnagram(s, t) else "false")

tc = int(input())

for _ in range(tc):
    solve()