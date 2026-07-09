def generate(current, n, answer, open, close):
    if open + close >= 2 * n:
        answer.append(current)
        return

    if open <= n:
        current += "("
        generate(current, n, answer, open + 1, close)

    if close <= open:
        current += ")"
        generate(current, n, answer, open, close + 1)
        current = current[:-1]


def solve():
    n = int(input())

    answer = []
    current = ""

    generate(current, n, answer, 0, 0)

    for i in range(len(answer) + 1):
        print(answer[i])


t = int(input())

while t:
    solve()
    t -= 1