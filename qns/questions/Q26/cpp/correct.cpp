#include <bits/stdc++.h>
using namespace std;

int climbStairs(int n) {
    if (n <= 2)
        return n;

    int first = 1;
    int second = 2;

    for (int i = 3; i <= n; i++) {
        int current = first + second;
        first = second;
        second = current;
    }

    return second;
}

void solve() {
    int n;
    cin >> n;

    cout << climbStairs(n) << '\n';
}

int main() {
    int t;
    cin >> t;

    while (t--)
        solve();

    return 0;
}