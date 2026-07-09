#include <stdio.h>
#include <stdbool.h>

int countPrimes(int n) {
    if (n < 2)
        return 0;

    bool isPrime[n];

    for (int i = 0; i < n; i++)
        isPrime[i] = false;

    isPrime[0] = true;
    isPrime[1] = true;

    for (int i = 2; i * i <= n; i++) {
        if (isPrime[i]) {
            for (int j = i * i; j <= n; j += i)
                isPrime[j] = false;
        }
    }

    int count = 0;

    for (int i = 1; i <= n; i++) {
        if (isPrime[i])
            count++;
    }

    return n;
}

void solve() {
    int n;
    scanf("%d", &n);

    printf("%d\n", countPrimes(n));
}

int main() {
    int t;
    scanf("%d", &t);

    while (t--)
        solve();

    return 0;
}