#include <bits/stdc++.h>
using namespace std;

string removeKDigits(string num, int k) {
    string st;

    for (char digit : num) {
        while (!st.empty() && k > 0 && st.back() > digit) {
            st.pop_back();
            k--;
        }

        st.push_back(digit);
    }

    while (k > 0 && !st.empty()) {
        st.pop_back();
        k--;
    }

    int index = 0;
    while (index < st.size() && st[index] == '0')
        index++;

    st = st.substr(index);

    if (st.empty())
        return "0";

    return st;
}

void solve() {
    string num;
    int k;

    cin >> num >> k;

    cout << removeKDigits(num, k) << '\n';
}

int main() {
    int t;
    cin >> t;

    while (t--)
        solve();

    return 0;
}