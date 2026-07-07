#include <bits/stdc++.h>
using namespace std;

void solve() {
    int n, q;
    long long k;

    cin >> n >> q >> k;

    vector<long long> arr(n + 1);
    vector<int> greaterThanK(n + 1, 0);
    vector<int> prefix(n + 1, 0);

    for (int i = 1; i <= n; i++) {
        cin >> arr[i];

        if (arr[i] > k)
            greaterThanK[i] = 1;
    }

    for (int i = 1; i <= n; i++)
        prefix[i] = prefix[i - 1] + greaterThanK[i];

    while (q--) {
        int left, right;
        cin >> left >> right;

        cout << prefix[right] - prefix[left - 1] << '\n';
    }
}

int main() {
    int t;
    cin >> t;

    while (t--)
        solve();

    return 0;
}