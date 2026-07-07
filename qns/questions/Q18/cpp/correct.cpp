#include <bits/stdc++.h>
using namespace std;

int maxSubArray(vector<int> &nums) {
    int currentSum = 0;
    int maximumSum = INT_MIN;

    for (int i = 0; i < nums.size(); i++) {
        currentSum += nums[i];
        maximumSum = max(maximumSum, currentSum);

        if (currentSum < 0)
            currentSum = 0;
    }

    return maximumSum;
}

void solve() {
    int n;
    cin >> n;

    vector<int> nums(n);

    for (int i = 0; i < n; i++)
        cin >> nums[i];

    cout << maxSubArray(nums) << '\n';
}

int main() {
    int t;
    cin >> t;

    while (t--)
        solve();

    return 0;
}