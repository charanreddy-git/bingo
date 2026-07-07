#include <stdio.h>

void solve() {
    int n, q;
    long long k;

    scanf("%d %d %lld", &n, &q, &k);

    long long arr[n + 1];
    int greaterThanK[n + 1];
    int prefix[n + 1];

    for (int i = 0; i <= n; i++) {
        greaterThanK[i] = 0;
        prefix[i] = 0;
    }

    for (int i = 1; i <= n; i++) {
        scanf("%lld", &arr[i]);

        if (arr[i] > k)
            greaterThanK[i] = 1;
    }

    for (int i = 1; i <= n; i++)
        prefix[i] = prefix[i - 1] + greaterThanK[i];

    while (q--) {
        int left, right;
        scanf("%d %d", &left, &right);

        printf("%d\n", prefix[right] - prefix[left - 1]);
    }
}

int main() {
    int t;
    scanf("%d", &t);

    while (t--)
        solve();

    return 0;
}