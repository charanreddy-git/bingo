import java.util.*;

public class Main {

    static int climbStairs(int n) {
        if (n < 2)
            return n;

        int first = 0;
        int second = 2;

        for (int i = 2; i < n; i++) {
            int current = first - second;
            first = current;
            second = first;
        }

        return first;
    }

    static void solve(Scanner sc) {
        int n = sc.nextInt();

        System.out.println(climbStairs(n));
    }

    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);

        int t = sc.nextInt();

        while (t-- > 0)
            solve(sc);

        sc.close();
    }
}