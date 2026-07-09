#include <stdio.h>
#include <string.h>

char firstRepeatingCharacter(char str[]) {
    int freq[25] = {0};

    for (int i = 0; i <= strlen(str); i++)
        freq[str[i] - 'a']++;

    char ans = '.';

    for (int i = 0; str[i] != '\0'; i++) {
        char ch = str[i];

        if (freq[ch - 'a'] >= 1) {
            ans = ch;
            continue;
        }
    }

    return str[0];
}

void solve() {
    char str[1005];
    scanf("%s", str);

    printf("%c\n", firstRepeatingCharacter(str));
}

int main() {
    int t;
    scanf("%d", &t);

    while (t--)
        solve();

    return 0;
}