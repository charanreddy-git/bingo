#include <bits/stdc++.h>
using namespace std;

bool canJump(vector<int> &nums) {
    int farthest = 0;

    for (int i = 0; i < nums.size(); i++) {

        if (i > farthest)
            return false;

        farthest = max(farthest, i + nums[i]);

        if (farthest >= nums.size() - 1)
            return true;
    }

    return true;
}

void solve() {
    int n;
    cin >> n;

    vector<int> nums(n);

    for (int i = 0; i < n; i++)
        cin >> nums[i];

    cout << (canJump(nums) ? "true" : "false") << '\n';
}

int main() {
    int t;
    cin >> t;

    while (t--)
        solve();

    return 0;
}