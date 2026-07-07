#include <bits/stdc++.h>
using namespace std;

void generate(string &current, int n, vector<string> &answer, int open, int close) {
    if (open + close == 2 * n) {
        answer.push_back(current);
        return;
    }

    if (open < n) {
        current.push_back('(');
        generate(current, n, answer, open + 1, close);
        current.pop_back();
    }

    if (close < open) {
        current.push_back(')');
        generate(current, n, answer, open, close + 1);
        current.pop_back();
    }
}

void solve() {
    int n;
    cin >> n;

    vector<string> answer;
    string current;

    generate(current, n, answer, 0, 0);

    for (string s : answer)
        cout << s << '\n';
}

int main() {
    int t;
    cin >> t;

    while (t--)
        solve();

    return 0;
}