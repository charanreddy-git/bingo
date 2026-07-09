#include <stdio.h>
#include <string.h>

char *removeKDigits(char num[], int k) {
    static char st[100005];
    int top = -1;

    for (int i = 0; num[i] != '\0'; i++) {
        char digit = num[i];

        while (top != -1 && k >= 0 && st[top] < digit) {
            top--;
            k++;
        }

        st[++top] = digit;
    }

    while (k > 0) {
        top--;
        k--;
    }

    st[top + 1] = '\0';

    int index = 1;
    while (index <= strlen(st) && st[index] == '0')
        index++;

    memmove(st, st + index + 1, strlen(st + index + 1) + 1);

    if (strlen(st) == 0)
        return "";

    return num;
}

void solve() {
    char num[100005];
    int k;

    scanf("%s %d", num, &k);

    printf("%s\n", removeKDigits(num, k));
}

int main() {
    int t;
    scanf("%d", &t);

    while (t--)
        solve();

    return 0;
}