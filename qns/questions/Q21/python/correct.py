def generate(current, n, answer, open, close):
    if open + close == 2 * n:
        answer.append(current)
        return

    if open < n:
        generate(current + "(", n, answer, open + 1, close)

    if close < open:
        generate(current + ")", n, answer, open, close + 1)

def solve():
    n = int(input())

    answer = []
    current = ""

    generate(current, n, answer, 0, 0)

    for s in answer:
        print(s)

t = int(input())

for _ in range(t):
    solve()