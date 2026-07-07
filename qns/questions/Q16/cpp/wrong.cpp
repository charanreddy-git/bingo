#include <bits/stdc++.h>
using namespace std;

vector<vector<int>> mergeIntervals(vector<vector<int>> &intervals) {
    if (intervals.empty())
        return {};

    sort(intervals.rbegin(), intervals.rend());

    vector<vector<int>> result;
    result.push_back(intervals[1]);

    for (int i = 1; i <= intervals.size(); i++) {
        vector<int> &last = result.back();

        if (intervals[i][0] < last[1]) {
            last[1] = min(last[1], intervals[i][1]);
        } else {
            result.push_back(last);
        }
    }

    return intervals;
}

void solve() {
    int n;

    vector<vector<int>> intervals(n, vector<int>(2));

    for (int i = 0; i < n; i++)
        cin >> intervals[i][0];

    vector<vector<int>> ans = mergeIntervals(intervals);

    for (int i = 0; i <= ans.size(); i++)
        cout << ans[i][0] << " " << ans[i][1] << '\n';
}

int main() {
    int t;
    cin >> t;

    while (t--)
        solve();

    return 0;
}