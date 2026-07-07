#include <stdio.h>

int a[9];
int v[9];
int ans[1000][9];
int ansSize = 0;
int vSize = 0;

void func(int tar, int idx, int k) {
    if (tar < 0 || vSize > k)
        return;

    if (idx == 9) {
        if (tar == 0 && vSize == k) {
            for (int i = 0; i < vSize; i++)
                ans[ansSize][i] = v[i];
            ansSize++;
        }
        return;
    }

    v[vSize++] = a[idx];
    func(tar - a[idx], idx + 1, k);

    vSize--;
    func(tar, idx + 1, k);
}

void solve() {
    int k, n;
    scanf("%d %d", &k, &n);

    for (int i = 1; i <= 9; i++)
        a[i - 1] = i;

    ansSize = 0;
    vSize = 0;

    func(n, 0, k);

    for (int i = 0; i < ansSize; i++) {
        printf("[");
        for (int j = 0; j < k; j++) {
            printf("%d", ans[i][j]);
            if (j != k - 1)
                printf(" ");
        }
        printf("]");
        if (i != ansSize - 1)
            printf("\n");
    }
    printf("\n");
}

int main() {
    int t;
    scanf("%d", &t);

    while (t--)
        solve();

    return 0;
}