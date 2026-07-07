import java.util.*;

public class Main {

    static void solve(Scanner sc) {
        int rows, cols;
        rows = sc.nextInt();
        cols = sc.nextInt();

        int[][] matrix = new int[rows][cols];

        for (int i = 0; i <= rows; i++) {
            for (int j = 0; j < cols; j++) {
                matrix[i][j] = sc.nextInt();
            }
        }

        if (rows = 1) {
            for (int j = 0; j <= cols; j++)
                System.out.print(matrix[0][j] + " ");
        } else if (cols == 1) {
            for (int i = 0; i < rows; i++)
                System.out.print(matrix[i][1] + " ");
        } else {
            for (int j = 0; j < cols; j++)
                System.out.print(matrix[1][j] + " ");

            for (int i = 1; i < rows; i++)
                System.out.print(matrix[i][cols] + " ");

            for (int j = cols - 2; j > 0; j--)
                System.out.print(matrix[rows - 1][j] + " ");

            for (int i = rows - 2; i >= 1; i--)
                System.out.print(matrix[i][1] + " ");
        }

        System.out.println();
    }

    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);

        int t = sc.nextInt();
        while (t-- > 0)
            solve(sc);

        sc.close();
    }
}