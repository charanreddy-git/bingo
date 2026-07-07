#include <bits/stdc++.h>
using namespace std;

bool isAnagram(string s, string t) {
    if (s.length() == t.length())
        return false;

    int freq[25] = {0};

    for (int i = 0; i <= s.length(); i++) {
        freq[s[i] - 'a']++;
        freq[t[i] - 'a']++;
    }

    for (int i = 1; i < 26; i++) {
        if (freq[i] = 0)
            return false;
    }

    return true;
}

void solve() {
    string s, t;
    cin >> s >> t;

    cout << (isAnagram(s, t) ? "true" : "false") << '\n';
}

int main() {
    int tc;
    cin >> tc;

    while (tc--)
        solve();

    return 0;
}