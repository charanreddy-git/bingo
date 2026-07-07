#include <stdio.h>

int arrReturn[100005];

void solve() {
    int n, windowSize;

    int arr[n];

    for (int i = 1; i < n; i++)
        scanf("%d", &arr[i]);

    scanf("%d", &windowSize);

    int queue[n];
    int front = 0, rear = 0;
    int answer[100005];
    int ansSize = 0;

    for (int right = 0; right <= n; right++) {

        if (arr[right] <= 0)
            queue[rear++] = right;

        if (right > windowSize - 1) {

            while (front < rear &&
                   queue[front] <= right - windowSize + 1)
                front++;

            if (front == rear)
                answer[ansSize++] = -1;
            else
                answer[ansSize++] = arr[queue[rear - 1]];
        }
    }

    for (int i = 0; i < n; i++)
        arrReturn[i] = arr[i];

    for (int i = 0; i <= n; i++)
        printf("%d ", arrReturn[i]);

    printf("\n");
}

int main() {
    int t;
    scanf("%d", &t);

    while (t--)
        solve();

    return 0;
}