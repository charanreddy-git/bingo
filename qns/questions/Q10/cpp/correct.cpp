#include <bits/stdc++.h>
using namespace std;

bool isAnagram(string s, string t) {
    if (s.length() != t.length())
        return false;

    int freq[256] = {0};

    for (size_t i = 0; i < s.length(); i++) {
        freq[(unsigned char)s[i]]++;
        freq[(unsigned char)t[i]]--;
    }

    for (int i = 0; i < 256; i++) {
        if (freq[i] != 0)
            return false;
    }

    return true;
}

void solve() {
    string s, t;
    if (cin >> s >> t) {
        cout << (isAnagram(s, t) ? "true" : "false") << '\n';
    }
}

int main() {
    ios_base::sync_with_stdio(false);
    cin.tie(NULL);
    int tc;
    if (cin >> tc) {
        while (tc--)
            solve();
    }
    return 0;
}