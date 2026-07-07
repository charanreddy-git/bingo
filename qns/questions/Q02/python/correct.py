def func(a, ans, v, tar, idx, k):
    if tar < 0 or len(v) > k:
        return

    if idx == len(a):
        if tar == 0 and len(v) == k:
            ans.append(v[:])
        return

    v.append(a[idx])
    func(a, ans, v, tar - a[idx], idx + 1, k)

    v.pop()
    func(a, ans, v, tar, idx + 1, k)

def solve():
    k, n = map(int, input().split())

    a = list(range(1, 10))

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