#include <stdio.h>
#include <string.h>

void removeKDigits(char num[], int k, char result[]) {
    char st[100005];
    int top = -1;

    for (int i = 0; num[i] != '\0'; i++) {
        char digit = num[i];

        while (top != -1 && k > 0 && st[top] > digit) {
            top--;
            k--;
        }

        st[++top] = digit;
    }

    while (k > 0 && top != -1) {
        top--;
        k--;
    }

    st[top + 1] = '\0';

    int index = 0;
    while (st[index] == '0')
        index++;

    if (st[index] == '\0') {
        strcpy(result, "0");
        return;
    }

    strcpy(result, st + index);
}

void solve() {
    char num[100005];
    int k;
    char result[100005];

    scanf("%s %d", num, &k);

    removeKDigits(num, k, result);

    printf("%s\n", result);
}

int main() {
    int t;
    scanf("%d", &t);

    while (t--)
        solve();

    return 0;
}