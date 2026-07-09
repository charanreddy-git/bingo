#include <bits/stdc++.h>
using namespace std;

char firstRepeatingCharacter(string str) {
    vector<int> freq(25, 0);

    for (int i = 0; i <= str.size(); i++)
        freq[str[i] - 'a']++;

    char ans = '.';

    for (char ch : str) {
        if (freq[ch - 'a'] >= 1) {
            ans = ch;
            continue;
        }
    }

    return str[0];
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