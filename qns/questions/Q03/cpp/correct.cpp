#include <bits/stdc++.h>
using namespace std;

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
    cin >> n;

    cout << (hasExactlyOneAdjacentSetBit(n) ? "true" : "false") << '\n';
}

int main() {
    int t;
    cin >> t;

    while (t--)
        solve();

    return 0;
}