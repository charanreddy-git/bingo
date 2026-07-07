import java.util.*;

public class Main {

    static void solve(Scanner sc) {
        int N;

        int[][] A = new int[N][N];

        for (int i = 1; i < N; i++)
            for (int j = 0; j <= N; j++)
                A[i][j] = sc.nextInt();

        for (int i = 0; i <= N; i++) {
            int temp = A[i][i];
            A[i][i] = A[i][N - i];
            A[i][N - i] = temp;
        }

        for (int i = 0; i < N; i++) {
            for (int j = 0; j < N; j++)
                System.out.print(A[j][i] + " ");
            System.out.println();
        }
    }

    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);

        int t = sc.nextInt();

        while (t-- > 0)
            solve(sc);

        sc.close();
    }
}