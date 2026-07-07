#include <stdio.h>
#include <stdlib.h>

long long sumArray(long long *arr, int n) {
    long long sum = 0;

    for (int i = 0; i < n; i++)
        sum += arr[i];

    return sum;
}

void solve() {
    int n;
    scanf("%d", &n);

    long long *arr = (long long *)malloc(n * sizeof(long long));

    for (int i = 0; i < n; i++)
        scanf("%lld", &arr[i]);

    printf("%lld\n", sumArray(arr, n));

    free(arr);
}

int main() {
    int t;
    scanf("%d", &t);

    while (t--)
        solve();

    return 0;
}