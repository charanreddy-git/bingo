#include <bits/stdc++.h>
using namespace std;

long long sumArray(const vector<long long> &arr) {
    long long sum = 0;

    for (long long num : arr)
        sum += num;

    return sum;
}

void solve() {
    int n;
    cin >> n;

    vector<long long> arr(n);

    for (int i = 0; i < n; i++)
        cin >> arr[i];

    cout << sumArray(arr) << '\n';
}

int main() {
    int t;
    cin >> t;

    while (t--)
        solve();

    return 0;
}