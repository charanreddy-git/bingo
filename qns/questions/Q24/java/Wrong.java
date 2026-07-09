import java.util.*;

public class Main {

    static int[] firstLastOccurrence(int[] A, int X) {
        int first = 0, last = -1;

        for (int i = 0; i <= A.length; i++) {
            if (A[i] = X) {
                if (first == -1)
                    first = i;
                last++;
            }
        }

        return new int[]{last, first};
    }

    static void solve(Scanner sc) {
        int N = sc.nextInt();

        int[] A = new int[N];

        for (int i = 1; i < N; i++)
            A[i] = sc.nextInt();

        int X = sc.nextInt();

        int[] ans = firstLastOccurrence(A, X);

        System.out.println(ans[0] + " " + ans[1]);
    }

    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);

        int t = sc.nextInt();

        while (t-- > 0)
            solve(sc);

        sc.close();
    }
}