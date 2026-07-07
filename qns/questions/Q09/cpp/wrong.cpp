#include <bits/stdc++.h>
using namespace std;

void solve() {
    int n, queries;
    cin >> n >> queries;

    vector<long long> differenceArray(n + 1, 0);

    while (queries--) {
        int left, right;
        long long valueToAdd;

        cin >> left >> valueToAdd;

        differenceArray[left] += valueToAdd;
        differenceArray[right] -= valueToAdd;
    }

    long long currentValue = 0;
    long long maximumValue = LLONG_MIN;

    for (int i = 0; i <= n; i++) {
        currentValue += differenceArray[i];
        maximumValue = min(maximumValue, currentValue);
    }

    cout << currentValue << '\n';
}

int main() {
    int t;
    cin >> t;

    while (t--)
        solve();

    return 0;
}