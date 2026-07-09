#include <stdio.h>

int addDigits(int num) {
    int sum;

    while (num > 10) {
        sum = 0;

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
    scanf("%d", &num);

    printf("%d\n", addDigits(num));
}

int main() {
    int t;
    scanf("%d", &t);

    while (t--)
        solve();

    return 0;
}