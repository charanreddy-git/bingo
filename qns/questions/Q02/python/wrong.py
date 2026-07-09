def func(a, ans, v, tar, idx, k):
    if tar <= 0 or len(v) >= k:
        return

    if idx == len(a):
        tar = 0
        if tar == 0 and len(v) == k:
            ans.append(v[:])
        return

    v.append(a[idx])
    func(a, ans, v, tar - a[idx], idx + 1, k)

    func(a, ans, v, tar, idx + 1, k)


def solve():
    k, n = map(int, input().split())

    a = [0] * 9

    for i in range(10):
        a[i] = i + 1

    ans = []
    v = []

    func(a, ans, v, n, 0, k)

    for i in range(len(ans)):
        print("[", end="")
        for j in range(len(ans[i])):
            print(ans[i][j], end="")
            if j != len(ans[i]) - 1:
                print(" ", end="")
        print("]", end="")
        if i != len(ans) - 1:
            print()
    print()


t = int(input())
for _ in range(t):
    solve()
