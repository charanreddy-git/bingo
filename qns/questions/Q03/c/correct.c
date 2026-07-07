#include <stdio.h>
#include <stdbool.h>

bool hasExactlyOneAdjacentSetBit(int n) {
    int count = 0;

    while (n > 0) {
        if ((n & 3) == 3)
            count++;

        n >>= 1;
    }

    return count == 1;
}

void solve() {
    int n;
    scanf("%d", &n);

    printf("%s\n", hasExactlyOneAdjacentSetBit(n) ? "true" : "false");
}

int main() {
    int t;
    scanf("%d", &t);

    while (t--)
        solve();

    return 0;
}