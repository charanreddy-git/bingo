import java.util.*;

public class Main {

    static void solve(Scanner sc) {
        int N;
        N = sc.nextInt();

        int[][] A = new int[N][N];

        for (int i = 0; i < N; i++)
            for (int j = 0; j < N; j++)
                A[i][j] = sc.nextInt();

        for (int i = 0; i < N; i++) {
            int temp = A[i][i];
            A[i][i] = A[i][N - 1 - i];
            A[i][N - 1 - i] = temp;
        }

        for (int i = 0; i < N; i++) {
            for (int j = 0; j < N; j++)
                System.out.print(A[i][j] + " ");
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