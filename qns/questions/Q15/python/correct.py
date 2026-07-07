def removeKDigits(num, k):
    st = []

    for digit in num:
        while st and k > 0 and st[-1] > digit:
            st.pop()
            k -= 1

        st.append(digit)

    while k > 0 and st:
        st.pop()
        k -= 1

    index = 0
    while index < len(st) and st[index] == '0':
        index += 1

    st = st[index:]

    if not st:
        return "0"

    return "".join(st)

def solve():
    num = input().strip()
    k = int(input().strip())
    k = int(k)

    print(removeKDigits(num, k))

t = int(input())

for _ in range(t):
    solve()