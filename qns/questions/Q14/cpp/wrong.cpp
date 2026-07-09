#include <bits/stdc++.h>
using namespace std;

int countPrimes(int n) {
    if (n < 2)
        return 0;

    vector<bool> isPrime(n, false);
    isPrime[0] = isPrime[1] = true;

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
    cin >> n;

    cout << countPrimes(n) << '\n';
}

int main() {
    int t;
    cin >> t;

    while (t--)
        solve();

    return 0;
}