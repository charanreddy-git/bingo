#include <bits/stdc++.h>
using namespace std;

void solve() {
    int n, queries;
    cin >> n >> queries;

    vector<long long> differenceArray(n + 2, 0);

    while (queries--) {
        int left, right;
        long long valueToAdd;

        cin >> left >> right >> valueToAdd;

        differenceArray[left] += valueToAdd;
        differenceArray[right + 1] -= valueToAdd;
    }

    long long currentValue = 0;
    long long maximumValue = 0;

    for (int i = 1; i <= n; i++) {
        currentValue += differenceArray[i];
        maximumValue = max(maximumValue, currentValue);
    }

    cout << maximumValue << '\n';
}

int main() {
    int t;
    cin >> t;

    while (t--)
        solve();

    return 0;
}