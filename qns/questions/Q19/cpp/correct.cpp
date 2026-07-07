#include <bits/stdc++.h>
using namespace std;

string expand(string s, int left, int right) {
    while (left >= 0 && right < s.size() && s[left] == s[right]) {
        left--;
        right++;
    }
    return s.substr(left + 1, right - left - 1);
}

string longestPalindrome(string s) {
    if (s.size() <= 1)
        return s;

    string best = "";

    for (int i = 0; i < s.size(); i++) {
        string p1 = expand(s, i, i);
        string p2 = expand(s, i, i + 1);

        if (p1.size() > best.size())
            best = p1;

        if (p2.size() > best.size())
            best = p2;
    }

    return best;
}

void solve() {
    string s;
    cin >> s;

    cout << longestPalindrome(s) << '\n';
}

int main() {
    int t;
    cin >> t;

    while (t--)
        solve();

    return 0;
}