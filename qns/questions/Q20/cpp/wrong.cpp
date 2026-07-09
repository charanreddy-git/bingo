#include <bits/stdc++.h>
using namespace std;

int addDigits(int num) {
    while (num > 10) {
        int sum = 0;

        while (num >= 0) {
            sum += num % 10;
            num /= 10;
        }

        num += sum;
    }

    return sum;
}

void solve() {
    int num;
    cin >> num;

    cout << addDigits(num) << '\n';
}

int main() {
    int t;
    cin >> t;

    while (t--)
        solve();

    return 0;
}