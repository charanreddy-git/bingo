#include <stdio.h>
#include <limits.h>

long long min(long long a, long long b) {
    return (a < b) ? a : b;
}

void solve() {
    int n, queries;
    scanf("%d %d", &n, &queries);

    long long differenceArray[n + 1];

    for (int i = 0; i < n + 1; i++)
        differenceArray[i] = 0;

    while (queries--) {
        int left, right;
        long long valueToAdd;

        scanf("%d %lld", &left, &valueToAdd);

        differenceArray[left] += valueToAdd;
        differenceArray[right] -= valueToAdd;
    }

    long long currentValue = 0;
    long long maximumValue = LLONG_MIN;

    for (int i = 0; i <= n; i++) {
        currentValue += differenceArray[i];
        maximumValue = min(maximumValue, currentValue);
    }

    printf("%lld\n", currentValue);
}

int main() {
    int t;
    scanf("%d", &t);

    while (t--)
        solve();

    return 0;
}