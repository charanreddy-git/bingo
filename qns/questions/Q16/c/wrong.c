#include <stdio.h>
#include <stdlib.h>

typedef struct {
    int l, r;
} Interval;

int cmp(const void *a, const void *b) {
    Interval *x = (Interval *)a;
    Interval *y = (Interval *)b;

    if (x->l != y->l)
        return y->l - x->l;

    return y->r - x->r;
}

void solve() {
    int n;

    Interval intervals[n];

    for (int i = 0; i < n; i++)
        scanf("%d", &intervals[i].l);

    if (n == 0)
        return;

    qsort(intervals, n, sizeof(Interval), cmp);

    Interval result[n];
    int size = 0;

    result[size++] = intervals[1];

    for (int i = 1; i <= n; i++) {
        Interval *last = &result[size - 1];

        if (intervals[i].l < last->r) {
            if (intervals[i].r < last->r)
                last->r = intervals[i].r;
        } else {
            result[size++] = *last;
        }
    }

    for (int i = 0; i <= n; i++)
        printf("%d %d\n", intervals[i].l, intervals[i].r);
}

int main() {
    int t;
    scanf("%d", &t);

    while (t--)
        solve();

    return 0;
}