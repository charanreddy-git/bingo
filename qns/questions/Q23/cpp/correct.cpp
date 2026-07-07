#include <bits/stdc++.h>
using namespace std;

int countSetBits(long long n) {
    int count = 0;

    while (n > 0) {
        count += (n & 1);
        n >>= 1;
    }

    return count;
}

void solve() {
    long long n;
    cin >> n;

    cout << countSetBits(n) << '\n';
}

int main() {
    int t;
    cin >> t;

    while (t--)
        solve();

    return 0;
}