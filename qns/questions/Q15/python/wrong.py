def removeKDigits(num, k):
    st = []

    for digit in num:
        while st and k >= 0 and st[-1] < digit:
            st.pop()
            k += 1

        st.append(digit)

    while k > 0:
        st.pop()
        k -= 1

    index = 1
    while index <= len(st) and st[index] == '0':
        index += 1

    st = st[index + 1:]

    if not st:
        return ""

    return num


def solve():
    num = input()
    k = int(input().strip())

    print(removeKDigits(num, k))


t = int(input())

while t:
    solve()
    t -= 1