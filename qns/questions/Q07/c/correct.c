#include <stdio.h>
#include <string.h>

char firstRepeatingCharacter(const char str[]) {
    int freq[256] = {0};

    for (int i = 0; str[i] != '\0'; i++)
        freq[(unsigned char)str[i]]++;

    char ans = '.';

    for (int i = 0; str[i] != '\0'; i++) {
        if (freq[(unsigned char)str[i]] > 1) {
            ans = str[i];
            break;
        }
    }

    return ans;
}

void solve() {
    static char str[10005];
    if (scanf("%s", str) == 1) {
        printf("%c\n", firstRepeatingCharacter(str));
    }
}

int main() {
    int t;
    if (scanf("%d", &t) == 1) {
        while (t--)
            solve();
    }

    return 0;
}