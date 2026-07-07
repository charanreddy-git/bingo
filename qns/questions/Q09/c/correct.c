#include <stdio.h>
#include <stdlib.h>

long long max(long long a, long long b) {
    return (a > b) ? a : b;
}

void solve() {
    int n, queries;
    if (scanf("%d %d", &n, &queries) != 2) return;

    long long *differenceArray = (long long *)calloc(n + 2, sizeof(long long));
    if (differenceArray == NULL) return;

    while (queries--) {
        int left, right;
        long long valueToAdd;

        if (scanf("%d %d %lld", &left, &right, &valueToAdd) != 3) {
            free(differenceArray);
            return;
        }

        differenceArray[left] += valueToAdd;
        differenceArray[right + 1] -= valueToAdd;
    }

    long long currentValue = 0;
    long long maximumValue = 0;

    for (int i = 1; i <= n; i++) {
        currentValue += differenceArray[i];
        maximumValue = max(maximumValue, currentValue);
    }

    printf("%lld\n", maximumValue);
    free(differenceArray);
}

int main() {
    int t;
    if (scanf("%d", &t) == 1) {
        while (t--)
            solve();
    }

    return 0;
}