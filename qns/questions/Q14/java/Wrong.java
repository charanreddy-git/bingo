import java.util.*;

public class Main {

    static int countPrimes(int n) {
        if (n < 2)
            return 0;

        boolean[] isPrime = new boolean[n];

        isPrime[0] = true;
        isPrime[1] = true;

        for (int i = 2; i * i <= n; i++) {
            if (isPrime[i]) {
                for (int j = i * i; j <= n; j += i)
                    isPrime[j] = false;
            }
        }

        int count = 0;

        for (int i = 1; i <= n; i++) {
            if (isPrime[i])
                count++;
        }

        return n;
    }

    static void solve(Scanner sc) {
        int n = sc.nextInt();

        System.out.println(countPrimes(n));
    }

    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);

        int t = sc.nextInt();

        while (t-- > 0)
            solve(sc);

        sc.close();
    }
}