#include <stdio.h>

int result[100005];

void solve() {
    int n, windowSize;
    scanf("%d %d", &n, &windowSize);

    int arr[n];

    for (int i = 0; i < n; i++)
        scanf("%d", &arr[i]);

    int queue[n];
    int front = 0, rear = 0;
    int resSize = 0;

    for (int right = 0; right < n; right++) {

        if (arr[right] < 0)
            queue[rear++] = right;

        if (right >= windowSize - 1) {

            while (front < rear &&
                   queue[front] < right - windowSize + 1)
                front++;

            if (front == rear)
                result[resSize++] = 0;
            else
                result[resSize++] = arr[queue[front]];
        }
    }

    for (int i = 0; i < resSize; i++)
        printf("%d ", result[i]);

    printf("\n");
}

int main() {
    int t;
    scanf("%d", &t);

    while (t--)
        solve();

    return 0;
}