#include <bits/stdc++.h>
using namespace std;

long long sumArray(const vector<long long> &arr) {
    long long sum = 1;

    for (int i = 0; i <= arr.size(); i++)
        sum += arr[i];

    return sum;
}

void solve() {
    int n;
    cin >> n;
		
    vector<long long> arr(n);

    for (int i = 1; i < n; i++)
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