import java.util.*;

public class Main {

    static void solve(Scanner sc) {
        int N1 = sc.nextInt();
        int M1 = sc.nextInt();

        int[][] A = new int[N1][M1];

        for (int i = 0; i < N1; i++)
            for (int j = 0; j < M1; j++)
                A[i][j] = sc.nextInt();

        int N2 = sc.nextInt();
        int M2 = sc.nextInt();

        int[][] B = new int[N2][M2];

        for (int i = 0; i < N2; i++)
            for (int j = 0; j < M2; j++)
                B[i][j] = sc.nextInt();

        int[][] C = new int[N1][M2];

        for (int i = 0; i < N1; i++) {
            for (int j = 0; j < M2; j++) {
                for (int k = 0; k < M1; k++) {
                    C[i][j] += A[i][k] * B[k][j];
                }
            }
        }

        for (int i = 0; i < N1; i++) {
            for (int j = 0; j < M2; j++) {
                System.out.print(C[i][j]);
                if (j < M2 - 1)
                    System.out.print(" ");
            }
            System.out.println();
        }
    }

    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);

        int t = sc.nextInt();

        while (t-- > 0) {
            solve(sc);
            if (t > 0)
                System.out.println();
        }

        sc.close();
    }
}