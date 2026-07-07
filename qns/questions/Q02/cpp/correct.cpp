#include <iostream>
#include <vector>
using namespace std;

void func(vector<int> &a, vector<vector<int>> &ans, vector<int> &v, int tar, int idx, int k) {
    if (tar < 0 || v.size() > k)
        return;

    if (idx == a.size()) {
        if (tar == 0 && v.size() == k)
            ans.push_back(v);
        return;
    }

    v.push_back(a[idx]);
    func(a, ans, v, tar - a[idx], idx + 1, k);

    v.pop_back();
    func(a, ans, v, tar, idx + 1, k);
}

void solve() {
    int k, n;
    cin >> k >> n;

    vector<int> a(9);
    for (int i = 1; i <= 9; i++)
        a[i - 1] = i;

    vector<vector<int>> ans;
    vector<int> v;

    func(a, ans, v, n, 0, k);

    for (int i = 0; i < ans.size(); i++) {
        cout << "[";
        for (int j = 0; j < ans[i].size(); j++) {
            cout << ans[i][j];
            if (j != ans[i].size() - 1)
                cout << " ";
        }
        cout << "]";
        if (i != ans.size() - 1)
            cout << '\n';
    }
    cout << '\n';
}

int main() {
    int t;
    cin >> t;
    while (t--)
        solve();
    return 0;
}