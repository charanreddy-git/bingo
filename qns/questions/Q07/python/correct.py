def first_repeating_character(s):
    freq = [0] * 26

    for ch in s:
        freq[ord(ch) - ord('a')] += 1

    ans = '.'

    for ch in s:
        if freq[ord(ch) - ord('a')] > 1:
            ans = ch
            break

    return ans

def solve():
    s = input()
    print(first_repeating_character(s))

t = int(input())

for _ in range(t):
    solve()