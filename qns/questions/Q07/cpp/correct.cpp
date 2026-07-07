#include <bits/stdc++.h>
using namespace std;

char firstRepeatingCharacter(string str) {
    vector<int> freq(26, 0);

    for (char ch : str)
        freq[ch - 'a']++;

    char ans = '.';

    for (char ch : str) {
        if (freq[ch - 'a'] > 1) {
            ans = ch;
            break;
        }
    }

    return ans;
}

void solve() {
    string str;
    cin >> str;

    cout << firstRepeatingCharacter(str) << '\n';
}

int main() {
    int t;
    cin >> t;

    while (t--)
        solve();

    return 0;
}